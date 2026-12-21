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

// Facts from the delivered sems-air 2026-12-15.1 package (README, QUALITY.md, data/validation.json).
// The DEMO is the package's own explorer at /demo/sems-air/ (osh-sems-air.service behind the
// gateway, ai-api/app/sems_air.py), opened only with a one-time access code issued on the server.
// See docs/SEMS-AIR-INTAKE-REVIEW.md.
const DEMO = "/demo/sems-air/";
// 60-second signed links from the private sems-air-research bucket (opened to everyone at the owner's
// decision, 2026-12-21). Rows are from opendata/sems-air/reports/STATS.json.
const DOWNLOAD = "/demo/sems-air/download/";
const table = (id: string, label: string, note: string): DownloadFile => ({
  label,
  href: `${DOWNLOAD}idx-${id.replaceAll("_", "-")}`,
  file: `${id}.csv`,
  note,
});
const tableFiles: readonly DownloadFile[] = [
  table("01_emission_panel", "01 연간 배출 패널", "30,772행 · 18열"),
  table("02_process_pollutants", "02 공정별 물질 목록", "154,615행 · 25열"),
  table("03_control_facilities", "03 방지시설 특성", "10,582행 · 19열"),
  table("04_self_measurement", "04 자가측정 이력", "4,093행 · 23열"),
  table("05_material_fuel", "05 원료·연료 사용", "2,417행 · 17열"),
  table("05_material_fuel__paint_thc", "05 도료–총탄화수소", "537행 · 24열"),
  table("06_production_energy", "06 생산·에너지 효율", "580행 · 25열"),
  table("07_regional_emissions", "07 지역별 배출 분포", "94,394행 · 15열"),
  table(
    "07_regional_emissions__sites",
    "07 지역별 사업장 현황",
    "6,895행 · 12열",
  ),
  table(
    "07_regional_emissions__agency",
    "07 관할기관별 배출",
    "40,682행 · 12열",
  ),
  table(
    "07_regional_emissions__population",
    "07 인구 대비 배출",
    "3,781행 · 12열",
  ),
  table(
    "07_regional_emissions__industry_mix",
    "07 지역별 업종 구성",
    "3,872행 · 8열",
  ),
  table("08_change_flags", "08 배출 변화·점검 지표", "17,664행 · 25열"),
  table("09_stack_types", "09 배출구 유형", "921행 · 17열"),
];
const dictFiles: readonly DownloadFile[] = [
  table("dict_industry", "업종 사전", "77행 · 5열"),
  table("dict_pollutant", "물질 사전", "66행 · 1열"),
  table("dict_process", "공정 사전", "471행 · 2열"),
  {
    label: "전체 묶음",
    href: `${DOWNLOAD}full-zip`,
    file: "sems-air-2026-12-15.1-full.zip",
    note: "전달받은 Parquet 17개와 catalog.json·validation.json, 패키지 문서",
  },
];

const indexTables: readonly IndexTable[] = [
  {
    name: "01 연간 배출 패널",
    size: "연도 × 종군 × 물질 × 시도 또는 업종 중분류",
    row: "집계 칸 하나: 사업장 수, 배출량 합계·분위수",
    source: "1~3종 5개년 연속 관찰 집단을 따로 둠",
  },
  {
    name: "02 공정별 물질 · 03 방지시설",
    size: "연도 × 종군 × 공정·물질 / 방지시설 유형·경과연수",
    row: "공정에서 나오는 물질, 방지시설의 유형·연수·용량 집계",
    source: "업종 중분류로 좁혀 볼 수 있음",
  },
  {
    name: "04 자가측정 · 05 원료·연료 · 06 생산·에너지",
    size: "연도(자가측정은 분기) × 종군 × 물질·품목·업종",
    row: "측정 농도 분포와 초과 관측, 원료·연료 사용, 생산량 단위 효율",
    source: "농도는 단위가 다른 값을 합치지 않음. 도료–총탄화수소 연결표 별도",
  },
  {
    name: "07 지역별 배출 · 08 변화 지표 · 09 배출구 유형",
    size: "시도·시군구·관할기관 / 연도 쌍 / 배출구 유형 코드",
    row: "지역 분포와 인구 대비 배출, 연도 간 변화, 배출구 형상별 현황",
    source: "배출구 유형 도식·대표 사진(공개 라이선스, 출처 표시)",
  },
];
const indexSources: readonly IndexSource[] = [
  {
    name: "대기배출원관리시스템(SEMS) 확정자료",
    got: "1~3종·4·5종 사업장 2020~2024년 엑셀 93개 파일(시트 109개). 2024년 1~3종 자가측정횟수는 이용 목적이 달라 제외",
    terms:
      "제공 기관·이용 조건·재배포 범위는 패키지에 ‘미확인’으로 적혀 있고, 외부 공개 승인은 아직 없습니다",
  },
];

