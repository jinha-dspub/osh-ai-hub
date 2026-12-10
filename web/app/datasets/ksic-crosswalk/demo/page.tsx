import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { ksicPublic } from "@/lib/catalog";
import { DemoPending } from "@/components/dataset-preview";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "업종 분류(KSIC) 표준분류표·분류연계표 · DEMO",
};

// Placeholder until this dataset's DEMO content is decided.
export default async function Demo() {
  if (!ksicPublic && !(await isAdmin())) notFound();
  return (
    <DemoPending
      title="업종 분류(KSIC) 표준분류표·분류연계표"
      href="/datasets/ksic-crosswalk"
      overview="/datasets/ksic-crosswalk/overview"
    />
  );
}
