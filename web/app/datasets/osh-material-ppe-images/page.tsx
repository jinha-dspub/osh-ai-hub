import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { materialPpePublic } from "@/lib/catalog";
import {
  DataIndex,
  type IndexSource,
  type IndexTable,
} from "@/components/data-index";
import { DataPreview } from "@/components/dataset-preview";
import preview from "@/data/previews/osh-material-ppe-images.json";
import {
  DatasetPage,
  DatasetSection,
  Downloads,
  Limits,
  UseCases,
} from "@/components/dataset-page";
export const dynamic = "force-dynamic";
export const metadata = { title: "산업재해 기인물·보호구 이미지" };

// Facts from the delivered package (README, QUALITY, ACCESS, dataset.json). The DEMO is the
// package's own static app (ai-api/app/static_packages.py). Files are 60-second signed links from a
// private bucket, dataset only (scripts/upload_safetybread_storage.py, SPLIT). See
// docs/HIGHWAY-PPE-EXPOSURE-INTAKE-REVIEW.md.
const indexTables: readonly IndexTable[] = [
  {
    name: "합성 이미지",
    size: "4,824행",
    row: "합성 이미지 1장: 기준 원본, 크기, 프롬프트, 시드 등 생성 조건",
    source: "생성 기록",
  },
  {
    name: "원본 묶음",
    size: "1,608행",
    row: "원본 1장: 기인물 코드와 환경 난이도, 또는 보호구 부위와 착용 상태",
    source: "폴더 구조와 화면 데이터",
  },
  {
    name: "마스크 객체",
    size: "162행",
    row: "물체 1개: 마스크, 투명 배경 이미지, 경계 상자",
    source: "마스크에서 계산",
  },
  {
    name: "기인물 코드 · KOSHA 대응 · 보호구 항목",
    size: "표 3개",
    row: "OIICS 코드와 명칭, KOSHA 기인물 분류 대응, 보호구 23종의 정의와 근거 조항",
    source: "코드표와 보호구 정의 자료",
  },
];
const indexSources: readonly IndexSource[] = [
  {
    name: "기인물·보호구 원본 사진",
    got: "제공자와 수집일 미확인",
    terms: "이용·재배포 조건 미확인",
  },
  {
    name: "기인물 코드표와 OIICS–KOSHA 대응표",
    got: "제공자와 수집일 미확인",
    terms: "이용 조건 미확인",
  },
];

