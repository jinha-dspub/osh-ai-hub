"""Build the local 작업 낱말 → 표준코드(v2) 대응 샘플 package from the three sample workbooks.

    python scripts/prepare_task_word_trace.py

Reads opendata/_incoming/{KG직업지식서,판정서,판례}_샘플.xlsx (standard library only, via the KSIC
reader), keeps the workbooks byte-for-byte under raw/, and writes opendata/task-word-code-trace/:

  data/samples.csv        문서샘플 sheets: every word row of 20 random documents per source
  data/match_examples.csv 대응별예시 sheets: up to 5 random rows per 대응 value per source
  data/match_counts.csv   the 대응 counts over each full source file, as stated in 안내
  data/sources.csv        one row per source: original file, word and document totals, sample rule
  dataset.json            id, version, source hashes, downloads and file hashes
  reports/STATS.json      recounts checked against each workbook's 안내 sheet

CSVs are UTF-8 with BOM so Excel opens Korean text. Cells keep the workbook's text; each sample
row gets a record_id (<source>-<sheet>-<n>, n from 1 in sheet order). The script stops instead of
writing if a workbook changed, a header differs, a recount disagrees with 안내, or a cell starts
with a spreadsheet formula character.
"""

import csv
import hashlib
import json
import os
import re
import shutil
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from prepare_ksic import read_workbook

ROOT = Path(__file__).resolve().parents[2]
INCOMING = ROOT / "opendata/_incoming"
OUT = ROOT / "opendata/task-word-code-trace"
VERSION = "2026-12-11"
# source label in the workbooks → (file, sha256 of the delivered bytes, record_id prefix)
SOURCES = {
    "KG직업지식서": (
        "KG직업지식서_샘플.xlsx",
        "6e9d85c68df48d87a4a5928975917c8653f39617f264d087b549c9e9482d2675",
        "KG",
    ),
    "판정서": (
        "판정서_샘플.xlsx",
        "98ff47b0a834c718ac583980bc407dea627e0520cc12ab3fa536882376f11e3d",
        "DEC",
    ),
    "판례": (
        "판례_샘플.xlsx",
        "bfa33ccd742e92e694a73a9b9f734d35781e3166c29bf597f72d882489ae3535",
        "PRE",
    ),
}
HEADER = [
    "원천", "문서", "작업순번", "작업이름", "원문", "구실",
    "원래꼴", "맞춘꼴", "묶음", "대표어", "v2코드", "v2이름", "대응",
]  # fmt: skip
SHEETS = {"문서샘플": ("S", "data/samples.csv"), "대응별예시": ("M", "data/match_examples.csv")}


def number(text):
    return int(text.replace(",", ""))


def guide(rows):
    """안내 sheet → (key/value items, [(대응, 원본 줄 수, 비율)])."""
    items, counts, in_counts = {}, [], False
    for r in rows[1:]:
        if r[0] == "대응":
            in_counts = True
        elif in_counts:
            counts.append((r[0], number(r[1]), r[2]))
        else:
            items[r[0]] = r[1]
    return items, counts


def stated(text, label):
    """The row count a 안내 sentence states: its last 'N줄', e.g. '최대 5줄, 120줄' → 120."""
    found = re.findall(r"(\d[\d,]*)줄", text)
    if not found:
        raise ValueError(f"{label}: no row count in {text!r}")
    return number(found[-1])


def check(label, sheets):
    items, counts = guide(sheets["안내"])
    if items.get("원천") != label:
        raise ValueError(f"{label}: 안내 원천 is {items.get('원천')!r}")
    stats = {"원본 전체 줄": number(items["원본 전체 줄(낱말) 수"])}
    stats["원본 문서"] = number(items["원본 문서 수"])
    if sum(n for _, n, _ in counts) != stats["원본 전체 줄"]:
        raise ValueError(f"{label}: 대응 counts do not add up to the stated total")
    for sheet in SHEETS:
        rows = sheets[sheet]
        if rows[0][: len(HEADER)] != HEADER or any(x for x in rows[0][len(HEADER) :]):
            raise ValueError(f"{label} {sheet}: header {rows[0]!r}")
        body = [r[: len(HEADER)] for r in rows[1:]]
        if any(r[0] != label for r in body) or any(not r[2].isdigit() for r in body):
            raise ValueError(f"{label} {sheet}: unexpected 원천 or 작업순번")
        if len(body) != stated(items[sheet], f"{label} {sheet}"):
            raise ValueError(f"{label} {sheet}: {len(body)} rows, 안내 says otherwise")
        stats[sheet] = {
            "rows": len(body),
            "documents": len({r[1] for r in body}),
            "by_role": dict(Counter(r[5] for r in body).most_common()),
            "by_match": dict(Counter(r[12] for r in body).most_common()),
            "with_v2_code": sum(1 for r in body if r[10]),
        }
    known = {name for name, _, _ in counts}
    unknown = set(stats["대응별예시"]["by_match"]) - known
    if unknown:
        raise ValueError(f"{label}: 대응 values not in 안내: {sorted(unknown)}")
    if len(stats["대응별예시"]["by_match"]) != len(counts):
        raise ValueError(f"{label}: 대응별예시 misses some 대응 values")
    for name, rows in sheets.items():
        for r in rows:
            for x in r:
                if x[:1] in ("=", "+", "-", "@", "\t", "\r"):
                    raise ValueError(f"formula-like cell in {label} {name}: {x[:20]!r}")
    return items, counts, stats


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write(rel, rows):
    with open(OUT / rel, "w", encoding="utf-8-sig", newline="") as f:
        csv.writer(f).writerows(rows)


def main():
    os.umask(0o022)
    tables = {rel: [["record_id", *HEADER]] for _, rel in SHEETS.values()}
    counts_rows = [["원천", "대응", "원본 줄 수", "비율"]]
    source_rows = [["원천", "원본 파일", "원본 전체 줄 수", "원본 문서 수", "문서샘플", "대응별예시", "만든 날", "만든 스크립트"]]  # fmt: skip
    stats, books = {}, {}
    for label, (name, digest, code) in SOURCES.items():
        path = INCOMING / name
        if sha256(path) != digest:
            raise SystemExit(f"{name} changed; review it and update SOURCES")
        sheets = read_workbook(path)
        items, counts, stats[label] = check(label, sheets)
        books[label] = path
        for sheet, (letter, rel) in SHEETS.items():
            for n, r in enumerate(sheets[sheet][1:], 1):
                tables[rel].append([f"{code}-{letter}-{n:04d}", *r[: len(HEADER)]])
        counts_rows += [[label, m, n, share] for m, n, share in counts]
        source_rows.append(
            [label, items["원본 파일"], number(items["원본 전체 줄(낱말) 수"]),
             number(items["원본 문서 수"]), items["문서샘플"], items["대응별예시"],
             items["만든 날"], items["만든 스크립트"]]
        )  # fmt: skip
    for d in ("raw", "data", "reports"):
        (OUT / d).mkdir(parents=True, exist_ok=True)
    for path in books.values():
        shutil.copyfile(path, OUT / "raw" / path.name)
    for rel, rows in tables.items():
        write(rel, rows)
    write("data/match_counts.csv", counts_rows)
    write("data/sources.csv", source_rows)
    downloads = [rel for _, rel in SHEETS.values()] + ["data/match_counts.csv", "data/sources.csv"]
    meta = {
        "id": "task-word-code-trace",
        "version": VERSION,
        "creator": None,
        "source_files": [
            {"source": label, "file": p.name, "sha256": SOURCES[label][1]}
            for label, p in books.items()
        ],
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
    main()
