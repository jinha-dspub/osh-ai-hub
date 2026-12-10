import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { ksicPublic } from "@/lib/catalog";
import { DatasetOverview } from "@/components/dataset-overview";
import data from "@/data/overviews/ksic-crosswalk.json";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "업종 분류(KSIC) 표준분류표·분류연계표 · 한눈에 보기",
};

// Counts from ai-api/scripts/build_overviews.py (web/data/overviews/ksic-crosswalk.json).
export default async function Overview() {
  if (!ksicPublic && !(await isAdmin())) notFound();
  return (
    <DatasetOverview
      title="업종 분류(KSIC) 표준분류표·분류연계표"
      href="/datasets/ksic-crosswalk"
      data={data}
    />
  );
}
