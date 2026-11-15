import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageIntro } from "@/components/ui";
export const metadata = { title: "음성 합성 API 사용 안내" };

const BASE = "https://tools.osh.ai.kr/voice-cloning";

function Code({ label, children }: { label: string; children: string }) {
  return (
    <div className="code-panel">
      <div className="code-header">
        <span className="code-label">{label}</span>
      </div>
      <pre>
        <code>{children}</code>
      </pre>
    </div>
  );
}

const voicesCurl = `curl -s ${BASE}/voices \\
  -H "Authorization: Bearer $VOICE_API_TOKEN"`;

const voicesResponse = `{
  "voices": [
    {
      "voice_id": "v_0123456789ab",
      "name": "등록할 때 붙인 이름",
      "language": "ko",
      "duration_seconds": 17.8,
      "consent_confirmed": true
    }
  ]
}`;

const syncCurl = `# 1) 합성 요청: 끝날 때까지 기다린 뒤 작업 정보를 돌려받습니다
curl -s -X POST ${BASE}/tts \\
  -H "Authorization: Bearer $VOICE_API_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "voice_id": "<VOICE_ID>",
    "language": "ko",
    "text": "안녕하세요. 외부 프로그램에서 만든 음성입니다.",
    "output_format": "mp3",
    "sync": true
  }'

# 2) 돌려받은 job_id로 파일 저장 (format=wav 또는 mp3)
curl -s -o voice.mp3 "${BASE}/jobs/<JOB_ID>/audio?format=mp3" \\
  -H "Authorization: Bearer $VOICE_API_TOKEN"`;

const asyncPython = `import os, time, requests

BASE = "${BASE}"
HEADERS = {"Authorization": f"Bearer {os.environ['VOICE_API_TOKEN']}"}

with open("script.md", encoding="utf-8") as f:
    script = f.read()

# 1) 작업 등록: 바로 job_id를 돌려받습니다
job = requests.post(f"{BASE}/tts", headers=HEADERS, timeout=60, json={
    "voice_id": "<VOICE_ID>",
    "language": "ko",
    "text": script,
    "input_format": "markdown",   # 일반 텍스트는 "text"
    "speed": 1.0,
    "output_format": "mp3",
    "sync": False,
}).json()

# 2) 완료될 때까지 상태 확인
while job["status"] in ("queued", "running"):
    time.sleep(5)
    job = requests.get(f"{BASE}/jobs/{job['job_id']}",
                       headers=HEADERS, timeout=30).json()
    print(job["status"], job["completed_chunks"], "/", job["total_chunks"])

if job["status"] != "completed":
    raise SystemExit(f"합성 실패: {job.get('error')}")

# 3) 파일 받기
audio = requests.get(f"{BASE}/jobs/{job['job_id']}/audio",
                     params={"format": "mp3"}, headers=HEADERS, timeout=120)
audio.raise_for_status()
with open("lecture.mp3", "wb") as f:
    f.write(audio.content)
print("저장 완료:", job["duration_seconds"], "초")`;

const retryCurl = `curl -s -X POST ${BASE}/jobs/<JOB_ID>/retry-chunk \\
  -H "Authorization: Bearer $VOICE_API_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"chunk_index": 3}'`;

