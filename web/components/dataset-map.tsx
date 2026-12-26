import Link from "next/link";
import { mapNatures, mapSubjects, type Dataset } from "@/lib/catalog";
import { pausedDatasets } from "@/lib/paused-datasets";
import { DatasetCard, DemoBadge, PausedBadge } from "@/components/ui";
import "./dataset-map.css";

// Explicit roles: the phone layout sets display:block, which drops native table semantics.
export function DatasetMap({ datasets }: { datasets: Dataset[] }) {
  const unplaced = datasets.filter((d) => !d.map);
  return (
    <>
      <p className="map-note">
        가로는 자료의 성격, 세로는 다루는 대상입니다. DEMO 표시가 없는 항목은
        실제 자료이며 검수 중입니다.
      </p>
      <table className="dataset-map" role="table">
        <caption className="sr-only">자료 성격과 대상으로 나눈 데이터셋</caption>
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">
              대상
            </th>
            {mapNatures.map((n) => (
              <th role="columnheader" scope="col" key={n.name}>
                {n.name}
                <small>{n.hint}</small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {mapSubjects.map((subject) => (
            <tr role="row" key={subject}>
              <th role="rowheader" scope="row">
                {subject}
              </th>
              {mapNatures.map(({ name }) => {
                const items = datasets.filter(
                  (d) => d.map?.subject === subject && d.map.nature === name,
                );
                return items.length ? (
                  <td role="cell" key={name}>
                    <span className="map-cell-label" aria-hidden="true">
                      {name}
                    </span>
                    {items.map((d) => (
                      <article className="map-item" key={d.slug}>
                        <h3>
                          {pausedDatasets.includes(d.slug) ? (
                            d.title
                          ) : (
                            <Link href={`/datasets/${d.slug}`}>{d.title}</Link>
                          )}
                        </h3>
                        {pausedDatasets.includes(d.slug) && <PausedBadge />}
                        {!d.isReal && <DemoBadge />}
                        <p>{d.description}</p>
                        <div className="tags">
                          {d.tags.map((t) => (
                            <Link
                              key={t}
                              href={`/datasets?tag=${encodeURIComponent(t)}`}
                            >
                              #{t}
                            </Link>
                          ))}
                        </div>
                      </article>
                    ))}
                  </td>
                ) : (
                  <td role="cell" className="map-empty" key={name}>
                    <span className="sr-only">해당 자료 없음</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {unplaced.length > 0 && (
        <section className="map-unplaced">
          <h2>표에 배치하지 않은 자료</h2>
          <div className="dataset-grid">
            {unplaced.map((d) => (
              <DatasetCard dataset={d} key={d.slug} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
