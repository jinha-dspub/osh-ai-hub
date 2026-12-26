import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { hazardPublic } from "@/lib/catalog";
import {
  DataIndex,
  type IndexSource,
  type IndexTable,
} from "@/components/data-index";
import { DataPreview } from "@/components/dataset-preview";
import preview from "@/data/previews/osh-hazard-classification.json";
import {
  DatasetPage,
  Downloads,
  Limits,
  UseCases,
  type DownloadFile,
} from "@/components/dataset-page";
export const dynamic = "force-dynamic";
export const metadata = { title: "유해인자 표준분류체계·표준코드(안)" };

// Counts from the delivered osh-hazard-classification 2.3.0 package (reports/STATS.json,
// validation.txt, 2026-12-10). See docs/HAZARD-CLASSIFICATION-INTAKE-REVIEW.md. Files are 60-second
// signed links from the private osh-hazard-classification-research bucket via the /demo gateway.
const DOWNLOAD = "/demo/osh-hazard-classification/download/";

const indexTables: readonly IndexTable[] = [
  {
    name: "유해인자 항목",
    size: "1,115행 · 15열",
    row: "표준코드가 붙은 유해인자 하나(예: C0101-0001 벤젠)",
    source:
      "국문·영문명, CAS 번호, 별표18 분류, 별표21(작업환경측정)·별표22(특수건강진단) 대상 여부와 범주, 등재 버전",
  },
  {
    name: "대·중·소분류",
    size: "10 · 48 · 218행",
    row: "분류 하나와 정의, ILO·ICD-10·ICD-11·ESAW·OIICS 대응",
    source: "코드 구조: 대분류 1자 + 중분류 2자리 + 소분류 2자리 - 항목 4자리",
  },
  {
    name: "외부 사전 대응",
    size: "1,454행 (+ 범주 대응 169행)",
    row: "oshmaster 통합 유해인자 사전(INTEXP v2·ohsearch) 항목 하나를 어떻게 처리했는지",
    source: "기존 코드 대응 563 · 신규 등재 783 · 제외 104 · 대응만 2 · 기인물로 기록 2",
  },
  {
    name: "KOSHA 발생형태·기인물",
    size: "35 · 254코드 (+ 연결 35 · 107행)",
    row: "재해 기록용 KOSHA 코드와, 위험요인 → 대표 발생형태 · 기인물 → 주로 가진 위험요인(예시) 연결",
    source: "KOSHA G-8-2006 지침의 코드표에서 옮김. 2025년 개정판과는 대조하지 않음",
  },
  {
    name: "사례 집계",
    size: "147 · 772 · 10 · 4행",
    row: "업무상질병 판정서·측정·판례에서 센 코드별 건수, 10번 이상 나온 원문 용어 → 표준코드, 코드를 주지 않은 개인 요인(흡연·음주 등), 기인물 언급",
    source: "검토 전 라벨·키워드로 센 집계입니다. 사건번호·이름 등 식별 정보는 없습니다",
  },
  {
    name: "그 밖의 표",
    size: "10개",
    row: "수식자 22 · 별표18 분류 38 · 폐기 코드 51 · 상하위 관계 24 · 추가 후보 30 · 변경 기록 232 · 출처 19",
    source: "폐기한 코드는 다시 쓰지 않고 대체 코드를 남깁니다",
  },
];
const indexSources: readonly IndexSource[] = [
  {
    name: "산업안전보건법 시행규칙 별표18·21·22 (고용노동부)",
    href: "https://www.law.go.kr/",
    got: "유해성·위험성 분류기준, 작업환경측정·특수건강진단 대상 유해인자 목록",
    terms: "법령은 공공저작물. 일부 출처 URL이 2차 게시본이라 공식 원문 재확인이 필요",
  },
  {
    name: "ILO · WHO(ICD) · IARC · 미국 BLS(OIICS) · Eurostat(ESAW)",
    got: "대·중분류의 국제 분류 대응",
    terms: "각 기관 공개 자료. 재사용 조건은 확인하지 않음",
  },
  {
    name: "한국산업안전보건공단 G-8-2006",
    got: "발생형태 35 · 기인물 254 코드표 (지침 본문은 미포함)",
    terms: "권리는 한국산업안전보건공단에 있음. 재사용 조건 미확인",
  },
  {
    name: "oshmaster 통합 유해인자 사전",
    href: "/datasets/oshmaster",
    got: "INTEXP v2 · ohsearch 항목 (2026-12-10 수집). 대응표만 싣고 수집 스냅샷은 뺐습니다",
    terms: "재배포 조건 미확인",
  },
];

const files: readonly DownloadFile[] = [
  {
    label: "유해인자 항목",
    href: `${DOWNLOAD}idx-hazard-items`,
    file: "hazard_items.csv",
    note: "1,115행 · 15열",
  },
  {
    label: "외부 사전 대응",
    href: `${DOWNLOAD}idx-crosswalk-external`,
    file: "crosswalk_external.csv",
    note: "1,454행 · 9열",
  },
  {
    label: "공개 패키지",
    href: `${DOWNLOAD}full-zip`,
    file: "osh-hazard-classification-2.3.0-full.zip",
    note: "표 21개와 설명 문서·검사 결과·스크립트 (원작업 엑셀·수집 스냅샷 제외)",
  },
];

