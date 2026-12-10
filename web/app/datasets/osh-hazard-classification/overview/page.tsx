import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { hazardPublic } from "@/lib/catalog";
import { DatasetOverview } from "@/components/dataset-overview";
import data from "@/data/overviews/osh-hazard-classification.json";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "유해인자 표준분류체계·표준코드(안) · 한눈에 보기",
};

// Counts from ai-api/scripts/build_overviews.py (web/data/overviews/osh-hazard-classification.json).
export default async function Overview() {
  if (!hazardPublic && !(await isAdmin())) notFound();
  return (
    <DatasetOverview
      title="유해인자 표준분류체계·표준코드(안)"
      href="/datasets/osh-hazard-classification"
      data={data}
    />
  );
}
