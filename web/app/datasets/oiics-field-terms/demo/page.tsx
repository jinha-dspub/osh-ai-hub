import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { oiicsTermsPublic } from "@/lib/catalog";
import { DemoPending } from "@/components/dataset-preview";
export const dynamic = "force-dynamic";
export const metadata = { title: "기인물 현장용어–OIICS 후보 매핑 · DEMO" };

// Placeholder until this dataset's DEMO content is decided.
export default async function Demo() {
  if (!oiicsTermsPublic && !(await isAdmin())) notFound();
  return (
    <DemoPending
      title="기인물 현장용어–OIICS 후보 매핑"
      href="/datasets/oiics-field-terms"
      overview="/datasets/oiics-field-terms/overview"
    />
  );
}
