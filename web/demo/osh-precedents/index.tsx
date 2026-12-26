import { createRoot } from "react-dom/client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import "../../app/globals.css";
import "../../../design/osh-family/osh-family.css";
import "../kosha-guide-graphrag/style.css";
import "./style.css";

declare const __KG_BUILD__: string;
const BASE = "/demo/osh-precedents";
const INTRO = "https://osh.ai.kr/datasets/osh-precedents";
const MAX_CHUNKS = 6;
const MAX_LAWS = 3;

type Link = {
  source: string;
  relation: string;
  target: string;
  target_court: string;
  target_date: string;
  linked: boolean;
};
type Case = {
  case_number: string;
  court: string;
  date: string;
  title: string;
  kind: string;
  instance: string;
  source_url: string;
  laws: { key: string; name: string }[];
  summary: {
    text: string;
    accident: string;
    industry: string;
    deaths: number;
    injuries: number;
  } | null;
};
type Result = Case & {
  chunk_id: string;
  section: string;
  snippet: string;
  more: { chunk_id: string; section: string }[];
  via: string[];
};
type Law = {
  key: string;
  law: string;
  article: string;
  title: string;
  effective: string;
  cited: number;
  cases: number;
  guides: number;
  excerpt?: string;
  text?: string;
  case_numbers?: string[];
  guide_codes?: string[];
};
type Search = {
  query: string;
  kind: string;
  instance: string;
  page: number;
  pages: number;
  total: number;
  semantic: "on" | "down";
  highlight: string[];
  expansion: { from: string; to: string; kind: string }[];
  missing: string[];
  results: Result[];
  laws: Law[];
  links: Link[];
};
type Chunk = {
  chunk_id: string;
  case_number: string;
  section: string;
  text: string;
  position: number;
  case_chunks: number;
  previous: string | null;
  next: string | null;
  outline: { chunk_id: string; section: string }[];
  case: Case;
  holdings: { law: string; article: string; summary: string }[];
  sentences: { defendant: string; text: string }[];
  links: Link[];
};
type Answer = {
  statements: { text: string; cites: string[] }[];
  insufficient: boolean;
  note: string;
  dropped: number;
  sources: Record<
    string,
    | { type: "case"; chunk_id: string; case_number: string; label: string }
    | { type: "law"; key: string; label: string }
  >;
};
type Status = {
  cases: number;
  chunks: number;
  years: [string, string];
  kinds: string[];
  instances: string[];
};

