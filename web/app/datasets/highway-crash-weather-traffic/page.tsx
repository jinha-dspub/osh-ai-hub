import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { highwayPublic } from "@/lib/catalog";
import {
  DataIndex,
  type IndexSource,
  type IndexTable,
} from "@/components/data-index";
import { DataPreview } from "@/components/dataset-preview";
import preview from "@/data/previews/highway-crash-weather-traffic.json";
import {
  DatasetPage,
  DatasetSection,
  Downloads,
  Limits,
  UseCases,
} from "@/components/dataset-page";
export const dynamic = "force-dynamic";
export const metadata = { title: "고속도로 사고·기상·교통량 결합 자료" };

// Facts from the delivered package (README, QUALITY, ACCESS, dataset.json). The DEMO is the
// package's own static app (ai-api/app/static_packages.py). Files are 60-second signed links from a
// private bucket, dataset only (scripts/upload_safetybread_storage.py, SPLIT). See
// docs/HIGHWAY-PPE-EXPOSURE-INTAKE-REVIEW.md.
const indexTables: readonly IndexTable[] = [
  {
    name: "사고",
    size: "4,458행 · 51열",
    row: "사고 1건: 일시·노선·원인·사상자, 가까운 관측소 날씨, 그 시간 통행량",
    source:
      "도로공사 사고 자료에 기상·교통량을 결합. 교통량까지 붙은 사고는 1,334건",
  },
  {
    name: "지점×시간 패널",
    size: "2,479,196행 (연도별 3개)",
    row: "측정 지점 하나의 1시간: 통행량, 화물차 비율, 날씨, 사고 수",
    source: "AVC 교통량과 기상청 관측",
  },
  {
    name: "조건별 집계 패널",
    size: "114,047행",
    row: "지점 × 시 × 요일구분 × 날씨 × 화물차 비율 묶음",
    source: "시간 패널을 집계",
  },
  {
    name: "측정 지점",
    size: "213행",
    row: "AVC 지점 1곳의 위치, 관측 사고율, 구간 배수",
    source: "시간 패널과 지점 목록",
  },
];
const indexSources: readonly IndexSource[] = [
  {
    name: "한국도로공사 사고 이정별 좌표 및 기상",
    got: "공공데이터포털 15164206, 2026-12-21 받음",
    terms: "이용 조건 미확인",
  },
  {
    name: "한국도로공사 AVC 차종별 교통량",
    got: "고속도로 공공데이터 포털 OpenAPI, 15분 자료를 시간 합계로 줄임",
    terms: "이용 조건 미확인",
    href: "https://data.ex.co.kr/openapi/",
  },
  {
    name: "기상청 종관기상관측(ASOS) 시간자료",
    got: "기상청 API허브, 2026-12-21 받음",
    terms: "이용 조건 미확인",
  },
  {
    name: "도로교통공단 TAAS 고속국도 집계",
    got: "2026-12-24 받음. 차종별 비교에만 쓰고 결합 표에는 넣지 않음",
    terms: "재배포 조건 미확인",
  },
];

