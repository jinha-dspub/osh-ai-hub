# 기인물 분류 OIICS–KOSHA 매핑표 인수 검토

검토일: 2026-12-10 · 대상: `opendata/_incoming/기인물 OIICS와 KOSHA 마이그레이션_v1.0.xlsx` (350,771 bytes, SHA-256 `6eb36a7b…f862`, 제작 임이로)
범위: 매핑 시트 확인·정리, CSV 변환, Hub 연결(소개 + Storage 다운로드). DEMO 없음.

## 판단

미국 OIICS 기인물 코드를 KOSHA 기인물 분류(G-8-2006 대·중·소, 2018년 5자리 세분류)에 연결한 **실제 자료의 작업본**이다. 개인정보 대상이 아니다. 엑셀에는 시트 5개(KOSHA대분류·중분류·소분류·5자리·20261129)가 있고, 자료 소유자 결정에 따라 매핑 시트 `20261129`만 배포한다. 출처·작성 설명 시트는 없다.

**공개 결정:** 2026-12-10 자료 소유자가 KSIC와 같은 형식으로 공개를 요청했다. 보류 142행 등 검토 중인 행이 남아 있어 소개 페이지에 "v1.0 · 검토 중"으로 표시했다. OIICS 판과 KOSHA 분류의 재사용 조건은 확인하지 않았다.

## 직접 확인한 내용

| 항목 | 결과 |
|---|---|
| 파일 구조 | 매크로·외부 링크·댓글 없음(빈 drawing 5개). `= + - @`로 시작하는 값 0. 수식은 이름 조회용 VLOOKUP |
| 매핑 시트 | 코드 행 1,878 + 코드 없이 비고만 있는 행 6. 완전히 같은 행 3쌍(OIICS 7112·745·7510) |
| 코드 저장 | 코드가 숫자로 저장돼 앞자리 0이 빠짐(`01101` → `1101`, `00`·`000` → `0`). 같은 이유로 `5자리` 시트에서는 다른 코드가 같은 값으로 보이는 경우가 39개 |
| 복원 검증 | 자릿수(중 2·소 3·세 5)로 되살린 중·소분류 코드를 KOSHA중분류·소분류 시트와 대조: 소분류 1건(OIICS 3519의 `1999`) 외 모두 존재, 이름 불일치 1건 |
| 상위코드 일치 | 같은 행의 하위 코드가 상위 코드로 시작하지 않는 경우 17건(STATS.json `kosha_code_not_under_parent`). 작업본 그대로 둠 |
| 수식 시트 | `KOSHA중분류` 시트의 대분류명 열은 없는 시트(`기인물 대분류`)를 참조해 비어 있음. 배포 대상 아님 |
| 검사 | ai-api ruff(변경 파일)·pytest, web lint·typecheck·vitest·next build |

## 배포본에서 바꾼 것

`ai-api/scripts/prepare_oiics.py`가 아래만 바꾼다. 그 밖의 값은 작업본과 같다.

- 코드 앞자리 0 복원(위 표). OIICS 코드와 KOSHA 대분류는 정수 문자열.
- `임이로 의견` 열(82칸, 대부분 "?"), 비고만 있는 6행, 똑같이 반복된 3행 제외.
- 수식 셀은 Excel이 마지막으로 저장한 값. 검수 열은 TRUE/FALSE.
- 열 이름 `코드` → `OIICS_코드`, `대분류` → `OIICS_대분류`.

## 배치

| 무엇 | 위치 | git |
|---|---|---|
| 받은 파일 | `opendata/_incoming/…xlsx` (패키지에는 넣지 않음: 작업 시트·내부 메모 포함) | 제외 |
| 패키지 | `opendata/oiics-kosha-source/` (`data/oiics_kosha_mapping.csv`, `dataset.json`, `reports/STATS.json`) | 제외 |
| 관문 | `ai-api/app/safetybread_apps.py`의 `oiics-kosha-source`(앱 없음) → `/demo/oiics-kosha-source/download/<id>` | 코드만 |
| 소개 | `web/app/datasets/oiics-kosha-source/page.tsx`, `web/lib/catalog.ts`(`oiicsDataset`, `oiicsPublic`) | 포함 |
| 다운로드 | 버킷 `oiics-kosha-source-research`(private), 접두 `oiics-kosha-source/1.0/<해시16>/`, 매니페스트 `local_asset/oiics-kosha-source-storage-manifest.json` | 제외 |

