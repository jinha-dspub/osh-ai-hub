"""Build the small summary JSON behind each dataset's 한눈에 보기 page.

    python scripts/build_overviews.py

Reads the released files under opendata/<slug>/ (one pass each, standard library only) and writes
web/data/overviews/<slug>.json: counts and shares only, never record text, so the page renders
from a few kilobytes with no work at request time. Rerun after a dataset is rebuilt.

Chart kinds the page understands:
  bar      rows [{label, value, hint?}]                      one series, horizontal bars
  heatmap  xs [labels], ys [labels], cells [[count, ...]]     rows = ys, columns = xs
"""

import csv
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "opendata"
OUT = ROOT / "web/data/overviews"
csv.field_size_limit(10**9)

# KSCO 대분류 (first character of an occupation code; 군인 is A).
KSCO_MAJOR = {
    "A": "군인",
    "1": "관리자",
    "2": "전문가 및 관련 종사자",
    "3": "사무 종사자",
    "4": "서비스 종사자",
    "5": "판매 종사자",
    "6": "농림어업 숙련 종사자",
    "7": "기능원 및 관련 기능 종사자",
    "8": "장치·기계 조작 및 조립 종사자",
    "9": "단순노무 종사자",
}
DISEASE = {
    "musculoskeletal": "근골격계",
    "cardio": "뇌심혈관",
    "copd": "만성폐쇄성폐질환",
    "cancer": "암",
    "infection": "감염성질환",
    "hearing": "난청",
    "other": "기타",
}


def rows(path, encoding="utf-8"):
    with open(path, encoding=encoding, newline="") as f:
        yield from csv.DictReader(f)


def bar(counter, top=None, labels=None, order=None):
    items = [(k, counter[k]) for k in order] if order else counter.most_common(top)
    return [{"label": (labels or {}).get(k, k), "value": v} for k, v in items]


def chart(id, title, kind, unit, note=None, **data):
    out = {"id": id, "title": title, "kind": kind, "unit": unit, **data}
    if note:
        out["note"] = note
    return out


def heatmap(pairs, xs, ys):
    return {"xs": xs, "ys": ys, "cells": [[pairs[(y, x)] for x in xs] for y in ys]}


def ksic():
    d = DATA / "ksic-crosswalk"
    stats = json.loads((d / "reports/STATS.json").read_text())
    level = Counter()
    sections, names = Counter(), {}
    for r in rows(d / "data/ksic_codes.csv", "utf-8-sig"):
        if r["분류체계명"] == "KSIC" and r["버전"] == "11차":
            level[r["분류단계"]] += 1
            if r["분류단계"] == "대분류":
                names[r["분류코드"]] = r["분류명"]
    parent = {}
    for r in rows(d / "data/ksic_codes.csv", "utf-8-sig"):
        if r["분류체계명"] == "KSIC" and r["버전"] == "11차":
            parent[r["분류코드"]] = r["상위분류코드"]
    for r in rows(d / "data/ksic_codes.csv", "utf-8-sig"):
        if r["분류체계명"] == "KSIC" and r["버전"] == "11차" and r["분류단계"] == "세세분류":
            code = r["분류코드"]
            while parent.get(code):
                code = parent[code]
            sections[code] += 1
    match = Counter(stats["links_by_match_type"])
    return {
        "headline": [
            {"label": "코드", "value": stats["codes"]},
            {"label": "연계", "value": stats["links"]},
            {"label": "미연계", "value": stats["unlinked"]},
        ],
        "charts": [
            chart(
                "sections",
                "KSIC 11차 대분류별 세세분류 코드 수",
                "bar",
                "개",
                rows=[
                    {"label": f"{k} {names[k]}", "value": v} for k, v in sorted(sections.items())
                ],
            ),
            chart(
                "match",
                "연계 대응유형별 연계 수",
                "bar",
                "건",
                note="1:1은 코드 하나가 하나로, N:M은 여러 코드가 여러 코드로 이어진 경우입니다.",
                rows=bar(match, order=["1:1", "N:1", "1:N", "N:M", "미연계"]),
            ),
            chart(
                "pairs",
                "어느 판에서 어느 판으로 이었나",
                "bar",
                "건",
                rows=bar(Counter(stats["links_by_pair"])),
            ),
            chart(
                "levels",
                "KSIC 11차 분류 단계별 코드 수",
                "bar",
                "개",
                rows=bar(level, order=["대분류", "중분류", "소분류", "세분류", "세세분류"]),
            ),
        ],
    }


