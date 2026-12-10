"""Build the local KSIC 표준분류표·분류연계표 package from 신의섭's workbook, never publish raw data.

    python scripts/prepare_ksic.py

Reads opendata/_incoming/업종_KSIC_표준분류표_분류연계표_9차_10차_11차.xlsx (standard library only:
the gateway venv has no openpyxl), keeps the workbook byte-for-byte under raw/, and writes
opendata/ksic-crosswalk/ with:

  data/ksic_crosswalk_9_10_11.xlsx   the same workbook bytes under an ASCII download name
  data/ksic_codes.csv               표준분류표 sheet
  data/ksic_links.csv               분류연계표 sheet
  data/ksic_revisions.csv           KSIC 개정연혁 sheet
  dataset.json                      download list read by upload_safetybread_storage.py
  reports/STATS.json                recounts checked against the workbook's 작성가이드

CSVs are UTF-8 with BOM so Excel opens Korean text; every cell is written as the workbook's text,
dates as YYYY-MM-DD. The script stops instead of writing if a key is duplicated, a parent or link
code does not resolve, or a cell starts with a spreadsheet formula character.
"""

import csv
import datetime
import hashlib
import json
import os
import re
import shutil
import sys
import zipfile
from collections import Counter
from pathlib import Path
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "opendata/_incoming/업종_KSIC_표준분류표_분류연계표_9차_10차_11차.xlsx"
SOURCE_SHA256 = "ba91ce6a3535576d53f8cc14bc5e50b335cbe70836c38ccb1eb100af84b0cd35"
OUT = ROOT / "opendata/ksic-crosswalk"
VERSION = "2026-09-14"
NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
REL = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"
DATE_COLUMNS = {"고시·연혁일", "시행일", "유효시작일", "유효종료일"}
SHEETS = {
    "표준분류표": "data/ksic_codes.csv",
    "분류연계표": "data/ksic_links.csv",
    "KSIC 개정연혁": "data/ksic_revisions.csv",
}
# Counts stated in the workbook's 작성가이드 sheet; the build fails if a recount differs.
EXPECTED = {"codes": 8549, "links": 9460, "ksic_codes": 6016, "nts_codes": 2533, "unlinked": 77}


def column_index(ref):
    letters = re.match(r"[A-Z]+", ref).group()
    n = 0
    for ch in letters:
        n = n * 26 + ord(ch) - 64
    return n - 1


def read_workbook(path, formulas=False):
    """{sheet name: list of rows as lists of str} with dates in DATE_COLUMNS as ISO dates.

    A formula cell stops the read unless formulas=True, which takes the value Excel last saved.
    """
    with zipfile.ZipFile(path) as z:
        shared = []
        if "xl/sharedStrings.xml" in z.namelist():
            for si in ElementTree.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", NS):
                shared.append("".join(t.text or "" for t in si.iter(f"{{{NS['m']}}}t")))
        book = ElementTree.fromstring(z.read("xl/workbook.xml"))
        rels = ElementTree.fromstring(z.read("xl/_rels/workbook.xml.rels"))
        targets = {r.get("Id"): r.get("Target") for r in rels}
        sheets = {}
        for sheet in book.find("m:sheets", NS):
            target = targets[sheet.get(REL)].lstrip("/")
            target = target if target.startswith("xl/") else "xl/" + target
            rows = []
            for row in ElementTree.fromstring(z.read(target)).iter(f"{{{NS['m']}}}row"):
                values = {}
                for c in row.findall("m:c", NS):
                    if c.find("m:f", NS) is not None and not formulas:
                        raise ValueError(f"formula cell {c.get('r')} in {sheet.get('name')}")
                    kind, v = c.get("t"), c.find("m:v", NS)
                    if kind == "s":
                        text = shared[int(v.text)]
                    elif kind == "inlineStr":
                        text = "".join(t.text or "" for t in c.iter(f"{{{NS['m']}}}t"))
                    else:
                        text = v.text if v is not None else ""
                    values[column_index(c.get("r"))] = text or ""
                if values:
                    rows.append([values.get(i, "") for i in range(max(values) + 1)])
            width = len(rows[0])
            rows = [(r + [""] * width)[:width] for r in rows if any(x.strip() for x in r)]
            header = rows[0]
            for r in rows[1:]:
                for i, name in enumerate(header):
                    if name in DATE_COLUMNS and r[i]:
                        r[i] = serial_date(r[i])
            sheets[sheet.get("name")] = rows
    return sheets


