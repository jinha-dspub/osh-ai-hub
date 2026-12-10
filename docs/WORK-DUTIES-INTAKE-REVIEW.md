# 작업별 안전보건 법적의무 (osh-work-duties 0.3) 수령 검토

2026-12-10 · `opendata/_incoming/osh-work-duties_작업,공정_법적의무사항데이터셋.zip`

## 확인한 것

- macOS 압축(파일 이름 UTF-8 표시 없음, NFD). 이름을 바로잡아 풀고 `__MACOSX`·`.DS_Store`는 뺐다. 경로 이탈·링크 없음.
- `files.csv`의 25개 파일 SHA-256 모두 일치. CSV는 BOM 붙은 UTF-8.
- 내용은 현행 법령 원문 텍스트와 그 가공 표뿐이다. 문서·스크립트에 개인 이름·로컬 경로·키 없음.
- 규모: duties 141 · requirements 517 · documents 398 · process_labels_ai 149행 (`reports/STATS.json`과 같음).

## 공개 결정

패키지의 `ACCESS.md`는 이용 조건·연구자·공개 승인이 모두 미확인이라 `files.csv`의 access를 전부 `restricted`로 두었다. Hub 운영자가 2026-12-10 소개·미리보기·다운로드 공개를 결정했다("이것도 올려줘"). 원본 표기는 고치지 않았고 `PUBLIC-SUBSET.md`에 결정을 적었다.

## Hub 반영

- 페이지 `/datasets/osh-work-duties`, 한눈에 보기, DEMO(준비 중) 자리.
- 다운로드: `/demo/osh-work-duties/download/{idx-duties, idx-requirements, idx-documents, idx-process-labels-ai, full-zip}` → 비공개 버킷 `osh-work-duties-research`의 60초 서명 링크. 업로드 후 다섯 파일 모두 크기를 재확인했다.
- `dataset.json`의 `downloads`에 data/ 표 4개를 적은 것 외에 패키지는 그대로다.

## 남은 것

연구책임자·가공 주체·공개 문의처, 원문·가공물 이용 조건, 법령 해석 검수자, 업데이트 계획 (패키지 `HANDOFF.md`의 확인 목록).
