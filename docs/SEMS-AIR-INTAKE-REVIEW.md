# SEMS 1~5종 대기배출 데이터셋 수령 검토

## 현재: sems-server 1.1.0 (2026-12-21)

`opendata/_incoming/sems-server-1.1.0.zip` (SHA-256 `89d22ef1b881470a…`, 177개 파일, 297,216,735바이트) → `opendata/_incoming/sems-server-1.1.0-extracted/`

### 받은 것

이전 2026-12-15.1과 다른 묶음이다.
- 서버: Node.js 기본 모듈만 쓰는 `server.mjs`와 계정별 로그인(`login.html`). Docker·systemd·Caddy 예시가 들어 있다.
- `content/data/`: CSV 14개(2,350,075행). 01·03·10·12는 가명 사업장 한 해가 한 행이며 시도·시군구·읍면동·종·업종코드가 함께 있다. 나머지는 업종·지역·측정지점 집계다.
- `content/demo/`: 분석 화면. 연도별 사례 자료가 들어 있는 JS를 브라우저가 받아 계산한다.
- `content/download/`: 사용자용 zip, 열 사전, STATS.json.

### 확인한 것

- 압축에 경로 이탈·링크가 없다.
- `node server.mjs verify`: PASS, 159개 파일(크기·SHA-256과 .gz 사본 확인).
- CSV는 모두 BOM 붙은 UTF-8이다. 수식처럼 읽힐 수 있는 칸은 05·06·09의 단독 `-`와 열 사전의 `- 대응 없음` 3개뿐이며 Excel은 이를 텍스트로 둔다. 그래서 파일은 받은 그대로 낸다.
- 패키지 `ACCESS.md`와 README의 내용:
  - 원본 용도는 ‘데이터 관리·운영체계 고도화 및 통합 플랫폼 구축’으로 제한되어 있다.
  - 공개 승인 근거가 없다.
  - 가명키는 추측할 수 있고, 소지역·업종·시설 조합으로 재식별할 수 있다.
  - 전수 수동 검수 전에는 외부에 제공하지 않는다.
  - 하위 폴더 경로와 정적 공개는 지원하지 않는다.

### 운영자 결정

2026-12-21 운영자가 사업장 단위인 1.1.0도 소개·파일·DEMO를 로그인 없이 누구나 쓰도록 공개하기로 했다. 패키지의 위 경고와 다른 결정이며, 소개 페이지의 ‘이용 시 유의’에 그 사실과 재식별 위험을 적었다.

### Hub 반영

- 서비스 `osh-sems-air.service`(사용자 unit), 127.0.0.1:8767:
  - `/usr/bin/node server.mjs start`, 시작 전 `verify`.
  - 작업 폴더는 `local_asset/sems-air/current` → `releases/1.1.0`.
  - 설정 `local_asset/sems-air/server.env`:
    - `SEMS_ORIGIN=http://127.0.0.1:8767` (게이트웨이가 이 Host로 보낸다)
    - `SEMS_STATE=local_asset/sems-air/state`
    - `SEMS_PUBLIC=1`
  - 계정 저장소 `local_asset/sems-air/state/`(700). 운영 계정 `osh-operator`가 있고, 그 비밀번호는 같은 폴더의 `osh-operator.password.txt`(600)에 있다. 공개 모드에서는 쓰이지 않는다.
  - 서버의 Node는 20.20.2다. 패키지 권장은 24·26이지만 verify, 화면, CSV, gzip 응답이 모두 동작했다.
- `ai-api/scripts/patch_sems_air.py`(멱등, 모르는 트리는 거부):
  - `server.mjs`에 `SEMS_PUBLIC=1`이면 로그인 없이 통과하는 분기를 넣는다. 세션 없는 다운로드는 `public`으로 기록한다.
  - 세 화면에서 절대경로 `/logout` 양식을 뺀다.
  - `session.js`가 상대경로를 쓰게 한다.
  - 바꾼 파일의 `assets.json` 항목을 갱신한다.
  - `content/data`·`content/download`는 그대로다(받은 원본과 해시 대조).
- 게이트웨이 `ai-api/app/sems_air.py`:
  - `/demo/sems-air/<경로>`를 앱의 `/<경로>`로 넘긴다. 화면은 `/demo/sems-air/demo/index.html`에 있다.
  - 앱이 주는 절대 리다이렉트에는 접두어를 붙인다.
  - 화면의 파일 링크(`../data/…`, `../download/…`)는 앱을 거치지 않고 Hub 서명 링크로 302한다. 큰 파일이 프록시를 지나지 않게 하기 위해서다.
- 파일 받기:
  - `ai-api/scripts/prepare_sems_air.py`가 `opendata/sems-air/`를 만든다. 릴리스 `assets.json` 해시를 확인한 뒤 data·download를 바이트 그대로 복사하고, 표준 라이브러리만 쓴다.
  - `upload_safetybread_storage.py sems-air-files`로 비공개 버킷 `sems-air-research`에 18개 파일(CSV 14, 사용자 zip, 열 사전, STATS, 전체 zip)을 올리고 검증했다.
  - 한글 파일 이름은 저장 키에 쓸 수 없어 `table-NN.csv`로 둔다. 받는 이름은 원래 이름이다.
  - 링크는 `/demo/sems-air-files/download/<id>`다. 슬러그를 따로 둔 이유는 앱이 `/demo/sems-air/download/`를 쓰기 때문이다.
- 소개 `/datasets/sems-air`: 1.1.0 내용, 실제 02 업종비교 미리보기(2024년, 사업장 20곳 이상), 파일 18개.

### 되돌리기

- 2026-12-15.1 릴리스, 그 `deploy.env`, `runtime/`, 버킷의 이전 파일은 지우지 않았다.
- 이전 버전으로 돌리려면 게이트웨이·스크립트·페이지를 이전 커밋(83ab9dd)으로 되돌린다. 그다음 `current`를 `releases/2026-12-15.1`로, unit을 그 커밋 시점의 Python/uvicorn 실행으로 바꾼다.

### 새 버전

1. 묶음을 새 폴더에 풀어 `releases/<버전>`으로 복사한다.
2. `node server.mjs verify`를 실행한다.
3. `python ai-api/scripts/patch_sems_air.py local_asset/sems-air/releases/<버전>`을 실행한다.
4. `current`를 바꾸고 `systemctl --user restart osh-sems-air`를 실행한다.
5. `prepare_sems_air.py`, 업로드, 페이지 숫자를 갱신한다. 묶음 구조가 바뀌면 패치가 거부하므로 패치부터 고친다.

### 남은 것

- 원자료 제공 기관·이용 조건·재배포 범위, 연구책임자·공개 문의처.
- 전체 개인정보 수동 검수(패키지 미실시).
- KOSIS·에어코리아·NIOSH 재배포 조건(미확인).

## 이전: sems-air 2026-12-15.1 (2026-12-21 수령, 같은 날 1.1.0으로 교체)

- `opendata/_incoming/deploy (2).zip` (SHA-256 `de8732985eb6adcd…`) → `opendata/_incoming/sems-air-deploy-2026-12-15.1/`.
- Python/FastAPI 탐색 앱과 보호 집계 Parquet 17개(사업장 5곳 미만 칸 숨김)였다. 사업장 단위 표는 없었다.
- 1회용 접속 코드를 `SEMS_AIR_PUBLIC=1`로 끄고 공개했었다.
- 자세한 기록은 커밋 83ab9dd의 이 문서에 있다.
