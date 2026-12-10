import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { workDutiesPublic } from "@/lib/catalog";
import {
  DataIndex,
  type IndexSource,
  type IndexTable,
} from "@/components/data-index";
import { DataPreview } from "@/components/dataset-preview";
import preview from "@/data/previews/osh-work-duties.json";
import {
  DatasetPage,
  Downloads,
  Limits,
  UseCases,
  type DownloadFile,
} from "@/components/dataset-page";
export const dynamic = "force-dynamic";
export const metadata = { title: "작업별 안전보건 법적의무" };

// Counts from the delivered osh-work-duties 0.3 package (reports/STATS.json, QUALITY.md, 2026-12-10).
// See docs/WORK-DUTIES-INTAKE-REVIEW.md. Files are 60-second signed links from the private
// osh-work-duties-research bucket via the /demo gateway.
const DOWNLOAD = "/demo/osh-work-duties/download/";

const indexTables: readonly IndexTable[] = [
  {
    name: "의무",
    size: "141행 · 13열",
    row: "작업 하나에 걸린 사업주 의무 한 건(예: EDU-26 비계의 조립·해체 또는 변경작업 → 특별교육)",
    source:
      "의무유형, 대상작업과 작업범위 조건(원문 그대로), 특별교육 시간, 근거 조항, 세부 요구 수, 원문 위치",
  },
  {
    name: "세부 요구",
    size: "517행 · 7열",
    row: "의무 하나의 구체 요구 한 항목",
    source:
      "교육내용 206 · 관리감독자 직무 89 · 작업계획서 내용 77 · 점검사항 64 · 자격·면허·기능·경험 62 · 보호구 11 · 사전조사 내용 8",
  },
  {
    name: "원문 연결",
    size: "398행 · 9열",
    row: "의무 하나와 그 근거 원문(항목 원문·교육시간·근거 조문)의 연결",
    source: "법령명·시행일·공포번호·별표 개정일과 원문 파일 안의 위치",
  },
  {
    name: "임시 공정 라벨",
    size: "149행 · 7열",
    row: "의무 하나를 임시 공정에 붙인 것 (21개 공정군 · 62개 공정)",
    source: "AI(Claude)의 임시 판단, 사람 검토 전. 공정 표준분류가 아닙니다",
  },
];
const indexSources: readonly IndexSource[] = [
  {
    name: "법제처 국가법령정보센터",
    href: "https://www.law.go.kr/",
    got: "산업안전보건법 제29조·제140조, 같은 법 시행규칙 제26조와 별표 4·5, 산업안전보건기준에 관한 규칙 제32조·제35조·제38~40조와 별표 2·3·4, 유해·위험작업의 취업 제한에 관한 규칙 제3조와 별표 1 (2026-12-07·12-10 수집, 현행본)",
    terms:
      "법령 본문은 저작권 보호 대상이 아닌 것으로 알려져 있으나 국가법령정보센터 화면·파일의 이용 조건은 확인하지 않았습니다",
  },
];

const files: readonly DownloadFile[] = [
  {
    label: "의무",
    href: `${DOWNLOAD}idx-duties`,
    file: "duties.csv",
    note: "141행 · 13열",
  },
  {
    label: "세부 요구",
    href: `${DOWNLOAD}idx-requirements`,
    file: "requirements.csv",
    note: "517행 · 7열",
  },
  {
    label: "원문 연결",
    href: `${DOWNLOAD}idx-documents`,
    file: "documents.csv",
    note: "398행 · 9열",
  },
  {
    label: "임시 공정 라벨 (AI)",
    href: `${DOWNLOAD}idx-process-labels-ai`,
    file: "process_labels_ai.csv",
    note: "149행 · 7열 · 사람 검토 전",
  },
  {
    label: "전체 패키지",
    href: `${DOWNLOAD}full-zip`,
    file: "osh-work-duties-0.3-full.zip",
    note: "표 4개와 법령 원문 텍스트(raw/), 설명 문서·검사 결과·재현 스크립트",
  },
];

