import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { corporateOhsPublic } from "@/lib/catalog";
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
export const metadata = { title: "기업·기관 안전보건 공개정보" };

// Counts from the 1.0.0-internal-rc2.2 package README and QUALITY.md (2026-10-01).
// Files stay on the NAS and are served by the /demo gateway, never bundled into the web build.
const DEMO = "/demo/corporate-ohs-disclosures/demo/";
const RELEASE = "/demo/corporate-ohs-disclosures/release/rc2_2";

// Rows of the former "무엇이 들어 있나" table; 원천 is the source the row note names.
const indexTables: readonly IndexTable[] = [
  {
    name: "기업·기관",
    size: "47곳",
    row: "상장기업과 공공기관. 원천마다 포함 범위가 다릅니다",
    source: "아래 네 원천",
  },
  {
    name: "안전보건 지표 관측",
    size: "845행",
    row: "원문 지표 × 연도 × 범위의 보고값",
    source: "ESG 보고서 434행 + ALIO 411행",
  },
  {
    name: "공통 지표",
    size: "27개",
    row: "관측이 있는 지표 12개, 현재 연결된 관측이 없는 지표 15개",
    source: "원문 지표를 개념 연결해 만듦",
  },
  {
    name: "DART 사고",
    size: "53건",
    row: "별도 공시 78건 · 연결 207건. 공시를 피해자 수로 합산하지 않습니다",
    source: "금융감독원 DART·OpenDART",
  },
  {
    name: "고용노동부 산재공표",
    size: "843행",
    row: "공표 행 기준이며 사고 건수와 다릅니다. 기업과 검증 연결된 행은 13개",
    source: "고용노동부 산업재해 발생건수 등 공표",
  },
  {
    name: "통계",
    size: "12종",
    row: "사고유형·업종·연도별 사고, 지표 공개현황, 근로자 범위 등",
    source: "위 자료에서 만듦",
  },
];
const TERMS =
  "권리는 제공기관에 있음. 재사용 범위 검토 중(아래 ‘자료 구성과 한계’)";
const indexSources: readonly IndexSource[] = [
  {
    name: "KRX ESG·KIND, 기업 지속가능경영보고서",
    got: "안전보건 지표 · 보고연도 2021–2025",
    terms: TERMS,
  },
  {
    name: "공공기관 경영정보 공개시스템(ALIO)",
    got: "공공기관 안전 경영공시 · 보고연도 2023–2026",
    terms: TERMS,
  },
  {
    name: "금융감독원 DART·OpenDART",
    got: "사고 관련 공시 · 2024 – 2026-09-28",
    terms: TERMS,
  },
  {
    name: "고용노동부 산업재해 발생건수 등 공표",
    got: "공표 대상 사업장 · 2024·2025년 공표 목록(실적 2018–2024)",
    terms: TERMS,
  },
];

const files: readonly DownloadFile[] = [
  {
    label: "안전보건 지표 관측",
    href: `${RELEASE}/data/company_ohs_observations.csv`,
    note: "845행",
  },
  {
    label: "DART 사고",
    href: `${RELEASE}/data/incident_events.csv`,
    note: "53건",
  },
  {
    label: "기업·기관 목록",
    href: `${RELEASE}/data/entities.csv`,
    note: "47곳",
  },
  { label: "코드북", href: `${RELEASE}/docs/CODEBOOK.md`, note: "" },
  {
    label: "지표 사전",
    href: `${RELEASE}/docs/INDICATOR_DICTIONARY.csv`,
    note: "공통 지표 27개",
  },
  {
    label: "전체 패키지",
    href: "/demo/corporate-ohs-disclosures/demo/data/rc2_2_candidate.zip",
    note: "데이터 21 · 통계 14 · 문서 13개 파일과 README·manifest",
  },
];

