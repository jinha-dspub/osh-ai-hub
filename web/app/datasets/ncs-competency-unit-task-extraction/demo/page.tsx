import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { ncsTasksPublic } from "@/lib/catalog";
import { DemoPending } from "@/components/dataset-preview";
export const dynamic = "force-dynamic";
export const metadata = { title: "NCS 능력단위 작업 추출 · DEMO" };

// Placeholder until this dataset's DEMO content is decided.
export default async function Demo() {
  if (!ncsTasksPublic && !(await isAdmin())) notFound();
  return (
    <DemoPending
      title="NCS 능력단위 작업 추출"
      href="/datasets/ncs-competency-unit-task-extraction"
      overview="/datasets/ncs-competency-unit-task-extraction/overview"
    />
  );
}
