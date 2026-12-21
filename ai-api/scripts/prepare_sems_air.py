"""Build the SEMS 1.1.0 download package from the installed release, never changing the release.

    python ai-api/scripts/prepare_sems_air.py

Reads local_asset/sems-air/current (sems-server 1.1.0, checked against its assets.json first) and
rewrites opendata/sems-air/ (gitignored) with:

  data/              the 14 CSVs as delivered (UTF-8 BOM, Korean file names)
  download/          the package's user zip, data_dictionary.csv and STATS.json as delivered
  README.md, ACCESS.md  the package's documents
  dataset.json       file list with ASCII download ids for upload_safetybread_storage.py

Standard library only. Files are copied byte for byte: the CSVs' only formula-like cells are a lone
"-" (Excel keeps it as text) and three "- 대응 없음" in data_dictionary.csv, left as delivered.
"""

import hashlib
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RELEASE = (ROOT / "local_asset/sems-air/current").resolve()
OUT = ROOT / "opendata/sems-air"
VERSION = "1.1.0"
USER_ZIP = f"SEMS-data-{VERSION}.zip"


def sha256(path: Path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    manifest = json.loads((RELEASE / "assets.json").read_text(encoding="utf-8"))
    checked = 0
    for entry in manifest:
        if entry["path"].startswith(("data/", "download/")):
            path = RELEASE / "content" / entry["path"]
            if path.stat().st_size != entry["size"] or sha256(path) != entry["sha256"]:
                raise SystemExit(f"{entry['path']} differs from assets.json")
            checked += 1
    if OUT.is_symlink():
        OUT.unlink()
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    shutil.copytree(RELEASE / "content/data", OUT / "data")
    shutil.copytree(RELEASE / "content/download", OUT / "download")
    for name in ("README.md", "ACCESS.md"):
        shutil.copyfile(RELEASE / name, OUT / name)
    downloads = []
    for path in sorted((OUT / "data").glob("*.csv")):
        number = path.stem.split("_", 1)[0]
        downloads.append({"path": f"data/{path.name}", "id": f"table-{number}"})
    downloads += [
        {"path": f"download/{USER_ZIP}", "id": "user-zip"},
        {"path": "download/data_dictionary.csv", "id": "data-dictionary"},
        {"path": "download/STATS.json", "id": "stats"},
    ]
    meta = {
        "id": "sems-air",
        "version": VERSION,
        "source": "sems-server-1.1.0.zip (2026-12-21)",
        "downloads": downloads,
        "files": [
            {
                "path": d["path"],
                "bytes": (OUT / d["path"]).stat().st_size,
                "sha256": sha256(OUT / d["path"]),
            }
            for d in downloads
        ],
    }
    (OUT / "dataset.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    print(f"{checked} files checked, {len(downloads)} downloads")


if __name__ == "__main__":
    main()
