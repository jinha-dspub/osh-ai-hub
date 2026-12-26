import Link from "next/link";
import type { ReactNode } from "react";
import "../../design/osh-family/osh-family.css";

// Shared layout of a real dataset intro page under /datasets/<slug>. Section order is fixed
// (docs/DATASET-PAGE-DESIGN-BRIEF.md): header → 데이터 색인 → [미리보기] → 이렇게 활용하세요
// → [dataset-specific sections] → 데이터 받기 → 자료 구성과 한계.

export type DatasetAction = {
  label: string;
  href: string;
  secondary?: boolean;
  download?: boolean;
};

export function DatasetPage({
  badge,
  demo = false,
  title,
  intro,
  stats,
  actions = [],
  children,
}: {
  badge: ReactNode;
  /** Synthetic/sample page: yellow DEMO badge. */
  demo?: boolean;
  title: string;
  intro: ReactNode;
  stats?: ReactNode;
  actions?: readonly DatasetAction[];
  children: ReactNode;
}) {
  return (
    <div className="osh-app">
      <div className="osh-container osh-main">
        <Link className="osh-link" href="/datasets">
          ← 데이터 목록으로
        </Link>
        <header className="osh-section">
          <span className={demo ? "osh-badge osh-badge--demo" : "osh-badge"}>
            {badge}
          </span>
          <h1 className="osh-title">{title}</h1>
          {intro}
          {stats && (
            <p className="osh-copy">
              <strong>{stats}</strong>
            </p>
          )}
          {actions.length > 0 && (
            <div className="osh-actions">
              {actions.map((a) => (
                <a
                  key={a.href}
                  className={
                    a.secondary
                      ? "osh-button osh-button--secondary"
                      : "osh-button"
                  }
                  href={a.href}
                  download={a.download || undefined}
                >
                  {a.label}
                </a>
              ))}
            </div>
          )}
        </header>
        {children}
      </div>
    </div>
  );
}

export function DatasetSection({
  title,
  id,
  children,
}: {
  title: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <section className="osh-section" id={id}>
      <h2 className="osh-heading">{title}</h2>
      {children}
    </section>
  );
}

export type UseCase = { title: string; body: ReactNode };

export function UseCases({
  items,
  children,
}: {
  items: readonly UseCase[];
  children?: ReactNode;
}) {
  return (
    <DatasetSection title="이렇게 활용하세요">
      <div className="osh-grid">
        {items.map((u, i) => (
          <article key={u.title} className="osh-card">
            <h3 className="osh-card-title">
              {i + 1}. {u.title}
            </h3>
            <p>{u.body}</p>
          </article>
        ))}
      </div>
      {children}
    </DatasetSection>
  );
}

export type DownloadFile = {
  label: string;
  href: string;
  file?: string;
  note: ReactNode;
  /** The link opens a page with the files instead of a file. */
  page?: boolean;
};
export type DownloadGroup = {
  id?: string;
  title?: string;
  lead?: ReactNode;
  files: readonly DownloadFile[];
};

export function Downloads({
  groups,
  lead,
  children,
}: {
  groups: readonly DownloadGroup[];
  lead?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <DatasetSection title="데이터 받기" id="download">
      {lead && <p className="osh-copy">{lead}</p>}
      {groups.map((g, gi) => (
        <div
          key={g.id ?? g.title ?? gi}
          className="osh-stack"
          style={{ marginBottom: 32 }}
        >
          {g.title && (
            <h3 className="osh-card-title" id={g.id}>
              {g.title}
            </h3>
          )}
          {g.lead && <p className="osh-copy">{g.lead}</p>}
          <div
            className="osh-table-scroll"
            tabIndex={0}
            role="region"
            aria-label={g.title ?? "내려받을 파일"}
          >
            <table className="osh-table">
              <thead>
                <tr>
                  <th>자료</th>
                  <th>파일</th>
                  <th>내용</th>
                </tr>
              </thead>
              <tbody>
                {g.files.map((f) => (
                  <tr key={f.href}>
                    <td>{f.label}</td>
                    <td>
                      <a className="osh-link" href={f.href} download={!f.page}>
                        {f.file ?? f.href.split("/").pop()}
                      </a>
                    </td>
                    <td>{f.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      {children}
    </DatasetSection>
  );
}

export function Limits({
  children,
  credit,
}: {
  children: ReactNode;
  credit?: ReactNode;
}) {
  return (
    <DatasetSection title="자료 구성과 한계" id="limits">
      {children}
      {credit && <p className="osh-help">{credit}</p>}
    </DatasetSection>
  );
}