export default async function MaterialPpePage() {
  if (!materialPpePublic && !(await isAdmin())) notFound();
  return (
    <DatasetPage
      badge="합성 이미지와 실제 사진 · 초안 · 2026-12-24"
      title="산업재해 기인물·보호구 이미지"
      intro={
        <>
          <p className="osh-copy">
            재해를 일으킨 물건(기인물)과 보호구를 알아보는 AI를 준비할 때 쓰는
            이미지 자료입니다. 원본 사진을 바탕으로 만든 합성 이미지, 물체
            윤곽을 딴 마스크, OIICS·KOSHA 분류 코드가 이어져 있습니다.
          </p>
          <p className="osh-help">
            원본 사진의 제공자, 이미지 생성 모델, 연구책임자와 문의처는 아직
            확인되지 않았습니다.
          </p>
        </>
      }
      stats="합성 이미지 4,824장 · 원본 묶음 1,608개 · 마스크 객체 162개 · 기인물 35종"
      actions={[
        { label: "데이터 받기", href: "#download" },
        {
          label: "기인물 DEMO",
          href: "/demo/osh-material-ppe-images/index.html",
          secondary: true,
        },
        {
          label: "보호구 DEMO",
          href: "/demo/osh-material-ppe-images/ppe.html",
          secondary: true,
        },
      ]}
    >
      <DataIndex
        lead="원본 이미지 ID를 기준으로 합성 이미지와 마스크를 잇습니다."
        tables={indexTables}
        sources={indexSources}
        note="보호구 폴더 가운데 여러 항목이 섞인 것은 후보만 적혀 있고 어느 보호구인지 판정하지 않았습니다."
      />
      <DataPreview
        data={preview}
        note="DEMO · 합성 예시. 표의 모양을 보여 주려고 만든 3행이며 실제 자료가 아닙니다."
      />
      <UseCases
        items={[
          {
            title: "학습 이미지 살펴보기",
            body: "기인물을 코드나 이름으로 찾아 일반·복합·가림·특수 환경별 합성 이미지를 비교합니다.",
          },
          {
            title: "마스크 확인",
            body: "원본, 경계 상자, 마스크, 투명 배경 이미지를 바꿔 보며 물체 분할 자료의 모양을 확인합니다.",
          },
          {
            title: "분류 코드 연결",
            body: "OIICS 기인물 코드에 대응하는 KOSHA 분류와 보호구 정의·근거 조항을 함께 봅니다.",
          },
        ]}
      />
      <DatasetSection title="DEMO 이용" id="demo">
        <p className="osh-copy">
          기인물과 보호구 화면에서 검색·필터로 이미지를 찾습니다. 합성 이미지는
          축소본입니다.
        </p>
        <p className="osh-copy">
          화면 안의 이미지 ZIP 받기 버튼은 동작하지 않습니다. 이미지는 아래
          데이터 받기에서 받으세요.
        </p>
      </DatasetSection>
      <Downloads
        groups={[
          {
            title: "이미지 묶음",
            files: [
              {
                label: "기인물 합성 이미지 1",
                href: "/demo/osh-material-ppe-images/download/material-zip-1",
                file: "osh-material-ppe-images-2026-12-24-draft.1-material-synthetic-2143-6343.zip",
                note: "OIICS 2143~6343. 약 797MB",
              },
              {
                label: "기인물 합성 이미지 2",
                href: "/demo/osh-material-ppe-images/download/material-zip-2",
                file: "osh-material-ppe-images-2026-12-24-draft.1-material-synthetic-6344-8621.zip",
                note: "OIICS 6344~8621. 약 501MB",
              },
              {
                label: "보호구 합성 이미지 1",
                href: "/demo/osh-material-ppe-images/download/ppe-zip-1",
                file: "osh-material-ppe-images-2026-12-24-draft.1-ppe-synthetic-L1-L4.zip",
                note: "머리·눈과 얼굴·호흡기·귀. 약 688MB",
              },
              {
                label: "보호구 합성 이미지 2",
                href: "/demo/osh-material-ppe-images/download/ppe-zip-2",
                file: "osh-material-ppe-images-2026-12-24-draft.1-ppe-synthetic-L5-L8.zip",
                note: "손·발·추락 방지·몸. 약 643MB",
              },
              {
                label: "마스킹 샘플",
                href: "/demo/osh-material-ppe-images/download/masks-zip",
                file: "osh-material-ppe-images-2026-12-24-draft.1-masking-samples.zip",
                note: "원본 사진(일부에 사람이 나옴), 마스크, 투명 배경 이미지, 경계 상자 표시. 약 296MB",
              },
            ],
          },
          {
            title: "CSV 표와 설명",
            files: [
              {
                label: "합성 이미지",
                href: "/demo/osh-material-ppe-images/download/synthetic-images",
                file: "synthetic_images.csv",
                note: "4,824행",
              },
              {
                label: "원본 묶음",
                href: "/demo/osh-material-ppe-images/download/source-sets",
                file: "source_sets.csv",
                note: "1,608행",
              },
              {
                label: "마스크 객체",
                href: "/demo/osh-material-ppe-images/download/mask-objects",
                file: "mask_objects.csv",
                note: "162행",
              },
              {
                label: "기인물 코드",
                href: "/demo/osh-material-ppe-images/download/material-codes",
                file: "material_codes.csv",
                note: "35행",
              },
              {
                label: "OIICS–KOSHA 대응",
                href: "/demo/osh-material-ppe-images/download/kosha-mapping",
                file: "kosha_mapping.csv",
                note: "1,894행",
              },
              {
                label: "보호구 항목",
                href: "/demo/osh-material-ppe-images/download/ppe-items",
                file: "ppe_items.csv",
                note: "23행",
              },
              {
                label: "열 사전",
                href: "/demo/osh-material-ppe-images/download/data-dictionary",
                file: "data_dictionary.csv",
                note: "모든 표의 열 뜻과 형식",
              },
              {
                label: "표·설명 묶음",
                href: "/demo/osh-material-ppe-images/download/tables-zip",
                file: "osh-material-ppe-images-2026-12-24-draft.1-tables.zip",
                note: "CSV 표와 README·품질·이용 조건 문서",
              },
            ],
          },
        ]}
      >
        <p className="osh-help">
          버튼을 누르면 60초 동안 유효한 주소로 바로 내려받습니다. CSV는
          Excel에서 한글이 바로 보이는 BOM 붙은 UTF-8입니다. 이미지 묶음을 같은
          곳에 풀면 표의 image_path와 mask_path 경로가 맞습니다.
          thumbnail_path의 축소 이미지는 DEMO용이라 넣지 않았습니다. 생성 기록
          JSON의 원본 경로는 파일명만 남겼습니다.
        </p>
      </Downloads>
      <Limits credit="출처가 확인되기 전에는 자료명과 버전(2026-12-24-draft.1)을 적어 주세요.">
        <p className="osh-copy">
          이미지 내용과 코드가 맞는지, 마스크 윤곽이 정확한지, 착용 상태가
          맞는지는 전수 검수하지 않았습니다. 학습에 쓰기 전에 확인하세요. 같은
          원본에서 나온 합성 이미지 3장은 서로 비슷하므로 학습용과 평가용은 원본
          ID 단위로 나누세요.
        </p>
        <p className="osh-copy">
          마스크는 원본 143장에만 있습니다. 합성 이미지는 자르기·확대·반전을
          거쳐 원본의 마스크를 그대로 겹칠 수 없습니다. 원본 18장은 마스크와
          해상도가 달라 겹치기 전에 크기를 맞춰야 합니다.
        </p>
      </Limits>
    </DatasetPage>
  );
}
