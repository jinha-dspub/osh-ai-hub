"""Build the OIICS → KOSHA 기인물 mapping package from 임이로's workbooks.

    python scripts/prepare_oiics.py

Two editions, both by 임이로, read with the standard library only:
  - 20261209 (current): 기인물 표준체계_20261209_임이로.xlsx, its one sheet. Same 1,651 OIICS codes
    as 1.0; KOSHA codes revised for 339 of them; no 검수/매핑상태/비고 columns.
  - 1.0 (previous): 기인물 OIICS와 KOSHA 마이그레이션_v1.0.xlsx, sheet 20261129 only, without the
    `임이로 의견` column (internal working notes, mostly "?").
They are written to opendata/oiics-kosha-source/data/oiics_kosha_mapping.csv and
oiics_kosha_mapping_v1.0.csv with dataset.json and reports/STATS.json. The workbooks themselves are
not copied into the package: they hold the author's working sheets.

What changes from the sheets, and only this:
  - rows that repeat another row in every kept column are written once;
  - rows with no OIICS code are left out (1.0: six with only a 비고; 20261209: one with only KOSHA
    codes, listed in STATS.json);
  - codes the sheet stored as numbers get their fixed width back: KOSHA 중분류 2, 소분류 3,
    세분류(2018) 5 digits ("1101" → "01101"); OIICS codes and the KOSHA 대분류 are written as
    integers; text codes such as "z" are kept. A restored code that does not nest under the parent
    code on its row is kept as received and listed in STATS.json (kosha_code_not_under_parent);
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
INCOMING = ROOT / "opendata/_incoming"
OUT = ROOT / "opendata/oiics-kosha-source"
VERSION = "20261209"
EDITIONS = [
    {
        "version": "20261209",
        "source": INCOMING / "기인물 표준체계_20261209_임이로.xlsx",
        "sha256": "8df7d6e3dd620e11c63f5f4ac76b50380078257c9a49884ac80f17ab6c2c2cb3",
        "sheet": "기인물 표준체계_임이로 - 20261208파싱용",
        "expected_code_rows": 1892,
        "path": "data/oiics_kosha_mapping.csv",
    },
    {
        "version": "1.0",
        "source": INCOMING / "기인물 OIICS와 KOSHA 마이그레이션_v1.0.xlsx",
        "sha256": "6eb36a7bc7dce17a795861e0cabb9b35edad9e1337e00cd11020134453fef862",
        "sheet": "20261129",
        "expected_code_rows": 1878,
        "path": "data/oiics_kosha_mapping_v1.0.csv",
    },
]
DROP = {"임이로 의견"}
WIDTH = {
    "KOSHA_기인물_중분류_id": 2,
    "KOSHA_기인물_소분류_id": 3,
    "세분류(2018)": 5,
}
INTEGER = {"코드", "KOSHA_기인물_대분류_id"}
RENAME = {"코드": "OIICS_코드", "대분류": "OIICS_대분류"}
KOSHA = [
    "KOSHA_기인물_대분류_id",
    "KOSHA_기인물_중분류_id",
    "KOSHA_기인물_소분류_id",
    "세분류(2018)",
]


def number(value):
    """'1101.0' → '1101'; text such as 'z' is kept."""
    if re.fullmatch(r"-?\d+(\.0+)?", value):
        return str(int(float(value)))
    return value


def build(rows, expected_code_rows):
    header = rows[0]
    keep = [i for i, name in enumerate(header) if name and name not in DROP]
    out_header = [RENAME.get(header[i], header[i]) for i in keep]
    col = {name: i for i, name in enumerate(header)}
    records, no_code, mismatched = [], [], []
    for r in rows[1:]:
        r = list(r)
        for name in INTEGER:
            r[col[name]] = number(r[col[name]])
        for name, width in WIDTH.items():
            v = number(r[col[name]])
            r[col[name]] = v.zfill(width) if v.isdigit() else v
        if not r[col["코드"]]:
            no_code.append({header[i]: r[i] for i in keep if r[i]})
            continue
        if "검수" in col:
            r[col["검수"]] = {"1": "TRUE", "0": "FALSE"}.get(r[col["검수"]], r[col["검수"]])
        major, mid, minor, fine = (r[col[name]] for name in KOSHA)
        for child, parent in ((mid, major), (minor, mid), (fine, minor)):
            if child and parent and child.isdigit() and not child.startswith(parent):
                mismatched.append(f"{r[col['코드']]}: {child} 상위 {parent}")
        records.append([r[i] for i in keep])
    if len(records) != expected_code_rows:
        raise ValueError(f"counted {len(records)} code rows, expected {expected_code_rows}")
    # One OIICS code may have several KOSHA candidate rows (1:N); identical rows are written once.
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
        "rows_without_oiics_code_left_out": no_code if len(no_code) < 3 else len(no_code),
        "oiics_codes": len(codes),
        "oiics_codes_with_several_rows": sum(1 for n in codes.values() if n > 1),
        "by_level": dict(Counter(rec[h["분류수준"]] for rec in records)),
        "by_oiics_division": dict(Counter(rec[h["OIICS_대분류"]] for rec in records)),
        "with_kosha_major": sum(1 for rec in records if rec[h["KOSHA_기인물_대분류_id"]]),
        "with_kosha_5digit": sum(1 for rec in records if rec[h["세분류(2018)"]]),
        "deepest_kosha_level": dict(
            Counter(
                next((n for n in reversed(KOSHA) if rec[h[n]]), "없음") for rec in records
            ).most_common()
        ),
        "non_numeric_kosha_codes": sorted(
            {
                f"{rec[0]}: {rec[h[n]]}"
                for rec in records
                for n in KOSHA
                if rec[h[n]] and not rec[h[n]].isdigit()
            }
        ),
        # Kept as received and listed for the author: a KOSHA code whose prefix differs from the
        # parent code given on the same row.
        "kosha_code_not_under_parent": mismatched,
    }
    if "매핑상태" in h:
        stats["by_mapping_state"] = dict(
            Counter(rec[h["매핑상태"]] for rec in records).most_common()
        )
        stats["review_flag"] = dict(Counter(rec[h["검수"]] for rec in records))
    return out_header, records, stats


def kosha_sets(header, records):
    h = {name: i for i, name in enumerate(header)}
    out = {}
    for rec in records:
        out.setdefault(rec[0], set()).add(tuple(rec[h[n]] for n in KOSHA))
    return out


def compare(current, previous):
    """How the KOSHA codes for each OIICS code moved from the previous edition to the current."""
    cur, prev = kosha_sets(*current), kosha_sets(*previous)
    if set(cur) != set(prev):
        raise ValueError("editions differ in their OIICS codes; review before publishing")

    def shallower(new, old):
        return all(any(all(a == b or a == "" for a, b in zip(t, u)) for u in old) for t in new)

    changed = [c for c in cur if cur[c] != prev[c]]
    return {
        "oiics_codes": len(cur),
        "unchanged": len(cur) - len(changed),
        "made_shallower": sum(1 for c in changed if shallower(cur[c], prev[c])),
        "other_change": sorted((c for c in changed if not shallower(cur[c], prev[c])), key=int),
    }


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    os.umask(0o022)
    for d in ("data", "reports"):
        (OUT / d).mkdir(parents=True, exist_ok=True)
    built, stats, files = [], {}, []
    for ed in EDITIONS:
        if sha256(ed["source"]) != ed["sha256"]:
            raise SystemExit(f"{ed['source'].name} changed; review it and update its sha256")
        header, records, st = build(
            read_workbook(ed["source"], formulas=True)[ed["sheet"]], ed["expected_code_rows"]
        )
        with open(OUT / ed["path"], "w", encoding="utf-8-sig", newline="") as f:
            csv.writer(f).writerows([header, *records])
        built.append((header, records))
        stats[ed["version"]] = st
        files.append(
            {
                "path": ed["path"],
                "version": ed["version"],
                "bytes": (OUT / ed["path"]).stat().st_size,
                "sha256": sha256(OUT / ed["path"]),
            }
        )
    change = compare(built[0], built[1])
    change["other_change"] = len(change["other_change"])
    stats["change_from_1.0"] = change
    meta = {
        "id": "oiics-kosha-source",
        "version": VERSION,
        "creator": "임이로",
        "sources": [
            {
                "version": ed["version"],
                "file": ed["source"].name,
                "sheet": ed["sheet"],
                "sha256": ed["sha256"],
            }
            for ed in EDITIONS
        ],
        "downloads": [ed["path"] for ed in EDITIONS],
        "files": files,
    }
    (OUT / "dataset.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    (OUT / "reports/STATS.json").write_text(json.dumps(stats, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(stats, ensure_ascii=False, indent=2)[:6000])


if __name__ == "__main__":
    main()
