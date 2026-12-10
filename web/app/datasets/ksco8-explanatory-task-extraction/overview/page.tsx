import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { ksco8TasksPublic } from "@/lib/catalog";
import { DatasetOverview } from "@/components/dataset-overview";
import data from "@/data/overviews/ksco8-explanatory-task-extraction.json";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "한국표준직업분류 해설서 작업 추출 · 한눈에 보기",
};

// Counts from ai-api/scripts/build_overviews.py (web/data/overviews/ksco8-explanatory-task-extraction.json).
export default async function Overview() {
  if (!ksco8TasksPublic && !(await isAdmin())) notFound();
  return (
    <DatasetOverview
      title="한국표준직업분류 해설서 작업 추출"
      href="/datasets/ksco8-explanatory-task-extraction"
      data={data}
    />
  );
}
