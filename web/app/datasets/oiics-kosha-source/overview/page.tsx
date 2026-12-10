import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { oiicsPublic } from "@/lib/catalog";
import { DatasetOverview } from "@/components/dataset-overview";
import data from "@/data/overviews/oiics-kosha-source.json";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "기인물 분류 OIICS–KOSHA 매핑표 · 한눈에 보기",
};

// Counts from ai-api/scripts/build_overviews.py (web/data/overviews/oiics-kosha-source.json).
export default async function Overview() {
  if (!oiicsPublic && !(await isAdmin())) notFound();
  return (
    <DatasetOverview
      title="기인물 분류 OIICS–KOSHA 매핑표"
      href="/datasets/oiics-kosha-source"
      data={data}
    />
  );
}
