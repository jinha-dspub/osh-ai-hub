# 유해인자 표준분류체계·표준코드(안) 인수 검토

- 받은 것: `opendata/_incoming/08. 유해인자-20261210T041347Z-1-001.zip` (sha256 `4be74e26…`), 2026-12-10. 안에 키트 1.2 패키지 `osh-hazard-classification-2.3.0.zip`과 이전 엑셀 2개(`유해인자_표준분류체계_코드.xlsx`, `…_v2.2.xlsx`). 제공자는 사용자 안내로 신의섭.
- 패키지 문서: 분류·코드는 의뢰자 지시로 AI(Anthropic Claude)가 작성, 사람 검수 전, 연구책임자·문의처·이용 조건 미확인. ACCESS.md는 모든 파일 restricted, 사례 기반 표는 원 자료 제공자 승인 전 비공개, raw/ 스냅샷 restricted.
- 공개 결정: 이 인수의 다른 자료와 같이 사용자가 공개를 지시(2026-12-10). 다만 ACCESS.md가 제3자(사례 원자료 제공자) 승인을 조건으로 건 것은 공개본에서 뺐다.

## 공개본 (`opendata/osh-hazard-classification`, gitignored)

전달 패키지에서 아래를 뺀 묶음. 남은 파일은 `files.csv` SHA-256과 대조해 바이트 그대로다. `PUBLIC-SUBSET.md`에 뺀 목록을 적었다.

| 뺀 파일 | 이유 |
|---|---|
| `data/case_evidence.csv`, `data/case_term_mapping.csv`, `data/excluded_personal_factors.csv`, `data/case_agency_mentions.csv` | 산재 판정사례·판례 기반 집계. ACCESS.md: 원 자료 제공자 승인 전 비공개 |
| `release/osh_hazard_classification_v2.3.xlsx` | 위 사례 표가 시트(사례 근거, 용어 매핑, 개인요인, 기인물 언급)로 들어 있고 수식 포함 |
| `raw/oshmaster_*_snapshot_20261210.*` | oshmaster 사전 수집 스냅샷, 재배포 조건 미확인(restricted) |

CSV 17개 모두 BOM 붙은 UTF-8이라 excel/ 사본은 만들지 않았다. 수식처럼 시작하는 셀 0(패키지 validation.txt).

## 연결

- 관문 `safetybread_apps.PACKAGES["osh-hazard-classification"]` (다운로드만), 비공개 버킷 `osh-hazard-classification-research`. `upload_safetybread_storage.py osh-hazard-classification`으로 공개 zip(128,841 B, `39c1fbde…`), `hazard_items.csv`(`1364a947…`), `crosswalk_external.csv`(`cbfb2be1…`) 업로드·재다운로드 해시 확인.
- 소개 `/datasets/osh-hazard-classification`, 한눈에 보기 `/overview` (`build_overviews.py` hazard), 카탈로그 `hazardPublic = true`, 분야 분류·코드·용어.

## 남은 일 (제공자 확인)

1. 연구책임자·대표 연구자·문의처·이용 조건, 사람 검수 계획.
2. 사례 기반 표 4개 공개 여부(원 자료 제공자 승인). 승인되면 공개본에 다시 넣고 재업로드.
3. 이전 엑셀 2개(`…_코드.xlsx`, `…_v2.2.xlsx`)는 2.3.0 이전 판으로 보고 올리지 않았다.
4. KOSHA 코드표 2025년 개정판 대조, CAS 보강, 2차 게시본 URL 교체(패키지 HANDOFF.md 순서).

## 갱신: 사례 기반 표 공개 (2026-12-10)

사용자가 사례 기반 표 4개 공개를 결정("이건 걍 올려라"). 사례 원자료(묶음 이름 암·COPD·난청·감염성질환·뇌심혈관·기타)는 Hub의 산재 판정사례(SANJE) 자료로 보이며, 표는 집계 수와 10회 이상 반복된 일반 용어뿐이고 식별 필드는 없다. 4개를 공개본에 넣고 재업로드: 공개 zip 149,130 B (`87407f22…`). 원작업 엑셀과 raw/ 스냅샷은 계속 뺐다. 위 "남은 일" 2번은 처리됨.