const examples = [
  "아시바에서 추락",
  "안전난간 미설치 원청 책임",
  "중대재해처벌법 경영책임자 의무",
  "과로 뇌출혈 업무상 재해",
  "2025도15060",
];

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}/api/${path}`, init);
  const body = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) throw new Error(body.error || `요청 실패 (${res.status})`);
  return body;
}
const message = (e: unknown, fallback: string) =>
  e instanceof Error ? e.message : fallback;
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function Highlight({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>;
  const re = new RegExp(`(${words.map(escapeRegExp).join("|")})`, "gi");
  return (
    <>
      {text
        .split(re)
        .map((part, i) =>
          i % 2 ? <mark key={i}>{part}</mark> : <span key={i}>{part}</span>,
        )}
    </>
  );
}

function fromUrl() {
  const p = new URLSearchParams(location.search);
  return {
    q: p.get("q") ?? "",
    kind: p.get("kind") ?? "",
    instance: p.get("instance") ?? "",
    page: Math.max(1, Number.parseInt(p.get("page") ?? "1", 10) || 1),
  };
}
// The address the visitor arrived with, read once.
const first = fromUrl();

function toggled(list: string[], id: string, max: number) {
  if (list.includes(id)) return list.filter((x) => x !== id);
  return list.length >= max ? list : [...list, id];
}

function App() {
  const [q, setQ] = useState(first.q);
  const [kind, setKind] = useState(first.kind);
  const [instance, setInstance] = useState(first.instance);
  const [status, setStatus] = useState<Status | null>(null);
  const [data, setData] = useState<Search | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [pickedLaws, setPickedLaws] = useState<string[]>([]);
  const [open, setOpen] = useState<
    Record<string, Chunk | "loading" | undefined>
  >({});
  const [lawOpen, setLawOpen] = useState<
    Record<string, Law | "loading" | undefined>
  >({});
  const [question, setQuestion] = useState(first.q);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState("");
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<Status>("status")
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);

  async function run(
    query: string,
    k: string,
    inst: string,
    page: number,
    push = true,
  ) {
    const trimmed = query.trim();
    if (!trimmed) {
      setError("검색어를 적어 주세요.");
      return;
    }
    setLoading(true);
    setError("");
    setAnswer(null);
    setAskError("");
    try {
      const p = new URLSearchParams({ q: trimmed, page: String(page) });
      if (k) p.set("kind", k);
      if (inst) p.set("instance", inst);
      const got = await api<Search>(`search?${p}`);
      setData(got);
      setOpen({});
      setLawOpen({});
      setPicked(got.results.slice(0, MAX_CHUNKS).map((r) => r.chunk_id));
      setPickedLaws([]);
      setQuestion(trimmed);
      if (push) history.replaceState(null, "", `${BASE}/?${p}`);
      if (page > 1) resultsRef.current?.scrollIntoView({ block: "start" });
    } catch (e) {
      setData(null);
      setError(message(e, "검색에 실패했습니다."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (first.q)
      queueMicrotask(
        () => void run(first.q, first.kind, first.instance, first.page, false),
      );
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    void run(q, kind, instance, 1);
  }
  function searchFor(text: string) {
    setQ(text);
    setKind("");
    setInstance("");
    window.scrollTo({ top: 0 });
    void run(text, "", "", 1);
  }

  // Each result keeps one open excerpt, keyed by its case number.
  async function show(caseNumber: string, chunkId: string) {
    setOpen((o) => ({ ...o, [caseNumber]: "loading" }));
    try {
      const got = await api<Chunk>(`chunk/${encodeURIComponent(chunkId)}`);
      setOpen((o) => ({ ...o, [caseNumber]: got }));
    } catch (e) {
      setOpen((o) => ({ ...o, [caseNumber]: undefined }));
      setError(message(e, "판결문을 불러오지 못했습니다."));
    }
  }

  async function toggleLaw(key: string) {
    if (lawOpen[key]) {
      setLawOpen((o) => ({ ...o, [key]: undefined }));
      return;
    }
    setLawOpen((o) => ({ ...o, [key]: "loading" }));
    try {
      const got = await api<Law>(`law/${encodeURIComponent(key)}`);
      setLawOpen((o) => ({ ...o, [key]: got }));
    } catch (e) {
      setLawOpen((o) => ({ ...o, [key]: undefined }));
      setError(message(e, "조문을 불러오지 못했습니다."));
    }
  }

  async function ask() {
    setAsking(true);
    setAskError("");
    setAnswer(null);
    try {
      setAnswer(
        await api<Answer>("answer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            질문: question.trim(),
            발췌: picked,
            조문: pickedLaws,
          }),
        }),
      );
    } catch (e) {
      setAskError(message(e, "AI 답변에 실패했습니다."));
    } finally {
      setAsking(false);
    }
  }

  const words = data?.highlight ?? [];
  const sourceLabel = (cite: string) =>
    `${cite} ${answer?.sources[cite]?.label ?? ""}`;
  const jumpTo = (cite: string) => {
    const s = answer?.sources[cite];
    if (!s) return;
    const el = document.getElementById(
      s.type === "case" ? `case-${s.case_number}` : `law-${s.key}`,
    );
    el?.scrollIntoView({ block: "center" });
    el?.focus();
  };

  return (
    <div className="osh-app">
      <a className="osh-skip" href="#main">
        본문으로 건너뛰기
      </a>
      <header className="osh-header">
        <div className="osh-header-inner">
          <a className="osh-brand" href={INTRO}>
            <span className="osh-brand-mark" aria-hidden="true" />
            OSH AI Hub · 자료 소개
          </a>
          <span className="osh-badge">실제 자료 · 검토 중</span>
        </div>
      </header>
      <main className="osh-main" id="main">
        <div className="osh-container">
          <section className="osh-intro">
            <h1 className="osh-title">산업안전 판례 검색</h1>
            <p className="osh-copy">
              산업안전보건법 위반, 업무상과실치사상, 산재 손해배상 등 공개
              판결문 {status ? status.cases : 169}건
              {status ? `(${status.years[0]}~${status.years[1]}년 선고)` : ""}을
              현장 말로 검색합니다. 판결마다 인용한 법령 조문과 원심·참조 판례를
              함께 보여 줍니다. 원하면 선택한 판결문 발췌와 조문만 근거로
              AI(Claude)가 짧게 답합니다.
            </p>
          </section>

          <form
            className="osh-panel kg-search pc-search"
            role="search"
            onSubmit={submit}
          >
            <label className="osh-field kg-grow">
              <span className="osh-label">검색어 또는 사건번호</span>
              <input
                className="osh-input"
                type="search"
                value={q}
                maxLength={200}
                placeholder="예: 안전난간 미설치 원청 책임"
                onChange={(e) => setQ(e.target.value)}
                required
              />
            </label>
            <label className="osh-field">
              <span className="osh-label">종류</span>
              <select
                className="osh-input"
                value={kind}
                onChange={(e) => setKind(e.target.value)}
              >
                <option value="">전체</option>
                {(status?.kinds ?? []).map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label className="osh-field">
              <span className="osh-label">심급</span>
              <select
                className="osh-input"
                value={instance}
                onChange={(e) => setInstance(e.target.value)}
              >
                <option value="">전체</option>
                {(status?.instances ?? []).map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <div className="osh-actions kg-actions">
              <button className="osh-button" type="submit" disabled={loading}>
                {loading ? "검색 중…" : "검색"}
              </button>
            </div>
            <p className="osh-help kg-examples">
              예시:{" "}
              {examples.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  className="kg-chip"
                  onClick={() => searchFor(ex)}
                >
                  {ex}
                </button>
              ))}
            </p>
          </form>

          {error && (
            <p className="osh-note osh-note--error" role="alert">
              {error}
            </p>
          )}

          {data && (
            <div className="kg-layout" ref={resultsRef}>
              <div className="kg-results">
                <p className="osh-copy kg-summary" aria-live="polite">
                  “{data.query}”에 맞는 판결 <strong>{data.total}</strong>건을
                  관련도순으로 보여 줍니다
                  {data.kind || data.instance
                    ? ` (${[data.kind, data.instance].filter(Boolean).join(" · ")})`
                    : ""}
                  .
                  {data.semantic === "on"
                    ? " 낱말 일치와 의미(벡터) 검색을 합쳤습니다."
                    : " 의미 검색 서버가 응답하지 않아 낱말 일치만 썼습니다."}
                  {data.expansion.length > 0 && (
                    <>
                      {" "}
                      이런 말로도 찾았습니다:{" "}
                      {data.expansion.map((x) => (
                        <span className="kg-expand" key={`${x.from}-${x.to}`}>
                          {x.from} → {x.to}
                          <small> {x.kind}</small>
                        </span>
                      ))}
                    </>
                  )}
                  {data.missing.length > 0 && (
                    <>
                      {" "}
                      판결문 169건에 없는 말:{" "}
                      {data.missing.map((word) => `‘${word}’`).join(", ")}
                    </>
                  )}
                </p>

                {data.results.length === 0 ? (
                  <p className="osh-note">
                    맞는 판결이 없습니다. 다른 말로 바꾸거나 종류·심급을
                    ‘전체’로 해 보세요.
                  </p>
                ) : (
                  <>
                    <section
                      className="osh-card kg-ai"
                      aria-labelledby="ai-title"
                    >
                      <h2 className="osh-card-title" id="ai-title">
                        AI 답변{" "}
                        <span className="osh-badge">
                          Claude · 선택한 근거만
                        </span>
                      </h2>
                      <p className="osh-help">
                        체크한 판결문 발췌(최대 {MAX_CHUNKS}개)와 조문(최대{" "}
                        {MAX_LAWS}개)만 읽고 답합니다. 문장마다 근거 번호가
                        붙고, 근거가 확인되지 않는 문장은 표시하지 않습니다.
                        질문은 저장하지 않으며 하루 이용 한도가 있습니다. 법률
                        자문이 아닌 자료 요약입니다.
                      </p>
                      <div className="kg-ask">
                        <label className="osh-field kg-grow">
                          <span className="osh-label">질문</span>
                          <input
                            className="osh-input"
                            value={question}
                            maxLength={300}
                            onChange={(e) => setQuestion(e.target.value)}
                          />
                        </label>
                        <div className="osh-actions kg-actions">
                          <button
                            type="button"
                            className="osh-button"
                            disabled={
                              asking ||
                              !picked.length ||
                              question.trim().length < 2
                            }
                            onClick={() => void ask()}
                          >
                            {asking
                              ? "답변 만드는 중…"
                              : `발췌 ${picked.length}개로 답변`}
                          </button>
                        </div>
                      </div>
                      {askError && (
                        <p className="osh-note osh-note--error" role="alert">
                          {askError}
                        </p>
                      )}
                      {answer && (
                        <div className="kg-answer" aria-live="polite">
                          {answer.statements.length > 0 && (
                            <ol>
                              {answer.statements.map((s, i) => (
                                <li key={i}>
                                  {s.text}{" "}
                                  {s.cites.map((c) => (
                                    <button
                                      key={c}
                                      type="button"
                                      className="kg-cite"
                                      title={sourceLabel(c)}
                                      onClick={() => jumpTo(c)}
                                    >
                                      {c}
                                    </button>
                                  ))}
                                </li>
                              ))}
                            </ol>
                          )}
                          {answer.insufficient && (
                            <p className="osh-note">
                              선택한 자료만으로는 충분히 답하지 못했습니다.
                              {answer.note ? ` ${answer.note}` : ""} 발췌나
                              조문을 바꿔 보세요.
                            </p>
                          )}
                          {answer.dropped > 0 && (
                            <p className="osh-help">
                              근거가 확인되지 않은 문장 {answer.dropped}개는
                              표시하지 않았습니다.
                            </p>
                          )}
                          <p className="osh-help">
                            근거:{" "}
                            {Object.keys(answer.sources)
                              .map(sourceLabel)
                              .join(" · ")}
                          </p>
                        </div>
                      )}
                    </section>

                    <ol className="kg-list">
                      {data.results.map((r, i) => (
                        <ResultItem
                          key={r.case_number}
                          r={r}
                          n={(data.page - 1) * 10 + i + 1}
                          words={words}
                          detail={open[r.case_number]}
                          picked={picked}
                          onPick={(id) =>
                            setPicked((p) => toggled(p, id, MAX_CHUNKS))
                          }
                          onShow={(id) => void show(r.case_number, id)}
                          onClose={() =>
                            setOpen((o) => ({
                              ...o,
                              [r.case_number]: undefined,
                            }))
                          }
                          onCase={searchFor}
                        />
                      ))}
                    </ol>
                  </>
                )}

                {data.pages > 1 && (
                  <nav
                    className="osh-actions kg-pager"
                    aria-label="결과 페이지"
                  >
                    <button
                      type="button"
                      className="osh-button osh-button--secondary"
                      disabled={data.page <= 1 || loading}
                      onClick={() =>
                        void run(
                          data.query,
                          data.kind,
                          data.instance,
                          data.page - 1,
                        )
                      }
                    >
                      ← 이전
                    </button>
                    <span className="osh-help">
                      {data.page} / {data.pages}
                    </span>
                    <button
                      type="button"
                      className="osh-button osh-button--secondary"
                      disabled={data.page >= data.pages || loading}
                      onClick={() =>
                        void run(
                          data.query,
                          data.kind,
                          data.instance,
                          data.page + 1,
                        )
                      }
                    >
                      다음 →
                    </button>
                  </nav>
                )}
              </div>

              <aside className="kg-side" aria-label="관련 조문과 판례">
                <section className="osh-card">
                  <h2 className="osh-card-title">관련 법령 조문</h2>
                  <p className="osh-help">
                    위쪽 판결들이 많이 인용한 조문의 현행 본문입니다. 판결 당시
                    조문과 다를 수 있습니다. 체크하면 AI 답변의 근거에
                    들어갑니다.
                  </p>
                  {data.laws.length === 0 ? (
                    <p className="osh-help">
                      본문을 볼 수 있는 조문이 없습니다.
                    </p>
                  ) : (
                    <ul className="kg-laws">
                      {data.laws.map((l) => {
                        const state = lawOpen[l.key];
                        const full = state !== "loading" ? state : undefined;
                        return (
                          <li key={l.key} id={`law-${l.key}`} tabIndex={-1}>
                            <label className="kg-pick">
                              <input
                                type="checkbox"
                                checked={pickedLaws.includes(l.key)}
                                disabled={
                                  !pickedLaws.includes(l.key) &&
                                  pickedLaws.length >= MAX_LAWS
                                }
                                onChange={() =>
                                  setPickedLaws((p) =>
                                    toggled(p, l.key, MAX_LAWS),
                                  )
                                }
                              />
                              <strong>
                                {l.law} {l.article}
                              </strong>
                            </label>
                            <p className="osh-help">
                              {l.title} · 이 결과의 판결 {l.cited}건이 인용
                              {l.guides
                                ? ` · KOSHA GUIDE ${l.guides}편이 인용`
                                : ""}
                            </p>
                            <p className="kg-excerpt">
                              {full
                                ? full.text
                                : `${l.excerpt}${(l.excerpt?.length ?? 0) >= 200 ? "…" : ""}`}
                            </p>
                            <button
                              type="button"
                              className="osh-link kg-inline"
                              onClick={() => void toggleLaw(l.key)}
                            >
                              {state === "loading"
                                ? "불러오는 중…"
                                : full
                                  ? "조문 접기"
                                  : "조문 전체 보기"}
                            </button>
                            {full?.guide_codes &&
                              full.guide_codes.length > 0 && (
                                <p className="osh-help">
                                  이 조문을 인용한 KOSHA GUIDE:{" "}
                                  {full.guide_codes.join(", ")}
                                  {l.guides > full.guide_codes.length
                                    ? ` 외 ${l.guides - full.guide_codes.length}편`
                                    : ""}
                                </p>
                              )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>

                <section className="osh-card">
                  <h2 className="osh-card-title">이어지는 판례</h2>
                  <p className="osh-help">
                    결과 판결의 원심(1·2심)과, 판결문이 인용한 판례입니다. 파란
                    사건번호는 이 자료에 있어 바로 열립니다.
                  </p>
                  <Links links={data.links} onCase={searchFor} withSource />
                </section>
              </aside>
            </div>
          )}

          <section className="osh-section kg-notes">
            <h2 className="osh-heading">알아 둘 것</h2>
            <ul className="osh-copy">
              <li>
                대법원 사법정보공개포털의 공개 판결문 일부입니다. 산업안전 판례
                전체가 아니므로 건수로 경향을 판단하지 마세요.
              </li>
              <li>
                발췌에는 당사자의 주장이나 원심 판단을 옮긴 부분도 있습니다.
                앞뒤 구간과 원문을 함께 확인하세요.
              </li>
              <li>
                ‘AI 사건 요약’과 ‘AI가 정리한 판단 요지’는 사람이 검수하지
                않았습니다. 검색과 AI 답변의 근거로 쓰지 않습니다.
              </li>
              <li>
                AI 답변은 선택한 발췌와 조문의 요약이며 법률 자문이 아닙니다.
              </li>
            </ul>
            <p className="osh-help">
              자료: 산업안전 판례 데이터 1.0.1 (연세대학교 산업보건연구소,
              2026-12-26) · 화면 {__KG_BUILD__}
            </p>
          </section>
        </div>
      </main>
      <footer className="osh-footer">
        <div className="osh-container">
          <a className="osh-link" href={INTRO}>
            자료 소개와 이용 조건
          </a>
        </div>
      </footer>
    </div>
  );
}

function Links({
  links,
  onCase,
  withSource = false,
}: {
  links: Link[];
  onCase: (n: string) => void;
  withSource?: boolean;
}) {
  if (!links.length)
    return <p className="osh-help">이어지는 판례가 없습니다.</p>;
  return (
    <ul className="pc-links">
      {links.map((l) => (
        <li key={`${l.source}-${l.target}`}>
          {withSource && <span className="osh-help">{l.source}의 </span>}
          <span className="kg-rel">{l.relation}</span>{" "}
          {l.linked ? (
            <button
              type="button"
              className="kg-chip"
              onClick={() => onCase(l.target)}
            >
              {l.target}
            </button>
          ) : (
            <span>{l.target}</span>
          )}
          <small className="osh-help">
            {" "}
            {l.target_court} {l.target_date}
            {l.linked ? "" : " · 이 자료에 없음"}
          </small>
        </li>
      ))}
    </ul>
  );
}

function ResultItem({
  r,
  n,
  words,
  detail,
  picked,
  onPick,
  onShow,
  onClose,
  onCase,
}: {
  r: Result;
  n: number;
  words: string[];
  detail: Chunk | "loading" | undefined;
  picked: string[];
  onPick: (id: string) => void;
  onShow: (id: string) => void;
  onClose: () => void;
  onCase: (n: string) => void;
}) {
  const full = detail !== "loading" ? detail : undefined;
  const pickBox = (id: string, label: string) => (
    <label className="kg-pick">
      <input
        type="checkbox"
        checked={picked.includes(id)}
        disabled={!picked.includes(id) && picked.length >= MAX_CHUNKS}
        onChange={() => onPick(id)}
      />
      {label}
    </label>
  );
  return (
    <li
      className="osh-card kg-result"
      id={`case-${r.case_number}`}
      tabIndex={-1}
    >
      <div className="kg-result-head">
        <span className="kg-n">{n}</span>
        <div className="kg-grow">
          <h3 className="osh-card-title">
            {r.court} {r.case_number}
          </h3>
          <p className="osh-help">
            <span className="osh-badge">{r.kind}</span> {r.instance} · {r.date}{" "}
            선고 · {r.title}
          </p>
        </div>
        {pickBox(r.chunk_id, "AI 근거")}
      </div>
      {r.summary && (
        <p className="pc-summary">
          <span className="osh-badge">AI 사건 요약 · 검수 전</span>{" "}
          {r.summary.text}
        </p>
      )}
      <p className="kg-snippet">
        <strong>[{r.section}]</strong>{" "}
        <Highlight text={r.snippet} words={words} />
      </p>
      {r.more.length > 0 && (
        <p className="osh-help">
          이 판결의 다른 맞는 부분:{" "}
          {r.more.map((m, i) => (
            <button
              key={m.chunk_id}
              type="button"
              className="kg-chip"
              onClick={() => onShow(m.chunk_id)}
            >
              {i + 1}. {m.section}
            </button>
          ))}
        </p>
      )}
      {r.laws.length > 0 && (
        <p className="osh-help">
          인용 조문: {r.laws.map((l) => l.name).join(" · ")}
        </p>
      )}
      <div className="osh-actions">
        <button
          type="button"
          className="osh-button osh-button--secondary"
          aria-expanded={Boolean(full)}
          onClick={() => (detail ? onClose() : onShow(r.chunk_id))}
        >
          {detail === "loading"
            ? "불러오는 중…"
            : full
              ? "판결문 닫기"
              : "판결문 펼치기"}
        </button>
        {r.source_url && (
          <a
            className="osh-link"
            href={r.source_url}
            target="_blank"
            rel="noreferrer"
          >
            법원 원문 보기 ↗
          </a>
        )}
      </div>
      {full && (
        <div className="kg-detail">
          <p className="osh-help">
            목차:{" "}
            {full.outline.map((o) => (
              <button
                key={o.chunk_id}
                type="button"
                className="kg-chip"
                onClick={() => onShow(o.chunk_id)}
              >
                {o.section}
              </button>
            ))}
          </p>
          <p className="osh-help">
            {full.section} · {full.position}/{full.case_chunks} 구간{" "}
            {pickBox(full.chunk_id, "이 구간을 AI 근거로")}
          </p>
          <pre className="kg-text">
            <Highlight text={full.text} words={words} />
          </pre>
          <div className="osh-actions">
            <button
              type="button"
              className="osh-button osh-button--secondary"
              disabled={!full.previous}
              onClick={() => full.previous && onShow(full.previous)}
            >
              ← 앞 구간
            </button>
            <button
              type="button"
              className="osh-button osh-button--secondary"
              disabled={!full.next}
              onClick={() => full.next && onShow(full.next)}
            >
              다음 구간 →
            </button>
          </div>
          {full.sentences.length > 0 && (
            <>
              <h4 className="pc-sub">선고된 형 (주문에서 규칙으로 추출)</h4>
              <ul>
                {full.sentences.map((s, i) => (
                  <li key={i}>
                    {s.defendant}: {s.text}
                  </li>
                ))}
              </ul>
            </>
          )}
          {full.holdings.length > 0 && (
            <>
              <h4 className="pc-sub">
                AI가 정리한 판단 요지 <span className="osh-badge">검수 전</span>
              </h4>
              <ul>
                {full.holdings.map((h, i) => (
                  <li key={i}>
                    <strong>
                      {h.law} {h.article}
                    </strong>{" "}
                    {h.summary}
                  </li>
                ))}
              </ul>
            </>
          )}
          {full.links.length > 0 && (
            <>
              <h4 className="pc-sub">원심과 인용 판례</h4>
              <Links links={full.links} onCase={onCase} />
            </>
          )}
        </div>
      )}
    </li>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
