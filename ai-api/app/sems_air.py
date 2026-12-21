"""SEMS 대기배출 탐색 (sems-air 2026-12-15.1) under the /demo gateway as a reverse proxy.

sems-air is a separate FastAPI process with its own venv and DuckDB store (osh-sems-air.service,
127.0.0.1:8767), run in the package's server mode: LocalReviewed (protected aggregates only),
SEMS_AIR_DEPLOY=1, one-time access codes issued on this server, 8-hour sessions. Its screen
already lives at /demo/sems-air/; its API, code login and images live at /api, /auth and /media,
so this proxy maps /demo/sems-air/{api,auth,media}/... back to those paths. The release's browser
bundle is patched to call the prefixed paths (ai-api/scripts/patch_sems_air.py).

The app keeps its own security: Host allow-list, a session check on every API call but health,
HttpOnly/Secure/SameSite=Strict cookie, and a start-time hash check of the data bundle. This
proxy adds nothing but the gateway's own gate in front.
"""

import os

import httpx
from fastapi import Request
from fastapi.responses import JSONResponse, StreamingResponse
from starlette.background import BackgroundTask

PREFIX = "/demo/sems-air"
UPSTREAM = os.environ.get("SEMS_AIR_UPSTREAM", "http://127.0.0.1:8767")
HOST = "127.0.0.1"  # in the app's built-in allow-list
METHODS = ["GET", "HEAD", "POST"]
# Paths the app serves at its own root; everything else is the screen under /demo/sems-air/.
ROOT_PATHS = ("api/", "media/")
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
TIMEOUT = httpx.Timeout(connect=5.0, read=60.0, write=30.0, pool=5.0)
UNAVAILABLE = {
    "error": "service_unavailable",
    "message": "SEMS 대기배출 탐색 서비스에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.",
}

client = httpx.AsyncClient(base_url=UPSTREAM, timeout=TIMEOUT)


def upstream_path(path: str) -> str:
    """/demo/sems-air/<path> → the app's own path."""
    if path == "auth" or path.startswith(ROOT_PATHS):
        return "/" + path
    return f"{PREFIX}/{path}"


async def proxy(path: str, request: Request):
    if ".." in path or "\\" in path:
        return JSONResponse({"error": "bad_path"}, status_code=400)
    headers = {k: v for k, v in request.headers.items() if k.lower() not in SKIP_REQUEST}
    headers["Host"] = HOST
    has_body = request.method == "POST"
    if has_body and "content-length" in request.headers:
        headers["Content-Length"] = request.headers["content-length"]
    upstream = client.build_request(
        request.method,
        upstream_path(path),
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
        (k.lower().encode("latin-1"), v.encode("latin-1"))
        for k, v in response.headers.multi_items()
        if k.lower() not in SKIP_RESPONSE
    ]
    return out


def register(app):
    @app.api_route(PREFIX, methods=["GET", "HEAD"])
    @app.api_route(PREFIX + "/", methods=["GET", "HEAD"])
    async def home(request: Request):
        return await proxy("", request)

    @app.api_route(PREFIX + "/{path:path}", methods=METHODS)
    async def forward(path: str, request: Request):
        return await proxy(path, request)
