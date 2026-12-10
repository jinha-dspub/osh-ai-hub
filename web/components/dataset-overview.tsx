import { DatasetPage, DatasetSection } from "@/components/dataset-page";
import "./dataset-overview.css";

// 한눈에 보기: renders the counts that ai-api/scripts/build_overviews.py precomputed into
// web/data/overviews/<slug>.json. Plain HTML bars and a table heatmap, no client script; hover
// shows the exact value (title) and every chart has a 표로 보기 table.
export type OverviewRow = { label: string; value: number };
export type OverviewChart = {
  id: string;
  title: string;
  kind: string;
  unit: string;
  note?: string;
  rows?: OverviewRow[];
  xs?: string[];
  ys?: string[];
  cells?: number[][];
};
export type Overview = {
  slug: string;
  version: string;
  headline: OverviewRow[];
  charts: OverviewChart[];
};

const fmt = (v: number, unit: string) =>
  unit === "%"
    ? `${v.toLocaleString("ko-KR")}%`
    : `${v.toLocaleString("ko-KR")}${unit}`;

// Sequential blue, light → dark (dataviz reference palette, steps 100–700).
const RAMP = [
  "#cce3fd",
  "#9dc8f7",
  "#6aabf1",
  "#338ced",
  "#2370cd",
  "#1757ac",
  "#0e3d7e",
];

function Bars({ chart }: { chart: OverviewChart }) {
  const rows = chart.rows ?? [];
  const max = Math.max(1, ...rows.map((r) => r.value));
  const scale = chart.unit === "%" ? 100 : max;
  return (
    <ul className="ov-bars">
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}: ${fmt(r.value, chart.unit)}`}>
          <span className="ov-label">{r.label}</span>
          <span className="ov-track" aria-hidden="true">
            <span
              className="ov-bar"
              style={{ width: `${Math.max(0.5, (100 * r.value) / scale)}%` }}
            />
          </span>
          <span className="ov-value">{fmt(r.value, chart.unit)}</span>
        </li>
      ))}
    </ul>
  );
}

function step(value: number, max: number) {
  if (!value) return -1;
  // Square root so small but non-zero cells stay visible next to a few large ones.
  return Math.min(
    RAMP.length - 1,
    Math.floor(Math.sqrt(value / max) * RAMP.length),
  );
}

function Heatmap({ chart }: { chart: OverviewChart }) {
  const xs = chart.xs ?? [];
  const ys = chart.ys ?? [];
  const cells = chart.cells ?? [];
  const max = Math.max(1, ...cells.flat());
  return (
    <>
      <div className="ov-scroll" tabIndex={0} aria-label={`${chart.title} 표`}>
        <table className="ov-heat">
          <thead>
            <tr>
              <th scope="col" />
              {xs.map((x) => (
                <th key={x} scope="col" title={x}>
                  <span>{x}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ys.map((y, yi) => (
              <tr key={y}>
                <th scope="row">{y}</th>
                {xs.map((x, xi) => {
                  const v = cells[yi]?.[xi] ?? 0;
                  const s = step(v, max);
                  return (
                    <td
                      key={x}
                      title={`${y} × ${x}: ${fmt(v, chart.unit)}`}
                      style={
                        s < 0
                          ? undefined
                          : {
                              background: RAMP[s],
                              color: s >= 3 ? "#ffffff" : "var(--osh-ink)",
                            }
                      }
                    >
                      {v ? v.toLocaleString("ko-KR") : ""}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ov-legend" aria-hidden="true">
        <span>적음</span>
        {RAMP.map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
        <span>많음 (가장 큰 칸 {fmt(max, chart.unit)})</span>
      </p>
    </>
  );
}

function DataTable({ chart }: { chart: OverviewChart }) {
  if (chart.kind === "heatmap") return null; // the heatmap is already a table
  return (
    <details className="ov-table">
      <summary>표로 보기</summary>
      <table>
        <thead>
          <tr>
            <th scope="col">항목</th>
            <th scope="col">값</th>
          </tr>
        </thead>
        <tbody>
          {(chart.rows ?? []).map((r) => (
            <tr key={r.label}>
              <td>{r.label}</td>
              <td>{fmt(r.value, chart.unit)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export function DatasetOverview({
  title,
  href,
  data,
}: {
  title: string;
  href: string;
  data: Overview;
}) {
  return (
    <DatasetPage
      badge="한눈에 보기 · 올린 파일에서 센 요약"
      title={title}
      intro={
        <p className="osh-help">
          버전 {data.version}의 파일을 미리 세어 둔 요약입니다. 숫자는 행·코드
          수이며 정확도나 품질 평가가 아닙니다. 막대나 칸에 마우스를 올리면 값이
          보입니다.
        </p>
      }
      actions={[
        { label: "데이터 받기", href: `${href}#download` },
        { label: "자료 소개로", href, secondary: true },
      ]}
    >
      <ul className="ov-tiles">
        {data.headline.map((h) => (
          <li key={h.label}>
            <strong>{h.value.toLocaleString("ko-KR")}</strong>
            <span>{h.label}</span>
          </li>
        ))}
      </ul>
      {data.charts.map((c) => (
        <DatasetSection key={c.id} title={c.title} id={c.id}>
          {c.note && <p className="osh-help">{c.note}</p>}
          {c.kind === "heatmap" ? <Heatmap chart={c} /> : <Bars chart={c} />}
          <DataTable chart={c} />
        </DatasetSection>
      ))}
    </DatasetPage>
  );
}
