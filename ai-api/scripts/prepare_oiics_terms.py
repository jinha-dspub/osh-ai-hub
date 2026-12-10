"""Build the 현장용어 → OIICS 기인물 candidate package from 임이로's JOIN workbook.

    python scripts/prepare_oiics_terms.py

Reads opendata/_incoming/기인물_현장용어_JOIN_임이로.xlsx (sheet embeding1.0, standard library only)
and writes opendata/oiics-field-terms/ with data/oiics_field_term_candidates.csv, dataset.json and
reports/STATS.json.

Each 현장용어 group (group_id, 대표어, 뜻, 동의어 목록) has five OIICS candidates ranked 1–5, all made by
embedding similarity (매핑 방식 EMBEDDING) and not reviewed. The sheet carries no similarity scores.
group_id is the author's own number: it is not the concept_id of osh-synonym-vocab 1.0.0.

What changes from the sheet, and only this: numbers stored as floats are written as integers
("6611.0" → "6611"); in groups whose 대표어 the author masked as "(이름 가림)", the 동의어 목록 still
held the unmasked place or company name, so it is masked the same way (ids in STATS.json). Every
row is kept. The build stops if a group lacks exactly ranks 1–5, repeats
a code, varies its 대표어/뜻/동의어/우선순위 across rows, or names an OIICS code that is not in the
current OIICS–KOSHA table (opendata/oiics-kosha-source, built first by prepare_oiics.py).
CSV is UTF-8 with BOM so Excel opens Korean text.
"""

import csv
import hashlib
import json
import os
import re
from collections import Counter, defaultdict
from pathlib import Path

from prepare_ksic import read_workbook

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "opendata/_incoming/기인물_현장용어_JOIN_임이로.xlsx"
SOURCE_SHA256 = "ebeb368d4360d8db34327e96ff17f602eb5952f41d1dcc2fd6cbeaefbe372018"
SHEET = "embeding1.0"
OIICS_TABLE = ROOT / "opendata/oiics-kosha-source/data/oiics_kosha_mapping.csv"
OUT = ROOT / "opendata/oiics-field-terms"
VERSION = "1.0"
HEADER = [
    "group_id",
    "대표어",
    "뜻",
    "동의어 목록",
    "OIICS 코드",
    "OIICS 영문명칭",
    "OIICS 한글명칭",
    "후보 순위",
    "매핑 방식",
    "검수 우선순위",
]
INTEGER = {"group_id", "OIICS 코드", "후보 순위"}
EXPECTED = {"rows": 111110, "groups": 22222}
MASK = "(이름 가림)"


def integer(value):
    if not re.fullmatch(r"\d+(\.0+)?", value):
        raise ValueError(f"not an integer: {value!r}")
    return str(int(float(value)))


def build(rows, oiics_codes):
    header = [x for x in rows[0] if x]
    if header != HEADER:
        raise ValueError(f"unexpected header {header}")
    col = {name: i for i, name in enumerate(header)}
    records = []
    for r in rows[1:]:
        r = r[: len(header)]
        if r[col["대표어"]] == MASK:
            r[col["동의어 목록"]] = MASK
        for name in INTEGER:
            r[col[name]] = integer(r[col[name]])
        for x in r:
            if x[:1] in ("=", "+", "-", "@", "\t", "\r"):
                raise ValueError(f"formula-like cell: {x[:20]!r}")
        records.append(r)
    groups = defaultdict(list)
    for r in records:
        groups[r[col["group_id"]]].append(r)
    fixed = [col[n] for n in ("대표어", "뜻", "동의어 목록", "검수 우선순위")]
    for gid, rs in groups.items():
        if sorted(int(r[col["후보 순위"]]) for r in rs) != [1, 2, 3, 4, 5]:
            raise ValueError(f"group {gid}: ranks are not 1–5")
        if len({r[col["OIICS 코드"]] for r in rs}) != 5:
            raise ValueError(f"group {gid}: repeated OIICS code")
        if len({tuple(r[i] for i in fixed) for r in rs}) != 1:
            raise ValueError(f"group {gid}: term fields vary across rows")
    unknown = {r[col["OIICS 코드"]] for r in records} - oiics_codes
    if unknown:
        raise ValueError(f"OIICS codes not in the OIICS–KOSHA table: {sorted(unknown)[:10]}")
    count = {"rows": len(records), "groups": len(groups)}
    if count != EXPECTED:
        raise ValueError(f"counted {count}, expected {EXPECTED}")
    first = [rs[0] for rs in groups.values()]
    reps = Counter(r[col["대표어"]] for r in first)
    top1 = [r for r in records if r[col["후보 순위"]] == "1"]
    stats = {
        **count,
        "masked_groups_synonyms_masked": sorted(
            (r[col["group_id"]] for r in first if r[col["대표어"]] == MASK), key=int
        ),
        "mapping_method": dict(Counter(r[col["매핑 방식"]] for r in records)),
        "groups_by_review_priority": dict(
            Counter(r[col["검수 우선순위"]] for r in first).most_common()
        ),
        "groups_without_뜻": sum(1 for r in first if not r[col["뜻"]]),
        "groups_by_synonym_count": dict(
            sorted(Counter(len(r[col["동의어 목록"]].split(" | ")) for r in first).items())
        ),
        "대표어_in_several_groups": sorted(k for k, n in reps.items() if n > 1),
        "distinct_oiics_codes": len({r[col["OIICS 코드"]] for r in records}),
        "rank1_by_oiics_code_digits": dict(
            sorted(Counter(len(r[col["OIICS 코드"]]) for r in top1).items())
        ),
    }
    return header, records, stats


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    os.umask(0o022)
    if sha256(SOURCE) != SOURCE_SHA256:
        raise SystemExit("incoming workbook changed; review it and update SOURCE_SHA256")
    with open(OIICS_TABLE, encoding="utf-8-sig", newline="") as f:
        oiics_codes = {r["OIICS_코드"] for r in csv.DictReader(f)}
    header, records, stats = build(read_workbook(SOURCE)[SHEET], oiics_codes)
    for d in ("data", "reports"):
        (OUT / d).mkdir(parents=True, exist_ok=True)
    rel = "data/oiics_field_term_candidates.csv"
    with open(OUT / rel, "w", encoding="utf-8-sig", newline="") as f:
        csv.writer(f).writerows([header, *records])
    meta = {
        "id": "oiics-field-terms",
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
