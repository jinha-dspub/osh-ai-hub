import csv
import hashlib
import json
import sqlite3

import numpy as np
import pytest
from fastapi.testclient import TestClient

from app import kosha_graphrag as kg
from app import precedents as pr
from app.demo_gateway import app

HEADERS = {"X-OSH-Authenticated-User": "DEMO-user"}
POST = {**HEADERS, "Origin": "https://osh.ai.kr", "Content-Type": "application/json"}
LAW = "산업안전보건법_제38조"
# DEMO corpus: three invented judgments, one article, one slang entry.
CASES = [
    ("2099도1", "대법원", "2099-03-02", "DEMO 산업안전보건법위반", "형사", "상고심(3심)"),
    ("2098노2", "DEMO지방법원", "2098-03-02", "DEMO 산업안전보건법위반", "형사", "항소심(2심)"),
    ("2097가합3", "DEMO지방법원", "2097-03-02", "DEMO 손해배상(산)", "민사", "1심"),
]
# Unrelated judgments, so that a word in two judgments is not "in most of them".
OTHERS = [
    (f"2096다{n}", "대법원", "2096-03-02", "DEMO 임금", "민사", "상고심(3심)") for n in range(5)
]
FILL = [(f"{c[0]}#0001", c[0], 1, "이유", "DEMO 임금 청구이다.") for c in OTHERS]
CHUNKS = [
    ("2099도1#0001", "2099도1", 1, "주문", "상고를 기각한다."),
    (
        "2099도1#0002",
        "2099도1",
        2,
        "이유",
        "비계 위에서 추락한 사고이다. 안전난간을 설치하지 않았다.",
    ),
    ("2098노2#0001", "2098노2", 1, "이유", "비계 작업발판이 없었다는 검사의 주장을 살핀다."),
    ("2097가합3#0001", "2097가합3", 1, "이유", "지게차에 충돌한 근로자의 손해배상 청구이다."),
]


def write(path, header, rows):
    with open(path, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)


@pytest.fixture
def client(tmp_path, monkeypatch):
    root = tmp_path / "release"
    root.mkdir()
    write(
        root / "cases.csv",
        ["case_number", "court", "decision_date", "title", "case_kind", "instance", "source_url"],
        [(*c, "https://portal.scourt.go.kr/DEMO") for c in CASES + OTHERS],
    )
    write(root / "sections.csv", ["section_id", "section_name"], [])
    write(
        root / "chunks.csv",
        ["chunk_id", "case_number", "seq", "section_id", "section_std", "text"],
        [(cid, case, seq, "", section, text) for cid, case, seq, section, text in CHUNKS + FILL],
    )
    write(
        root / "case_article_links.csv",
        ["case_number", "entity_key", "joinable"],
        [("2099도1", LAW, "true"), ("2098노2", LAW, "false")],
    )
    write(
        root / "case_case_links.csv",
        [
            "source_case_number",
            "relation",
            "target_case_number",
            "target_court",
            "target_date",
            "link_status",
        ],
        [
            ("2099도1", "참조판례", "2090도9", "대법원", "2090-01-01", "미연결"),
            ("2099도1", "원심", "2098노2", "DEMO지방법원", "2098-03-02", "연결"),
        ],
    )
    write(
        root / "articles.csv",
        ["entity_key", "law", "law_type", "article", "article_title", "effective_date", "text"],
        [(LAW, "산업안전보건법", "법률", "제38조", "안전조치", "2099-01-01", "DEMO 조문 본문")],
    )
    write(root / "article_bridge.csv", ["entity_key", "guide_codes"], [(LAW, '["D-DEMO-1"]')])
    write(
        root / "incident_cards.csv",
        ["case_number", "fact_summary", "accident_type", "industry", "deaths", "injuries"],
        [("2099도1", "DEMO 요약", "떨어짐", "F 건설업", "1", "불명")],
    )
    write(
        root / "judgment_units.csv",
        ["case_number", "law", "article", "holding_summary"],
        [("2099도1", "산업안전보건법", "제38조", "DEMO 요지")],
    )
    write(
        root / "sentence_units.csv",
        ["case_number", "defendant", "sentence_text"],
        [("2099도1", "피고인 1", "DEMO 벌금")],
    )
    write(
        root / "doc_vector_index.csv",
        ["row", "doc_id", "kind"],
        [(i, c[0], "chunk") for i, c in enumerate(CHUNKS)]
        + [(4, "card:2099도1", "card")]
        + [(5 + i, c[0], "chunk") for i, c in enumerate(FILL)],
    )
    vectors = np.zeros((10, 2560), dtype=np.float32)
    vectors[np.arange(5), np.arange(5)] = 1
    np.save(root / "doc_vectors.f32.npy", vectors)
    db = sqlite3.connect(root / "vocab.db")
    db.executescript(
        "CREATE TABLE concept(id, label); CREATE TABLE term(normalized, surface, kind, concept_id);"
        "INSERT INTO concept VALUES (1, '비계');"
        "INSERT INTO term VALUES ('아시바', '아시바', '현장은어', 1);"
    )
    db.commit()
    db.close()
    lines = [f"{p.name}\t{hashlib.sha256(p.read_bytes()).hexdigest()}" for p in root.iterdir()]
    monkeypatch.setattr(pr, "ROOT", root)
    monkeypatch.setattr(pr, "DIGEST", hashlib.sha256("\n".join(sorted(lines)).encode()).hexdigest())
    monkeypatch.setattr(pr.embed_client, "query_vector", lambda text: None)
    pr.verify.cache_clear()
    pr.index.cache_clear()
    kg._counts.clear()
    yield TestClient(app, client=("192.168.0.3", 1234))
    pr.verify.cache_clear()
    pr.index.cache_clear()
    kg._counts.clear()


