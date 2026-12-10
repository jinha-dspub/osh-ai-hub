import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { oiicsPublic } from "@/lib/catalog";
import { DemoPending } from "@/components/dataset-preview";
export const dynamic = "force-dynamic";
export const metadata = { title: "기인물 분류 OIICS–KOSHA 매핑표 · DEMO" };

// Placeholder until this dataset's DEMO content is decided.
export default async function Demo() {
  if (!oiicsPublic && !(await isAdmin())) notFound();
  return (
    <DemoPending
      title="기인물 분류 OIICS–KOSHA 매핑표"
      href="/datasets/oiics-kosha-source"
      overview="/datasets/oiics-kosha-source/overview"
    />
  );
}
