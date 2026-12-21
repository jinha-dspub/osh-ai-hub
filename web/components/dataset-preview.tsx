import Link from "next/link";
import { DatasetSection } from "@/components/dataset-page";
import "../../design/osh-family/osh-family.css";

// 미리보기: a few real rows per table, precomputed by ai-api/scripts/build_previews.py into
// web/data/previews/<slug>.json (columns already in the public download, long cells cut).

export type PreviewTable = {
  name: string;
  file: string;
  total: number;
  pick: string;
  columns: string[];
  rows: string[][];
};

export function DataPreview({
  data,
  note,
}: {
  data: { tables: readonly PreviewTable[] };
  /** Replaces the default "실제 자료 일부" line, e.g. for a synthetic example. */
  note?: string;
}) {
  return (
    <DatasetSection title="미리보기" id="preview">
      <p className="osh-copy">
        {note ??
          "DEMO 미리보기 · 실제 자료 일부. 정해 둔 규칙으로 고른 몇 행이며 대표성을 주장하지 않습니다. 긴 칸은 잘랐고, 여러 값은 ‘·’로 이었습니다."}
      </p>
      {data.tables.map((t) => (
        <div key={t.name} className="osh-stack" style={{ marginBottom: 32 }}>
          <h3 className="osh-card-title">
            {t.name}{" "}
            <span className="osh-help" style={{ fontWeight: 400 }}>
              {t.file} · 전체 {t.total.toLocaleString("ko-KR")}행 중{" "}
              {t.rows.length}행
            </span>
          </h3>
          <div
            className="osh-table-scroll"
            tabIndex={0}
            role="region"
            aria-label={`미리보기: ${t.name} ${t.rows.length}행`}
          >
            <table className="osh-table">
              <caption>고른 방법: {t.pick}</caption>
              <thead>
                <tr>
                  {t.columns.map((c) => (
                    <th key={c} scope="col">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((v, j) => (
                      <td key={j}>
                        {v.length > 30 ? (
                          // Long text wraps in a bounded column instead of widening the table.
                          <div
                            style={{
                              minWidth: "14em",
                              maxWidth: "26em",
                              whiteSpace: "normal",
                            }}
                          >
                            {v}
                          </div>
                        ) : (
                          v || "—"
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </DatasetSection>
  );
}

/** Placeholder for a dataset's DEMO screen until its content is decided. */
export function DemoPending({
  title,
  href,
  overview,
}: {
  title: string;
  href: string;
  overview?: string;
}) {
  return (
    <div className="osh-app">
      <div className="osh-container osh-main">
        <Link className="osh-link" href={href}>
          ← 자료 소개로
        </Link>
        <header className="osh-section">
          <span className="osh-badge osh-badge--demo">DEMO · 준비 중</span>
          <h1 className="osh-title">{title} · DEMO</h1>
          <p className="osh-copy">
            이 자료로 무엇을 해 볼 수 있는지 보여 주는 DEMO 화면을 준비하고
            있습니다. 아직 동작하는 기능은 없습니다.
          </p>
          <p className="osh-copy">
            지금은 자료 소개의 미리보기와 데이터 받기
            {overview ? ", 한눈에 보기" : ""}를 이용해 주세요.
          </p>
          <div className="osh-actions">
            <a className="osh-button" href={`${href}#preview`}>
              미리보기
            </a>
            <a
              className="osh-button osh-button--secondary"
              href={`${href}#download`}
            >
              데이터 받기
            </a>
            {overview && (
              <a className="osh-button osh-button--secondary" href={overview}>
                한눈에 보기
              </a>
            )}
          </div>
        </header>
      </div>
    </div>
  );
}