def serial_date(value):
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        return value
    day = datetime.date(1899, 12, 30) + datetime.timedelta(days=float(value))
    return day.isoformat()


def check(sheets):
    codes, links = sheets["표준분류표"], sheets["분류연계표"]
    hc, hl = codes[0], links[0]
    c, link = (lambda r, n: r[hc.index(n)]), (lambda r, n: r[hl.index(n)])
    keys = Counter((c(r, "분류체계명"), c(r, "버전"), c(r, "분류코드")) for r in codes[1:])
    if any(n > 1 for n in keys.values()):
        raise ValueError("duplicate (분류체계명, 버전, 분류코드)")
    bad_parent = [
        r
        for r in codes[1:]
        if c(r, "상위분류코드")
        and (c(r, "분류체계명"), c(r, "버전"), c(r, "상위분류코드")) not in keys
    ]
    unresolved = [
        r
        for r in links[1:]
        if (link(r, "원천코드") and (r[0], r[1], link(r, "원천코드")) not in keys)
        or (
            link(r, "대상코드")
            and (link(r, "대상분류체계"), link(r, "대상버전"), link(r, "대상코드")) not in keys
        )
    ]
    if bad_parent or unresolved:
        raise ValueError(f"{len(bad_parent)} parents, {len(unresolved)} link codes unresolved")
    for name, rows in sheets.items():
        for r in rows:
            for x in r:
                if x[:1] in ("=", "+", "-", "@", "\t", "\r"):
                    raise ValueError(f"formula-like cell in {name}: {x[:20]!r}")
    by_level = Counter(f"{c(r, '분류체계명')} {c(r, '버전')} {c(r, '분류단계')}" for r in codes[1:])
    stats = {
        "codes": len(codes) - 1,
        "links": len(links) - 1,
        "ksic_codes": sum(1 for r in codes[1:] if c(r, "분류체계명") == "KSIC"),
        "nts_codes": sum(1 for r in codes[1:] if c(r, "분류체계명") != "KSIC"),
        "unlinked": sum(1 for r in links[1:] if not link(r, "원천코드") or not link(r, "대상코드")),
        "ksic9_blank_definitions": sum(
            1 for r in codes[1:] if c(r, "버전") == "9차" and not c(r, "정의")
        ),
        "codes_by_level": dict(sorted(by_level.items())),
        "links_by_pair": dict(
            Counter(
                f"{r[0]} {r[1]} → {link(r, '대상분류체계')} {link(r, '대상버전')}"
                for r in links[1:]
            )
        ),
        "links_by_match_type": dict(Counter(link(r, "대응유형") for r in links[1:])),
        "links_by_match_level": dict(Counter(link(r, "대응수준") for r in links[1:])),
        "revisions": len(sheets["KSIC 개정연혁"]) - 1,
    }
    for key, value in EXPECTED.items():
        if stats[key] != value:
            raise ValueError(f"{key}: counted {stats[key]}, 작성가이드 says {value}")
    return stats


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    os.umask(0o022)
    if sha256(SOURCE) != SOURCE_SHA256:
        raise SystemExit("incoming workbook changed; review it and update SOURCE_SHA256")
    sheets = read_workbook(SOURCE)
    stats = check(sheets)
    for d in ("raw", "data", "reports"):
        (OUT / d).mkdir(parents=True, exist_ok=True)
    shutil.copyfile(SOURCE, OUT / "raw" / SOURCE.name)
    shutil.copyfile(SOURCE, OUT / "data/ksic_crosswalk_9_10_11.xlsx")
    for sheet, rel in SHEETS.items():
        with open(OUT / rel, "w", encoding="utf-8-sig", newline="") as f:
            csv.writer(f).writerows(sheets[sheet])
    downloads = ["data/ksic_crosswalk_9_10_11.xlsx", *SHEETS.values()]
    meta = {
        "id": "ksic-crosswalk",
        "version": VERSION,
        "creator": "신의섭",
        "source_file": SOURCE.name,
        "source_sha256": SOURCE_SHA256,
        "downloads": downloads,
        "files": [
            {"path": p, "bytes": (OUT / p).stat().st_size, "sha256": sha256(OUT / p)}
            for p in downloads
        ],
    }
    (OUT / "dataset.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    (OUT / "reports/STATS.json").write_text(json.dumps(stats, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(stats, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    csv.field_size_limit(sys.maxsize)
    main()