def oiics_divisions():
    m = list(rows(DATA / "oiics-kosha-source/data/oiics_kosha_mapping.csv", "utf-8-sig"))
    div = {r["OIICS_코드"]: r["한글명칭"] for r in m if r["분류수준"] == "대분류"}
    name = {r["OIICS_코드"]: r["한글명칭"] for r in m}
    return m, div, name


def oiics_kosha():
    m, div, _ = oiics_divisions()
    stats = json.loads((DATA / "oiics-kosha-source/reports/STATS.json").read_text())
    cur = stats["20261209"]
    kosha = {}
    for r in m:
        if r["KOSHA_기인물_대분류_id"] and r["KOSHA_기인물_대분류_label"]:
            kosha[r["KOSHA_기인물_대분류_id"]] = r["KOSHA_기인물_대분류_label"]
    pairs = Counter()
    for r in m:
        k = r["KOSHA_기인물_대분류_id"]
        pairs[(div[r["OIICS_코드"][0]], f"{k} {kosha[k]}" if k else "연결 없음")] += 1
    xs = [f"{k} {kosha[k]}" for k in sorted(kosha, key=lambda k: (not k.isdigit(), k))]
    xs.append("연결 없음")
    ys = [div[k] for k in sorted(div)]
    depth = {
        "세분류(2018)": "5자리 세분류",
        "KOSHA_기인물_소분류_id": "소분류",
        "KOSHA_기인물_중분류_id": "중분류",
        "KOSHA_기인물_대분류_id": "대분류",
        "없음": "연결 없음",
    }
    ch = stats["change_from_1.0"]
    return {
        "headline": [
            {"label": "매핑 행", "value": cur["rows"]},
            {"label": "OIICS 코드", "value": cur["oiics_codes"]},
            {"label": "상위코드 불일치", "value": len(cur["kosha_code_not_under_parent"])},
        ],
        "charts": [
            chart(
                "flow",
                "OIICS 대분류가 KOSHA 대분류 어디로 이어지나",
                "heatmap",
                "행",
                note="칸의 숫자는 매핑 행 수입니다. 한 OIICS 코드에 후보가 여러 개면 여러 칸에 셉니다.",
                **heatmap(pairs, xs, ys),
            ),
            chart(
                "depth",
                "KOSHA 분류를 어느 단계까지 이었나",
                "bar",
                "행",
                rows=bar(Counter({depth[k]: v for k, v in cur["deepest_kosha_level"].items()})),
            ),
            chart(
                "change",
                "v1.0에서 2026-12-09판으로 바뀐 OIICS 코드",
                "bar",
                "개",
                rows=[
                    {"label": "같음", "value": ch["unchanged"]},
                    {"label": "더 위 단계까지만 남김", "value": ch["made_shallower"]},
                    {"label": "다른 코드로 바뀜", "value": ch["other_change"]},
                ],
            ),
        ],
    }


def oiics_terms():
    _, div, name = oiics_divisions()
    path = DATA / "oiics-field-terms/data/oiics_field_term_candidates.csv"
    top1, prio, spread = Counter(), Counter(), Counter()
    groups = defaultdict(set)
    seen = set()
    for r in rows(path, "utf-8-sig"):
        g = r["group_id"]
        groups[g].add(r["OIICS 코드"][0])
        if r["후보 순위"] == "1":
            top1[r["OIICS 코드"]] += 1
        if g not in seen:
            seen.add(g)
            prio[r["검수 우선순위"]] += 1
    for s in groups.values():
        spread[len(s)] += 1
    by_div = Counter()
    for code, n in top1.items():
        by_div[div[code[0]]] += n
    return {
        "headline": [
            {"label": "용어 묶음", "value": len(groups)},
            {"label": "후보 행", "value": len(groups) * 5},
            {"label": "1순위에 나온 OIICS 코드", "value": len(top1)},
        ],
        "charts": [
            chart(
                "division",
                "1순위 후보가 속한 OIICS 대분류",
                "bar",
                "묶음",
                rows=bar(by_div),
            ),
            chart(
                "spread",
                "후보 5개가 몇 개 대분류에 흩어져 있나",
                "bar",
                "묶음",
                note="1이면 다섯 후보가 한 대분류에 모였고, 5면 모두 다른 대분류입니다. 모였다고 맞는다는 뜻은 아닙니다.",
                rows=bar(spread, order=sorted(spread), labels={k: f"{k}개" for k in spread}),
            ),
            chart(
                "top",
                "1순위로 가장 자주 나온 OIICS 코드",
                "bar",
                "묶음",
                rows=[
                    {"label": f"{code} {name.get(code, '')}".strip(), "value": n}
                    for code, n in top1.most_common(15)
                ],
            ),
            chart(
                "priority",
                "검수 우선순위",
                "bar",
                "묶음",
                rows=bar(prio, order=["HIGH", "MEDIUM", "LOW"]),
            ),
        ],
    }


