"""Unpack the OSH MASTER 네 직종 작업환경 노출자료 kit (docs/HIGHWAY-PPE-EXPOSURE-INTAKE-REVIEW.md).

    python scripts/prepare_exposure.py <kit.zip> [output folder, default opendata/]

Writes workplace-exposure-evidence/ (the data package, for the downloads) and
workplace-exposure-web/ (web/ as delivered plus a files.csv, which the kit does not list for its
web folder). Every member is checked against the kit's SHA256SUMS. Prints the files.csv digest to
pin in app/static_packages.py. Both output folders must not exist yet.
"""

import csv
import hashlib
import sys
import zipfile
from pathlib import Path, PurePosixPath

DATA = "opendata/workplace-exposure-evidence/"


def main(kit, output):
    targets = {
        DATA: output / "workplace-exposure-evidence",
        "web/": output / "workplace-exposure-web/web",
    }
    web = targets["web/"].parent
    for folder in (targets[DATA], web):
        if folder.exists():
            raise SystemExit(f"{folder} exists; move the previous release away first")
    listing = []
    with zipfile.ZipFile(kit) as z:
        names = [n for n in z.namelist() if not n.endswith("/")]
        top = names[0].split("/")[0] + "/"
        sums = {}
        for line in z.read(top + "SHA256SUMS").decode().splitlines():
            checksum, name = line.split(maxsplit=1)
            sums[name.lstrip("*").removeprefix("./")] = checksum
        for member in sorted(names):
            name = member.removeprefix(top)
            prefix = next((p for p in targets if name.startswith(p)), None)
            if prefix is None:
                continue
            if not member.startswith(top) or ".." in PurePosixPath(name).parts:
                raise SystemExit(f"unsafe path {member}")
            content = z.read(member)
            checksum = hashlib.sha256(content).hexdigest()
            if sums.get(name) != checksum:
                raise SystemExit(f"{name} does not match SHA256SUMS")
            path = targets[prefix] / name.removeprefix(prefix)
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
            if prefix == "web/":
                listing.append((name, len(content), checksum))
    with open(web / "files.csv", "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(["path", "bytes", "sha256"])
        writer.writerows(listing)
    print(len(listing), "web files; files.csv", end=" ")
    print(hashlib.sha256((web / "files.csv").read_bytes()).hexdigest())


if __name__ == "__main__":
    repo = Path(__file__).resolve().parents[2]
    main(Path(sys.argv[1]), Path(sys.argv[2]) if len(sys.argv) > 2 else repo / "opendata")
