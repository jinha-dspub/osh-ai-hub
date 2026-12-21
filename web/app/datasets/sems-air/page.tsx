import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { semsAirPublic } from "@/lib/catalog";
import {
  DataIndex,
  type IndexSource,
  type IndexTable,
} from "@/components/data-index";
import { DataPreview } from "@/components/dataset-preview";
import preview from "@/data/previews/sems-air.json";
import {
  DatasetPage,
  DatasetSection,
  Downloads,
  Limits,
  UseCases,
  type DownloadFile,
} from "@/components/dataset-page";
export const dynamic = "force-dynamic";
export const metadata = { title: "SEMS 1~5종 대기배출 데이터셋" };

// Facts from the delivered sems-server 1.1.0 package (README.md, ACCESS.md, QUALITY.md,
// PROCESSING.md, download/STATS.json). The DEMO is the package's own analysis server at
// /demo/sems-air/ (osh-sems-air.service, server.mjs behind the gateway, ai-api/app/sems_air.py),
// open to everyone since 2026-12-21 (SEMS_PUBLIC=1 turns off the package's accounts).
// See docs/SEMS-AIR-INTAKE-REVIEW.md.
const DEMO = "/demo/sems-air/";
// 60-second signed links from the private sems-air-research bucket (opened to everyone at the
// owner's decision, 2026-12-21). Its own slug, because the app owns /demo/sems-air/download/.
const DOWNLOAD = "/demo/sems-air-files/download/";
const table = (
  number: string,
  name: string,
  label: string,
  note: string,
): DownloadFile => ({
  label: `${number} ${label}`,
  href: `${DOWNLOAD}table-${number}`,
  file: `${number}_${name}.csv`,
  note,
});
const tableFiles: readonly DownloadFile[] = [
  table("00", "대조표", "연도·종군별 대조표", "10행 · 13열"),
  table("01", "사업장물질", "사업장별 연간 물질 배출량", "622,253행 · 11열"),
  table("02", "업종비교", "업종·종·물질별 비교", "89,058행 · 10열"),
  table("03", "복수물질", "사업장별 양수 물질 목록", "199,581행 · 8열"),
  table("04", "지역종별", "지역·종·물질별 배출", "77,659행 · 7열"),
  table("05", "서울대기질", "서울 25개 구 대기질 비교", "750행 · 9열"),
  table("06", "서울금속", "서울 4개 구 금속 농도 비교", "240행 · 9열"),
  table("07", "시군구밀도", "시군구 면적당 배출량", "34,371행 · 8열"),
  table("08", "읍면동연계", "읍면동 행정경계 연계", "59,483행 · 10열"),
  table("09", "측정지점월별", "측정지점별 월간 농도", "303,060행 · 9열"),
  table("10", "NIOSH_노출경로", "NIOSH 참조 물질 노출 경로", "51,677행 · 14열"),
  table(
    "11",
    "전국측정소연계",
    "전국 측정소–시군구 배출 연결",
    "13,990행 · 11열",
  ),
  table("12", "시설유형", "배출시설·방지시설 분류", "897,934행 · 5열"),
  table("13", "유해성참조", "NIOSH 물질별 표적기관", "9행 · 5열"),
];
const bundleFiles: readonly DownloadFile[] = [
  {
    label: "사용자용 묶음",
    href: `${DOWNLOAD}user-zip`,
    file: "SEMS-data-1.1.0.zip",
    note: "CSV 14개와 출처·열 사전·검증값·이용 문서 (패키지 그대로)",
  },
  {
    label: "열 사전",
    href: `${DOWNLOAD}data-dictionary`,
    file: "data_dictionary.csv",
    note: "129행 · 11열",
  },
  {
    label: "품질 통계",
    href: `${DOWNLOAD}stats`,
    file: "STATS.json",
    note: "표마다 행 수·공란 수·중복 수",
  },
  {
    label: "전체 묶음",
    href: `${DOWNLOAD}full-zip`,
    file: "sems-air-files-1.1.0-full.zip",
    note: "위 파일 전부와 패키지의 README·ACCESS",
  },
];