export default async function WorkDutiesPage() {
  if (!workDutiesPublic && !(await isAdmin())) notFound();
  return (
    <DatasetPage
      badge="실제 자료 · v0.3 · 법령 원문 + AI 임시 공정"
      title="작업별 안전보건 법적의무"
      intro={
        <>
          <p className="osh-copy">
            ‘이 작업을 하면 사업주가 법적으로 무엇을 해야 하나’에 답하는
            표입니다. 산업안전보건 법령에서 작업을 조건으로 생기는 사업주 의무
            8종을 작업 단위로 나누고, 교육내용·자격·점검사항 같은 세부 요구와
            근거 조문을 함께 이었습니다. 대상작업과 요구 내용은 법령 원문
            그대로입니다.
          </p>
          <p className="osh-help">
            v0.3 (2026-12-10) · 원문 제공 법제처 국가법령정보센터 · 연구책임자·
            가공 주체·공개 문의처와 갱신 계획은 아직 정해지지 않았습니다.
          </p>
        </>
      }
      stats="의무 141건 · 특별교육 39 · 자격 등 취업제한 25 · 관리감독자 직무 20 · 작업시작 전 점검 19 · 사전조사·작업계획서 13 · 보호구 11 · 신호 8 · 작업지휘자 지정 6 · 세부 요구 517항목"
      actions={[
        { label: "데이터 받기", href: "#download" },
        {
          label: "한눈에 보기",
          href: "/datasets/osh-work-duties/overview",
          secondary: true,
        },
        {
          label: "DEMO 보기",
          href: "/datasets/osh-work-duties/demo",
          secondary: true,
        },
      ]}
    >
      <DataIndex
        lead="모든 표는 record_id(예: EDU-26, LIC-17, SUP-09)로 의무 표에 붙습니다. 열 이름 앞의 src_는 원문에서 글자 그대로 옮긴 값, calc_는 규칙으로 계산한 값, qa_는 작성자가 쓴 요약, ai_는 AI 임시 판단입니다."
        tables={indexTables}
        sources={indexSources}
        note="빈 칸은 ‘의무 없음’이 아니라 그 행에 해당 칸이 없다는 뜻입니다. 이 표에 없는 작업에도 다른 조항·법령의 의무가 있을 수 있습니다."
      />
      <DataPreview data={preview} />

      <UseCases
        items={[
          {
            title: "작업 하나의 의무 모아 보기",
            body: "‘비계’를 찾으면 특별교육(EDU-26), 자격 등 취업제한(LIC-17), 관리감독자 직무(SUP-09)가 서로 다른 법령에서 함께 나옵니다. 세부 요구 표를 record_id로 붙이면 교육내용·자격·직무 항목까지 봅니다.",
          },
          {
            title: "공정 단위 점검표 초안",
            body: "임시 공정 라벨로 묶으면 ‘하역기계 운전’ 같은 공정 하나에 걸린 교육·자격·작업계획서·점검 항목을 한 번에 모읍니다. 공정 묶음은 AI 판단이라 검토 후 쓰세요.",
          },
          {
            title: "공정·직종 코드와 연결",
            body: "대상작업은 법령 표현 그대로라 작업·공정 표준분류, KSIC·KSCO와 이을 기반 표로 씁니다. 근거 조항과 원문 위치가 있어 연결 결과를 원문으로 되짚을 수 있습니다.",
          },
        ]}
      />

      <Downloads groups={[{ files }]}>
        <p className="osh-help">
          CSV는 Excel에서 한글이 바로 보이는 BOM 붙은 UTF-8입니다. ID와 항목
          번호(예: 2의2)는 텍스트로 읽으세요. 작업범위 조건과 교육시간 열은 JSON
          배열 문자열입니다. 패키지는 전달받은 그대로이며 무엇을 바꿨는지는
          PUBLIC-SUBSET.md에 있습니다.
        </p>
      </Downloads>

      <Limits
        credit={
          <>
            인용할 때는 「작업별 안전보건 법적의무 데이터셋」 0.3(2026-12-10,
            초안), 원문 제공자(법제처 국가법령정보센터)와 각 법령의 시행일을
            함께 적어 주세요. 가공 주체가 정해지면 인용 문구를 고칩니다.
          </>
        }
      >
        <p className="osh-copy">
          법령 해석을 하지 않았습니다. 조문에 적힌 조건만 옮겼고, 자격 목록이
          ‘그중 하나’인지 ‘모두’인지도 적지 않았습니다. 사람이 법령 해석
          관점에서 검토하지 않았습니다. 원문 대조는 기계로 했고 805조각이 모두
          글자 그대로 일치했습니다.
        </p>
        <p className="osh-copy">
          포함 범위는 의무 8종뿐입니다. 유해인자 기준 의무(작업환경측정·특수
          건강진단), 안전보건규칙 제2편·제3편 본문의 작업별 조치, 사업장 규모
          기준 의무, 벌칙·과태료, 다른 법령의 의무는 없습니다. 의무내용·비고
          문구(qa_)는 작성자 요약이고, 임시 공정 라벨은 AI 판단으로 사람이 보지
          않았습니다.
        </p>
        <p className="osh-copy">
          수집일 현재 시행 중인 법령 기준의 시점 자료라 법령이 개정되면 값이
          바뀝니다. 별표 원본 HWP 파일은 패키지에 없고 거기서 뽑은 텍스트만
          있습니다. 원문·가공물 이용 조건은 확인되지 않았고, 2026-12-10 Hub
          운영자 결정으로 공개합니다.
        </p>
      </Limits>
    </DatasetPage>
  );
}
