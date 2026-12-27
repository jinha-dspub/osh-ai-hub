"""Static package demos: only listed web files, pinned listing, per-file hashes, closed models."""

import csv
import hashlib

import pytest
from fastapi.testclient import TestClient

from app import static_packages as sp
from app.demo_gateway import app

HEADERS = {"X-OSH-Authenticated-User": "DEMO-user"}
FILES = {
    "highway-crash-weather-traffic": {
        "demo/web/index.html": b"<!doctype html><title>DEMO</title>",
        "demo/web/wx/202301.bin.gz": b"\x1f\x8bDEMO",
        "demo/web/run.command": b"#!/bin/bash",
        "data/crashes.csv": b"DEMO",
    },
    "workplace-exposure-web": {
        "web/index.html": b"<!doctype html>",
        "web/simulation/index.html": b"<!doctype html>",
        "web/simulation/anylogic.html": b'<a href="models/flow.zip" download>x</a><details id="modelHelp">',
        "web/simulation/models/flow.zip": b"PK",
        "server.py": b"DEMO",
    },
}


@pytest.fixture
def client(monkeypatch, tmp_path):
    for slug, files in FILES.items():
        root = tmp_path / slug
        for name, content in files.items():
            (root / name).parent.mkdir(parents=True, exist_ok=True)
            (root / name).write_bytes(content)
        with open(root / "files.csv", "w", newline="", encoding="utf-8-sig") as f:
            w = csv.writer(f)
            w.writerow(["path", "sha256"])
            w.writerows([n, hashlib.sha256(c).hexdigest()] for n, c in files.items())
        pin = hashlib.sha256((root / "files.csv").read_bytes()).hexdigest()
        monkeypatch.setitem(sp.PACKAGES[slug], "files_sha256", pin)
    monkeypatch.setattr(sp, "OPENDATA", tmp_path)
    sp.listing.cache_clear()
    sp.compressed.cache_clear()
    yield TestClient(app, client=("192.168.0.3", 1), headers=HEADERS, follow_redirects=False)
    sp.listing.cache_clear()
    sp.compressed.cache_clear()


HW = "/demo/highway-crash-weather-traffic"
EXP = "/demo/workplace-exposure-web"


def test_entry_and_policy(client):
    for path in (HW, HW + "/"):
        assert client.get(path).headers["location"] == HW + "/index.html"
    page = client.get(HW + "/index.html")
    assert page.status_code == 200 and "DEMO" in page.text
    assert "https://unpkg.com/maplibre-gl@" in page.headers["content-security-policy"]
    policy = client.get(EXP + "/index.html").headers["content-security-policy"]
    assert "script-src 'self';" in policy
    weather = client.get(HW + "/wx/202301.bin.gz")
    assert weather.content == b"\x1f\x8bDEMO" and "content-encoding" not in weather.headers
    head = client.head(HW + "/index.html")
    assert head.status_code == 200 and head.content == b""


@pytest.mark.parametrize(
    "path",
    [
        HW + "/run.command",
        HW + "/data/crashes.csv",
        HW + "/%2e%2e/%2e%2e/data/crashes.csv",
        HW + "/files.csv",
        EXP + "/simulation/models/flow.zip",
        EXP + "/server.py",
    ],
)
def test_everything_else_is_missing(client, path):
    assert client.get(path).status_code == 404


def test_models_hidden_and_key(client, monkeypatch):
    page = client.get(EXP + "/simulation/anylogic.html").text
    assert " download>" not in page and '<details id="modelHelp" hidden>' in page
    monkeypatch.setenv("VWORLD_KEY", '";alert(1)//')
    assert client.get(HW + "/vworld_key.js").text == 'window.VWORLD_KEY="";'
    monkeypatch.setenv("VWORLD_KEY", "DEMO-KEY-1")
    assert client.get(HW + "/vworld_key.js").text == 'window.VWORLD_KEY="DEMO-KEY-1";'


def test_addresses_of_the_previous_exposure_screens_still_work(client):
    for old, new in {
        "curves.html": "index.html#curves",
        "anylogic.html": "simulation/anylogic.html",
    }.items():
        response = client.get(f"{EXP}/{old}")
        assert response.status_code == 307
        assert response.headers["location"] == f"{EXP}/{new}"
        assert client.get(response.headers["location"].split("#")[0]).status_code == 200


def test_changed_file_or_listing_is_not_served(client, tmp_path):
    slug = "highway-crash-weather-traffic"
    (tmp_path / slug / "demo/web/index.html").write_bytes(b"changed")
    assert client.get(HW + "/index.html").status_code == 503
    sp.listing.cache_clear()
    with open(tmp_path / slug / "files.csv", "a") as f:
        f.write("x,y\n")
    assert client.get(HW + "/wx/202301.bin.gz").status_code == 503
