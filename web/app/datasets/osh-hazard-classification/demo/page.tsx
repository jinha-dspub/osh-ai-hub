import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { hazardPublic } from "@/lib/catalog";
import { DemoPending } from "@/components/dataset-preview";
export const dynamic = "force-dynamic";
export const metadata = { title: "유해인자 표준분류체계·표준코드(안) · DEMO" };

// Placeholder until this dataset's DEMO content is decided.
export default async function Demo() {
  if (!hazardPublic && !(await isAdmin())) notFound();
  return (
    <DemoPending
      title="유해인자 표준분류체계·표준코드(안)"
      href="/datasets/osh-hazard-classification"
      overview="/datasets/osh-hazard-classification/overview"
    />
  );
}