def words(value):
    try:
        out = json.loads(value) if value else []
    except json.JSONDecodeError:
        return []
    return [w.strip() for w in out if isinstance(w, str) and w.strip()]


def task_charts(path, extra):
    """Element fill rates, top actions/objects and their co-occurrence for a task table."""
    fill, n = Counter(), 0
    actions, objects = Counter(), Counter()
    per_task = []
    for r in rows(path):
        n += 1
        a, o = set(words(r["ai_action"])), set(words(r["ai_object"]))
        for col in ("ai_action", "ai_object", "ai_instrument", "ai_location"):
            if words(r.get(col, "")):
                fill[col] += 1
        actions.update(a)
        objects.update(o)
        per_task.append((a, o))
    ta = [w for w, _ in actions.most_common(10)]
    to = [w for w, _ in objects.most_common(10)]
    pairs = Counter()
    sa, so = set(ta), set(to)
    for a, o in per_task:
        for x in a & sa:
            for y in o & so:
                pairs[(x, y)] += 1
    names = {
        "ai_action": "행위",
        "ai_object": "대상",
        "ai_instrument": "수단",
        "ai_location": "공간",
    }
    return n, [
        *extra,
        chart(
            "fill",
            "작업마다 요소가 채워진 비율",
            "bar",
            "%",
            note="값이 있는지만 셉니다. 채움은 정확도가 아닙니다.",
            rows=[
                {"label": names[k], "value": round(100 * fill[k] / n, 1)}
                for k in ("ai_action", "ai_object", "ai_instrument", "ai_location")
            ],
        ),
        chart(
            "cooccur",
            "자주 나온 행위와 대상이 함께 나온 작업 수",
            "heatmap",
            "작업",
            note="행위 상위 10개(세로)와 대상 상위 10개(가로)가 한 작업에 함께 나온 횟수입니다. 낱말은 원문 그대로라 같은 뜻의 다른 말은 따로 셉니다.",
            **heatmap(pairs, to, ta),
        ),
        chart("actions", "가장 많이 나온 행위", "bar", "작업", rows=bar(actions, 15)),
        chart("objects", "가장 많이 나온 대상", "bar", "작업", rows=bar(objects, 15)),
    ]


def occupation_major(path):
    c = Counter()
    for r in rows(path):
        for g in {code[0] for code in words(r["raw_occupation_codes"]) if code}:
            c[g] += 1
    return chart(
        "occupation",
        "직업 대분류별 문서 수",
        "bar",
        "문서",
        note="문서에 붙은 직업분류 코드의 첫 자리로 묶었습니다. 코드가 여러 대분류에 걸치면 각각 셉니다.",
        rows=bar(c, labels=KSCO_MAJOR, order=sorted(c)),
    )


def task_dataset(slug, doc_label, first):
    d = DATA / slug
    docs = sum(1 for _ in rows(d / "data/documents.csv"))
    n, charts = task_charts(d / "data/records.csv", [first(d)])
    return {
        "headline": [
            {"label": "작업", "value": n},
            {"label": doc_label, "value": docs},
        ],
        "charts": charts,
    }


def kcomwel():
    def disease(d):
        c = Counter(r["raw_disease_group"] for r in rows(d / "data/documents.csv"))
        return chart("disease", "질환군별 판정서 수", "bar", "건", rows=bar(c, labels=DISEASE))

    return task_dataset("kcomwel-occupational-disease-decision-task-extraction", "판정서", disease)


