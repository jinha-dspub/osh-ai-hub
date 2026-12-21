# SEMS 1~5종 대기배출 데이터셋 (sems-air 2026-12-15.1) 수령 검토

2026-12-21 · `opendata/_incoming/deploy (2).zip` (SHA-256 `de8732985eb6adcd…`) → `opendata/_incoming/sems-air-deploy-2026-12-15.1/`

## 받은 것

패키지의 `tools/make_deploy.py`가 만든 서버 운영 묶음이다.
- 앱 묶음: API, 화면 빌드, 합성 자료, 배출구 유형 이미지, 문서, Docker·systemd·nginx 설정.
- 자료 묶음: 보호 집계 `data/`(Parquet 17개, catalog.json, validation.json, preview.csv).

원자료, 사업장 단위 표, 가명키, HMAC 키는 들어 있지 않다.

## 확인한 것

- 바깥 `SHA256SUMS`(묶음 2개)와 각 묶음의 `SHA256SUMS`가 모두 일치한다. 풀어 둔 폴더는 tar 안의 파일(앱 595개, 자료 22개)과 바이트가 같다.
- 압축에 경로 이탈·링크가 없다.
- 앱이 시작할 때 `validation.json`(passed, 2026-12-17, 검사 180개)의 해시로 자료를 다시 대조한다. `/api/health`는 `ok · LocalReviewed · real · 2026-12-15.1`이다.
- 패키지 `ACCESS.md`의 내용:
  - 원자료·가공물 이용 조건, 연구책임자, 공개 문의처는 미확인이다.
  - 외부 공개 승인이 없다.
  - 소개·미리보기·DEMO·내려받기는 모두 admin 대상 draft다.
  - 실자료 API는 서버가 발급한 1회용 코드 세션으로만 연다.

## Hub 반영

- 서비스:
  - `osh-sems-air.service`(사용자 unit), 127.0.0.1:8767.
  - 실행 파일은 `local_asset/sems-air/current` → `releases/2026-12-15.1`(앱 묶음 + `data/`, 전용 `.venv`에 `deploy/requirements-server.txt` 버전 그대로).
  - 설정은 `local_asset/sems-air/deploy.env`: LocalReviewed, `SEMS_AIR_DEPLOY=1`, 공개 주소 `https://osh.ai.kr/demo/sems-air`, Secure 쿠키, 코드 15분, 세션 8시간.
  - 런타임 비밀·코드 해시는 `local_asset/sems-air/runtime/`에 둔다.
- 경로:
  - 앱은 화면을 `/demo/sems-air/`에서 내지만 API·로그인·이미지는 `/api`·`/auth`·`/media`에 있다.
  - 게이트웨이 `ai-api/app/sems_air.py`가 `/demo/sems-air/{api,auth,media}/…`를 앱의 원래 경로로 넘긴다.
  - `ai-api/scripts/patch_sems_air.py`가 화면 번들의 API 호출 7곳과 카탈로그 `media_base`에 접두어를 붙인다. 앱 묶음 파일 2개만 바뀌고 `data/`는 그대로다.
- 소개 `/datasets/sems-air`(2026-12-21 운영자 결정으로 공개, `semsAirPublic = true`): 다른 자료와 같은 틀이다. 미리보기는 패키지의 합성 3행이며 ‘DEMO · 합성 예시’로 표시한다. ‘DEMO 보기’는 실제 탐색 화면으로 간다.
- 파일 받기(2026-12-21 운영자 결정으로 누구나): `ai-api/scripts/prepare_sems_air.py`(릴리스 venv로 실행)가 `opendata/sems-air/`를 만든다. 내용은 자료 묶음 그대로의 `data/`, 패키지 `docs/`, 표 17개의 BOM CSV(`excel/`)다.
  - CSV 규칙은 앱의 CSV 내보내기와 같다(수식처럼 시작하는 글자 칸 앞에 ’).
  - 서비스 표 14개의 행 합계는 371,805로 `validation.json`과 같다.
  - 비공개 버킷 `sems-air-research`에 18개 파일(CSV 17 + 전체 zip)을 올리고 재다운로드해 해시를 확인했다.
  - `/demo/sems-air/download/<id>`가 60초 서명 링크를 준다. 이 경로는 게이트웨이가 앱 프록시보다 먼저 받는다(테스트로 고정).
  - 이 파일들은 접속 코드 없이 받으므로, 패키지가 정한 ‘실자료는 코드 세션으로만’을 파일에 한해 운영자가 푼 것이다. DEMO 화면은 그대로 코드로만 연다.

## 실행 확인 (2026-12-21, 루프백 게이트웨이 8199 → 서비스 8767)

| 확인 | 결과 |
|---|---|
| 화면·자원 | 200 |
| 세션 없이 API | 401 `auth_required`(‘관리자에게 1회용 접속 주소를 받아 여세요’) |
| 틀린 코드 | 403 |
| 발급한 코드 | 303 → `/demo/sems-air/`, `HttpOnly; Secure; SameSite=strict; Max-Age=28800` |
| 같은 코드 다시 | 403 |
| 세션으로 catalog·options·query·export | 모두 동작 (보기 14개, 탭 7개, CSV) |
| 이미지 | 세션 없이 401, 세션 있으면 200 |

## DEMO 공개 (2026-12-21)

운영자 결정으로 DEMO를 누구나 연다. `patch_sems_air.py`가 앱의 `authorized()`에 `SEMS_AIR_PUBLIC=1`일 때 세션 없이 통과하는 분기를 넣었고, `local_asset/sems-air/deploy.env`에 `SEMS_AIR_PUBLIC=1`을 두었다. 코드 없이 catalog·query·export·이미지가 동작하는 것과 깨끗한 브라우저에서 화면이 결과를 내는 것을 확인했다. 코드 방식으로 되돌리려면 그 줄을 지우고 `systemctl --user restart osh-sems-air`를 실행한다.

## 접속 코드 발급 (SEMS_AIR_PUBLIC을 끈 경우)

```sh
cd /home/shield/osh-ai-hub/local_asset/sems-air/current
set -a; . ../../deploy.env; set +a
.venv/bin/python demo/api/issue_code.py
```

- 출력된 `https://osh.ai.kr/demo/sems-air/auth?code=…`를 받을 사람에게만 직접 전한다.
- 새로 발급하면 아직 쓰지 않은 이전 코드는 무효가 된다.
- 모든 세션을 끊으려면 `runtime/server.secret`을 지우고 `systemctl --user restart osh-sems-air`를 실행한다.

## 새 버전

1. 묶음을 `releases/<버전>`에 푼다.
2. `data/`를 넣는다.
3. `.venv`를 만든다.
4. `python ai-api/scripts/patch_sems_air.py local_asset/sems-air/releases/<버전>`을 실행한다.
5. `current`를 바꾼다.
6. 서비스를 다시 시작한다.

## 남은 것

- 로그인 전 안내문의 로컬용 PowerShell 문구는 지웠다(`patch_sems_air.py`).
- 원자료 제공 기관·이용 조건·재배포 범위, 연구책임자·공개 문의처(패키지 HANDOFF 1번).
- 2024년 ‘환산농도’의 의미.
- Docker·nginx 설정은 쓰지 않았다(Hub 게이트웨이와 사용자 unit으로 대신함).
