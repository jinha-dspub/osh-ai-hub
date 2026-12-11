# 작업 낱말–v2 코드 대응 샘플 (task-word-code-trace 2026-12-11) 수령 검토

2026-12-11 · `opendata/_incoming/{KG직업지식서,판정서,판례}_샘플.xlsx` (사용자가 홈 폴더에 올린 것을 _incoming으로 옮김)

## 받은 것

키트 패키지가 아니라 같은 구조의 XLSX 세 개다. 각 파일에 시트 셋: `안내`(원본·샘플 규칙·원본 전체 대응 집계), `문서샘플`, `대응별예시`. 두 샘플 시트의 열은 13개로 같다: 원천, 문서, 작업순번, 작업이름, 원문, 구실, 원래꼴, 맞춘꼴, 묶음, 대표어, v2코드, v2이름, 대응. 한 줄 = 낱말 하나.

| 원천 | SHA-256 (앞 16자) | 문서샘플 | 대응별예시 | 원본 전체 줄 · 문서 |
|---|---|---:|---:|---|
| KG직업지식서 | `6e9d85c68df48d87` | 525줄 · 20문서 | 120줄 · 대응 24종 | 482,908 · 1,270 |
| 판정서 | `98ff47b0a834c718` | 321줄 · 20문서 | 50줄 · 대응 10종 | 1,690,262 · 61,543 |
| 판례 | `bfa33ccd742e92e6` | 189줄 · 20문서 | 28줄 · 대응 7종 | 37,932 · 5,308 |

## 확인한 것

- `ai-api/scripts/prepare_task_word_trace.py`가 세 파일의 해시, 열 머리, 원천 값, 작업순번(정수)을 확인하고, 두 샘플 시트의 줄 수가 `안내`에 적힌 수와 같은지, 대응 집계의 합이 원본 전체 줄 수와 같은지, 대응별예시가 안내의 대응 값을 빠짐없이 담는지 다시 센다. 모두 일치.
- 수식·수식처럼 시작하는 셀(`= + - @`, 탭) 없음.
- 판정서의 `문서` 66건(문서샘플 20 + 대응별예시 46)은 모두 `kcomwel-occupational-disease-decision-task-extraction`의 `doc_id`에 있다.
- 원문 인용에는 이미 가려진 이름만 보였다(판정서 ‘○○○ 주식회사’, 판례 ‘주식회사 B’, ‘피해자 K(22세)’). 재식별 검토는 하지 않았다.
- KG직업지식서는 구실(`대상(OBJ)`, `꼬리표(MTH)` 등)과 대응(`맞음(v2 행위)`, `Molecule 안 됨(TASK_UNIT)` 등) 표기가 판정서·판례와 다르다. 바꾸지 않고 그대로 두었다.
- Hub는 원본 CSV(`csv/KG직업지식서.csv` 등)를 받지 않았다. 원본 전체 집계는 작성자가 적은 값이다.

## 공개 결정

작성자·가공 주체·만든 방법(모델·규칙·검수)과 원문 이용 조건이 모두 미확인이다. 사용자가 2026-12-11 관리자 초안으로 두기로 했다(`taskWordTracePublic = false`). 게이트웨이의 `/demo/<slug>/download/` 링크는 관리자 여부를 확인하지 않으므로, 초안 동안에는 게이트웨이 항목·버킷 업로드를 하지 않는다.

## Hub 반영

- 로컬 패키지 `opendata/task-word-code-trace/`(git 제외): `raw/` 받은 XLSX 그대로, `data/samples.csv`·`match_examples.csv`(각 줄에 record_id `<KG|DEC|PRE>-<S|M>-<n>`), `match_counts.csv`, `sources.csv`(BOM 붙은 UTF-8), `dataset.json`, `reports/STATS.json`.
- 페이지 `/datasets/task-word-code-trace`(관리자만), 미리보기 `web/data/previews/task-word-code-trace.json`(`build_previews.py`, 표마다 원천별 1행).

## 공개할 때

1. `safetybread_apps.PACKAGES`에 `task-word-code-trace`(version `2026-12-11`, bucket 예: `task-word-code-trace-research`)를, `upload_safetybread_storage.py`의 `SOURCES`에 `opendata/task-word-code-trace`를 넣고 업로드한다.
2. 페이지에 `Downloads`를 붙이고 `taskWordTracePublic = true`, 테스트를 고친다.

## 남은 것

작성자·가공 주체·연구책임자·공개 문의처, 낱말 추출·묶음·v2 코드 대응을 만든 방법과 검수 범위, v2 코드 체계의 정식 이름과 판본, 원문(KG직업지식서·판정서·판례) 이용 조건, 원본 전체 파일의 반입 여부.