export default async function HighwayPage() {
  if (!highwayPublic && !(await isAdmin())) notFound();
  return (
    <DatasetPage
      badge="실제 자료 · 초안 · 2026.12.25"
      title="고속도로 사고·기상·교통량 결합 자료"
      intro={
        <>
          <p className="osh-copy">
            고속도로 사고마다 그 시간의 관측 날씨와 지나간 차량 수를 붙인
            자료입니다. 사고 건수만이 아니라 통행량을 함께 담아,
            날씨·시간대·화물차 비율에 따른 사고율(차 100만 대당 사고)을 비교할
            수 있습니다.
          </p>
          <p className="osh-help">
            고용노동부 연구과제 「화물차 운전자의 산업재해 예방을 위한 고속도로
            운행위험 분석」에서 만들었습니다. 연구책임자·문의처·갱신 계획은 아직
            정해지지 않았습니다.
          </p>
        </>
      }
      stats="사고 4,458건 · 지점×시간 2,479,196칸 · 교통량 측정 지점 213곳 · 2023~2025년"
      actions={[
        { label: "데이터 받기", href: "#download" },
        {
          label: "위성지도 DEMO",
          href: "/demo/highway-crash-weather-traffic/index.html",
          secondary: true,
        },
        {
          label: "위험 계산기 DEMO",
          href: "/demo/highway-crash-weather-traffic/risk.html",
          secondary: true,
        },
      ]}
    >
      <DataIndex
        lead="사고 표와, 사고가 없던 시간까지 담은 통행량 표를 함께 씁니다. 표는 교통량 측정 지점(AVC) 번호로 이어집니다."
        tables={indexTables}
        sources={indexSources}
        note="도로공사 사고 자료에는 사고 차종이 없습니다. 화물차 비율은 그 시간 통행량의 비율이지, 화물차가 낸 사고의 비율이 아닙니다."
      />
      <DataPreview data={preview} />
      <UseCases
        items={[
          {
            title: "날씨별 사고율 비교",
            body: "같은 지점·시각·요일끼리 비교하면 비 오는 시간의 사고율은 맑은 시간의 1.98배(95% 신뢰구간 1.70–2.31), 눈은 2.11배(1.19–3.74)입니다.",
          },
          {
            title: "운행 시간 검토",
            body: "새벽 0~5시 사고율은 낮 8~19시의 3.8배입니다. 통행량 수준 등을 같게 둔 회귀에서는 12~14시와 견줘 00~02시 1.73배, 03~05시 1.50배로 줄어듭니다.",
          },
          {
            title: "단순 비교 바로잡기",
            body: "화물차 비율이 높은 시간은 단순 비교로 1.92배지만 같은 지점·시각끼리 비교하면 0.98배(0.82–1.15)입니다. 통행량과 조건을 함께 봐야 하는 예입니다.",
          },
        ]}
      />
      <DatasetSection title="DEMO 이용" id="demo">
        <p className="osh-copy">
          위성지도에서는 사고 지점과 화물차 통행량, 고른 시각의 전국 날씨를
          봅니다. 위험 계산기에서는 출발지·도착지·출발 시각·날씨를 넣어 경로의
          상대 위험과 쉬어 갈 휴게소를 봅니다.
        </p>
        <p className="osh-copy">
          지도 바탕은 외부 서비스에서 받습니다. 위성 영상은 브이월드 인증키를
          넣어야 나오며, 키가 없으면 지형 음영 위에 표시됩니다.
        </p>
      </DatasetSection>
      <Downloads
        groups={[
          {
            title: "바로 보기",
            files: [
              {
                label: "결과 요약",
                href: "/demo/highway-crash-weather-traffic/download/summary",
                file: "결과요약.xlsx",
                note: "조건별 사고율·배수, 조건 조합 768개의 예측 사고율, 회귀·상관 결과",
              },
              {
                label: "데이터 설명서",
                href: "/demo/highway-crash-weather-traffic/download/guide",
                file: "데이터설명서.pdf",
                note: "파일과 열 설명",
              },
              {
                label: "열 사전",
                href: "/demo/highway-crash-weather-traffic/download/data-dictionary",
                file: "data_dictionary.csv",
                note: "모든 표의 열 뜻·단위·결측",
              },
            ],
          },
          {
            title: "CSV 표 6개",
            files: [
              {
                label: "사고",
                href: "/demo/highway-crash-weather-traffic/download/crashes",
                file: "crashes.csv",
                note: "4,458행 · 51열",
              },
              {
                label: "조건별 집계 패널",
                href: "/demo/highway-crash-weather-traffic/download/panel-conditions",
                file: "panel_conditions.csv",
                note: "114,047행",
              },
              {
                label: "지점×시간 패널 2023",
                href: "/demo/highway-crash-weather-traffic/download/panel-hourly-2023",
                file: "panel_hourly_2023.csv",
                note: "1,030,398행 · 약 112MB",
              },
              {
                label: "지점×시간 패널 2024",
                href: "/demo/highway-crash-weather-traffic/download/panel-hourly-2024",
                file: "panel_hourly_2024.csv",
                note: "685,866행 · 약 74MB",
              },
              {
                label: "지점×시간 패널 2025",
                href: "/demo/highway-crash-weather-traffic/download/panel-hourly-2025",
                file: "panel_hourly_2025.csv",
                note: "762,932행 · 약 82MB",
              },
              {
                label: "측정 지점",
                href: "/demo/highway-crash-weather-traffic/download/sites",
                file: "sites.csv",
                note: "213행",
              },
            ],
          },
          {
            title: "전체 묶음",
            files: [
              {
                label: "데이터셋 전체",
                href: "/demo/highway-crash-weather-traffic/download/dataset-zip",
                file: "highway-crash-weather-traffic-2026.12.25-dataset.zip",
                note: "위 파일과 원자료, 중간 산출물, 분석 결과, 가공 코드, 설명 문서. 약 231MB",
              },
            ],
          },
        ]}
      >
        <p className="osh-help">
          버튼을 누르면 60초 동안 유효한 주소로 바로 내려받습니다. CSV는
          Excel에서 한글이 바로 보이는 BOM 붙은 UTF-8입니다. 지점 번호(AVC)와
          관측소 번호는 문자열로 읽으세요.
        </p>
      </Downloads>
      <Limits credit="인용할 때는 한국도로공사·기상청과 자료명·버전(2026.12.25)을 함께 적어 주세요.">
        <p className="osh-copy">
          위험 배수는 조건끼리 견주는 값이며 개인의 사고 확률이 아닙니다. 배수를
          곱하므로 나쁜 조건이 겹치면 실제보다 조금 크게 나올 수 있습니다.
        </p>
        <p className="osh-copy">
          교통량은 측정 지점 10km 안의 사고에만 붙어 있어 3,124건은 빈칸입니다.
          날씨는 가장 가까운 관측소 값이라 실제 노면과 다를 수 있습니다.
        </p>
        <p className="osh-copy">
          운전자의 근무시간·피로 정보는 없습니다. ‘졸음사고’는 도로공사 기록의
          사고 원인 분류입니다.
        </p>
      </Limits>
    </DatasetPage>
  );
}