def ncs():
    return task_dataset(
        "ncs-competency-unit-task-extraction",
        "NCS 문장",
        lambda d: occupation_major(d / "data/documents.csv"),
    )


def ksco8():
    return task_dataset(
        "ksco8-explanatory-task-extraction",
        "해설서 문장",
        lambda d: occupation_major(d / "data/documents.csv"),
    )


def moel():
    recs = list(rows(DATA / "moel-work-code-action-decomposition/data/records.csv"))
    # Roots are the level-1 codes plus 해당없음(#) and 분류불능(Z), which have no parent.
    top = {r["record_id"]: r["raw_code_name"] for r in recs if not r["raw_parent_code"]}
    parent = {r["record_id"]: r["raw_parent_code"] for r in recs}

    def root(code):
        while parent.get(code):
            code = parent[code]
        return code

    by_top = Counter(f"{root(r['record_id'])} {top[root(r['record_id'])]}" for r in recs)
    rel = Counter(r["calc_code_action_relation"] for r in recs)
    actions = Counter(w for r in recs for w in set(words(r["ai_action"])))
    review = Counter(r["qa_human_review"] or "안 봄" for r in recs)
    return {
        "headline": [
            {"label": "코드", "value": len(recs)},
            {"label": "사람 확인 ‘맞음’", "value": review["맞음"]},
            {"label": "안 봄", "value": review["안 봄"]},
        ],
        "charts": [
            chart(
                "top", "맨 위 분류별 코드 수", "bar", "개", rows=bar(by_top, order=sorted(by_top))
            ),
            chart(
                "relation",
                "코드 이름과 행위의 관계",
                "bar",
                "개",
                rows=bar(
                    rel,
                    order=[">", "<", "=", "없음"],
                    labels={
                        ">": "행위 여럿을 묶음",
                        "<": "행위에 대상·조건이 붙음",
                        "=": "행위 하나",
                        "없음": "행위 없음",
                    },
                ),
            ),
            chart("actions", "가장 많이 나온 행위", "bar", "코드", rows=bar(actions, 15)),
        ],
    }


def hazard():
    d = DATA / "osh-hazard-classification"
    domains = {
        r["domain_code"]: re.sub(r"\(.*\)", "", r["name_ko"])
        for r in rows(d / "data/domains.csv", "utf-8-sig")
    }
    items = list(rows(d / "data/hazard_items.csv", "utf-8-sig"))
    order = [k for k in domains if any(r["domain_code"] == k for r in items)]
    by_domain = Counter(r["domain_code"] for r in items)
    law = Counter()
    for r in items:
        a21, a22 = r["annex21_target"] == "true", r["annex22_target"] == "true"
        kind = (
            "측정·특검 모두" if a21 and a22 else "측정만" if a21 else "특검만" if a22 else "비대상"
        )
        law[(domains[r["domain_code"]], kind)] += 1
    cross = list(rows(d / "data/crosswalk_external.csv", "utf-8-sig"))
    sources = [k for k, _ in Counter(r["source"] for r in cross).most_common()]
    decisions = [k for k, _ in Counter(r["decision"] for r in cross).most_common()]
    pairs = Counter((r["source"], r["decision"]) for r in cross)
    events = {
        r["event_code"]: r["name_ko"] for r in rows(d / "data/kosha_event_types.csv", "utf-8-sig")
    }
    linked = Counter(r["event_code"] for r in rows(d / "data/hazard_event_map.csv", "utf-8-sig"))
    a21 = sum(r["annex21_target"] == "true" for r in items)
    a22 = sum(r["annex22_target"] == "true" for r in items)
    return {
        "headline": [
            {"label": "유해인자 항목", "value": len(items)},
            {
                "label": "소분류",
                "value": sum(1 for _ in rows(d / "data/subgroups.csv", "utf-8-sig")),
            },
            {"label": "작업환경측정 대상", "value": a21},
            {"label": "특수건강진단 대상", "value": a22},
        ],
        "charts": [
            chart(
                "domains",
                "대분류별 유해인자 항목 수",
                "bar",
                "개",
                rows=[{"label": f"{k} {domains[k]}", "value": by_domain[k]} for k in order],
            ),
            chart(
                "law",
                "대분류 × 법령 대상 여부",
                "heatmap",
                "개",
                note="측정은 시행규칙 별표21(작업환경측정), 특검은 별표22(특수건강진단) 대상 표시입니다. AI가 표시했고 항목별 원문 재대조는 하지 않았습니다.",
                **heatmap(
                    law,
                    ["측정·특검 모두", "측정만", "특검만", "비대상"],
                    [domains[k] for k in order],
                ),
            ),
            chart(
                "crosswalk",
                "외부 사전 항목을 어떻게 처리했나",
                "heatmap",
                "건",
                note="외부 사전 항목 하나가 한 행입니다. 신규 등재는 이 체계에 새 코드로 넣은 것, 제외는 개인 요인·질병명 등이라 코드를 주지 않은 것입니다.",
                **heatmap(pairs, decisions, sources),
            ),
            chart(
                "events",
                "위험요인이 대표로 이어진 KOSHA 발생형태",
                "bar",
                "개 위험요인",
                note="안전 위험요인(A) 등 35개 코드가 각각 대표 발생형태 하나에 이어져 있습니다.",
                rows=[
                    {"label": f"{k} {events.get(k, k)}", "value": v}
                    for k, v in linked.most_common()
                ],
            ),
        ],
    }


