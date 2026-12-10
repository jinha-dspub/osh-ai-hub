"""Build the OIICS → KOSHA 기인물 mapping package from 임이로's workbook (sheet 20261129 only).

    python scripts/prepare_oiics.py

Reads opendata/_incoming/기인물 OIICS와 KOSHA 마이그레이션_v1.0.xlsx (standard library only) and
writes opendata/oiics-kosha-source/ with data/oiics_kosha_mapping.csv, dataset.json and
reports/STATS.json. The workbook itself is not copied into the package: it holds the author's
working sheets and an internal review column.

What changes from the sheet, and only this:
  - rows that repeat another row in every kept column are written once;
  - the `임이로 의견` column (internal working notes, mostly "?") and the six trailing rows that
    have only a 비고 and no code are left out;
  - codes the sheet stored as numbers get their fixed width back: KOSHA 중분류 2, 소분류 3,
    세분류(2018) 5 digits ("1101" → "01101"); OIICS codes and the KOSHA 대분류 are written as
    integers. A restored code that does not nest under the parent code on its row is kept as
    received and listed in STATS.json (kosha_code_not_under_parent);
  - label cells that are formulas are written as the value Excel last saved;
  - 검수 TRUE/FALSE are written as TRUE/FALSE.
CSV is UTF-8 with BOM so Excel opens Korean text.
"""

import csv
import hashlib
import json
import os
import re
from collections import Counter
from pathlib import Path

from prepare_ksic import read_workbook

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "opendata/_incoming/기인물 OIICS와 KOSHA 마이그레이션_v1.0.xlsx"
SOURCE_SHA256 = "6eb36a7bc7dce17a795861e0cabb9b35edad9e1337e00cd11020134453fef862"
OUT = ROOT / "opendata/oiics-kosha-source"
VERSION = "1.0"
SHEET = "20261129"
DROP = {"임이로 의견"}
WIDTH = {
    "KOSHA_기인물_중분류_id": 2,
    "KOSHA_기인물_소분류_id": 3,
    "세분류(2018)": 5,
}
INTEGER = {"코드", "KOSHA_기인물_대분류_id"}
RENAME = {"코드": "OIICS_코드", "대분류": "OIICS_대분류"}
EXPECTED_ROWS = 1878


def number(value):
    """'1101.0' → '1101'; text such as 'Z' or 'AAAAA' is kept."""
    if re.fullmatch(r"-?\d+(\.0+)?", value):
        return str(int(float(value)))
    return value


def build(rows):
    header = rows[0]
    keep = [i for i, name in enumerate(header) if name and name not in DROP]
    out_header = [RENAME.get(header[i], header[i]) for i in keep]
    col = {name: i for i, name in enumerate(header)}
    records, notes_only, mismatched = [], 0, []
    for r in rows[1:]:
        if not r[col["코드"]]:
            notes_only += 1
            continue
        r = list(r)
        for name in INTEGER:
            r[col[name]] = number(r[col[name]])
        for name, width in WIDTH.items():
            v = number(r[col[name]])
            r[col[name]] = v.zfill(width) if v.isdigit() else v
        r[col["검수"]] = {"1": "TRUE", "0": "FALSE"}.get(r[col["검수"]], r[col["검수"]])
        major, mid, minor, fine = (
            r[col["KOSHA_기인물_대분류_id"]],
            r[col["KOSHA_기인물_중분류_id"]],
            r[col["KOSHA_기인물_소분류_id"]],
            r[col["세분류(2018)"]],
        )
        for child, parent in ((mid, major), (minor, mid), (fine, minor)):
            if child and parent and child.isdigit() and not child.startswith(parent):
                mismatched.append(f"{r[col['코드']]}: {child} 상위 {parent}")
        records.append([r[i] for i in keep])
    if len(records) != EXPECTED_ROWS:
        raise ValueError(f"counted {len(records)} code rows, expected {EXPECTED_ROWS}")
    # One OIICS code may have several KOSHA candidate rows (1:N); identical rows are an error.
    codes = Counter(rec[0] for rec in records)
    seen, unique, repeated = set(), [], []
    for rec in records:
        if tuple(rec) in seen:
            repeated.append(rec[0])
        else:
            seen.add(tuple(rec))
            unique.append(rec)
    records = unique
    for rec in records:
        for x in rec:
            if x[:1] in ("=", "+", "-", "@", "\t", "\r"):
                raise ValueError(f"formula-like cell: {x[:20]!r}")
    h = {name: i for i, name in enumerate(out_header)}
    stats = {
        "rows": len(records),
        "exact_repeat_rows_left_out": repeated,
        "oiics_codes": len(codes),
        "oiics_codes_with_several_rows": sum(1 for n in codes.values() if n > 1),
        "notes_only_rows_left_out": notes_only,
        "by_level": dict(Counter(rec[h["분류수준"]] for rec in records)),
        "by_oiics_division": dict(Counter(rec[h["OIICS_대분류"]] for rec in records)),
        "by_mapping_state": dict(Counter(rec[h["매핑상태"]] for rec in records).most_common()),
        "review_flag": dict(Counter(rec[h["검수"]] for rec in records)),
        "with_kosha_major": sum(1 for rec in records if rec[h["KOSHA_기인물_대분류_id"]]),
        "with_kosha_5digit": sum(1 for rec in records if rec[h["세분류(2018)"]]),
        # Kept as received and listed for the author: a KOSHA code whose prefix differs from the
        # parent code given on the same row.
        "kosha_code_not_under_parent": mismatched,
    }
    return out_header, records, stats


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    os.umask(0o022)
    if sha256(SOURCE) != SOURCE_SHA256:
        raise SystemExit("incoming workbook changed; review it and update SOURCE_SHA256")
    header, records, stats = build(read_workbook(SOURCE, formulas=True)[SHEET])
    for d in ("data", "reports"):
        (OUT / d).mkdir(parents=True, exist_ok=True)
    rel = "data/oiics_kosha_mapping.csv"
    with open(OUT / rel, "w", encoding="utf-8-sig", newline="") as f:
        csv.writer(f).writerows([header, *records])
    meta = {
        "id": "oiics-kosha-source",
        "version": VERSION,
        "creator": "임이로",
        "source_file": SOURCE.name,
        "source_sheet": SHEET,
        "source_sha256": SOURCE_SHA256,
        "downloads": [rel],
        "files": [{"path": rel, "bytes": (OUT / rel).stat().st_size, "sha256": sha256(OUT / rel)}],
    }
    (OUT / "dataset.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    (OUT / "reports/STATS.json").write_text(json.dumps(stats, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(stats, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
