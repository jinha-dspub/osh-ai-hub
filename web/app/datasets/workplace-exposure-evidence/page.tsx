import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { exposureEvidencePublic } from "@/lib/catalog";
import {
  DataIndex,
  type IndexSource,
  type IndexTable,
} from "@/components/data-index";
import {
  DatasetPage,
  DatasetSection,
  Downloads,
  Limits,
  UseCases,
} from "@/components/dataset-page";
export const dynamic = "force-dynamic";
export const metadata = { title: "OSH MASTER 네 직종 작업환경 노출자료" };

// Facts from the delivered 2.4.1 kit (README, PROCESSING, QUALITY, ACCESS). The DEMO is the kit's
// own static web app, still labelled 2.4.0 (ai-api/app/static_packages.py). Files are 60-second
// signed links from a private bucket, data package only (scripts/upload_safetybread_storage.py,
// SPLIT). See docs/HIGHWAY-PPE-EXPOSURE-INTAKE-REVIEW.md.
const DOWNLOAD = "/demo/workplace-exposure-evidence/download";
const DEMO = "/demo/workplace-exposure-web";
const indexTables: readonly IndexTable[] = [
  {
    name: "직종문헌",
    size: "40행",
    row: "문헌에 보고된 작업별 측정 통계 하나: 작업조건, 시료, 물질, 단위, 채취시간",
    source: "분체 취급원 21 · 도장공 12 · 연마 작업자 4 · 용접공 3",
  },
  {
    name: "노출통계",
    size: "107행",
    row: "미국 OSHA 측정 결과를 직종 후보·물질·시료·채취시간으로 묶은 집단 하나의 사분위수 구간",
    source: "도장공 48 · 용접공 38 · 연마 작업자 11 · 분체 취급원 10",
  },
  {
    name: "계열 · 구간추정",
    size: "62행 · 2,549행",
    row: "추정 곡선 하나, 그리고 곡선 위 한 지점의 계산값. 계열ID로 연결",
    source: "분체이동 24 · 연마 20 · 도장 9 · 용접 9개 계열",
  },
  {
    name: "월별골재 · 월별증기압 · 월별분체",
    size: "2,400 · 1,080 · 480행",
    row: "관측소와 월의 평년 기후를 넣어 계산한 배출계수·증기압·평형수분",
    source: "기상청 평년값과 EPA·문헌 수식",
  },
  {
    name: "기후평년값 · 서울풍향 · 기상월별2025",
    size: "120 · 12 · 120행",
    row: "관측소와 월(서울풍향은 월) 하나의 기상 통계",
    source: "기상청 10개 지점",
  },
  {
    name: "공정계수·물성·출처 등 나머지 표",
    size: "20개 표",
    row: "용접·도장·연삭 계수, 물질 물성, 기준점, 열과 출처 안내",
    source: "EPA · NIOSH · PubChem · 학술문헌",
  },
];
const indexSources: readonly IndexSource[] = [
  {
    name: "미국 OSHA 화학물질 노출자료",
    got: "1984년~2026년 3분기 파일에서 업종과 물질로 골라 집단 구간만 제공. 사업장명·개별 측정값은 없음",
    terms: "미국 노동부 이용 정책",
  },
  {
    name: "미국 NIOSH · EPA",
    got: "보고서와 배출계수 문서의 수치",
    terms: "기관별 고지 유지. 제3자 자료는 예외",
  },
  {
    name: "기상청 기후표 · ASOS",
    got: "1991~2020 평년값, 2025년 정시 관측의 월별 통계",
    terms: "공공누리 제1유형. ASOS는 제3자 저작권 표시 포함",
  },
  {
    name: "학술 논문 · Clapeyron.jl",
    got: "논문의 표·그림에서 고른 수치와 용제 물성",
    terms: "CC BY 4.0 · MIT. 문헌별 조건은 출처와이용조건 표에 기록",
  },
];

