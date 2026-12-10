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
