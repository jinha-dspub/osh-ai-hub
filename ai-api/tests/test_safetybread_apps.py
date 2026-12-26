import hashlib
import json
import sys
import textwrap

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app import safetybread_apps as sb
from app.demo_gateway import app

HEADERS = {"X-OSH-Authenticated-User": "DEMO-user"}
SLUG = "osh-synonym-vocab"
PREFIX = sb.prefix(SLUG)
# A DEMO stand-in for the packaged app: same shape (lifespan-loaded engine, root_path links,
# /files route), no real data.
APP_PY = textwrap.dedent(
    """
    import os
    from contextlib import asynccontextmanager
    from fastapi import FastAPI, Request
    from fastapi.responses import HTMLResponse, PlainTextResponse

    engine = None

    @asynccontextmanager
    async def lifespan(_):
        global engine
        engine = {"semantic": os.environ.get("OSHV_SEMANTIC"), "forwarded": os.environ.get("OSHV_TRUST_FORWARDED")}
        yield

    app = FastAPI(lifespan=lifespan)

    @app.get("/", response_class=HTMLResponse)
    def home(request: Request):
        base = request.scope.get("root_path", "")
        return f'<a href="{base}/about">DEMO</a> {engine}'

    @app.get("/files/{file_id}")
    def files(file_id: str):
        return PlainTextResponse("MUST NOT BE SERVED " + file_id)
    """
)


def write_release(root):
    (root / "demo/oshv").mkdir(parents=True)
    (root / "demo/oshv/__init__.py").write_text("")
    (root / "demo/oshv/app.py").write_text(APP_PY)
    (root / "data").mkdir()
    (root / "data/cases.csv").write_text("case_number\nDEMO-1\n")
    (root / "RELEASE.md").write_text("DEMO release notes, not pinned")
    lines = []
    for p in sorted(root.rglob("*")):
        rel = p.relative_to(root).as_posix()
        if p.is_file() and rel != "RELEASE.md":
            lines.append(f"{rel}\t{hashlib.sha256(p.read_bytes()).hexdigest()}")
    return hashlib.sha256("\n".join(sorted(lines)).encode()).hexdigest()


@pytest.fixture
def release(tmp_path, monkeypatch):
    monkeypatch.setattr(sb, "NAS", tmp_path)
    root = tmp_path / SLUG / "serving/current"
    digest = write_release(root)
    monkeypatch.setitem(sb.PACKAGES[SLUG], "digest", digest)
    monkeypatch.setenv("OSHV_SEMANTIC", "off")
    monkeypatch.delenv("OSHV_TRUST_FORWARDED", raising=False)
    sb.verify.cache_clear()
    sys.modules.pop("oshv.app", None)
    sys.modules.pop("oshv", None)
    # A fresh wrapper for each test: the gateway's mount keeps its own instance.
    for route in app.router.routes:
        if getattr(route, "name", "") == f"{SLUG}-app":
            route.app = sb.Packaged(SLUG)
    yield root
    sb.verify.cache_clear()
    sys.modules.pop("oshv.app", None)
    sys.modules.pop("oshv", None)


def client():
    return TestClient(app, client=("192.168.0.3", 1234))


def test_mounted_app_starts_once_with_semantic_off(release):
    c = client()
    got = c.get(PREFIX + "/", headers=HEADERS)
    assert got.status_code == 200
    assert f'href="{PREFIX}/about"' in got.text  # links built from the mount's root_path
    assert "'semantic': 'off'" in got.text and "'forwarded': '1'" in got.text
    assert "unsafe-inline" in got.headers["content-security-policy"]
    assert "script-src 'self'" in got.headers["content-security-policy"]


def test_bare_mount_path_is_served_without_redirect(release):
    got = client().get(PREFIX, headers=HEADERS, follow_redirects=False)
    assert got.status_code == 200 and "DEMO" in got.text


def test_packaged_file_links_go_to_the_download_route(release, monkeypatch):
    got = client().get(PREFIX + "/files/release-zip", headers=HEADERS, follow_redirects=False)
    assert got.status_code == 302
    assert got.headers["location"] == PREFIX + "/download/release-zip"
    assert "MUST NOT" not in got.text


def test_changed_release_is_not_served(release):
    (release / "data/cases.csv").write_text("case_number\nDEMO-2\n")
    got = client().get(PREFIX + "/", headers=HEADERS)
    assert got.status_code == 503


def test_gateway_only(release, monkeypatch):
    monkeypatch.delenv("COPD_ALLOW_LOCAL_PREVIEW", raising=False)
    assert client().get(PREFIX + "/").status_code == 403


