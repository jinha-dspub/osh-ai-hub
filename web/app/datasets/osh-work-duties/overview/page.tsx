import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { workDutiesPublic } from "@/lib/catalog";
import { DatasetOverview } from "@/components/dataset-overview";
import data from "@/data/overviews/osh-work-duties.json";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "작업별 안전보건 법적의무 · 한눈에 보기",
};

// Counts from ai-api/scripts/build_overviews.py (web/data/overviews/osh-work-duties.json).
export default async function Overview() {
  if (!workDutiesPublic && !(await isAdmin())) notFound();
  return (
    <DatasetOverview
      title="작업별 안전보건 법적의무"
      href="/datasets/osh-work-duties"
      data={data}
    />
  );
}
