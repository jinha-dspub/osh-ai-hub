import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { moelWorkCodePublic } from "@/lib/catalog";
import { DatasetOverview } from "@/components/dataset-overview";
import data from "@/data/overviews/moel-work-code-action-decomposition.json";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "고용노동부 작업코드 행위 분해표 · 한눈에 보기",
};

// Counts from ai-api/scripts/build_overviews.py (web/data/overviews/moel-work-code-action-decomposition.json).
export default async function Overview() {
  if (!moelWorkCodePublic && !(await isAdmin())) notFound();
  return (
    <DatasetOverview
      title="고용노동부 작업코드 행위 분해표"
      href="/datasets/moel-work-code-action-decomposition"
      data={data}
    />
  );
}
