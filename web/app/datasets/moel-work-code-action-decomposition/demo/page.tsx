import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { moelWorkCodePublic } from "@/lib/catalog";
import { DemoPending } from "@/components/dataset-preview";
export const dynamic = "force-dynamic";
export const metadata = { title: "고용노동부 작업코드 행위 분해표 · DEMO" };

// Placeholder until this dataset's DEMO content is decided.
export default async function Demo() {
  if (!moelWorkCodePublic && !(await isAdmin())) notFound();
  return (
    <DemoPending
      title="고용노동부 작업코드 행위 분해표"
      href="/datasets/moel-work-code-action-decomposition"
      overview="/datasets/moel-work-code-action-decomposition/overview"
    />
  );
}
