# 표준분류체계 2.0 작업 추출 패키지 4종 인수 검토

검토일: 2026-12-10 · 대상: `opendata/_incoming/` 아래 패키지 폴더 4개와 `README.md`(opendata 2026-12-10.1, OSH 데이터 제작 키트 1.2 규약)
범위: 무결성 확인, Hub 소개 페이지 연결(관리자 전용). DEMO·다운로드 없음.

## 판단

네 패키지 모두 실제 공개 원문을 LLM(Claude Opus 5.5 / Haiku 5.5)으로 가공한 **초안(status draft)**이다. 각 패키지의 `ACCESS.md`와 `dataset.json` `publication`이 소개·표 = draft/admin, DEMO·다운로드 = not_planned/none으로 정해 두었고, 가공물 라이선스·연구책임자·공개 문의처가 미확인이다. 그래서 이 단계에서는 **관리자에게만 보이는 소개 페이지**로 연결하고(`*Public = false`), 다운로드·Storage 업로드는 하지 않았다. 공개 여부는 자료 소유자가 정한다.

| slug | 자료 | 행 | 원문 이용 조건(패키지 기록) | 이 단계 |
|---|---|---:|---|---|
| moel-work-code-action-decomposition | 고용노동부 작업코드 행위 분해표 | 268 | 공공데이터포털 ‘제한 없음’ + KOSHA 표27 분류명 9개(허락 근거 없음) | 관리자 소개 |
| kcomwel-occupational-disease-decision-task-extraction | 업무상질병 판정서 작업 추출 | 309,976 (판정서 61,566) | 포털 ‘제한 없음’, 반입 묶음 동일성 미확인 | 관리자 소개 |
| ncs-competency-unit-task-extraction | NCS 능력단위 작업 추출 | 34,270 (문장 30,741) | 공공누리 제1유형 | 관리자 소개 |
| ksco8-explanatory-task-extraction | 한국표준직업분류 해설서 작업 추출 | 5,994 (문장 3,466) | 공공누리 제3유형(변경금지) → **패키지가 공개 보류** | 관리자 소개, 공개 보류 표시 |

`README.md`에는 8개 패키지가 있으나 들어온 것은 위 4개다. `korean-job-dictionary-task-extraction`, `kosha-guide-task-extraction`, `osh-criminal-judgment-task-extraction`, `korean-osh-law-workplace-conditions`는 폴더가 없다.

## 직접 확인한 내용

| 항목 | 결과 |
|---|---|
| files.csv 대조 | 4개 패키지 19개 파일 모두 크기·SHA-256·행 수 일치(`opendata/<slug>`로 복사한 뒤 다시 확인) |
| 기본키·외래키 | record_id 중복 0, records.doc_id → documents 누락 0, 작업 0건 문서 kcomwel 22 · ncs 22 · ksco8 75(패키지 QUALITY.md와 같음) |
| kcomwel 원문 대목 | 전화·주민번호·이메일 패턴 0. ○○·□□ 가림 10,754개. ㈜·(주)·주식회사가 든 대목 2,863개, ‘점장님’·‘회장님’ 같은 호칭 145개 → 업체 이름이 남아 있을 가능성이 높음. 패키지도 재식별 검토를 하지 않았다고 적음 |
| 수식처럼 시작하는 칸 | moel 33칸, kcomwel 27칸(패키지 기록). 다운로드를 열 때 Excel용 처리 필요 |
| 정확도 | moel만 사람 확인 178/268 ‘맞음’(90 안 봄). 나머지 셋은 사람 검수 없음. 페이지의 채움 비율은 정확도가 아니라고 적음 |

## 배치

| 무엇 | 위치 | git |
|---|---|---|
| 받은 패키지 | `opendata/_incoming/<slug>/` 그대로 두고 `opendata/<slug>/`로 복사 | 제외 |
| 소개 | `web/app/datasets/<slug>/page.tsx` 4개, 공통 `web/components/task-extraction-page.tsx` | 포함 |
| 카탈로그 | `web/lib/catalog.ts` `moelWorkCode*`, `kcomwelTasks*`, `ncsTasks*`, `ksco8Tasks*` (모두 `Public = false`) | 포함 |
| 다운로드·관문 | 없음(`safetybread_apps.PACKAGES`에 넣지 않음) | — |