export default async function HazardPage() {
  if (!hazardPublic && !(await isAdmin())) notFound();
  return (
    <DatasetPage
      badge="실제 자료 · v2.3.0 · AI 작성 · 사람 검수 전"
      title="유해인자 표준분류체계·표준코드(안)"
      intro={
        <>
          <p className="osh-copy">
            산업안전보건법령의 유해인자 목록과 국내외 분류체계를 하나의 계층 코드로
            묶고, 재해 기록용 KOSHA 발생형태·기인물 코드와 연결한 초안입니다.
            화학·물리·생물·인간공학·사회심리·작업조직 인자와 안전 위험요인을 같은
            코드로 적고, 법령 대상 여부와 외부 사전 대응을 함께 찾을 때 씁니다.
          </p>
          <p className="osh-help">
            제공 신의섭 · v2.3.0 (2026-12-10) · 분류와 코드는 의뢰에 따라
            AI(Anthropic Claude)가 작성했고 사람 검수를 거치지 않았습니다. 공식
            표준이나 법령 해석이 아닙니다. 연구책임자·공개 문의처와 갱신 계획은
            아직 정해지지 않았습니다.
          </p>
        </>
      }
      stats="유해인자 1,115개 · 대분류 10 · 중분류 48 · 소분류 218 · 작업환경측정 대상 192 · 특수건강진단 대상 182 · CAS 번호 있음 221"
      actions={[
        { label: "데이터 받기", href: "#download" },
        {
          label: "한눈에 보기",
          href: "/datasets/osh-hazard-classification/overview",
          secondary: true,
        },
        {
          label: "DEMO 보기",
          href: "/datasets/osh-hazard-classification/demo",
          secondary: true,
        },
      ]}
    >
      <DataIndex
        lead="코드는 [대분류 1자][중분류 2자리][소분류 2자리]-[항목 4자리] 형식입니다(예: C0101-0001 벤젠, P0100-0000 소음). 대분류는 C 화학물질 · M 혼합물·공정발생물질 · D 분진·섬유·입자 · P 물리적 인자 · B 생물학적 인자 · E 인간공학적 인자 · S 사회심리적 인자 · W 작업조직·근무형태 · A 안전 위험요인 · Z 기타입니다."
        tables={indexTables}
        sources={indexSources}
        note="재해 한 건을 세 축으로 적습니다: 위험요인(이 체계, 예: A0204 끼임점·회전체) · 발생형태(KOSHA, 예: 05 협착·감김) · 기인물(KOSHA, 예: 011 프레스 및 전단기). 기계·설비·차량은 유해인자가 아니라 기인물로 적습니다."
      />
      <DataPreview data={preview} />

      <UseCases
        items={[
          {
            title: "유해인자 표기 통일",
            body: "사례·측정 자료에 제각각 적힌 유해인자 이름을 공통 코드로 정리합니다. 외부 사전 대응표로 oshmaster 사전 항목이 어느 코드로 갔는지 확인하세요.",
          },
          {
            title: "법령 대상 여부 조회",
            body: "항목마다 작업환경측정(별표21)·특수건강진단(별표22) 대상 여부와 범주가 있습니다. 실제 판단 전에는 법령 원문과 대조하세요.",
          },
          {
            title: "재해 사례 세 축 코딩",
            body: "위험요인 → 대표 발생형태, 기인물 → 주로 가진 위험요인 연결표로 사고 한 건을 위험요인·발생형태·기인물로 함께 코딩합니다.",
          },
        ]}
      />

      <Downloads groups={[{ files }]}>
        <p className="osh-help">
          CSV는 Excel에서 한글이 바로 보이는 BOM 붙은 UTF-8입니다. 코드와
          번호, KOSHA 기인물·발생형태 코드(앞자리 0, 예: 011)는 텍스트로
          읽으세요. 패키지 안의 README·files.csv는 원본 그대로라 빠진 파일도
          목록에 나옵니다. 무엇을 뺐는지는 PUBLIC-SUBSET.md에 있습니다.
        </p>
      </Downloads>

      <Limits
        credit={
          <>
            인용할 때는 「산업보건 유해인자 표준분류체계 및 표준코드(안)」
            v2.3.0(2026-12-10, 초안·미발행)과 제공자(신의섭), AI 작성·사람 검수
            전이라는 점을 함께 적어 주세요.
          </>
        }
      >
        <p className="osh-copy">
          사람 전문가 검수 전입니다. v2.1에서 새로 넣은 항목 783개는 이름 규칙으로
          소분류를 배정해 잘못 분류된 것이 있을 수 있고, 영문명 668개와 CAS 번호
          894개가 비어 있어 CAS 기준 중복 점검은 하지 않았습니다. 별표21·22 대상
          수(192·182)는 법령 항목 수와 맞췄지만 항목별 원문 대조는 이번 판에서
          하지 않았습니다.
        </p>
        <p className="osh-copy">
          KOSHA 코드표는 2006년판 지침에서 옮겨 2025년 개정판(A-G-8-2025)과의
          차이를 확인하지 않았고, 고소작업대 기인물 코드(039)는 추정입니다.
          기인물 → 위험요인 연결 107행은 예시이며 전수 목록이 아닙니다.
        </p>
        <p className="osh-copy">
          사례 집계 표는 검토 전 라벨과 키워드로 센 것이라 노출 확인이나 산재
          인정 판단이 아니고, 판례 건수는 키워드 일치라 많게 잡혔을 수 있습니다.
          개인정보·재식별 검토는 체계적으로 하지 않았습니다. 원작업 통합
          문서(XLSX)와 oshmaster 수집 스냅샷은 공개본에서 뺐습니다. 이용
          조건(원문·가공물)은 확인되지 않았습니다.
        </p>
      </Limits>
    </DatasetPage>
  );
}