export default async function SemsAirPage() {
  if (!semsAirPublic && !(await isAdmin())) notFound();
  return (
    <DatasetPage
      badge="실제 자료 · 보호 집계 · 2026-12-15.1"
      title="SEMS 1~5종 대기배출 데이터셋"
      intro={
        <>
          <p className="osh-copy">
            대기배출원관리시스템(SEMS) 1~3종·4·5종 사업장의 2020~2024년
            확정자료를 사업장 식별정보 없이 집계한 자료입니다. 업종·공정·물질·
            지역·연도를 고르면 관련 물질, 배출 추이, 원료·연료, 방지시설,
            자가측정 초과 관측, 배출구 유형을 집계로 봅니다.
          </p>
          <p className="osh-help">
            2026-12-15.1 · 검증 2026-12-17(검사 180개 통과) · 연구책임자·가공
            주체·공개 문의처와 갱신 계획은 아직 정해지지 않았습니다.
          </p>
        </>
      }
      stats="서비스 표 14개 · 집계 371,805칸 · 2024년 사업장 1~3종 4,003곳 · 4·5종 58,414곳 · 사업장 5곳 미만 칸은 숨김"
      actions={[
        { label: "데이터 받기", href: "#download" },
        { label: "DEMO 보기 (접속 코드 필요)", href: DEMO, secondary: true },
      ]}
    >
      <DataIndex
        lead="모든 표는 집계 칸이 한 행입니다. 차원 값 ‘전체’는 그 차원을 합친 행이라 개별 값과 더하면 중복됩니다. 값이 빈 칸은 status_*·cell_status 열이 이유(보호 처리·자료 없음·산출 불가)를 알려 주고, 실측 0은 0으로 남습니다."
        tables={indexTables}
        sources={indexSources}
        note="사업자등록번호·사업장명·대표자·상세주소·좌표는 없습니다. 주소는 시도·시군구와 관할기관까지만 남겼습니다."
      />
      <DataPreview
        data={preview}
        note="DEMO · 합성 예시. 패키지가 미리보기로 낸 합성 3행이며 실제 값이 아닙니다. 실제 집계는 DEMO 화면의 ‘데이터셋 샘플’ 탭에서 봅니다."
      />

      <UseCases
        items={[
          {
            title: "업종·공정의 배출 구조 보기",
            body: "업종 중분류와 공정을 고르면 관련 물질, 연도별 배출 추이, 쓰는 원료·연료와 방지시설을 한 화면에서 봅니다.",
          },
          {
            title: "도료 사용과 총탄화수소",
            body: "DEMO의 ‘바로 보기’는 2024년 4·5종의 도료 유형별 사업장 수와 배출 기록·총탄화수소 기록 연결률을 분모와 함께 보여 줍니다.",
          },
          {
            title: "지역·관할기관 비교",
            body: "시도 → 시군구, 관할기관별 사업장 현황과 배출, 인구 대비 배출, 지역별 업종 구성을 보고, 보는 조건 그대로 CSV로 받습니다.",
          },
        ]}
      />

      <DatasetSection title="DEMO 이용" id="demo">
        <p className="osh-copy">
          DEMO는 패키지가 정한 방식 그대로 동작합니다. 실제 집계는 관리자가
          서버에서 발급한 1회용 접속 주소(15분 안에 한 번)로 연 사람만 볼 수
          있고, 세션은 8시간 뒤 끝납니다. 주소 없이 열면 ‘검토 세션이
          필요합니다’ 안내만 보입니다. 같은 보호 집계 전체는 위 ‘데이터
          받기’에서 로그인 없이 받을 수 있습니다.
        </p>
      </DatasetSection>

      <Downloads
        groups={[
          { title: "서비스 표 14개", files: tableFiles },
          { title: "코드 사전과 전체 묶음", files: dictFiles },
        ]}
      >
        <p className="osh-help">
          CSV는 Excel에서 한글이 바로 보이는 BOM 붙은 UTF-8이고, 열 이름은
          Parquet 그대로입니다. 숨긴 칸은 비어 있고 그 이유는 status_*·
          cell_status 열에 있습니다. ‘-’처럼 수식으로 읽힐 수 있는 글자 칸은
          앞에 ’를 붙였습니다(DEMO의 CSV 내보내기와 같은 규칙). 원래 바이트는
          전체 묶음의 Parquet에 있습니다.
        </p>
      </Downloads>

      <Limits
        credit={
          <>
            인용 문구는 원문 제공 기관·이용 조건이 확인된 뒤 정합니다. 그 전에는
            「SEMS 1~5종 대기배출 데이터셋」 2026-12-15.1과 원문(대기배출원
            관리시스템 확정자료)을 함께 적어 주세요.
          </>
        }
      >
        <p className="osh-copy">
          보호 집계라 사업장 5곳 미만이거나 한 사업장이 80% 이상을 차지하는 칸,
          차분으로 역산될 수 있는 칸은 숨겼습니다. 이 기준은 패키지의 기본
          기준이며 법적 비식별 적정성 판정이 아닙니다.
        </p>
        <p className="osh-copy">
          4·5종 2023~2024년 배출량에는 자가측정 기반 추정이 들어 있고, 4·5종의
          연도 간 연결은 확정된 사업장만 했습니다. 개별 사업장 평가·순위·위반
          판정 용도가 아닙니다.
        </p>
        <p className="osh-copy">
          원자료·가공물 이용 조건과 연구책임자는 확인되지 않았고, 패키지는 외부
          공개 승인이 없다고 적고 있습니다. 소개와 보호 집계 파일은 2026-12-21
          Hub 운영자 결정으로 공개합니다. DEMO 화면은 패키지가 정한 대로 접속
          코드로만 엽니다.
        </p>
      </Limits>
    </DatasetPage>
  );
}
