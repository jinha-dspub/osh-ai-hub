# 업종 분류(KSIC) 표준분류표·분류연계표 인수 검토

검토일: 2026-12-10 · 대상: `opendata/_incoming/업종_KSIC_표준분류표_분류연계표_9차_10차_11차.xlsx` (1,439,709 bytes, SHA-256 `ba91ce6a…cd35`, 제작 신의섭)
범위: 엑셀 확인·재집계, CSV 변환, Hub 연결(소개 + Storage 다운로드). DEMO 없음(자료 소유자 결정).

## 판단

KSIC 9·10·11차 전 계층 6,016개와 국세청 업종코드 2,533개(2018·2019년 귀속), 개정·체계 연계 9,460행을 담은 **실제 자료**다. 개인정보 대상이 아니다. 인수 규약(opendata/README.md)의 7개 설명 파일 패키지가 아니라 엑셀 1개로 받았다. 출처·한계·검증 내역은 엑셀의 `작성가이드` 시트(53행)에 있고, 소개 페이지의 한계 문구는 이 시트를 옮겼다.

**공개 결정:** 2026-12-10 자료 소유자가 /datasets 목록에 `corporate-ohs-disclosures`와 같은 형식(소개 + 다운로드)으로 올리도록 요청했다. 다운로드도 로그인 없이 받게 했다(다른 공개 자료와 같음). 통계청 해설서 발췌 정의, 국세청 연계표, KSIC R package의 재사용 조건은 확인하지 않았고, 소개 페이지에 그렇게 적었다. 해설서 일부는 재게시본(삼일아이닷컴, thevc)에서 받은 것이다.

## 직접 확인한 내용

| 항목 | 결과 |
|---|---|
| 파일 구조 | 시트 4개(KSIC 개정연혁 12 · 표준분류표 8,549 · 분류연계표 9,460 · 작성가이드 53행). 매크로·외부 링크·수식 셀 0, `= + - @`로 시작하는 셀 0 |
| 재집계 | 작성가이드의 수치와 모두 일치: KSIC 6,016(9차 1,957 · 10차 2,021 · 11차 2,038, 단계별 수도 일치), 국세청 944 + 1,589, 연계 9,460, 코드 공란 예외 77, 9차 정의 공란 1,957 |
| 키 무결성 | (분류체계명, 버전, 분류코드) 중복 0. 상위분류코드 미해결 0. 연계표의 원천·대상 코드 미해결 0(공란 77행 제외). 코드는 모두 문자열 |
| CSV 변환 | `ai-api/scripts/prepare_ksic.py`(표준 라이브러리만). openpyxl로 따로 읽어 세 시트를 셀 단위로 비교해 차이 0행 |
| 대응수준 | KSIC 개정 연계: Exact 2,937 · Partial 436 · Narrow 416 · Broad 260 · 검토필요 401. 국세청 관련: 검토필요 4,933 · 해당 없음 77 |
| 검사 | ai-api ruff(변경 파일)·pytest, web lint·typecheck·vitest·next build |

검증하지 않은 것: 정의 문장과 통계청 해설서 원문의 대조, 연계 대응수준 판정의 내용 검수, 출처별 이용 조건.

## 배치

| 무엇 | 위치 | git |
|---|---|---|
| 받은 파일 | `opendata/_incoming/…xlsx`, 사본 `opendata/ksic-crosswalk/raw/` | 제외 |
| 패키지 | `opendata/ksic-crosswalk/` (`data/` xlsx·CSV 3개, `dataset.json`, `reports/STATS.json`) | 제외 |
| 관문 | `ai-api/app/safetybread_apps.py`의 `ksic-crosswalk`(앱 없음) → `/demo/ksic-crosswalk/download/<id>`, `/api/downloads` | 코드만 |
| 소개 | `web/app/datasets/ksic-crosswalk/page.tsx`, `web/lib/catalog.ts`(`ksicDataset`, `ksicPublic`) | 포함 |
| 다운로드 | 버킷 `ksic-crosswalk-research`(private), 접두 `ksic-crosswalk/2026-09-14/<해시16>/`, 매니페스트 `local_asset/ksic-crosswalk-storage-manifest.json` | 제외 |

버전 `2026-09-14`는 작성가이드의 확인 기준일이다. 제작자가 붙인 버전 번호는 없다.

## 다시 만들기

```bash
cd ai-api
.venv/bin/python scripts/prepare_ksic.py                       # 받은 엑셀 해시 확인 → 패키지
.venv/bin/python scripts/upload_safetybread_storage.py ksic-crosswalk   # 업로드·재다운로드 해시 확인 → 매니페스트
systemctl --user restart osh-demo.service                     # 관문에 새 경로 반영
```

새 엑셀을 받으면 `prepare_ksic.py`의 `SOURCE`·`SOURCE_SHA256`·`VERSION`·`EXPECTED`와 `safetybread_apps.py`의 버전을 함께 바꾼다.

## 남은 일

1. 연구책임자·공개 문의처·갱신 계획(현재 소개에 "정해지지 않음").
2. 통계청·국세청 자료와 KSIC R package의 재사용 조건 확인.
3. OSHMASTER의 KSIC 판본과 겹치는 범위 정리(두 자료는 따로 둠).