export default function VoiceApi() {
  return (
    <>
      <PageIntro
        eyebrow="VOICE API"
        title="음성 합성 API 사용 안내"
        description="음성 스튜디오에 등록한 목소리로, 외부 프로그램에서 원고를 음성(WAV/MP3)으로 만드는 방법입니다."
      />
      <div className="container developer-layout">
        <nav className="docs-nav" aria-label="음성 합성 API 문서">
          <h3>GET STARTED</h3>
          <a href="#before">시작 전에</a>
          <a href="#voices">목소리 ID 확인</a>
          <a href="#quick">짧은 원고 합성</a>
          <a href="#long">긴 원고 합성</a>
          <h3>REFERENCE</h3>
          <a href="#params">요청 항목</a>
          <a href="#errors">오류와 재시도</a>
          <a href="#rules">이용 원칙</a>
          <Link href="/apis">API 카탈로그</Link>
          <a href={`${BASE}/openapi.json`} target="_blank" rel="noreferrer">
            OpenAPI 명세 ↗
          </a>
        </nav>
        <div className="docs-content">
          <section id="before">
            <span className="badge teal">웹 도구 API · 토큰 필요</span>
            <h2 style={{ marginTop: 15 }}>시작 전에</h2>
            <p>
              음성 합성은 OSH AI Hub가 아니라 연구실 서버의 음성 스튜디오가
              처리합니다. 외부에서는 아래 주소로 호출하며, 모든 요청에 API 토큰을
              붙여야 합니다.
            </p>
            <div className="endpoint">
              <span>BASE</span>
              <code>{BASE}</code>
            </div>
            <div className="endpoint">
              <span>HEADER</span>
              <code>Authorization: Bearer &lt;API 토큰&gt;</code>
            </div>
            <div className="info-note teal-note">
              <strong>API 토큰은 이 사이트에서 발급하지 않습니다.</strong> 음성
              서버 운영자에게 받으세요. 스튜디오 잠금 비밀번호와는 별개입니다.
              토큰은 서버의 환경변수나 비밀 저장소에만 두고, 웹 페이지·앱
              코드·Git 저장소에 넣지 마세요. 아래 예제는 토큰을{" "}
              <code className="inline-code">VOICE_API_TOKEN</code> 환경변수로
              읽습니다.
            </div>
            <div className="steps">
              <div className="step">
                <b>01</b>
                <h3>목소리 등록</h3>
                <p>
                  <a href={`${BASE}/`}>음성 스튜디오</a>에서 녹음 파일을
                  올립니다.
                </p>
              </div>
              <div className="step">
                <b>02</b>
                <h3>합성 요청</h3>
                <p>voice_id와 원고를 /tts로 보냅니다.</p>
              </div>
              <div className="step">
                <b>03</b>
                <h3>파일 받기</h3>
                <p>job_id로 WAV 또는 MP3를 내려받습니다.</p>
              </div>
            </div>
          </section>

          <section id="voices">
            <h2>목소리 ID 확인</h2>
            <p>
              합성에는 등록한 이름이 아니라 <code className="inline-code">voice_id</code>
              를 씁니다. 등록된 목소리 목록에서 이름으로 찾으세요.
            </p>
            <div className="endpoint">
              <span>GET</span>
              <code>/voices</code>
            </div>
            <Code label="curl">{voicesCurl}</Code>
            <Code label="응답 형식 (값은 예시)">{voicesResponse}</Code>
          </section>

          <section id="quick">
            <h2>짧은 원고 합성</h2>
            <p>
              <code className="inline-code">&quot;sync&quot;: true</code>로 보내면
              합성이 끝난 뒤 작업 정보를 돌려받습니다. 몇 문장 정도의 짧은 원고에
              사용하세요.
            </p>
            <div className="endpoint">
              <span>POST</span>
              <code>/tts</code>
            </div>
            <div className="endpoint">
              <span>GET</span>
              <code>/jobs/{"{job_id}"}/audio?format=mp3</code>
            </div>
            <Code label="curl">{syncCurl}</Code>
          </section>

          <section id="long">
            <h2>긴 원고 합성</h2>
            <p>
              강의·보고서처럼 긴 원고는 응답을 오래 기다리다 연결이 끊길 수
              있습니다. <code className="inline-code">&quot;sync&quot;: false</code>
              로 작업을 등록하고, <code className="inline-code">GET /jobs/{"{job_id}"}</code>
              로 상태가 <code className="inline-code">completed</code>가 될 때까지
              확인한 뒤 파일을 받으세요. 서버는 원고를 여러 조각으로 나눠
              합성하며, 진행 상황은{" "}
              <code className="inline-code">completed_chunks / total_chunks</code>
              로 알 수 있습니다.
            </p>
            <Code label="Python · requests">{asyncPython}</Code>
          </section>

          <section id="params">
            <h2>요청 항목 · POST /tts</h2>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>이름</th>
                    <th>형식</th>
                    <th>기본값</th>
                    <th>설명</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><code>text</code></td>
                    <td>string</td>
                    <td>필수</td>
                    <td>읽을 원고 · 1~50,000자</td>
                  </tr>
                  <tr>
                    <td><code>voice_id</code></td>
                    <td>string</td>
                    <td>-</td>
                    <td>GET /voices에서 확인한 목소리 ID</td>
                  </tr>
                  <tr>
                    <td><code>language</code></td>
                    <td>ko · en</td>
                    <td>ko</td>
                    <td>원고 언어</td>
                  </tr>
                  <tr>
                    <td><code>input_format</code></td>
                    <td>text · markdown</td>
                    <td>text</td>
                    <td>Markdown 원고를 그대로 보낼 때 markdown</td>
                  </tr>
                  <tr>
                    <td><code>speed</code></td>
                    <td>number</td>
                    <td>1.0</td>
                    <td>읽는 속도 · 0.6~1.6</td>
                  </tr>
                  <tr>
                    <td><code>output_format</code></td>
                    <td>wav · mp3</td>
                    <td>wav</td>
                    <td>결과 파일 형식. 받을 때 format으로도 고를 수 있음</td>
                  </tr>
                  <tr>
                    <td><code>engine</code></td>
                    <td>cosyvoice3 · gptsovits</td>
                    <td>cosyvoice3</td>
                    <td>합성 엔진. 사용 가능 여부는 GET /engines</td>
                  </tr>
                  <tr>
                    <td><code>sync</code></td>
                    <td>boolean</td>
                    <td>false</td>
                    <td>true면 합성 완료까지 기다린 뒤 응답</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              응답의 <code className="inline-code">status</code>는 queued ·
              running · completed · failed 중 하나입니다. 나머지 항목은{" "}
              <a href={`${BASE}/openapi.json`} target="_blank" rel="noreferrer">
                OpenAPI 명세
              </a>
              를 참고하세요.
            </p>
          </section>

          <section id="errors">
            <h2>오류와 재시도</h2>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>상황</th>
                    <th>확인할 것</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>401</td>
                    <td>Authorization 헤더가 없거나 토큰이 틀렸습니다.</td>
                  </tr>
                  <tr>
                    <td>422</td>
                    <td>
                      요청 항목이 형식에 맞지 않습니다. 응답의 detail에 어느 항목인지
                      표시됩니다.
                    </td>
                  </tr>
                  <tr>
                    <td>status: failed</td>
                    <td>작업 정보의 error와 chunks에서 실패한 조각을 확인합니다.</td>
                  </tr>
                  <tr>
                    <td>서버 상태</td>
                    <td>
                      <code>GET /health</code>로 서버와 엔진 상태를 봅니다(토큰
                      불필요).
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>일부 조각만 실패했다면 그 조각만 다시 합성할 수 있습니다.</p>
            <div className="endpoint">
              <span>POST</span>
              <code>/jobs/{"{job_id}"}/retry-chunk</code>
            </div>
            <Code label="curl">{retryCurl}</Code>
          </section>

          <section id="rules">
            <h2>이용 원칙</h2>
            <div className="info-note">
              본인 목소리 또는 당사자의 동의를 받은 목소리만 등록·합성하세요.
              합성한 음성을 공개할 때는 AI로 만든 음성임을 밝혀 주세요. 음성
              스튜디오 안내에 따르면 녹음과 합성은 연구실 서버 안에서 처리되며,
              음성 품질·처리 속도에 대한 공식 평가 수치는 아직 없습니다.
            </div>
            <a href={`${BASE}/`} className="button secondary">
              음성 스튜디오 바로가기 <ArrowUpRight size={14} />
            </a>
          </section>
        </div>
      </div>
    </>
  );
}
