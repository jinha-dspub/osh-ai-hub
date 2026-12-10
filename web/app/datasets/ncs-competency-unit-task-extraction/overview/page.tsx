import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { ncsTasksPublic } from "@/lib/catalog";
import { DatasetOverview } from "@/components/dataset-overview";
import data from "@/data/overviews/ncs-competency-unit-task-extraction.json";
export const dynamic = "force-dynamic";
export const metadata = { title: "NCS 능력단위 작업 추출 · 한눈에 보기" };

// Counts from ai-api/scripts/build_overviews.py (web/data/overviews/ncs-competency-unit-task-extraction.json).
export default async function Overview() {
  if (!ncsTasksPublic && !(await isAdmin())) notFound();
  return (
    <DatasetOverview
      title="NCS 능력단위 작업 추출"
      href="/datasets/ncs-competency-unit-task-extraction"
      data={data}
    />
  );
}
