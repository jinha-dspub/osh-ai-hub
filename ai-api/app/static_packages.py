"""Finished static DEMO screens of delivered packages, served from opendata/<package>/ as is.

Three handoffs ship a complete static app next to their data:

- highway-crash-weather-traffic: satellite map and risk calculator (demo/web/)
- osh-material-ppe-images: 기인물·보호구 image browser (demo/)
- workplace-exposure-web: weather, curve and exposure tables with the four-hall simulation (web/ of
  the OSH MASTER kit, listed by scripts/prepare_exposure.py)

Only files listed in the package's files.csv under that one folder and with a web file type are
served, each checked against its listed SHA-256; files.csv itself is pinned here. Raw data, tables
and scripts of the same package are never reachable. A new release needs a new digest.
"""

import csv
import gzip
import hashlib
import io
import os
import unicodedata
from functools import lru_cache
from pathlib import Path

from fastapi import HTTPException, Request, Response
from fastapi.responses import RedirectResponse

REPO = Path(__file__).resolve().parents[2]
OPENDATA = Path(os.environ.get("OPENDATA_ROOT", REPO / "opendata"))
TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json",
    ".csv": "text/csv; charset=utf-8",
    ".svg": "image/svg+xml",
    ".txt": "text/plain; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".woff2": "font/woff2",
    # The map unpacks its hourly weather files itself; no Content-Encoding.
    ".gz": "application/octet-stream",
}
COMPRESSIBLE = {".html", ".js", ".css", ".json", ".csv", ".svg", ".txt"}
SELF = {
    "default-src": "'self'",
    "script-src": "'self'",
    "style-src": "'self' 'unsafe-inline'",
    "font-src": "'self'",
    "img-src": "'self' data: blob:",
    "connect-src": "'self'",
    "frame-ancestors": "'none'",
    "base-uri": "'self'",
}
MAPLIBRE = "https://unpkg.com/maplibre-gl@5.24.2/"
TILES = (
    "https://s3.amazonaws.com/elevation-tiles-prod/ https://api.vworld.kr "
    "https://demotiles.maplibre.org"
)
PACKAGES = {
    "highway-crash-weather-traffic": {
        "folder": "demo/web/",
        "files_sha256": "484fab71b08fd192c1c13c9c58729945bc449f4317c9da95f3a21d3b13a512af",
        # One self-contained page: inline code, MapLibre from unpkg, terrain and imagery tiles.
        "csp": {
            **SELF,
            "script-src": f"'self' 'unsafe-inline' {MAPLIBRE}",
            "style-src": f"'self' 'unsafe-inline' {MAPLIBRE} https://fonts.googleapis.com",
            "font-src": "'self' https://fonts.gstatic.com",
            "img-src": f"'self' data: blob: {TILES}",
            "connect-src": f"'self' data: {TILES}",
            "worker-src": "blob:",
        },
    },
    "osh-material-ppe-images": {
        "folder": "demo/",
        "files_sha256": "bba6810c740cf019a32c5bb37cbd3397f4bf186f361ca0e3e9eae242d4f966ba",
        "csp": SELF,
    },
    "workplace-exposure-web": {
        "folder": "web/",
        # Addresses of the 1.10 screens, still linked from elsewhere.
        "moved": {
            "curves.html": "index.html#curves",
            "anylogic.html": "simulation/anylogic.html",
        },
        "files_sha256": "6d05a3f4a2449f309ad901ff339809bd274d985497d24a98ee0000999457f5da",
        "csp": SELF,
    },
}
# The model ZIPs are not served (redistribution unconfirmed), so their buttons are hidden.
ANYLOGIC = (
    (" download>", " hidden>"),
    (
        '<details id="modelHelp">',
        '<p>모델 다운로드는 별도 권한이 필요합니다.</p><details id="modelHelp" hidden>',
    ),
)


def prefix(slug: str):
    return f"/demo/{slug}"


@lru_cache(maxsize=8)
def listing(slug: str):
    """{path under the served folder: (real path, sha256)} from the pinned files.csv."""
    spec = PACKAGES[slug]
    content = (OPENDATA / slug / "files.csv").read_bytes()
    if hashlib.sha256(content).hexdigest() != spec["files_sha256"]:
        raise ValueError(f"{slug}: files.csv does not match the pinned release")
    root = (OPENDATA / slug / spec["folder"]).resolve()
    files = {}
    for row in csv.DictReader(io.StringIO(content.decode("utf-8-sig"), newline="")):
        path = unicodedata.normalize("NFC", row["path"])
        if not path.startswith(spec["folder"]):
            continue
        if Path(path).suffix.lower() not in TYPES and Path(path).name != "LICENSE":
            continue
        name = path[len(spec["folder"]) :]
        file = root / name
        if not file.resolve().is_relative_to(root):
            raise ValueError(f"{slug}: unsafe path {path}")
        files[name] = (file, row["sha256"])
    return files


def read(slug: str, name: str):
    try:
        found = listing(slug).get(unicodedata.normalize("NFC", name))
        if found is None:
            raise HTTPException(404, "없는 파일입니다.")
        content = found[0].read_bytes()
        if hashlib.sha256(content).hexdigest() != found[1]:
            raise ValueError(f"{slug}/{name} does not match files.csv")
    except (OSError, ValueError, KeyError):
        raise HTTPException(
            503, "DEMO 파일을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."
        ) from None
    if slug == "workplace-exposure-web" and name == "simulation/anylogic.html":
        text = content.decode()
        for old, new in ANYLOGIC:
            text = text.replace(old, new)
        content = text.encode()
    return content


@lru_cache(maxsize=32)
def compressed(slug: str, name: str):
    return gzip.compress(read(slug, name), 6, mtime=0)


def vworld_key():
    """Optional VWorld imagery key, restricted to our domain at vworld.kr; browsers see it."""
    key = os.environ.get("VWORLD_KEY", "").strip()
    return key if key.replace("-", "").isalnum() else ""


def serve(slug: str, name: str, request: Request):
    csp = "; ".join(f"{k} {v}" for k, v in PACKAGES[slug]["csp"].items())
    headers = {"Content-Security-Policy": csp, "Vary": "Accept-Encoding"}
    suffix = Path(name).suffix.lower()
    if slug == "highway-crash-weather-traffic" and name == "vworld_key.js":
        content = f'window.VWORLD_KEY="{vworld_key()}";'.encode()
    elif suffix in COMPRESSIBLE and "gzip" in request.headers.get("accept-encoding", ""):
        content = compressed(slug, name)
        headers["Content-Encoding"] = "gzip"
    else:
        content = read(slug, name)
    headers["Content-Length"] = str(len(content))
    body = b"" if request.method == "HEAD" else content
    return Response(
        body, media_type=TYPES.get(suffix, "text/plain; charset=utf-8"), headers=headers
    )


def register(app):
    def add(slug):
        # osh.ai.kr drops the trailing slash, so relative links need the page's own address.
        @app.api_route(prefix(slug), methods=["GET", "HEAD"])
        @app.api_route(prefix(slug) + "/", methods=["GET", "HEAD"])
        def home():
            return RedirectResponse(prefix(slug) + "/index.html", status_code=303)

        @app.api_route(prefix(slug) + "/{name:path}", methods=["GET", "HEAD"])
        def file(name: str, request: Request):
            moved = PACKAGES[slug].get("moved", {}).get(name)
            if moved:
                return RedirectResponse(f"{prefix(slug)}/{moved}", status_code=307)
            return serve(slug, name, request)

    for slug in PACKAGES:
        add(slug)
