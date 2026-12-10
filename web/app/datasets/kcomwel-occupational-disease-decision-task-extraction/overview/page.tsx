import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { kcomwelTasksPublic } from "@/lib/catalog";
import { DatasetOverview } from "@/components/dataset-overview";
import data from "@/data/overviews/kcomwel-occupational-disease-decision-task-extraction.json";
export const dynamic = "force-dynamic";
export const metadata = { title: "업무상질병 판정서 작업 추출 · 한눈에 보기" };

// Counts from ai-api/scripts/build_overviews.py (web/data/overviews/kcomwel-occupational-disease-decision-task-extraction.json).
export default async function Overview() {
  if (!kcomwelTasksPublic && !(await isAdmin())) notFound();
  return (
    <DatasetOverview
      title="업무상질병 판정서 작업 추출"
      href="/datasets/kcomwel-occupational-disease-decision-task-extraction"
      data={data}
    />
  );
}
