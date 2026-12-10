import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { kcomwelTasksPublic } from "@/lib/catalog";
import { DemoPending } from "@/components/dataset-preview";
export const dynamic = "force-dynamic";
export const metadata = { title: "업무상질병 판정서 작업 추출 · DEMO" };

// Placeholder until this dataset's DEMO content is decided.
export default async function Demo() {
  if (!kcomwelTasksPublic && !(await isAdmin())) notFound();
  return (
    <DemoPending
      title="업무상질병 판정서 작업 추출"
      href="/datasets/kcomwel-occupational-disease-decision-task-extraction"
      overview="/datasets/kcomwel-occupational-disease-decision-task-extraction/overview"
    />
  );
}
