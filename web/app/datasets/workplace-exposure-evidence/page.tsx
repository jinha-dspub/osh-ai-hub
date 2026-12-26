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
  Limits,
  UseCases,
} from "@/components/dataset-page";
export const dynamic = "force-dynamic";
export const metadata = { title: "작업환경 유해인자 노출평가 자료" };

// Facts from the delivered package (README, QUALITY, ACCESS, dataset.json). The DEMO is the
// package's own static app (ai-api/app/static_packages.py). No download route: source terms are
// unconfirmed. See docs/HIGHWAY-PPE-EXPOSURE-INTAKE-REVIEW.md.
const indexTables: readonly IndexTable[] = [
  {
    name: "계열",
    size: "58행",
    row: "추정 곡선 하나: 공정·지표·조건·축·수식·해석 제한",
    source: "연마 20 · 용접 17 · 분체이동 12 · 도장 9",
  },
  {
    name: "구간추정",
    size: "2,018행",
    row: "곡선 위 한 지점의 추정값",
    source: "분체이동 740 · 연마 500 · 용접 447 · 도장 331",
  },
  {
    name: "웹 측정 요약",
    size: "58행",
    row: "문헌에 보고된 작업별 측정 통계 하나",
    source: "분체 취급원 21 · 도장공 15 · 용접공 12 · 석재가공원 10",
  },
  {
    name: "근거목록과 검산 표",
    size: "나머지 87개 표",
    row: "문헌의 표·그림 위치, 단위 환산, 검산, 채택·보류 판정",
    source: "문헌과 재계산 코드",
  },
];
const indexSources: readonly IndexSource[] = [
  {
    name: "학술 논문과 기관 보고서",
    got: "NIOSH·EPA 보고서, 산업위생 학술지 논문 등. 표와 그림 위치를 근거목록에 기록",
    terms: "문헌별 재배포 조건 미확인",
  },
  {
    name: "기상청 평년값 · NOAA 공항 관측",
    got: "옥외 골재의 풍속 조건 비교용",
    terms: "이용 조건 미확인",
  },
];

export default async function ExposureEvidencePage() {
  if (!exposureEvidencePublic && !(await isAdmin())) notFound();
  return (
    <DatasetPage
      badge="문헌값과 추정값 · 초안 · 1.10.0-draft.7"
      title="작업환경 유해인자 노출평가 자료"
      intro={
        <>
          <p className="osh-copy">
            용접·도장·분체이동·연마 작업의 유해인자 문헌값을 모으고,
            거리·시간·온도 같은 조건 사이의 값을 수식으로 추정한 자료입니다.
            가상 작업장에서 환기와 설비를 바꿔 노출이 어떻게 달라지는지 보는
            시뮬레이션이 함께 있습니다.
          </p>
          <p className="osh-help">
            OSH MASTER 자료 제작 과정에서 AI 보조로 정리했습니다.
            연구책임자·문의처·갱신 계획은 아직 정해지지 않았습니다.
          </p>
        </>
      }
      stats="표 90개 · 4,883행 · 추정 계열 58개, 추정값 2,018개 · 근거 문헌·자료 코드 80개"
      actions={[
        {
          label: "노출 시뮬레이션 DEMO",
          href: "/demo/workplace-exposure-web/index.html",
        },
        {
          label: "문헌 곡선 DEMO",
          href: "/demo/workplace-exposure-web/curves.html",
          secondary: true,
        },
      ]}
    >
      <DataIndex
        lead="문헌에서 옮긴 값과 수식으로 계산한 값이 섞여 있어 표를 나눠 두었습니다. 추정값은 계열 ID로 조건·수식·근거 문헌을 찾습니다."
        tables={indexTables}
        sources={indexSources}
        note="추정값 2,018개는 58개 곡선에서 계산한 값입니다. 독립된 측정 시료 2,018개로 세면 안 됩니다."
      />

      <UseCases
        items={[
          {
            title: "환기·설비 비교",
            body: "가상 작업동 네 곳에서 국소배기, 급·배기, 문과 창, 장애물을 바꾸고 작업자별 누적 노출을 비교합니다.",
          },
          {
            title: "작업 동선과 휴식 검토",
            body: "작업자 위치와 휴식 시간·장소를 바꿔 15분, 1시간, 8시간 누적값이 어떻게 달라지는지 봅니다.",
          },
          {
            title: "문헌 조건 찾기",
            body: "공정과 지표를 골라 문헌 측정점과 추정 곡선을 함께 보고, 적용 범위와 보류 이유를 확인합니다.",
          },
        ]}
      />
      <DatasetSection title="DEMO 이용" id="demo">
        <p className="osh-copy">
          시뮬레이션은 가상의 작업자와 작업장을 계산합니다. 설정은 브라우저에서
          처리하며 결과를 CSV로 저장할 수 있습니다. 문헌 곡선 화면에는 58개 계열
          중 46개가 나옵니다.
        </p>
        <p className="osh-copy">
          AnyLogic 모델 파일은 재배포 권한이 확인되지 않아 받을 수 없습니다.
        </p>
      </DatasetSection>
      <DatasetSection title="데이터 받기" id="download">
        <p className="osh-copy">
          원표와 엑셀 받기는 아직 열지 않았습니다. 문헌별 재배포 조건을 확인한
          뒤 정합니다.
        </p>
      </DatasetSection>
      <Limits credit="인용할 때는 자료명·버전(1.10.0-draft.7)과 계열 ID, 원문 문헌을 함께 적어 주세요.">
        <p className="osh-copy">
          시뮬레이션 결과는 현장 측정이 아닙니다. 작업장 안전 판정, 질병 인과
          판단, 직종별 위험 순위에 쓰지 마세요.
        </p>
        <p className="osh-copy">
          계산과 단위는 재계산으로 확인했지만, 실제 작업장 측정과 견준 독립
          검증은 아직 없습니다.
        </p>
        <p className="osh-copy">
          PM1·PM2.5·PM10처럼 서로 포함되는 값은 더하지 마세요. 문헌마다 조사
          시기, 시료 위치, 측정 시간이 다릅니다.
        </p>
      </Limits>
    </DatasetPage>
  );
}