def test_download_redirects_to_signed_url(tmp_path, monkeypatch):
    monkeypatch.delitem(sb.PACKAGES[SLUG], "closed")
    manifest = {
        "version": "1.0.0",
        "verified": True,
        "bucket": "osh-synonym-vocab-research",
        "project": "https://demo.supabase.co",
        "files": [
            {
                "id": "release-zip",
                "name": "osh-synonym-vocab-1.0.0.zip",
                "object": "osh-synonym-vocab/1.0.0/abcd/osh-synonym-vocab-1.0.0.zip",
                "bytes": 3,
                "sha256": "0" * 64,
            }
        ],
    }
    (tmp_path / "osh-synonym-vocab-storage-manifest.json").write_text(json.dumps(manifest))
    monkeypatch.setattr(sb, "REPO", tmp_path.parent)
    monkeypatch.setattr(
        sb, "manifest_path", lambda slug: tmp_path / f"{slug}-storage-manifest.json"
    )
    monkeypatch.setattr(
        sb.storage,
        "config",
        lambda: {
            "url": "https://demo.supabase.co",
            "secret_key": "sb_secret_DEMO",
            "bucket": "copd-research",
            "prefix": "copd/demo",
        },
    )
    monkeypatch.setattr(sb.storage, "private_bucket", lambda cfg: None)
    calls = []

    def sign(cfg, route, payload):
        calls.append((cfg["bucket"], route, payload))
        return {"signedURL": "/" + route + "?token=DEMO"}

    monkeypatch.setattr(sb.storage, "storage_request", sign)
    c = client()
    listing = c.get(PREFIX + "/api/downloads", headers=HEADERS).json()
    assert listing["files"][0]["id"] == "release-zip" and "object" not in listing["files"][0]
    got = c.get(PREFIX + "/download/release-zip", headers=HEADERS, follow_redirects=False)
    assert got.status_code == 302
    assert got.headers["location"].startswith(
        "https://demo.supabase.co/storage/v1/object/sign/osh-synonym-vocab-research/osh-synonym-vocab/1.0.0/abcd/"
    )
    assert got.headers["location"].endswith("&download=osh-synonym-vocab-1.0.0.zip")
    assert calls[0][0] == "osh-synonym-vocab-research" and calls[0][2] == {"expiresIn": 60}
    assert c.get(PREFIX + "/download/nope", headers=HEADERS).status_code == 404
    assert c.get(PREFIX + "/download/..%2Fx", headers=HEADERS).status_code == 404


def test_download_needs_a_verified_manifest(tmp_path, monkeypatch):
    monkeypatch.setattr(sb, "manifest_path", lambda slug: tmp_path / "missing.json")
    with pytest.raises(HTTPException) as error:
        sb.dataset_download(SLUG, "release-zip")
    assert error.value.status_code == 503


def test_ksic_downloads_use_their_own_bucket_and_prefix(tmp_path, monkeypatch):
    """KSIC has no packaged app; its files come only from its own private bucket and prefix."""
    slug = "ksic-crosswalk"
    version = sb.PACKAGES[slug]["version"]
    good = f"{slug}/{version}/abcd/ksic_codes.csv"
    manifest = {
        "version": version,
        "verified": True,
        "bucket": "ksic-crosswalk-research",
        "project": "https://demo.supabase.co",
        "files": [
            {"id": "idx-ksic-codes", "name": "ksic_codes.csv", "object": good},
            # DEMO: an entry pointing at another dataset's objects must never be signed.
            {"id": "idx-other", "name": "x.zip", "object": "osh-synonym-vocab/1.0.0/abcd/x.zip"},
        ],
    }
    for f in manifest["files"]:
        f.update(bytes=3, sha256="0" * 64)
    (tmp_path / f"{slug}-storage-manifest.json").write_text(json.dumps(manifest))
    monkeypatch.setattr(sb, "manifest_path", lambda s: tmp_path / f"{s}-storage-manifest.json")
    monkeypatch.setattr(
        sb.storage,
        "config",
        lambda: {"url": "https://demo.supabase.co", "secret_key": "sb_secret_DEMO"},
    )
    monkeypatch.setattr(sb.storage, "private_bucket", lambda cfg: None)
    signed = []
    monkeypatch.setattr(
        sb.storage,
        "storage_request",
        lambda cfg, route, payload: signed.append(route) or {"signedURL": f"/{route}?token=DEMO"},
    )
    c = client()
    prefix = sb.prefix(slug)
    assert c.get(prefix + "/", headers=HEADERS).status_code == 404  # no app mounted
    got = c.get(prefix + "/download/idx-ksic-codes", headers=HEADERS, follow_redirects=False)
    assert got.status_code == 302
    assert "/object/sign/ksic-crosswalk-research/" + good in got.headers["location"]
    assert c.get(prefix + "/download/idx-other", headers=HEADERS).status_code == 503
    assert signed == ["object/sign/ksic-crosswalk-research/" + good]


def test_oiics_is_download_only_with_its_own_bucket():
    spec = sb.PACKAGES["oiics-kosha-source"]
    assert spec["module"] is None and spec["bucket"] == "oiics-kosha-source-research"
    terms = sb.PACKAGES["oiics-field-terms"]
    assert terms["module"] is None and terms["bucket"] == "oiics-field-terms-research"
    for slug in (
        "moel-work-code-action-decomposition",
        "ncs-competency-unit-task-extraction",
        "kcomwel-occupational-disease-decision-task-extraction",
        "ksco8-explanatory-task-extraction",
        "osh-hazard-classification",
        "osh-work-duties",
    ):
        assert sb.PACKAGES[slug]["module"] is None
    buckets = [p["bucket"] for p in sb.PACKAGES.values()]
    assert len(buckets) == len(set(buckets))


def test_hidden_dataset_has_no_download_route():
    paths = {getattr(r, "path", "") for r in app.routes}
    assert "/demo/ksic-crosswalk/download/{file_id}" in paths
    assert not [p for p in paths if p.startswith("/demo/oiics-field-terms")]


def test_hazard_public_subset_leaves_raw_and_workbook_out():
    """Case tables opened at the owner's decision; raw/ snapshots and the workbook stay back."""
    source = sb.REPO / "opendata/osh-hazard-classification"
    if not source.is_dir():
        pytest.skip("local package not present")
    files = {p.relative_to(source).as_posix() for p in source.rglob("*") if p.is_file()}
    assert {"data/hazard_items.csv", "data/case_evidence.csv"} <= files
    assert not any(f.startswith(("raw/", "release/")) for f in files)


def test_closed_dataset_gives_no_file():
    c = TestClient(app)
    for path in ("/download/full-zip", "/download/release-zip", "/api/downloads"):
        assert c.get(PREFIX + path, headers=HEADERS, follow_redirects=False).status_code == 403