def search(client, **params):
    got = client.get(pr.PREFIX + "/api/search", params=params, headers=HEADERS)
    assert got.status_code == 200, got.text
    return got.json()


def test_slang_finds_judgments_once_each_with_article_and_lower_court(client):
    got = search(client, q="아시바에서 추락")
    assert got["expansion"][0]["to"] == "비계" and got["semantic"] == "down"
    assert [r["case_number"] for r in got["results"]] == ["2099도1", "2098노2"]
    top = got["results"][0]
    assert top["chunk_id"] == "2099도1#0002" and top["summary"]["injuries"] == 0
    assert got["laws"][0]["key"] == LAW and got["laws"][0]["cited"] == 1
    assert [(x["target"], x["linked"]) for x in got["links"]] == [
        ("2098노2", True),
        ("2090도9", False),
    ]


def test_case_number_opens_only_that_judgment_and_filters_apply(client):
    assert [r["case_number"] for r in search(client, q="2098노2")["results"]] == ["2098노2"]
    assert search(client, q="비계", kind="민사")["results"] == []
    assert [
        r["case_number"] for r in search(client, q="비계", instance="항소심(2심)")["results"]
    ] == ["2098노2"]
    for bad in ({"q": ""}, {"q": "비계", "kind": "DEMO"}, {"q": "비계", "page": 0}):
        got = client.get(pr.PREFIX + "/api/search", params=bad, headers=HEADERS)
        assert got.status_code == 422


def test_semantic_match_without_shared_words(client, monkeypatch):
    vector = np.zeros(2560, dtype=np.float32)
    vector[3] = 1
    monkeypatch.setattr(pr.embed_client, "query_vector", lambda text: vector)
    got = search(client, q="하역차량")
    assert got["semantic"] == "on"
    assert [(r["case_number"], r["via"]) for r in got["results"]] == [("2097가합3", ["의미"])]


def test_excerpt_navigation_and_unknown_ids(client):
    got = client.get(pr.PREFIX + "/api/chunk/2099도1%230002", headers=HEADERS).json()
    assert got["previous"] == "2099도1#0001" and got["next"] is None
    assert [o["section"] for o in got["outline"]] == ["주문", "이유"]
    assert got["sentences"][0]["text"] == "DEMO 벌금"
    assert client.get(pr.PREFIX + "/api/chunk/x", headers=HEADERS).status_code == 404
    law = client.get(pr.PREFIX + f"/api/law/{LAW}", headers=HEADERS).json()
    assert law["case_numbers"] == ["2099도1"] and law["guide_codes"] == ["D-DEMO-1"]


def test_answer_uses_only_ticked_judgment_text_and_drops_uncited(client, monkeypatch):
    seen = {}

    def fake(question, material, system):
        seen.update(material=material, system=system)
        return {
            "statements": [
                {"text": "DEMO 문장", "cites": ["P1", "L1"]},
                {"text": "근거 없는 문장", "cites": ["P9"]},
            ],
            "insufficient": False,
            "note": "",
        }

    monkeypatch.setattr(kg, "call_claude", fake)
    body = {"질문": "난간이 없었나", "발췌": ["2099도1#0002"], "조문": [LAW]}
    got = client.post(pr.PREFIX + "/api/answer", content=json.dumps(body), headers=POST)
    assert got.status_code == 200, got.text
    assert len(got.json()["statements"]) == 1 and got.json()["dropped"] == 1
    assert got.json()["sources"]["P1"]["case_number"] == "2099도1"
    assert "안전난간" in seen["material"] and "DEMO 요약" not in seen["material"]
    assert seen["system"] == pr.SYSTEM
    body["발췌"] = ["없는 발췌"]
    got = client.post(pr.PREFIX + "/api/answer", content=json.dumps(body), headers=POST)
    assert got.status_code == 422


def test_changed_release_is_not_served(client):
    (pr.ROOT / "cases.csv").write_text("case_number\nDEMO\n")
    assert client.get(pr.PREFIX + "/api/status", headers=HEADERS).status_code == 503


def test_page_is_served_with_and_without_the_trailing_slash(client, tmp_path, monkeypatch):
    (tmp_path / "index.html").write_text("DEMO page")
    monkeypatch.setattr(pr, "STATIC", tmp_path)
    for path in (pr.PREFIX, pr.PREFIX + "/"):
        got = client.get(path, headers=HEADERS, follow_redirects=False)
        assert got.status_code == 200 and got.text == "DEMO page"


def test_particles_share_one_weight_and_common_words_do_not_decide():
    idx = object.__new__(pr.Judgments)
    texts = [
        "지게차를 운전하였다",
        "사고가 사고를 사고로 사고는 사고의",
        "사고가 났다",
        *["사고가 났다"] * 9,
        *["임금"] * 8,
    ]
    idx.folded = texts
    idx.rows = [str(n) for n in range(20)]
    idx.case_list = list("ABCDEFGHIJKLMNOPQRST")
    idx.case_of = np.arange(20)
    idx.dl = np.array([len(t) for t in texts], dtype=float)
    idx.N, idx.avgdl, idx.vocab = 20, float(idx.dl.mean()), {}
    groups, _ = idx.terms_of("지게차가 사고")
    assert groups == [["지게차"], ["사고"]]
    assert idx.rank(groups, None, set(idx.case_list))[0][0] == "A"
    assert idx.rank([["폭염"]], None, set(idx.case_list)) == []
