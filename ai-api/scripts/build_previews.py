"""Build the few real rows behind each dataset page's 미리보기 table.

    python scripts/build_previews.py [--data <opendata dir>]

Reads the released CSVs under opendata/<slug>/ and writes web/data/previews/<slug>.json: for each
table, the file name, its row count and five rows of chosen columns, picked by a fixed rule (the
`pick` text says which) so a rerun gives the same rows. Only columns already in the public
download are used; long cells are cut to CUT characters. Rerun after a dataset is rebuilt.
"""

import argparse
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "web/data/previews"
N = 5
CUT = 90
csv.field_size_limit(10**9)


def cell(value):
    """JSON array strings become '가 · 나'; empty arrays and blanks become ''."""
    v = (value or "").strip()
    if v.startswith("["):
        try:
            items = json.loads(v)
        except ValueError:
            items = None
        if isinstance(items, list):
            v = " · ".join(
                i
                if isinstance(i, str)
                else str(i.get("span", i))
                if isinstance(i, dict)
                else str(i)
                for i in items
            )
    if v in ("true", "false"):
        v = "대상" if v == "true" else ""
    return v if len(v) <= CUT else v[: CUT - 1] + "…"


def table(data, slug, name, file, columns, pick, keep=lambda r: True, distinct=None):
    """Five rows of `file` that pass `keep`, at most one per `distinct(row)` value."""
    path = data / slug / file
    total, out, seen = 0, [], set()
    with open(path, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            total += 1
            if len(out) >= N or not keep(r):
                continue
            key = distinct(r) if distinct else None
            if key is not None and key in seen:
                continue
            seen.add(key)
            out.append([cell(r[c]) for c, _ in columns])
    return {
        "name": name,
        "file": Path(file).name,
        "total": total,
        "pick": pick,
        "columns": [label for _, label in columns],
        "rows": out,
    }


def rounded(spec, columns, digits=1):
    """Round the delivered float columns (e.g. 1042.6029999999998) for display only."""
    for row in spec["rows"]:
        for i in columns:
            if row[i] not in ("", None):
                row[i] = f"{float(row[i]):,.{digits}f}"
    return spec


def task(data, slug, name, location=True):
    cols = [
        ("ai_task_name", "작업"),
        ("ai_source_span", "근거 구절"),
        ("ai_action", "행위"),
        ("ai_object", "대상"),
        ("ai_instrument", "수단"),
    ]
    if location:
        cols.append(("ai_location", "장소"))
    cols.append(("calc_element_status", "요소 충족"))
    return [
        table(
            data,
            slug,
            name,
            "excel/records.csv",
            cols,
            "서로 다른 문서에서 나온 앞쪽 5행",
            distinct=lambda r: r["doc_id"],
        )
    ]


SPECS = {
    "ksic-crosswalk": lambda d: [
        table(
            d,
            "ksic-crosswalk",
            "표준분류표",
            "data/ksic_codes.csv",
            [
                ("분류체계명", "분류체계"),
                ("버전", "버전"),
                ("분류코드", "코드"),
                ("분류명", "분류명"),
                ("분류단계", "단계"),
                ("상위분류코드", "상위 코드"),
            ],
            "KSIC 11차 세세분류 앞쪽 5행",
            keep=lambda r: (
                r["분류체계명"] == "KSIC" and r["버전"] == "11차" and r["분류단계"] == "세세분류"
            ),
        ),
        table(
            d,
            "ksic-crosswalk",
            "분류연계표",
            "data/ksic_links.csv",
            [
                ("원천버전", "원천 버전"),
                ("원천코드", "원천 코드"),
                ("원천분류명", "원천 분류명"),
                ("대상버전", "대상 버전"),
                ("대상코드", "대상 코드"),
                ("대상분류명", "대상 분류명"),
                ("대응유형", "대응"),
            ],
            "10차 → 11차 연계 중 코드가 바뀐 세세분류 앞쪽 5행",
            keep=lambda r: (
                r["원천버전"] == "10차"
                and r["대상버전"] == "11차"
                and len(r["원천코드"]) == 5
                and r["원천코드"] != r["대상코드"]
            ),
        ),
    ],
    "oiics-kosha-source": lambda d: [
        table(
            d,
            "oiics-kosha-source",
            "매핑표",
            "data/oiics_kosha_mapping.csv",
            [
                ("OIICS_코드", "OIICS 코드"),
                ("한글명칭", "한글 명칭"),
                ("영문명칭", "영문 명칭"),
                ("KOSHA_기인물_대분류_label", "KOSHA 대분류"),
                ("KOSHA_기인물_중분류_label", "KOSHA 중분류"),
                ("KOSHA_기인물_소분류_label", "KOSHA 소분류"),
            ],
            "KOSHA 소분류까지 연결된 행 가운데 OIICS 대분류마다 첫 행",
            keep=lambda r: bool(r["KOSHA_기인물_소분류_label"]),
            distinct=lambda r: r["OIICS_코드"][:1],
        )
    ],
    "oiics-field-terms": lambda d: [
        table(
            d,
            "oiics-field-terms",
            "후보 매핑표",
            "data/oiics_field_term_candidates.csv",
            [
                ("대표어", "대표어"),
                ("동의어 목록", "동의어"),
                ("OIICS 코드", "OIICS 코드"),
                ("OIICS 한글명칭", "OIICS 한글 명칭"),
                ("후보 순위", "순위"),
                ("매핑 방식", "방식"),
                ("검수 우선순위", "검수 우선순위"),
            ],
            "1순위 후보 앞쪽 5행",
            keep=lambda r: r["후보 순위"] == "1",
        )
    ],
    "osh-hazard-classification": lambda d: [
        table(
            d,
            "osh-hazard-classification",
            "유해인자 항목",
            "data/hazard_items.csv",
            [
                ("hazard_code", "표준코드"),
                ("name_ko", "국문명"),
                ("name_en", "영문명"),
                ("cas_no", "CAS"),
                ("annex21_target", "별표21"),
                ("annex22_target", "별표22"),
            ],
            "대분류 C·D·P·B·A에서 첫 항목 하나씩",
            keep=lambda r: r["domain_code"] in "CDPBA",
            distinct=lambda r: r["domain_code"],
        )
    ],
    "osh-work-duties": lambda d: [
        table(
            d,
            "osh-work-duties",
            "의무",
            "data/duties.csv",
            [
                ("record_id", "ID"),
                ("calc_의무유형", "의무유형"),
                ("src_대상작업", "대상작업(원문)"),
                ("calc_근거조항", "근거 조항"),
                ("calc_요구사항수", "세부 요구"),
            ],
            "의무유형마다 첫 행 (앞쪽 5종)",
            distinct=lambda r: r["calc_의무유형"],
        )
    ],
    # SEMS 1.1.0: the industry comparison table (aggregates, no case IDs), one row per substance.
    "sems-air": lambda d: [
        rounded(
            table(
                d,
                "sems-air",
                "02 업종비교",
                "data/02_업종비교.csv",
                [
                    ("연도", "연도"),
                    ("종", "종"),
                    ("업종명", "업종"),
                    ("물질", "물질"),
                    ("사업장수", "사업장 수"),
                    ("합계kg", "합계(kg)"),
                    ("중앙값kg", "중앙값(kg)"),
                    ("P90kg", "90백분위(kg)"),
                ],
                "2024년 사업장 20곳 이상 행에서 물질마다 첫 행 (앞쪽 5종, kg은 소수 첫째 자리)",
                keep=lambda r: r["연도"] == "2024" and int(r["사업장수"]) >= 20,
                distinct=lambda r: r["물질"],
            ),
            range(5, 8),
        )
    ],
    # The package's own three-row candidates: aggregated conditions, and hand-made examples.
    "highway-crash-weather-traffic": lambda d: [
        table(
            d,
            "highway-crash-weather-traffic",
            "조건별 집계 패널",
            "preview.csv",
            [
                ("노선", "노선"),
                ("시", "시"),
                ("요일구분", "요일"),
                ("날씨구분", "날씨"),
                ("칸수", "시간 칸 수"),
                ("통행_전체", "통행량(대)"),
                ("사고", "사고"),
            ],
            "맑음·비·눈마다 시간 칸이 가장 많은 조건 하나씩",
        )
        | {"file": "panel_conditions.csv", "total": 114047}
    ],
    "osh-material-ppe-images": lambda d: [
        table(
            d,
            "osh-material-ppe-images",
            "합성 예시",
            "preview.csv",
            [
                ("record_id", "ID"),
                ("dataset", "자료"),
                ("category", "분류"),
                ("condition", "조건"),
                ("synthetic_count", "합성 이미지 수"),
            ],
            "패키지가 손으로 만든 예시 3행",
        )
    ],
    "task-word-code-trace": lambda d: [
        table(
            d,
            "task-word-code-trace",
            name,
            file,
            [
                ("원천", "원천"),
                ("작업이름", "작업"),
                ("구실", "구실"),
                ("원래꼴", "원문 낱말"),
                ("대표어", "대표어"),
                ("v2코드", "v2 코드"),
                ("v2이름", "v2 이름"),
                ("대응", "대응"),
            ],
            pick,
            keep=keep,
            distinct=lambda r: r["원천"],
        )
        for name, file, pick, keep in [
            (
                "문서 샘플",
                "data/samples.csv",
                "원천마다 v2 코드가 붙은 첫 행",
                lambda r: bool(r["v2코드"]),
            ),
            (
                "대응별 예시",
                "data/match_examples.csv",
                "원천마다 v2 코드가 붙지 않은 첫 행",
                lambda r: not r["v2코드"],
            ),
        ]
    ],
    "kcomwel-occupational-disease-decision-task-extraction": lambda d: task(
        d, "kcomwel-occupational-disease-decision-task-extraction", "작업"
    ),
    "ksco8-explanatory-task-extraction": lambda d: task(
        d, "ksco8-explanatory-task-extraction", "작업"
    ),
    "ncs-competency-unit-task-extraction": lambda d: task(
        d, "ncs-competency-unit-task-extraction", "작업"
    ),
    "moel-work-code-action-decomposition": lambda d: [
        table(
            d,
            "moel-work-code-action-decomposition",
            "분해표",
            "excel/records.csv",
            [
                ("raw_level", "단계"),
                ("raw_code_name", "코드 이름"),
                ("ai_action", "행위"),
                ("ai_object", "대상"),
                ("ai_instrument", "수단"),
                ("calc_code_action_relation", "코드와 행위"),
                ("qa_human_review", "사람 확인"),
            ],
            "사람이 ‘맞음’으로 확인한 2·3단계 코드 가운데 상위 코드가 서로 다른 앞쪽 5행",
            keep=lambda r: r["qa_human_review"] == "맞음" and r["raw_level"] != "1",
            distinct=lambda r: r["raw_parent_code"],
        )
    ],
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", type=Path, default=ROOT / "opendata")
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    for slug, build in SPECS.items():
        tables = build(args.data)
        for t in tables:
            assert t["rows"], f"{slug}: no rows for {t['name']}"
        (OUT / f"{slug}.json").write_text(
            json.dumps({"tables": tables}, ensure_ascii=False, indent=1) + "\n"
        )
        print(slug, [(t["name"], len(t["rows"]), t["total"]) for t in tables])


if __name__ == "__main__":
    main()
