"""Upload the three 2026-10-06 safetybread datasets to their own private buckets.

    python scripts/upload_safetybread_storage.py osh-precedents
    python scripts/upload_safetybread_storage.py osh-synonym-vocab
    python scripts/upload_safetybread_storage.py kosha-guide-graphrag
    python scripts/upload_safetybread_storage.py ksic-crosswalk
    python scripts/upload_safetybread_storage.py oiics-kosha-source
    python scripts/upload_safetybread_storage.py oiics-field-terms
    python scripts/upload_safetybread_storage.py moel-work-code-action-decomposition
    python scripts/upload_safetybread_storage.py ncs-competency-unit-task-extraction
    python scripts/upload_safetybread_storage.py kcomwel-occupational-disease-decision-task-extraction
    python scripts/upload_safetybread_storage.py ksco8-explanatory-task-extraction
    python scripts/upload_safetybread_storage.py sems-air-files

For each dataset: the author's release zip and the index files named in dataset.json
`downloads` are uploaded byte-for-byte from the serving release (NAS serving/current; for KOSHA
the handoff package, whose data the serving subset came from), plus one "full" zip of the whole
release folder built here (every file, so the whole handoff can be reproduced). Objects are
keyed by content hash, each upload is re-downloaded and hash-checked by the TUS helper, and the
manifest local_asset/<slug>-storage-manifest.json is written only when all files verified.
"""

import json
import os
import sys
import urllib.request
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from upload_sanje_storage import digest, upload

from app import safetybread_apps as sb
from app import storage

FILE_SIZE_LIMIT = 1024 * 1024 * 1024
# excel/ holds BOM-prefixed copies of a package's CSVs for the single-file downloads (Excel reads
# BOM-less UTF-8 as the local code page); the full zip keeps the package as delivered.
SKIP_DIRS = {"__pycache__", "var", ".venv", "excel"}
# Where the bytes come from: the serving release (판례 v2 has the owner's name removal), or
# the handoff package for KOSHA (the serving folder is the screen's subset).
SOURCES = {
    "osh-precedents": sb.root("osh-precedents"),
    "osh-synonym-vocab": sb.root("osh-synonym-vocab"),
    "kosha-guide-graphrag": sb.NAS / "safetybread/processed/kosha-guide-graphrag-current",
    # Local package built by scripts/prepare_ksic.py (gitignored under opendata/).
    "ksic-crosswalk": sb.REPO / "opendata/ksic-crosswalk",
    "oiics-kosha-source": sb.REPO / "opendata/oiics-kosha-source",
    "oiics-field-terms": sb.REPO / "opendata/oiics-field-terms",
    "moel-work-code-action-decomposition": sb.REPO / "opendata/moel-work-code-action-decomposition",
    "ncs-competency-unit-task-extraction": sb.REPO / "opendata/ncs-competency-unit-task-extraction",
    "kcomwel-occupational-disease-decision-task-extraction": sb.REPO
    / "opendata/kcomwel-occupational-disease-decision-task-extraction",
    "ksco8-explanatory-task-extraction": sb.REPO / "opendata/ksco8-explanatory-task-extraction",
    "osh-hazard-classification": sb.REPO / "opendata/osh-hazard-classification",
    "osh-work-duties": sb.REPO / "opendata/osh-work-duties",
    # SEMS 1.1.0, built by scripts/prepare_sems_air.py; served under its own route because the
    # app itself owns /demo/sems-air/download/.
    "sems-air-files": sb.REPO / "opendata/sems-air",
}


def set_size_limit(cfg):
    request = urllib.request.Request(
        cfg["url"] + "/storage/v1/bucket/" + cfg["bucket"],
        data=json.dumps({"public": False, "file_size_limit": FILE_SIZE_LIMIT}).encode(),
        method="PUT",
        headers={
            "apikey": cfg["secret_key"],
            "Authorization": "Bearer " + cfg["secret_key"],
            "Content-Type": "application/json",
        },
    )
    with urllib.request.build_opener(storage.NoRedirect).open(request, timeout=15) as response:
        response.read()


def full_zip(slug, source, output):
    """One zip of the whole release folder, members under <slug>/, bytes unchanged."""
    path = output / f"{slug}-{sb.PACKAGES[slug]['version']}-full.zip"
    if path.exists():
        return path
    tmp = path.with_suffix(".part")
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for dirpath, dirnames, filenames in os.walk(source):
            dirnames[:] = sorted(d for d in dirnames if d not in SKIP_DIRS)
            for name in sorted(filenames):
                file = Path(dirpath) / name
                if not file.is_symlink():
                    z.write(file, f"{slug}/{file.relative_to(source).as_posix()}")
    tmp.replace(path)
    return path


def selected(slug, source, output):
    """(id, path, published name) in the order shown on the intro page."""
    meta = json.loads((source / "dataset.json").read_text(encoding="utf-8"))
    files = [("full-zip", full_zip(slug, source, output), None)]
    for item in meta.get("downloads", []):
        # A plain path, or {"path", "id"} when the file name is not a valid ASCII id (Korean names).
        rel, given = (item["path"], item["id"]) if isinstance(item, dict) else (item, None)
        path = source / rel
        if not path.is_file():
            raise FileNotFoundError(rel)
        if given is not None and not sb.FILE_ID.match(given):
            raise ValueError(f"bad download id {given!r}")
        kind = given or (
            "release-zip" if rel.startswith("release/") else "idx-" + path.stem.replace("_", "-")
        )
        files.append((kind, path, None))
    return [(i, p, n or p.name) for i, p, n in files]


def main(slug):
    os.umask(0o077)
    if slug not in sb.PACKAGES:
        raise SystemExit(f"unknown dataset: {slug}")
    cfg = sb.storage_settings(slug)
    if not any(b["id"] == cfg["bucket"] for b in storage.storage_request(cfg, "bucket")):
        storage.storage_request(
            cfg,
            "bucket",
            {
                "id": cfg["bucket"],
                "name": cfg["bucket"],
                "public": False,
                "file_size_limit": FILE_SIZE_LIMIT,
            },
        )
    set_size_limit(cfg)
    storage.private_bucket(cfg)
    source = SOURCES[slug].resolve()
    output = sb.REPO / "local_asset" / f"{slug}-upload"
    output.mkdir(exist_ok=True)
    files = []
    for identifier, path, name in selected(slug, source, output):
        checksum = digest(path)
        # Storage keys must be ASCII; a Korean file name keeps its name only as the download name.
        stored = name if name.isascii() else identifier + path.suffix
        key = f"{cfg['prefix']}/{checksum[:16]}/{stored}"
        upload(cfg, path, key, output)
        files.append(
            {
                "id": identifier,
                "name": name,
                "object": key,
                "bytes": path.stat().st_size,
                "sha256": checksum,
            }
        )
    value = {
        "version": sb.PACKAGES[slug]["version"],
        "source": str(source),
        "verified": True,
        "bucket": cfg["bucket"],
        "project": cfg["url"],
        "files": files,
    }
    pending = sb.manifest_path(slug).with_suffix(".pending")
    pending.write_text(json.dumps(value, ensure_ascii=False, indent=2))
    pending.replace(sb.manifest_path(slug))
    print(f"{slug}: {len(files)} private files verified")


if __name__ == "__main__":
    try:
        main(sys.argv[1] if len(sys.argv) > 1 else "")
    except KeyboardInterrupt:
        raise SystemExit(130) from None