const indexTables: readonly IndexTable[] = [
  {
    name: "01 사업장물질 · 03 복수물질 · 10 NIOSH 노출경로 · 12 시설유형",
    size: "연도 × 가명 사례ID (× 물질 / 시설 분류)",
    row: "사업장 하나의 한 해 물질별 배출량, 양수 물질 목록, 배출시설·방지시설 분류",
    source:
      "시도·시군구·읍면동·종·업종코드가 함께 있음. 사례ID는 해마다 새로 만들어 다른 해와 연결되지 않음",
  },
  {
    name: "02 업종비교 · 04 지역종별 · 07 시군구밀도 · 08 읍면동연계",
    size: "연도 × 업종 또는 지역 × 종 × 물질",
    row: "사업장 수, 배출량 합계·중앙값·90백분위, 면적당 배출량",
    source: "읍면동은 주소에서 뽑은 이름을 2024-12-31 행정경계와 맞춘 결과",
  },
  {
    name: "05 서울대기질 · 06 서울금속 · 09 측정지점월별 · 11 전국측정소연계",
    size: "연도 또는 연월 × 측정지점·자치구 × 대기 항목",
    row: "측정 농도와 같은 지역의 SEMS 배출량을 나란히 둠",
    source: "KOSIS 월별 대기오염도와 에어코리아 측정소 정보",
  },
  {
    name: "00 대조표 · 13 유해성참조",
    size: "연도 × 종군 / NIOSH 9개 물질",
    row: "원본 파일별 행·사업장 수와 질량 검산, 물질별 표적기관·노출 경로",
    source: "표적기관 대응은 9개 물질만 수작업으로 함",
  },
];
const indexSources: readonly IndexSource[] = [
  {
    name: "대기배출원관리시스템(SEMS) 1~5종 자료",
    got: "현황·배출량·방지시설·배출시설 40개 파일(2020~2024). 연간 질량 누락 9,942행은 제외",
    terms:
      "원본 상단에 ‘데이터 관리·운영체계 고도화 및 통합 플랫폼 구축’ 용도로 적혀 있고, 그 밖의 활용과 재배포는 원제공자 확인이 필요하다고 패키지가 적고 있습니다",
  },
  {
    name: "KOSIS 월별 대기오염도 · 에어코리아 측정소 정보",
    got: "PM10·PM2.5·SO₂·O₃·NO₂·CO와 금속 항목의 측정지점별 월간 값",
    terms: "재배포 조건 미확인(패키지 기준)",
  },
  {
    name: "통계청 SGIS / Vuski 행정경계 · NIOSH Pocket Guide",
    got: "2024-12-31 읍면동 경계와 면적, 9개 물질의 표적기관·노출 경로",
    terms: "행정경계는 공공누리 제1유형·CC BY 4.0, NIOSH 재배포 조건은 미확인",
  },
];