export default async function ExposureEvidencePage() {
  if (!exposureEvidencePublic && !(await isAdmin())) notFound();
  return (
    <DatasetPage
      badge="문헌값·집계값·추정값 · 2.4.1"
      title="OSH MASTER 네 직종 작업환경 노출자료"
      intro={
        <>
          <p className="osh-copy">
            용접공·도장공·분체 취급원·연마 작업자의 노출 문헌과 미국 OSHA 측정
            통계, 공정계수, 월별 기상 조건을 한데 모은 교육·연구용 자료입니다.
            가상 작업장에서 환기와 설비를 바꿔 노출이 어떻게 달라지는지 보는
            시뮬레이션이 함께 있습니다.
          </p>
          <p className="osh-help">
            2026-12-27 판. OSH MASTER가 AI 보조로 정리했습니다.
            연구책임자·문의처·갱신 계획은 아직 정해지지 않았습니다.
          </p>
        </>
      }
      stats="표 31개 · 7,326행 · 추정 계열 62개, 추정값 2,549개 · OSHA 집단 107개"
      actions={[
        { label: "데이터 받기", href: "#download" },
        {
          label: "자료 조회 DEMO",
          href: `${DEMO}/index.html`,
          secondary: true,
        },
        {
          label: "노출 시뮬레이션 DEMO",
          href: `${DEMO}/simulation/index.html`,
          secondary: true,
        },
      ]}
    >
      <DataIndex
        lead="문헌에서 옮긴 값, OSHA 자료를 집계한 구간, 수식으로 계산한 값을 표로 나눠 두었습니다. 서로 합치지 말고 표마다 따로 쓰세요."
        tables={indexTables}
        sources={indexSources}
        note="행 수는 독립된 측정 건수가 아닙니다. 직종문헌 40행 중 24행은 측정요약 표에도 들어 있습니다."
      />

      <UseCases
        items={[
          {
            title: "직종별 노출 수준 찾기",
            body: "직종과 물질, 시료 종류, 채취시간을 골라 문헌값과 OSHA 사분위수 구간을 나란히 봅니다.",
          },
          {
            title: "환기·설비 비교",
            body: "가상 작업동에서 국소배기, 급·배기, 문과 창을 바꾸고 작업자별 누적 노출을 비교합니다.",
          },
          {
            title: "계절과 지역 조건 비교",
            body: "관측소와 월을 골라 기온·습도·풍속에 따라 골재 배출계수, 용제 증기압, 분체 수분 추정값이 어떻게 달라지는지 봅니다.",
          },
        ]}
      />
      <DatasetSection title="DEMO 이용" id="demo">
        <p className="osh-copy">
          자료 조회에서는 지역별 기후, 공정별 곡선, 직종별 노출을 봅니다. 고른
          시각의 2025년 기상 관측을 시뮬레이션 조건으로 넘길 수도 있습니다.
          시뮬레이션은 가상의 작업자와 작업장을 브라우저에서 계산합니다.
        </p>
        <p className="osh-copy">
          DEMO 화면은 2.4.0으로 표시되며 데이터 2.4.1과 함께 받은 화면입니다.
          AnyLogic(시뮬레이션 프로그램) 예제는 화면에서만 보여 주며 모델 파일은
          제공하지 않습니다.
        </p>
      </DatasetSection>
      <Downloads
        groups={[
          {
            title: "엑셀",
            files: [
              {
                label: "전체 표",
                href: `${DOWNLOAD}/workbook`,
                file: "OSH-MASTER-2.4.1.xlsx",
                note: "표 31개를 시트로 정리. 이용안내와 출처와이용조건 시트를 먼저 확인",
              },
            ],
          },
          {
            title: "주요 CSV",
            files: [
              {
                label: "직종문헌",
                href: `${DOWNLOAD}/literature`,
                file: "직종문헌.csv",
                note: "40행",
              },
              {
                label: "노출통계",
                href: `${DOWNLOAD}/osha-exposure`,
                file: "노출통계.csv",
                note: "OSHA 집단 107행",
              },
              {
                label: "계열",
                href: `${DOWNLOAD}/series`,
                file: "계열.csv",
                note: "62행",
              },
              {
                label: "구간추정",
                href: `${DOWNLOAD}/estimates`,
                file: "구간추정.csv",
                note: "2,549행",
              },
              {
                label: "2025년 월별 기상",
                href: `${DOWNLOAD}/weather-monthly`,
                file: "기상월별2025.csv",
                note: "10개 지점, 120행",
              },
              {
                label: "출처와 이용 조건",
                href: `${DOWNLOAD}/sources`,
                file: "출처와이용조건.csv",
                note: "27행",
              },
              {
                label: "열 사전",
                href: `${DOWNLOAD}/data-dictionary`,
                file: "data_dictionary.csv",
                note: "모든 표의 열 뜻과 형식",
              },
            ],
          },
          {
            title: "전체 묶음",
            files: [
              {
                label: "데이터셋 전체",
                href: `${DOWNLOAD}/dataset-zip`,
                file: "workplace-exposure-evidence-2.4.1-dataset.zip",
                note: "CSV 표 31개, 같은 내용의 엑셀과 JSON, 재계산 코드, 설명 문서",
              },
            ],
          },
        ]}
      >
        <p className="osh-help">
          버튼을 누르면 60초 동안 유효한 주소로 바로 내려받습니다. CSV는
          Excel에서 한글이 바로 보이는 BOM 붙은 UTF-8입니다. 엑셀·CSV·JSON은
          같은 자료이므로 합산하지 마세요. OSH MASTER가 만든 부분은 CC BY-NC
          4.0(비영리)이고, 원자료에는 출처별 조건이 적용됩니다.
        </p>
      </Downloads>
      <Limits credit="인용할 때는 ‘OSH MASTER 네 직종 작업환경 노출자료 · 2.4.1 · 2026-12-27’과 통계ID 또는 계열ID, 원문 문헌을 함께 적고 변경한 내용을 밝혀 주세요.">
        <p className="osh-copy">
          작업환경측정이나 법적 안전성 판정을 대신하지 않습니다. 시뮬레이션과
          월별 추정값은 현장 측정이 아니라 계산 결과입니다.
        </p>
        <p className="osh-copy">
          OSHA 집단은 업종과 물질로 고른 참고 집단이라 실제 직무를 확정할 수
          없습니다. 결과가 양수인 자료만 썼으므로 전체 노출 분포보다 높게 보일
          수 있습니다.
        </p>
        <p className="osh-copy">
          계산표 8개는 다시 계산해 일치를 확인했습니다. OSHA 원자료와 논문
          전체의 독립 재검수, 실제 현장과 견준 정확도 확인은 하지 않았습니다.
        </p>
      </Limits>
    </DatasetPage>
  );
}
