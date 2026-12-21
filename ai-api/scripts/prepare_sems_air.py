"""Build the sems-air download package from the installed release, never changing the release.

    local_asset/sems-air/current/.venv/bin/python ai-api/scripts/prepare_sems_air.py

Run with the release's own venv (duckdb). Reads local_asset/sems-air/current and writes
opendata/sems-air/ (gitignored):

  data/            the data bundle as delivered (Parquet, catalog.json, validation.json, preview.csv)
  docs/            the package's documents (README, ACCESS, QUALITY, …)
  excel/<t>.csv    one UTF-8 BOM CSV per Parquet table for the single-file downloads
  dataset.json     the package's dataset.json plus a `downloads` list for the upload script
  reports/STATS.json  rows and columns per table

The data bundle is checked against validation.json first, so only the validated aggregates are
offered. CSV cells follow the app's own export rule (demo/api/app.py safe_cell): numbers stay
numbers, negatives included, and a text cell that starts like a formula gets a leading '.
The full zip built by upload_safetybread_storage.py skips excel/, so it holds the bundle as delivered.
"""

import csv
import hashlib
import json
import re
import shutil
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[2]
RELEASE = (ROOT / "local_asset/sems-air/current").resolve()
OUT = ROOT / "opendata/sems-air"
FORMULA = re.compile(r"^[=+\-@\t\r]")


def safe_cell(v):
    if v is None:
        return ""
    if isinstance(v, bool):
        return "예" if v else "아니오"
    if isinstance(v, float) and v.is_integer() and abs(v) < 1e15:
        return str(int(v))
    if isinstance(v, (int, float)):
        return repr(v) if isinstance(v, float) else str(v)
    s = str(v)
    return "'" + s if FORMULA.match(s) else s


def main():
    data = RELEASE / "data"
    val = json.loads((data / "validation.json").read_text(encoding="utf-8"))
    if val.get("status") != "passed" or val.get("data_kind") != "real":
        raise SystemExit("data bundle is not a passed real-aggregate validation")
    for rel, digest in val["file_sha256"].items():
        if hashlib.sha256((data / rel).read_bytes()).hexdigest() != digest:
            raise SystemExit(f"{rel} differs from validation.json")
    if OUT.is_symlink():
        OUT.unlink()
    for d in ("data", "docs", "excel"):
        shutil.rmtree(OUT / d, ignore_errors=True)
    (OUT / "reports").mkdir(parents=True, exist_ok=True)
    shutil.copytree(data, OUT / "data")
    shutil.copytree(RELEASE / "docs", OUT / "docs")
    (OUT / "excel").mkdir()
    con = duckdb.connect()
    stats, downloads = {}, []
    for p in sorted(data.glob("*.parquet")):
        cur = con.execute("SELECT * FROM read_parquet(?)", [p.as_posix()])
        cols = [c[0] for c in cur.description]
        rel = f"excel/{p.stem}.csv"
        n = 0
        with open(OUT / rel, "w", encoding="utf-8-sig", newline="") as f:
            w = csv.writer(f, lineterminator="\r\n")
            w.writerow(cols)
            while batch := cur.fetchmany(10000):
                w.writerows([safe_cell(v) for v in r] for r in batch)
                n += len(batch)
        stats[p.stem] = {"rows": n, "columns": len(cols)}
        downloads.append(rel)
    meta = json.loads((RELEASE / "dataset.json").read_text(encoding="utf-8"))
    meta["downloads"] = downloads
    (OUT / "dataset.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    (OUT / "reports/STATS.json").write_text(json.dumps(stats, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(stats, ensure_ascii=False))


if __name__ == "__main__":
    main()