def work_duties():
    d = DATA / "osh-work-duties/data"
    duties = list(rows(d / "duties.csv", "utf-8-sig"))
    kind = {r["record_id"]: r["calc_의무유형"] for r in duties}
    kinds = [k for k, _ in Counter(kind.values()).most_common()]
    reqs = list(rows(d / "requirements.csv", "utf-8-sig"))
    req_kinds = [k for k, _ in Counter(r["calc_요구종류"] for r in reqs).most_common()]
    pairs = Counter((kind[r["record_id"]], r["calc_요구종류"]) for r in reqs)
    laws = Counter(r["src_법령명"] for r in rows(d / "documents.csv", "utf-8-sig"))
    labels = list(rows(d / "process_labels_ai.csv", "utf-8-sig"))
    group_duties = defaultdict(set)
    for r in labels:
        group_duties[r["ai_공정군"]].add(r["record_id"])
    groups = Counter({g: len(ids) for g, ids in group_duties.items()})
    return {
        "headline": [
            {"label": "의무", "value": len(duties)},
            {"label": "세부 요구", "value": len(reqs)},
            {"label": "근거 법령", "value": len(laws)},
            {"label": "AI 임시 공정", "value": len({r["ai_공정"] for r in labels})},
        ],
        "charts": [
            chart("kinds", "의무유형별 의무 수", "bar", "건", rows=bar(Counter(kind.values()))),
            chart(
                "requirements",
                "의무유형 × 세부 요구 종류",
                "heatmap",
                "항목",
                note="의무 한 건에 붙은 교육내용·자격·점검사항 등 세부 요구 항목 수입니다. 작업지휘자 지정·신호는 조문에 세부 항목이 없어 0입니다.",
                **heatmap(pairs, req_kinds, kinds),
            ),
            chart(
                "groups",
                "임시 공정군별 의무 수",
                "bar",
                "건",
                note="공정군은 AI(Claude)가 붙인 임시 판단이고 사람이 검토하지 않았습니다. 의무 한 건이 여러 공정군에 들어갈 수 있습니다.",
                rows=bar(groups),
            ),
            chart(
                "laws",
                "원문 연결이 가리키는 법령",
                "bar",
                "건",
                note="의무와 원문(항목 원문·교육시간·근거 조문)의 연결 398건을 법령별로 셌습니다.",
                rows=bar(laws),
            ),
        ],
    }


BUILDERS = {
    "ksic-crosswalk": ksic,
    "oiics-kosha-source": oiics_kosha,
    "oiics-field-terms": oiics_terms,
    "moel-work-code-action-decomposition": moel,
    "kcomwel-occupational-disease-decision-task-extraction": kcomwel,
    "ncs-competency-unit-task-extraction": ncs,
    "ksco8-explanatory-task-extraction": ksco8,
    "osh-hazard-classification": hazard,
    "osh-work-duties": work_duties,
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for slug, build in BUILDERS.items():
        meta = json.loads((DATA / slug / "dataset.json").read_text())
        out = {"slug": slug, "version": meta["version"], **build()}
        path = OUT / f"{slug}.json"
        path.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
        print(f"{slug}: {path.stat().st_size:,} bytes, {len(out['charts'])} charts")


if __name__ == "__main__":
    main()
