import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { oiicsTermsPublic } from "@/lib/catalog";
import {
  DataIndex,
  type IndexSource,
  type IndexTable,
} from "@/components/data-index";
import { DataPreview } from "@/components/dataset-preview";
import preview from "@/data/previews/oiics-field-terms.json";
import {
  DatasetPage,
  Downloads,
  Limits,
  UseCases,
  type DownloadFile,
} from "@/components/dataset-page";
export const dynamic = "force-dynamic";
export const metadata = { title: "기인물 현장용어–OIICS 후보 매핑" };

// Counts from ai-api/scripts/prepare_oiics_terms.py on 임이로's 기인물_현장용어_JOIN workbook,
// sheet embeding1.0 (reports/STATS.json, 2026-12-10). See docs/OIICS-KOSHA-INTAKE-REVIEW.md.
// Files are 60-second signed links from the private oiics-field-terms-research bucket via the
// /demo gateway.
const DOWNLOAD = "/demo/oiics-field-terms/download/";

const indexTables: readonly IndexTable[] = [
  {
    name: "현장용어–OIICS 후보",
    size: "111,110행 · 용어 묶음 22,222개 × 후보 5개",
    row: "현장용어 묶음(대표어·뜻·동의어) 하나와 OIICS 기인물 코드 후보 하나, 그 순위(1–5)",
    source:
      "후보는 모두 임베딩 유사도로 뽑은 것(매핑 방식 EMBEDDING). 후보에 나온 OIICS 코드 1,410개",
  },
];
const indexSources: readonly IndexSource[] = [
  {
    name: "현장용어 묶음",
    got: "대표어·뜻·동의어 목록. 제작자가 정리한 묶음으로, 출처 문서는 확인 중",
    terms: "확인 중",
  },
  {
    name: "OIICS (Occupational Injury and Illness Classification System)",
    href: "https://www.bls.gov/iif/",
    got: "미국 노동통계국(BLS)의 재해 분류 중 기인물(Source) 코드와 영문명칭, 한글명칭",
    terms: "미국 노동통계국 공개 자료. 재사용 조건은 확인하지 않음",
  },
];

const files: readonly DownloadFile[] = [
  {
    label: "후보 매핑표",
    href: `${DOWNLOAD}idx-oiics-field-term-candidates`,
    file: "oiics_field_term_candidates.csv",
    note: "111,110행 · 10열 · 약 14MB",
  },
  {
    label: "전체 패키지",
    href: `${DOWNLOAD}full-zip`,
    file: "oiics-field-terms-1.0-full.zip",
    note: "후보 매핑표와 재집계·점검 결과(STATS.json)",
  },
];

export default async function OiicsTermsPage() {
  if (!oiicsTermsPublic && !(await isAdmin())) notFound();
  return (
    <DatasetPage
      badge="실제 자료 · v1.0 · 검수 전 후보"
      title="기인물 현장용어–OIICS 후보 매핑"
      intro={
        <>
          <p className="osh-copy">
            ‘아시바’, ‘지게차 운전자’, ‘신축공사 현장’처럼 재해 기록에 쓰이는
            현장용어마다 OIICS 기인물 코드 후보 5개를 순위대로 붙인 표입니다.
            후보는 임베딩 유사도로 뽑았고 사람이 검수하지 않았습니다.
          </p>
          <p className="osh-help">
            제작 임이로 · 버전 1.0(시트 embeding1.0) · 검수 전 후보 목록입니다.
            KOSHA 기인물 분류로 옮기려면{" "}
            <Link href="/datasets/oiics-kosha-source">OIICS–KOSHA 매핑표</Link>
            와 OIICS 코드로 이어 붙이세요.
          </p>
        </>
      }
      stats="111,110행 · 용어 묶음 22,222개 · 묶음마다 후보 5개 · 검수 우선순위 HIGH 18,566 · MEDIUM 3,240 · LOW 416묶음"
      actions={[
        { label: "데이터 받기", href: "#download" },
        {
          label: "한눈에 보기",
          href: "/datasets/oiics-field-terms/overview",
          secondary: true,
        },
        {
          label: "DEMO 보기",
          href: "/datasets/oiics-field-terms/demo",
          secondary: true,
        },
      ]}
    >
      <DataIndex
        lead="엑셀 시트(embeding1.0) 하나를 CSV로 옮겼습니다. 한 용어 묶음이 후보 순위 1–5의 다섯 행으로 나옵니다."
        tables={indexTables}
        sources={indexSources}
        note="동의어 목록은 ‘ | ’로 구분합니다. 뜻이 비어 있는 묶음이 5,898개, 같은 대표어가 두 묶음에 나오는 경우가 15개 있습니다. 유사도 점수는 들어 있지 않습니다."
      />
      <DataPreview data={preview} />

      <UseCases
        items={[
          {
            title: "검수 출발점",
            body: "용어마다 후보 5개가 있으므로, 사람이 맞는 코드를 고르거나 모두 틀렸다고 표시하는 검수 작업의 초안으로 씁니다. 검수 우선순위 HIGH 묶음부터 보세요.",
          },
          {
            title: "재해 기록 기인물 분류 시험",
            body: "재해 서술의 현장용어를 OIICS 코드 후보로 바꿔, 자동 분류의 후보 생성 단계를 시험해 볼 수 있습니다. 1순위를 정답으로 쓰지는 마세요.",
          },
          {
            title: "KOSHA 분류와 잇기",
            body: "OIICS 코드로 OIICS–KOSHA 매핑표와 이으면 현장용어 → OIICS → KOSHA 기인물 후보를 한 번에 볼 수 있습니다.",
          },
        ]}
      />

      <Downloads groups={[{ files }]}>
        <p className="osh-help">
          CSV는 Excel에서 한글이 바로 보이도록 BOM이 붙은 UTF-8입니다. 11만
          행이라 Excel보다 pandas·R로 여는 편이 편합니다.
        </p>
      </Downloads>

      <Limits
        credit={
          <>
            인용할 때는 자료명·버전(1.0)·제작자(임이로)와 사용한 OIICS 판을 함께
            적고, 검수 전 임베딩 후보임을 밝혀 주세요. 연구 설명은 임이로, 「기인물 표준체계 구축 연구 진행보고」(2026-12-10)에
            있습니다. 공식 인용문은 아직 정해지지 않았습니다.
          </>
        }
      >
        <p className="osh-copy">
          모든 후보가 임베딩 유사도로 만든 기계 후보이고 검수되지 않았습니다.
          1순위 후보도 틀린 경우가 많습니다(예: ‘솥단지’ 1순위가 ‘체인’). 어떤
          임베딩 모델을 썼는지, ‘검수 우선순위’를 어떻게 정했는지는 아직
          확인하지 못했습니다. Hub는 후보의 정확도를 재지 않았습니다.
        </p>
        <p className="osh-copy">
          작업본에서 바꾼 것: 숫자로 저장된 group_id·OIICS 코드·후보 순위를
          정수로 적었고, 제작자가 대표어를 ‘(이름 가림)’으로 가린 8개 묶음은
          동의어 목록에 가려지지 않은 장소·업체 이름이 남아 있어 같은 방식으로
          가렸습니다. 그 밖의 값과 행은 바꾸지 않았습니다.
        </p>
        <p className="osh-copy">
          group_id는 제작자가 붙인 번호이며 산업안전 유사어휘 데이터의 개념
          번호와는 다릅니다. 현장용어를 모은 출처 문서와 재사용 조건, OIICS 판은
          확인하지 않았습니다.
        </p>
      </Limits>
    </DatasetPage>
  );
}