다시 만들기: `prepare_oiics.py` → `upload_safetybread_storage.py oiics-kosha-source` → `systemctl --user restart osh-demo.service`.

## 남은 일 (제작자 확인)

1. 상위코드 불일치 17건, 소분류 `1999`, 매핑상태 빈 16행, 보류 142행.
2. 사용한 OIICS 판, 매핑상태 값의 정의, `검수` 열의 뜻.
3. 연구책임자·공개 문의처·갱신 계획, OIICS·KOSHA 분류의 재사용 조건.

---

## 추가 인수 (같은 날): 2026-12-09판 표준체계, 현장용어 후보

임이로가 두 파일을 더 넣었다. 둘 다 매크로·외부 링크·수식이 없는 시트 하나짜리다.

### 기인물 표준체계 2026-12-09판 → `oiics-kosha-source`의 현재 판

`기인물 표준체계_20261209_임이로.xlsx` (132,242 bytes, SHA-256 `8df7d6e3…2cb3`), 시트 `기인물 표준체계_임이로 - 20261208파싱용`.
v1.0 매핑 시트에서 `검수`·`매핑상태`·`비고`·`임이로 의견` 열을 뺀 13열이고 OIICS 코드 1,651개는 v1.0과 같다. 같은 자료의 다음 판으로 보고 소개 페이지의 기본 다운로드를 이 판으로 바꾸고, v1.0 CSV는 해시를 바꾸지 않고 "이전판"으로 함께 둔다(매핑상태·비고는 v1.0에만 있음).

| 항목 | 결과 |
|---|---|
| 행 | 코드 행 1,892 → 반복 3행(7112·745·7510) 제외 1,889행. OIICS 코드 없이 KOSHA 2/24/240만 있는 1행 제외 |
| v1.0 대비 | 코드 1,314개 같음, 236개는 KOSHA 연결을 더 위 단계까지만 남김(5자리 세분류 연결 1,264 → 1,049행), 101개는 다른 코드 |
| 상위코드 불일치 | 21건(v1.0의 17건 중 `3519: 1999`는 해소, 6330·6339·3259에서 5건 새로 생김) |
| 기타 | OIICS 990의 KOSHA 대분류가 `z`(분류불능). 같은 코드에 다른 이름이 붙은 경우 없음 |
| 대조 | openpyxl로 읽은 값(앞자리 0 복원)과 CSV 행 집합이 1,889행 모두 일치 |

패키지 버전 `20261209`, 접두 `oiics-kosha-source/20261209/…`. 다운로드 id `idx-oiics-kosha-mapping`(현재 판), `idx-oiics-kosha-mapping-v1.0`(이전판), `full-zip`.

### 현장용어 → OIICS 후보 → 새 자료 `oiics-field-terms`

`기인물_현장용어_JOIN_임이로.xlsx` (5,768,879 bytes, SHA-256 `ebeb368d…2018`), 시트 `embeding1.0`. 현장용어 묶음 22,222개(group_id·대표어·뜻·동의어 목록)마다 OIICS 코드 후보 5개(순위 1–5)를 붙인 111,110행. 매핑 방식은 모두 `EMBEDDING`이고 유사도 점수는 없다. **검수 전 기계 후보**로 표시해 공개한다.

