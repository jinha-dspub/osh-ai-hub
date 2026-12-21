"""The /demo/sems-air proxy: path mapping, Host, cookies, request bodies and outages."""

import json

import httpx
import pytest
from fastapi.testclient import TestClient

from app import sems_air
from app.demo_gateway import app

HEADERS = {"X-OSH-Authenticated-User": "DEMO-user", "Origin": "https://osh.ai.kr"}
PREFIX = sems_air.PREFIX


def reply(status, body, headers=None, media="application/json"):
    data = json.dumps(body).encode() if media == "application/json" else body
    return httpx.Response(
        status, stream=httpx.ByteStream(data), headers=[("content-type", media), *(headers or [])]
    )


class Upstream:
    """Answers like the sems-air app: screen under the prefix, API/auth/media at the root."""

    def __init__(self):
        self.requests = []

    async def __call__(self, request: httpx.Request):
        self.requests.append(request)
        path = request.url.path
        if path == "/auth":
            return reply(
                303,
                b"",
                [
                    ("location", PREFIX + "/"),
                    (
                        "set-cookie",
                        "sems_air_session=DEMO; HttpOnly; Secure; SameSite=Strict; Path=/",
                    ),
                ],
                media="text/plain",
            )
        if path == "/api/query":
            if "sems_air_session=DEMO" not in request.headers.get("cookie", ""):
                return reply(401, {"error": "auth_required"})
            return reply(200, {"echo": json.loads(await request.aread())})
        if path.startswith("/media/"):
            return reply(200, b"<svg/>", media="image/svg+xml")
        if path.startswith(PREFIX + "/"):
            return reply(200, b"<!doctype html><title>DEMO</title>", media="text/html")
        return reply(404, {"error": "not_found"})


@pytest.fixture
def upstream(monkeypatch):
    fake = Upstream()
    monkeypatch.setattr(
        sems_air,
        "client",
        httpx.AsyncClient(transport=httpx.MockTransport(fake), base_url="http://sems-air.test"),
    )
    return fake


@pytest.mark.parametrize(
    ("path", "expected"),
    [
        ("", PREFIX + "/"),
        ("assets/index.js", PREFIX + "/assets/index.js"),
        ("auth", "/auth"),
        ("api/catalog", "/api/catalog"),
        ("media/stack_types/schematic/ST-CE.svg", "/media/stack_types/schematic/ST-CE.svg"),
        ("authx", PREFIX + "/authx"),
        ("apix", PREFIX + "/apix"),
    ],
)
def test_upstream_path(path, expected):
    assert sems_air.upstream_path(path) == expected


def test_screen_auth_api_and_media(upstream):
    with TestClient(app, client=("192.168.0.3", 1234), base_url="https://osh.ai.kr") as c:
        assert c.get(PREFIX, headers=HEADERS).status_code == 200
        denied = c.post(PREFIX + "/api/query", json={"view": "DEMO"}, headers=HEADERS)
        assert denied.status_code == 401
        login = c.get(PREFIX + "/auth?code=DEMO", headers=HEADERS, follow_redirects=False)
        assert login.status_code == 303 and login.headers["location"] == PREFIX + "/"
        assert "sems_air_session=DEMO" in login.headers["set-cookie"]
        ok = c.post(PREFIX + "/api/query", json={"view": "DEMO"}, headers=HEADERS)
        assert ok.status_code == 200 and ok.json() == {"echo": {"view": "DEMO"}}
        assert c.get(PREFIX + "/media/stack_types/x.svg", headers=HEADERS).status_code == 200
    sent = upstream.requests
    assert {r.headers["host"] for r in sent} == {sems_air.HOST}
    assert sent[0].url.path == PREFIX + "/"
    assert all("x-osh-authenticated-user" not in r.headers for r in sent)
    assert sent[1].url.path == "/api/query" and sent[2].url.path == "/auth"
    assert sent[2].url.query == b"code=DEMO"


def test_traversal_is_refused(upstream):
    with TestClient(app, client=("192.168.0.3", 1234)) as c:
        r = c.get(PREFIX + "/media/..%5C..%5Csecret", headers=HEADERS)
    assert r.status_code in (400, 404)
    assert not any("secret" in str(q.url) for q in upstream.requests)


def test_outage_is_a_plain_503(monkeypatch):
    async def down(request):
        raise httpx.ConnectError("DEMO down")

    monkeypatch.setattr(
        sems_air,
        "client",
        httpx.AsyncClient(transport=httpx.MockTransport(down), base_url="http://x"),
    )
    with TestClient(app, client=("192.168.0.3", 1234)) as c:
        r = c.post(PREFIX + "/api/query", json={}, headers=HEADERS)
    assert r.status_code == 503 and r.json()["error"] == "service_unavailable"


def test_direct_access_is_refused_by_the_gateway(upstream):
    with TestClient(app, client=("192.168.0.55", 1234)) as c:
        assert c.get(PREFIX + "/", headers=HEADERS).status_code == 403
    assert upstream.requests == []


def test_download_routes_are_the_gateways_not_the_apps(upstream, monkeypatch, tmp_path):
    from app import safetybread_apps as sb

    monkeypatch.setattr(sb, "manifest_path", lambda slug: tmp_path / "missing.json")
    with TestClient(app, client=("192.168.0.3", 1234)) as c:
        assert c.get(PREFIX + "/download/idx-01-emission-panel", headers=HEADERS).status_code == 503
        assert c.get(PREFIX + "/api/downloads", headers=HEADERS).status_code == 503
    assert upstream.requests == []
