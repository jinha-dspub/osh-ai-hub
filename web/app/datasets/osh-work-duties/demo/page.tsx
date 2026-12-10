import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { workDutiesPublic } from "@/lib/catalog";
import { DemoPending } from "@/components/dataset-preview";
export const dynamic = "force-dynamic";
export const metadata = { title: "작업별 안전보건 법적의무 · DEMO" };

// Placeholder until this dataset's DEMO content is decided.
export default async function Demo() {
  if (!workDutiesPublic && !(await isAdmin())) notFound();
  return (
    <DemoPending
      title="작업별 안전보건 법적의무"
      href="/datasets/osh-work-duties"
      overview="/datasets/osh-work-duties/overview"
    />
  );
}