export default async function CorporateOhsPage() {
  if (!corporateOhsPublic && !(await isAdmin())) notFound();
  return (
    <DatasetPage
      badge="실제 자료 · RC2.2"
      title="기업·기관 안전보건 공개정보"
      intro={
        <>
          <p className="osh-copy">
            지속가능경영보고서·공공기관 경영공시·DART 공시·고용노동부 산재공표에
            흩어진 안전보건 정보를 기업·기관 단위로 모았습니다. 원문 지표의
            정의·범위·기간을 그대로 두고 공통 지표 27개에 연결해, 어느 기업이
            무엇을 공개했는지 원문과 함께 확인할 수 있습니다.
          </p>
          <p className="osh-help">
            버전 1.0.0-internal-rc2.2 · 버전 날짜 2026-10-01(원천 수집일 아님) ·
            다음 업데이트는 원천 정정·매핑 승인 시
          </p>
        </>
      }
      stats="기업·기관 47곳 · 지표 관측 845행 · DART 사고 53건 · 공통 지표 27개 · 내용군 6개"
      actions={[
        { label: "데이터 받기", href: "#download" },
        { label: "DEMO 보기", href: DEMO, secondary: true },
      ]}
    >
      <DataIndex
        lead="지속가능경영보고서·ALIO·DART·고용노동부 공표의 네 원천을 기업·기관 단위로 연결했습니다. 아래 표는 자료마다 규모와 원천입니다."
        tables={indexTables}
        sources={indexSources}
        note="2026년은 부분기간입니다. 행마다 원문 URL·문서·페이지가 있으며 원문 PDF·첨부는 배포하지 않습니다. GRI·ESRS·SASB·K-ESG는 개념 근거일 뿐 준수·인증을 뜻하지 않습니다."
      />

      <UseCases
        items={[
          {
            title: "업종 현황",
            body: "업종별 공개 사고와 사고유형, 안전보건 지표를 공개한 기업 수를 봅니다. 업종 전체 재해현황이 아니라 수집된 공개자료의 구성입니다.",
          },
          {
            title: "기업 조회·비교",
            body: "기업명·종목코드로 찾아 사고·지표·근로자 범위·원문표·공시를 한 화면에서 봅니다. 기업 2–3곳, 업종 2–4개를 나란히 비교할 수 있습니다.",
          },
          {
            title: "지표 사전·원문",
            body: "27개 지표의 정의와 기업별 원문값·단위·산식을 확인하고, 출처 문서와 페이지로 이동합니다.",
          },
        ]}
      />

      <Downloads groups={[{ files }]}>
        <p className="osh-help">
          CSV는 UTF-8입니다. 식별자와 원문값은 문자열로 읽으세요. 엑셀에서 바로
          열면 접수번호의 앞자리 0이 사라질 수 있으니 데이터 가져오기로 모든
          열을 텍스트로 지정하세요.
        </p>
      </Downloads>

      <Limits
        credit={
          <>
            인용할 때는 자료명·버전(1.0.0-internal-rc2.2)과 각 원천
            문서·페이지를 함께 적어 주세요.
          </>
        }
      >
        <p className="osh-copy">
          기업의 안전수준이나 입찰 적격성을 평가하는 자료가 아닙니다.
          단위·분모·배율·근로자 범위가 서로 다른 값을 합산·평균·순위화하지
          마세요. 공통 지표 연결은 개념 연결이며 값을 직접 비교해도 된다는
          승인이 아닙니다.
        </p>
        <p className="osh-copy">
          0은 미공개나 무사고를 뜻하지 않습니다. 원문 대시·미확인·해당없음과
          숫자 0을 구분해 두었습니다. 사망 관련 지표가 있다고 실제 사망자가
          있었다는 뜻도 아닙니다. 수집 기업은 대표표본이 아닙니다.
        </p>
        <p className="osh-copy">
          원천별 권리는 각 제공기관에 있으며 이 자료는 단일 오픈 라이선스를
          선언하지 않습니다. 원천별 재사용 범위 검토(HR01–HR07)가 끝나지 않은
          상태에서 2026-10-01 공개했습니다. 재배포·상업적 이용 전에는 각 원천의
          이용 조건을 확인하세요. 연구책임자·가공 주체·공개 문의처는 확인
          중입니다.
        </p>
      </Limits>
    </DatasetPage>
  );
}