## 공개하려면

1. 자료 소유자가 가공물 라이선스·연구책임자·공개 문의처를 정한다.
2. kcomwel: 표본 재식별 점검(업체명·직위·경위). 필요하면 원문 대목 열을 뺀 판.
3. ksco8: 통계청 허락 또는 원문 구절을 뺀 판. 그 전에는 `ksco8TasksPublic`을 켜지 않는다(테스트가 막음).
4. 다운로드를 열 때: `safetybread_apps.PACKAGES`·`upload_safetybread_storage.py`에 slug를 더하고 수식처럼 시작하는 칸을 처리한다.

## 공개 (같은 날, 자료 소유자 결정)

2026-12-10 자료 소유자가 "공개로 올려"라고 정해 네 소개 페이지를 모두 공개했다(`*Public = true`). 라이선스·연구책임자는 여전히 미확인이며 페이지에 그렇게 적었다.

| slug | 소개 | 다운로드 |
|---|---|---|
| moel-work-code-action-decomposition | 공개 | 열림: `idx-records`, `full-zip` (버킷 `moel-work-code-action-research`) |
| ncs-competency-unit-task-extraction | 공개 | 열림: `idx-records`, `idx-documents`, `full-zip` (버킷 `ncs-task-extraction-research`) |
| kcomwel-occupational-disease-decision-task-extraction | 공개 | **닫음**: 원문 대목의 업체명 재식별 점검 전 |
| ksco8-explanatory-task-extraction | 공개 | **닫음**: 공공누리 제3유형(변경금지) 원문 구절 포함 |

- 소개 페이지는 통계·설명만 보이고 원문 대목은 보이지 않는다.
- 업로드할 때 받은 파일은 그대로 두었다. `opendata/<slug>/dataset.json`(복사본)에만 `downloads` 목록을 더했고, 그래서 전체 zip 안의 dataset.json은 받은 것과 그 한 키만 다르다.
- moel `calc_code_action_relation`의 `=` 33칸은 관계 기호라 그대로 두고 페이지에 적었다. ncs는 수식처럼 시작하는 칸이 0이다.
- 운영 사이트에서 받은 records.csv의 SHA-256은 패키지 files.csv와 같다(moel `580cb185…`, ncs `15f6ca01…`).

## 다운로드 모두 열기 (같은 날, 자료 소유자 결정)

자료 소유자가 "괜찮아 그냥 열어"라고 정해 kcomwel과 ksco8 다운로드도 열었다(`idx-records`, `idx-documents`, `full-zip`; 버킷 `kcomwel-task-extraction-research`, `ksco8-task-extraction-research`). 위험은 페이지에 적었다.

- kcomwel: 재식별 검토 없음. 업체 표시가 든 원문 대목 2,863개. 원문 자체는 공공데이터포털에 공개된 판정서다. ‘- ’ 글머리로 시작하는 26칸(+ ai_note 1칸)은 수식이 아니며 그대로 두었다.
- ksco8: 패키지가 권고한 ‘공개 보류’(공공누리 제3유형, 변경금지)와 다르게 공개했다는 것을 페이지 한계에 적었다.

## Excel 한글 깨짐 수정 (같은 날)

받은 CSV는 BOM 없는 UTF-8이라 Excel이 한글을 깨뜨렸다. 낱개 CSV 다운로드는 `opendata/<slug>/excel/`의 BOM 붙인 사본(원본 앞에 `EF BB BF` 3바이트만 더함)으로 바꾸고, 전체 zip은 받은 그대로 둔다(`upload_safetybread_storage.py`의 `SKIP_DIRS`에 `excel`). 그래서 낱개 CSV의 SHA-256은 패키지 files.csv와 다르고, 3바이트를 뗀 내용은 같다.

## 2026-12-26: 고용노동부 작업코드 새 판 대조

공공데이터포털 15049599의 2025-07-31판(201행)과 `records.csv`를 대조했다. 세부 코드 199개와 중분류의 코드·이름이 모두 같다. 새 판의 나머지 2행은 `해당없음`·`분류불능`이며 우리 표에는 중분류 `#`·`Z`로 있다. 포털 설명에 따르면 산업재해조사표에서 쓰는 코드 체계다.
