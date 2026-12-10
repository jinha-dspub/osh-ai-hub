import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { ksco8TasksPublic } from "@/lib/catalog";
import { DemoPending } from "@/components/dataset-preview";
export const dynamic = "force-dynamic";
export const metadata = { title: "한국표준직업분류 해설서 작업 추출 · DEMO" };

// Placeholder until this dataset's DEMO content is decided.
export default async function Demo() {
  if (!ksco8TasksPublic && !(await isAdmin())) notFound();
  return (
    <DemoPending
      title="한국표준직업분류 해설서 작업 추출"
      href="/datasets/ksco8-explanatory-task-extraction"
      overview="/datasets/ksco8-explanatory-task-extraction/overview"
    />
  );
}
