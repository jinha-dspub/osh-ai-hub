import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { oiicsTermsPublic } from "@/lib/catalog";
import { DatasetOverview } from "@/components/dataset-overview";
import data from "@/data/overviews/oiics-field-terms.json";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "기인물 현장용어–OIICS 후보 매핑 · 한눈에 보기",
};

// Counts from ai-api/scripts/build_overviews.py (web/data/overviews/oiics-field-terms.json).
export default async function Overview() {
  if (!oiicsTermsPublic && !(await isAdmin())) notFound();
  return (
    <DatasetOverview
      title="기인물 현장용어–OIICS 후보 매핑"
      href="/datasets/oiics-field-terms"
      data={data}
    />
  );
}