export default async function SemsAirPage() {
  if (!semsAirPublic && !(await isAdmin())) notFound();
  return (
    <DatasetPage
      badge="실제 자료 · 가명 사업장 단위 · 1.1.0"
      title="SEMS 1~5종 대기배출 데이터셋"
      intro={
        <>
          <p className="osh-copy">
            대기배출원관리시스템(SEMS) 1~5종 사업장의 2020~2024년 연간 배출량을
            사업장명·사업자번호·대표자·상세주소 없이 가명 사업장 단위로
            정리하고, 업종·지역 집계와 대기 측정값·행정경계·NIOSH 노출 경로를
            연결한 자료입니다. DEMO에서는 배출 통계, 사업장 비교, 복합 유해인자,
            시설 분석, 유해성 지도, 조사 대상 선정과 보고서를 봅니다.
          </p>
          <p className="osh-help">
            1.1.0 · 검증 2026-12-18 · 전체 개인정보 수동 검수는 하지 않았습니다.
            연구책임자·공개 문의처와 갱신 계획은 아직 정해지지 않았습니다.
          </p>
        </>
      }
      stats="표 14개 · 2,350,075행(표별 행 수의 합) · 2024년 사업장 1~3종 3,896곳 · 4·5종 41,362곳"
      actions={[
        { label: "데이터 받기", href: "#download" },
        { label: "DEMO 보기", href: DEMO, secondary: true },
      ]}
    >
      <DataIndex
        lead="표마다 행 단위가 다릅니다. 01·03·10·12는 가명 사업장 한 해가 한 행이고, 나머지는 업종·지역·측정지점 집계입니다. 사례ID는 연도마다 새로 만든 값이라 같은 사업장을 해를 넘겨 이을 수 없습니다. 열마다 뜻과 결측 규칙은 열 사전에 있습니다."
        tables={indexTables}
        sources={indexSources}
        note="사업자등록번호·사업장명·대표자·상세주소는 없습니다. 다만 읍면동·업종코드·종·물질을 함께 보면 사업장을 알아낼 수 있다고 패키지가 경고합니다."
      />
      <DataPreview data={preview} />

      <UseCases
        items={[
          {
            title: "업종·지역별 배출 비교",
            body: "업종·종·물질별 사업장 수와 배출량 중앙값·90백분위, 시군구·읍면동의 면적당 배출량으로 배출이 몰린 곳을 봅니다.",
          },
          {
            title: "복합 유해인자와 시설",
            body: "한 사업장에서 함께 나오는 물질 조합과 배출시설·방지시설 분류를 보고, NIOSH 표적기관·노출 경로와 맞춰 봅니다.",
          },
          {
            title: "배출과 대기 측정값",
            body: "서울 자치구와 전국 측정소의 대기 농도를 같은 지역의 SEMS 배출량과 나란히 놓고, 조사 대상 후보를 고릅니다.",
          },
        ]}
      />

      <DatasetSection title="DEMO 이용" id="demo">
        <p className="osh-copy">
          DEMO는 로그인 없이 누구나 엽니다. 분석 화면은 연도별 자료를 브라우저로
          받아 계산하므로 처음 열 때 몇 초 걸릴 수 있습니다. 화면의 ‘분석
          보고서’에서 기초 분석 보고서(PDF)를, ‘데이터 다운로드’에서 아래와 같은
          파일을 받습니다.
        </p>
      </DatasetSection>

      <Downloads
        groups={[
          { title: "CSV 표 14개", files: tableFiles },
          { title: "묶음·열 사전·품질 통계", files: bundleFiles },
        ]}
      >
        <p className="osh-help">
          CSV는 Excel에서 한글이 바로 보이는 BOM 붙은 UTF-8이고, 패키지에서 받은
          그대로입니다. 업종코드·사례ID·행정코드는 Excel에서 텍스트로 가져와야
          앞자리 0이 남습니다.
        </p>
      </Downloads>

      <Limits
        credit={
          <>
            인용 문구는 원문 제공 기관·이용 조건이 확인된 뒤 정합니다. 그 전에는
            「SEMS 1~5종 대기배출 데이터셋」 1.1.0과 원문(대기배출원관리시스템
            자료)을 함께 적어 주세요. 행정경계는 통계청 SGIS(공공누리 제1유형)와
            Vuski 가공 경계(CC BY 4.0)를 씁니다.
          </>
        }
      >
        <p className="osh-copy">
          가명 사업장 단위 자료입니다. 이름과 번호는 지웠지만 읍면동·업종· 시설
          조합으로 특정 사업장을 알아낼 수 있습니다. 개별 사업장을 찾아내거나
          평가·순위·위반 판정에 쓰지 마세요.
        </p>
        <p className="osh-copy">
          읍면동은 주소에서 뽑은 이름이라 위치가 맞다는 보장이 없고, 시설 조합은
          같은 사업장에 기록된 분류의 모든 짝이지 실제 배관 연결이 아닙니다.
          지점 이전 이력, 업종분류 개정 소급, 주민·근로자 건강 영향은 검사하지
          않았습니다.
        </p>
        <p className="osh-copy">
          패키지는 원본 용도 제한과 재식별 위험 때문에 내부 검토용으로만 쓰고
          전수 수동 검수 전에는 외부에 주지 말라고 적고 있습니다.
          소개·파일·DEMO는 그와 달리 2026-12-21 Hub 운영자 결정으로 공개하며,
          패키지의 로그인은 이 결정으로 껐습니다.
        </p>
      </Limits>
    </DatasetPage>
  );
}
