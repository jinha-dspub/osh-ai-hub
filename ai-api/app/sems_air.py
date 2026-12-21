"""SEMS 대기배출 분석 서버 (sems-server 1.1.0) under the /demo gateway as a reverse proxy.

The release is a Node file server (server.mjs) with its own login, run as osh-sems-air.service on
127.0.0.1:8767 from local_asset/sems-air/current. It expects a domain root, so the gateway maps
/demo/sems-air/<path> to the app's /<path>: its screens live at /demo/index.html etc. and link to
../data/… and ../download/… relatively, which then resolve under /demo/sems-air/ too. The app's
absolute redirects (/demo/index.html, /login) are prefixed on the way back.

Since 2026-12-21 the server runs with SEMS_PUBLIC=1 (owner's decision), so nothing asks for a
login; ai-api/scripts/patch_sems_air.py adds that switch. The app's own file links (../data/…,
../download/…) are sent to the Hub's signed-URL downloads (/demo/sems-air-files/download/<id>,
uploaded by scripts/upload_safetybread_storage.py) so large files never pass through this proxy. The app checks Host against
SEMS_ORIGIN (http://127.0.0.1:8767), which this proxy sends.
"""

import os
import re

import httpx
from fastapi import Request
from fastapi.responses import JSONResponse, RedirectResponse, StreamingResponse
from starlette.background import BackgroundTask

PREFIX = "/demo/sems-air"
UPSTREAM = os.environ.get("SEMS_AIR_UPSTREAM", "http://127.0.0.1:8767")
HOST = httpx.URL(UPSTREAM).netloc.decode()  # must equal the app's SEMS_ORIGIN host
HOME = PREFIX + "/demo/index.html"
METHODS = ["GET", "HEAD", "POST"]
SKIP_REQUEST = {
    "host",
    "connection",
    "keep-alive",
    "transfer-encoding",
    "te",
    "upgrade",
    "proxy-authorization",
    "x-forwarded-for",
    "x-forwarded-proto",
    "x-forwarded-host",
    "x-osh-authenticated-user",
    "content-length",
    "origin",
}
SKIP_RESPONSE = {
    "connection",
    "keep-alive",
    "transfer-encoding",
    "content-length",
    "server",
    "date",
}
TIMEOUT = httpx.Timeout(connect=5.0, read=120.0, write=30.0, pool=5.0)
UNAVAILABLE = {
    "error": "service_unavailable",
    "message": "SEMS 대기배출 분석 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.",
}

FILES = "/demo/sems-air-files/download/"
DOWNLOADS = {
    "SEMS-data-1.1.0.zip": "user-zip",
    "data_dictionary.csv": "data-dictionary",
    "STATS.json": "stats",
}
TABLE = re.compile(r"(\d{2})_[^/]+\.csv")


def stored_file(path: str):
    """The Hub download id for the app's data/ and download/ files, or None."""
    folder, _, name = path.partition("/")
    if folder == "data" and (match := TABLE.fullmatch(name)):
        return "table-" + match.group(1)
    if folder == "download":
        return DOWNLOADS.get(name)
    return None


client = httpx.AsyncClient(base_url=UPSTREAM, timeout=TIMEOUT)


def location(value: str) -> str:
    """The app's absolute redirect targets, moved under the prefix."""
    if value.startswith("/") and not value.startswith("//"):
        return PREFIX + value
    return value


async def proxy(path: str, request: Request):
    if ".." in path or "\\" in path:
        return JSONResponse({"error": "bad_path"}, status_code=400)
    headers = {k: v for k, v in request.headers.items() if k.lower() not in SKIP_REQUEST}
    headers["Host"] = HOST
    has_body = request.method == "POST"
    if has_body:
        # The app's login/logout compare Origin with its own origin; the gateway gate already
        # checked the browser's.
        headers["Origin"] = UPSTREAM
        if "content-length" in request.headers:
            headers["Content-Length"] = request.headers["content-length"]
    upstream = client.build_request(
        request.method,
        "/" + path,
        params=request.query_params,
        headers=headers,
        content=request.stream() if has_body else None,
    )
    try:
        response = await client.send(upstream, stream=True)
    except httpx.HTTPError:
        return JSONResponse(UNAVAILABLE, status_code=503, headers={"Cache-Control": "no-store"})
    out = StreamingResponse(
        response.aiter_raw(),
        status_code=response.status_code,
        background=BackgroundTask(response.aclose),
    )
    out.raw_headers = [
        (
            k.lower().encode("latin-1"),
            (location(v) if k.lower() == "location" else v).encode("latin-1"),
        )
        for k, v in response.headers.multi_items()
        if k.lower() not in SKIP_RESPONSE
    ]
    return out


def register(app):
    @app.api_route(PREFIX, methods=["GET", "HEAD"])
    @app.api_route(PREFIX + "/", methods=["GET", "HEAD"])
    @app.api_route(PREFIX + "/demo", methods=["GET", "HEAD"])
    @app.api_route(PREFIX + "/demo/", methods=["GET", "HEAD"])
    async def home():
        # Relative links need the page's own folder in the address.
        return RedirectResponse(HOME, status_code=303, headers={"Cache-Control": "no-store"})

    @app.api_route(PREFIX + "/{path:path}", methods=METHODS)
    async def forward(path: str, request: Request):
        if request.method in ("GET", "HEAD") and (file_id := stored_file(path)):
            return RedirectResponse(
                FILES + file_id, status_code=302, headers={"Cache-Control": "no-store"}
            )
        return await proxy(path, request)
