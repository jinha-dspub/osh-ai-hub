import Link from "next/link";
import "./dataset-map.css";

// Tags shared by several datasets come first; the rest stay folded so the table is near the top.
export function TagFilter({
  counts,
  selected,
  href,
}: {
  counts: [string, number][];
  selected: string[];
  href: (tags: string[]) => string;
}) {
  const shared = counts.filter(([, n]) => n > 1);
  const single = counts.filter(([, n]) => n === 1);
  const chips = (items: [string, number][]) => (
    <div className="tag-chips">
      {items.map(([tag, n]) => {
        const on = selected.includes(tag);
        return (
          <Link
            key={tag}
            href={href(
              on ? selected.filter((t) => t !== tag) : [...selected, tag],
            )}
            aria-current={on ? "true" : undefined}
            aria-label={`${tag} 태그 ${on ? "해제" : "선택"}, ${n}개 자료`}
          >
            #{tag} <span>{n}</span>
          </Link>
        );
      })}
    </div>
  );
  return (
    <section className="tag-filter" aria-labelledby="tag-filter-title">
      <h2 id="tag-filter-title">태그로 찾기</h2>
      <p>여러 개를 고르면 고른 태그가 모두 달린 자료만 보여줍니다.</p>
      {chips(shared)}
      {single.length > 0 && (
        <details open={single.some(([tag]) => selected.includes(tag))}>
          <summary>자료 1개에만 달린 태그 {single.length}개 더 보기</summary>
          {chips(single)}
        </details>
      )}
    </section>
  );
}
