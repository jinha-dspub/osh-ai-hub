"""The /demo/sems-air proxy (sems-server 1.1.0): prefix mapping, Host, redirects, bodies, outages."""

import httpx
import pytest
from fastapi.testclient import TestClient

from app import sems_air
from app.demo_gateway import app

HEADERS = {"X-OSH-Authenticated-User": "DEMO-user", "Origin": "https://osh.ai.kr"}
PREFIX = sems_air.PREFIX


def reply(status, body=b"", headers=None, media="text/plain"):
    return httpx.Response(
        status, stream=httpx.ByteStream(body), headers=[("content-type", media), *(headers or [])]
    )


class Upstream:
    """Answers like server.mjs: screens under /demo/, files under /data/ and /download/."""

    def __init__(self):
        self.requests = []

    async def __call__(self, request: httpx.Request):
        self.requests.append(request)
        path = request.url.path
        if path == "/demo/index.html":
            return reply(200, b"<!doctype html><title>DEMO</title>", media="text/html")
        if path == "/data/DEMO.csv":
            return reply(200, b"\xef\xbb\xbfDEMO\r\n", [("content-disposition", "attachment")])
        if path == "/login" and request.method == "POST":
            return reply(
                303, headers=[("location", "/demo/index.html"), ("set-cookie", "sems=DEMO; Path=/")]
            )
        if path == "/logout":
            return reply(303, headers=[("location", "/login")])
        return reply(404, b"DEMO missing")


@pytest.fixture
def upstream(monkeypatch):
    fake = Upstream()
    monkeypatch.setattr(
        sems_air,
        "client",
        httpx.AsyncClient(transport=httpx.MockTransport(fake), base_url="http://sems.test"),
    )
    return fake


@pytest.fixture
def client():
    return TestClient(app, client=("192.168.0.3", 1234), base_url="https://osh.ai.kr")


@pytest.mark.parametrize("path", ["", "/", "/demo", "/demo/"])
def test_bare_paths_go_to_the_screen_so_relative_links_resolve(client, upstream, path):
    r = client.get(PREFIX + path, headers=HEADERS, follow_redirects=False)
    assert r.status_code == 303 and r.headers["location"] == sems_air.HOME
    assert upstream.requests == []


def test_prefix_is_stripped_and_host_is_the_apps(client, upstream):
    assert client.get(sems_air.HOME, headers=HEADERS).status_code == 200
    r = client.get(PREFIX + "/data/DEMO.csv", headers=HEADERS)
    assert r.status_code == 200 and r.content.startswith(b"\xef\xbb\xbf")
    assert [q.url.path for q in upstream.requests] == ["/demo/index.html", "/data/DEMO.csv"]
    assert {q.headers["host"] for q in upstream.requests} == {sems_air.HOST}
    assert all("x-osh-authenticated-user" not in q.headers for q in upstream.requests)


def test_redirects_stay_under_the_prefix_and_post_origin_is_the_apps(client, upstream):
    r = client.post(
        PREFIX + "/login", data={"username": "DEMO"}, headers=HEADERS, follow_redirects=False
    )
    assert r.headers["location"] == PREFIX + "/demo/index.html"
    assert "sems=DEMO" in r.headers["set-cookie"]
    assert upstream.requests[-1].headers["origin"] == sems_air.UPSTREAM
    out = client.post(PREFIX + "/logout", headers=HEADERS, follow_redirects=False)
    assert out.headers["location"] == PREFIX + "/login"


def test_location_rewrite_leaves_other_targets():
    assert sems_air.location("/login") == PREFIX + "/login"
    assert sems_air.location("//evil.test/x") == "//evil.test/x"
    assert sems_air.location("https://osh.ai.kr/x") == "https://osh.ai.kr/x"


def test_direct_access_is_refused_by_the_gateway(upstream):
    with TestClient(app, client=("192.168.0.55", 1234)) as c:
        assert c.get(sems_air.HOME, headers=HEADERS).status_code == 403
    assert upstream.requests == []


def test_outage_is_a_plain_503(monkeypatch, client):
    async def down(request):
        raise httpx.ConnectError("DEMO down")

    monkeypatch.setattr(
        sems_air,
        "client",
        httpx.AsyncClient(transport=httpx.MockTransport(down), base_url="http://x"),
    )
    r = client.get(sems_air.HOME, headers=HEADERS)
    assert r.status_code == 503 and r.json()["error"] == "service_unavailable"


def test_hub_file_downloads_have_their_own_route(client, upstream, monkeypatch, tmp_path):
    from app import safetybread_apps as sb

    monkeypatch.setattr(sb, "manifest_path", lambda slug: tmp_path / "missing.json")
    r = client.get("/demo/sems-air-files/download/table-01", headers=HEADERS)
    assert r.status_code == 503
    assert upstream.requests == []


@pytest.mark.parametrize(
    ("path", "file_id"),
    [
        ("/data/01_%EC%82%AC%EC%97%85%EC%9E%A5.csv", "table-01"),
        ("/download/SEMS-data-1.1.0.zip", "user-zip"),
        ("/download/STATS.json", "stats"),
    ],
)
def test_app_file_links_go_to_storage_not_through_the_proxy(client, upstream, path, file_id):
    r = client.get(PREFIX + path, headers=HEADERS, follow_redirects=False)
    assert r.status_code == 302 and r.headers["location"] == sems_air.FILES + file_id
    assert upstream.requests == []


def test_unknown_files_still_reach_the_app():
    assert sems_air.stored_file("data/notes.txt") is None
    assert sems_air.stored_file("download/other.zip") is None
    assert sems_air.stored_file("demo/index.html") is None
