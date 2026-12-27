# 고속도로 사고 · 기인물·보호구 이미지 · 작업환경 노출평가 인수 검토

2026-12-26. 같은 날 홈 폴더로 받은 zip 3개를 옮기고 소개와 DEMO를 연결했다. 데이터셋 파일 받기도 같은 날 열었다.

## 받은 것과 놓은 곳

| 자료 | 받은 원본 (`opendata/_incoming/`) | 패키지 (`opendata/`) | DEMO 폴더 |
|---|---|---|---|
| 고속도로 사고·기상·교통량 2026.12.25 | `highway-crash-weather-traffic/` (SHA-256 `bc49a7d7080c306f…`) | `highway-crash-weather-traffic/` | `demo/web/` |
| 기인물·보호구 이미지 2026-12-24-draft.1 | `osh-material-ppe-images/` (SHA-256 `dd47f1582d61e089…`) | `osh-material-ppe-images/` | `demo/` |
| 작업환경 노출평가 1.10.0-draft.7 | `workplace-exposure-evidence/` (SHA-256 `c1805f6fc7840cc6…`, 안쪽 zip `4f4bd6a92797e655…`) | `workplace-exposure-evidence/`, `workplace-exposure-web/` | `workplace-exposure-web/web/` |

모두 Git에서 제외된다. 고속도로 zip은 맥에서 압축돼 한글 이름이 깨져 있어 UTF-8 NFC로 되돌리고 `__MACOSX`·`.DS_Store`는 뺐다. 노출평가 zip의 `이전검증/`과 `시작.md`는 받은 원본 안에만 있다.

## 확인한 것

- 압축 안에 경로 이탈·심볼릭 링크가 없다.
- `files.csv`의 해시: 고속도로 1,252개, 노출평가 근거 102개·웹 238개, 이미지 12,538개가 모두 일치한다.
- 노출평가: `SHA256SUMS`, `scripts/replay.py` 재계산, 웹 단위시험 9개 통과.
- DEMO를 루프백 관문에서 헤드리스 Chromium으로 열어 스크립트 오류와 1280px 가로 넘침이 없음을 확인했다.

## 연결

- `ai-api/app/static_packages.py`가 `/demo/<패키지>/`를 낸다. `files.csv`에 있는 DEMO 폴더의 웹 파일만 해시를 대조해 보낸다. 원자료·표·스크립트는 열리지 않는다. `files.csv`의 해시를 코드에 고정했으므로 새 버전은 값을 바꿔야 한다.
- 노출평가 웹은 동봉된 Django 서버 없이 정적으로 낸다. 배치별 AnyLogic ZIP은 만들 수 없고, 고정 모델 zip 49개도 재배포 권한이 미확인이라 막았다.
- 고속도로 지도는 MapLibre(unpkg), 지형(AWS), 글꼴(Google)을 밖에서 받는다. 위성 영상은 환경변수 `VWORLD_KEY`가 있어야 나온다. 이 키는 브라우저에 보이므로 vworld.kr에서 도메인을 제한한 키를 쓴다. 관문은 `Referrer-Policy: no-referrer`를 보내므로 도메인 제한 키가 동작하는지 따로 확인해야 한다.
- 소개는 `/datasets/highway-crash-weather-traffic`, `/datasets/osh-material-ppe-images`, `/datasets/workplace-exposure-evidence`다. `workplace-exposure`는 합성 예제가 이미 쓰고 있어 피했다.

## 패키지가 밝힌 공개 조건

세 패키지 모두 상태가 draft/admin이고 외부 공개 승인이 없다고 적고 있다.

- 이미지: 보호구 원본 사진에 얼굴을 알아볼 수 있는 사람이 있고 초상권 동의가 미확인이다. DEMO에서 원본 사진을 볼 수 있다. 접근 제한 없이 `demo/`를 올리지 말라고 적혀 있다.
- 고속도로: 원자료 이용 조건 미확인. 사고 일시·위치로 특정 사고를 알아볼 가능성을 검토하지 않았다. 같은 DEMO가 연구팀 GitHub Pages에 이미 공개돼 있다.
- 노출평가: 문헌·가공값의 재배포 조건 미확인. 개인 단일값과 판정서 원문은 없다.

**공개 결정:** 2026-12-26 Hub 운영자가 위 조건을 안내받고 세 자료의 소개와 DEMO를 모두 로그인 없이 공개하기로 했다. 이미지 DEMO에는 증강한 합성 이미지 외에 마스킹 샘플의 원본 사진도 있으며, 그중 보호구 원본 10장에 사람이 나온다. 이어서 같은 날 데이터셋 파일 받기도 열기로 했다. 받기에는 데이터셋만 넣고 AnyLogic 모델과 DEMO 파일은 넣지 않는다. 마스킹 샘플 묶음에는 위 원본 사진이 들어 있다.

받기 파일은 `scripts/upload_safetybread_storage.py`의 `SPLIT`으로 묶어 비공개 Storage 버킷에 올리고, 관문이 60초 서명 주소로 보낸다. 보호구 생성 기록 JSON의 서버 경로는 파일명만 남겼다.

## 남은 일

1. 연구책임자·문의처·원자료 이용 조건 확인.
2. 이미지 DEMO의 가상 받기 버튼 정리, 얼굴 사진 처리.
3. 브이월드 키 발급.

## 노출평가 2.4.1로 교체 (2026-12-27)

Hub 운영자가 홈 폴더로 준 `OSH-MASTER-2.4.1-opendata-kit-1.2.zip`(SHA-256 `ef36ea8aca413011…`)으로 1.10.0-draft.7을 교체했다. 위 표와 확인 내용 중 노출평가 부분은 이전 판 기록이다.

- `scripts/prepare_exposure.py <zip>`이 `SHA256SUMS`를 대조하며 `opendata/workplace-exposure-evidence/`와 `opendata/workplace-exposure-web/`를 만든다. 받은 웹 폴더에는 `files.csv`가 없어 이 스크립트가 만들고, 그 해시를 `static_packages.py`에 고정한다.
- 확인: `SHA256SUMS` 전체 일치, 패키지의 `validate.py` 통과(31개 표, 계산표 8개 재계산 일치).
- 표 구성이 90개에서 31개로 새로 짜였다. 이전 엑셀 2개, `웹측정58`, `근거목록`은 새 판에 없다.
- DEMO 첫 화면은 자료 조회(`index.html`)이고 시뮬레이션은 `simulation/`에 있다. 이전 주소 `curves.html`과 `anylogic.html`은 새 화면으로 보낸다. 웹의 표시는 2.4.0이며 제작자가 그대로 둔 것이다.
- AnyLogic 모델 zip은 계속 막는다. 원자료 시간 CSV(`reproduction/`)와 통합 ZIP은 받기에 넣지 않는다.
- 패키지는 여전히 외부 공개 승인과 웹 전용 계수의 재배포 권리가 미확인이라고 적는다(`web/access.txt`). 2026-12-26 공개 결정에 따라 같은 범위로 유지했다.
