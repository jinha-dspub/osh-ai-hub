import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { oiicsPublic } from "@/lib/catalog";
import {
  DataIndex,
  type IndexSource,
  type IndexTable,
} from "@/components/data-index";
import {
  DatasetPage,
  Downloads,
  Limits,
  UseCases,
  type DownloadFile,
} from "@/components/dataset-page";
export const dynamic = "force-dynamic";
export const metadata = { title: "기인물 분류 OIICS–KOSHA 매핑표" };

// Counts from ai-api/scripts/prepare_oiics.py on 임이로's workbook v1.0, sheet 20261129
// (reports/STATS.json, 2026-12-10). See docs/OIICS-KOSHA-INTAKE-REVIEW.md. Files are 60-second
// signed links from the private oiics-kosha-source-research bucket via the /demo gateway.
const DOWNLOAD = "/demo/oiics-kosha-source/download/";

const indexTables: readonly IndexTable[] = [
  {
    name: "OIICS–KOSHA 매핑표",
    size: "1,875행 · OIICS 코드 1,651개",
    row: "OIICS 기인물 코드 하나와 KOSHA 기인물 분류(대·중·소, 5자리 세분류) 후보 하나",
    source:
      "OIICS 대분류 9개 · 분류수준 대 10 · 중 88 · 소 480 · 세 1,297행. 코드 176개는 후보가 여러 행",
  },
];
const indexSources: readonly IndexSource[] = [
  {
    name: "OIICS (Occupational Injury and Illness Classification System)",
    href: "https://www.bls.gov/iif/",
    got: "미국 노동통계국(BLS)의 재해 분류 중 기인물(Source) 코드. 사용한 판은 확인 중",
    terms: "미국 노동통계국 공개 자료. 재사용 조건은 확인하지 않음",
  },
  {
    name: "한국산업안전보건공단 기인물 분류 (G-8-2006)",
    got: "KOSHA 기인물 대·중·소분류와 2018년 5자리 세분류",
    terms: "권리는 한국산업안전보건공단에 있음. 재사용 조건 미확인",
  },
];

const files: readonly DownloadFile[] = [
  {
    label: "매핑표",
    href: `${DOWNLOAD}idx-oiics-kosha-mapping`,
    file: "oiics_kosha_mapping.csv",
    note: "1,875행 · 16열",
  },
  {
    label: "전체 패키지",
    href: `${DOWNLOAD}full-zip`,
    file: "oiics-kosha-source-1.0-full.zip",
    note: "매핑표와 재집계·점검 결과(STATS.json)",
  },
];

export default async function OiicsPage() {
  if (!oiicsPublic && !(await isAdmin())) notFound();
  return (
    <DatasetPage
      badge="실제 자료 · v1.0 · 검토 중"
      title="기인물 분류 OIICS–KOSHA 매핑표"
      intro={
        <>
          <p className="osh-copy">
            미국 OIICS의 기인물 코드를 한국산업안전보건공단 기인물 분류의
            대·중·소분류와 5자리 세분류에 연결한 표입니다. 해외 재해 자료와 국내
            산업재해 자료의 기인물을 같은 기준으로 묶어 비교할 때 씁니다.
          </p>
          <p className="osh-help">
            제작 임이로 · 버전 1.0(시트 기준일 2026-11-29) · 보류·검토 행이 남은
            작업본입니다. 연구책임자·공개 문의처와 갱신 계획은 아직 정해지지
            않았습니다.
          </p>
        </>
      }
      stats="매핑 1,875행 · OIICS 코드 1,651개 · KOSHA 대분류 연결 1,802행 · 5자리 세분류 연결 1,264행"
      actions={[{ label: "데이터 받기", href: "#download" }]}
    >
      <DataIndex
        lead="엑셀 작업본의 매핑 시트(20261129) 하나를 CSV로 옮겼습니다. 한 OIICS 코드에 KOSHA 후보가 여러 개면 행이 여러 개입니다."
        tables={indexTables}
        sources={indexSources}
        note="매핑상태: 세분류 범위·검토 521 · 세분류 대응 335 · 대분류 매핑 293 · 세분류 복수 후보 163 · 보류 142 · 복수 후보 127 · 소분류 매핑 124 · 중분류 매핑 77 · 대응 38 · 범위 차이·검토 38 · 세분류 검토 필요 1 · 비어 있음 16."
      />

      <UseCases
        items={[
          {
            title: "기인물 코드 변환",
            body: "OIICS로 분류된 해외 재해 자료의 기인물을 KOSHA 분류로 옮깁니다. 매핑상태를 보고, 범위·검토나 복수 후보 행은 비고를 읽고 고르세요.",
          },
          {
            title: "분류 수준 맞추기",
            body: "5자리 세분류까지 대응하지 않는 코드가 있으므로, 두 자료를 비교할 때는 양쪽이 모두 채워진 수준(대분류 또는 중분류)에서 묶습니다.",
          },
          {
            title: "검토 대상 찾기",
            body: "보류 142행과 상위코드가 맞지 않는 17건(아래 한계)을 먼저 확인하면 매핑을 보완할 곳을 빠르게 찾을 수 있습니다.",
          },
        ]}
      />

      <Downloads groups={[{ files }]}>
        <p className="osh-help">
          CSV는 Excel에서 한글이 바로 보이도록 BOM이 붙은 UTF-8입니다. KOSHA
          코드는 앞자리 0이 있는 문자열(예: 01101)이니 텍스트로 읽으세요.
        </p>
      </Downloads>

      <Limits
        credit={
          <>
            인용할 때는 자료명·버전(1.0)·제작자(임이로)와 사용한 OIICS 판, KOSHA
            기인물 분류(G-8-2006)를 함께 적어 주세요.
          </>
        }
      >
        <p className="osh-copy">
          작업 중인 매핑입니다. 보류 142행, 매핑상태가 빈 16행이 있고, 복수 후보
          행은 최종 배정이 아니라 후보 목록입니다. ‘검수’ 열(TRUE 1,873 · FALSE
          2)은 작업본에 있던 표시를 그대로 옮긴 것이며, Hub가 내용을 검수했다는
          뜻이 아닙니다.
        </p>
        <p className="osh-copy">
          작업본에서 바꾼 것: 숫자로 저장돼 사라진 KOSHA 코드의 앞자리 0을
          자릿수(중 2·소 3·세 5)에 맞춰 되살렸고, 내부 검토 메모 열(임이로
          의견)과 코드 없이 비고만 있는 6행, 똑같이 반복된 3행을 뺐습니다. 그
          밖의 값은 바꾸지 않았습니다.
        </p>
        <p className="osh-copy">
          같은 행의 KOSHA 코드가 상위 코드와 맞지 않는 경우가 17건 있습니다(예:
          소분류 041에 세분류 01605). 작업본 그대로 두었고 목록은 전체 패키지의
          STATS.json에 있습니다. OIICS 판과 KOSHA 분류의 재사용 조건은 확인하지
          않았습니다.
        </p>
      </Limits>
    </DatasetPage>
  );
}