| 항목 | 결과 |
|---|---|
| 구조 | 묶음마다 순위 1–5 정확히, 코드 중복 없음, 대표어·뜻·동의어·우선순위가 묶음 안에서 같음 |
| 코드 | 후보 OIICS 코드 1,410개 모두 표준체계 표에 있음 |
| 기타 | 뜻 빈 묶음 5,898, 같은 대표어가 두 묶음에 나오는 경우 15. 검수 우선순위 HIGH 18,566 · MEDIUM 3,240 · LOW 416묶음 |
| group_id | 유사어휘 데이터(osh-synonym-vocab 1.0.0) `concept_id`와 다름(번호 2 = ‘계단’ vs ‘$I_{cl}$’). 연결된 자료로 소개하지 않음 |
| 개인·업체 정보 | 전화·이메일·주민번호·URL 패턴 0. 대표어가 `(이름 가림)`인 8묶음(8809·10017·13190·17870·18821·22154·22212·22304)은 동의어 목록에 가려지지 않은 업체·장소 이름이 있어 **배포본에서 같은 문구로 가림**. 그 밖의 업체명 같은 말(공업사, 포항시 일원 등)은 일반어로 보고 둠 |

`ai-api/scripts/prepare_oiics_terms.py`가 숫자를 정수로 적고 위 가림만 한다. 패키지 `opendata/oiics-field-terms/`, 버킷 `oiics-field-terms-research`, 소개 `web/app/datasets/oiics-field-terms/page.tsx`, 카탈로그 `oiicsTermsDataset`/`oiicsTermsPublic`.

다시 만들기: `prepare_oiics.py` → `prepare_oiics_terms.py`(표준체계 표를 읽음) → `upload_safetybread_storage.py oiics-kosha-source`, `… oiics-field-terms` → `systemctl --user restart osh-demo.service`.

### 남은 일 (제작자 확인, 추가)

4. 2026-12-09판에서 KOSHA 연결을 위 단계로 줄인 기준과, 상위코드 불일치 21건.
5. 현장용어의 출처 문서, 임베딩 모델, `검수 우선순위`를 정한 규칙, `(이름 가림)` 처리 기준.

## 2026-12-10 재전달: injury-source-classification 패키지

임이로의 두 엑셀이 키트 형식 패키지(`injury-source-classification_임이로.zip`, 스냅샷 `2026-12-10-draft.1`, sha256 `461ecb4d…`)로 다시 들어왔다. 확인 결과:

- `raw/기인물_현장용어_JOIN_임이로.xlsx`는 앞서 받은 파일과 SHA-256이 같다(`ebeb368d…`).
- `raw/기인물 표준체계_20261209_임이로.xlsx`는 파일 크기가 다르지만 값 비교에서 차이는 원본 시트 끝의 빈 열 13개뿐이다. 1,894행 모두 같은 값이다.
- 패키지의 `codes.csv` 1,893행과 Hub 매핑표 1,889행의 차이는 Hub가 뺀 똑같은 반복 3행과 OIICS 코드 없는 1행이다(STATS.json).
- 패키지 `candidates.csv`, `raw/web/data/terms.js`, 원본 JOIN 엑셀에는 `(이름 가림)` 8개 그룹의 동의어에 가리지 않은 장소·회사명이 그대로 있다. 그래서 패키지 zip과 동봉 검색 화면(`raw/web/`)은 그대로 올리지 않았다. Hub의 마스킹한 CSV를 계속 쓴다.
- 새로 반영한 것: 웹이 인용한 연구 설명 임이로, 「기인물 표준체계 구축 연구 진행보고」(2026-12-10)를 두 소개 페이지 인용 안내에 넣었다. 데이터·다운로드는 바꾸지 않았다.
- 패키지 QUALITY.md가 적은 웹/엑셀 차이(표준분류 7행, 용어 그룹 1개)는 동봉 웹 화면 데이터의 문제다. Hub는 엑셀을 기준으로 한다.

## 2026-12-26: 현장용어 자료 숨김

Hub 운영자 결정으로 `oiics-field-terms`를 목록·소개·받기에서 내렸다. 용어가 재해 기록의 글에서 나온 것으로 보이나 출처 문서가 확인되지 않았다. 관리자는 소개 페이지를 볼 수 있고, 관문의 받기 경로는 `PACKAGES`의 `hidden`으로 껐다. 다시 열려면 `oiicsTermsPublic`과 `hidden`을 함께 바꾼다.
