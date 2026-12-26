import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { publicOhsPublic } from "@/lib/catalog";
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
  type DownloadGroup,
} from "@/components/dataset-page";
export const dynamic = "force-dynamic";
export const metadata = { title: "공공기관 안전보건 분석" };

// Files are served by the /demo gateway from NAS 공공기관안전보건분석/serving/current
// (pinned set, ai-api/app/public_ohs_readiness.py). Counts from serving v2 (2026-10-01).
const TOOL = "/demo/public-ohs-readiness/";
const DOWNLOAD = "/demo/public-ohs-readiness/download/";
type File = readonly [label: string, path: string, note: string];
const sections: readonly {
  id: string;
  title: string;
  lead: string;
  files: readonly File[];
}[] = [
  {
    id: "criteria",
    title: "입찰·계약 안전보건 판정기준",
    lead: "공공기관 입찰과 계약에서 업체의 안전보건이 어떻게 평가되는지, 원문 인용과 함께 정리한 기준입니다. 점검 도구가 이 파일만으로 판정합니다.",
    files: [
      ["전체 (zip)", "public-ohs-readiness-0.1.zip", "아래 파일 모두"],
      [
        "입찰 점수기준",
        "data/criteria_scoring.csv",
        "조달청 시설공사 적격·종합심사, 일반용역·물품 적격심사의 안전 항목 47행",
      ],
      [
        "법정 의무 적용 기준",
        "data/duty_thresholds.csv",
        "안전관리자·보건관리자 등 업종·상시근로자 기준 233행",
      ],
      [
        "판정 항목",
        "data/checklist.csv",
        "31개 항목의 판정 규칙·영향·준비할 것 (JSONL도 있음)",
      ],
      [
        "근거 인용",
        "data/criteria_citations.csv",
        "항목별 문서·조항·원문 인용",
      ],
      [
        "근거 문서",
        "data/sources.csv",
        "법령·행정규칙·지침 12건, 시행일·원문 링크",
      ],
      [
        "업체 프로필 스키마",
        "data/profile.schema.json",
        "자연어 설명을 넣는 34개 칸",
      ],
    ],
  },
  {
    id: "alio",
    title: "공공기관 355곳 안전 공시 (ALIO)",
    lead: "공공기관 경영정보 공개시스템의 안전관리 공시 전부를 기관별로 모았습니다. 공시 값은 그대로 두고('-'·'해당없음'을 0으로 바꾸지 않음) 담당자 개인정보는 뺐습니다.",
    files: [
      [
        "전체 (zip)",
        "alio/public-ohs-alio-20261001.zip",
        "아래 파일 + 임직원 수 공시 표(분모용) + 원문 위치 색인, 약 2.1MB",
      ],
      [
        "기관별 안전 요약",
        "alio/data/safety_summary.csv",
        "355곳 × 연도별 사고사망자(승인)·중대재해 부상자·안전관리 종합등급",
      ],
      [
        "안전 공시 표 전체",
        "alio/data/safety_disclosures.csv",
        "38,625행: 직영·도급·건설발주별, 발생(분기)·승인(연도)",
      ],
      ["기관 목록", "alio/data/institutions.csv", "기관 유형·주무부처"],
      [
        "안전경영책임보고서 목록",
        "alio/data/safety_reports.csv",
        "1,681개 첨부의 연도·공시 화면",
      ],
      [
        "국회·감사 지적사항",
        "alio/data/audit_points.csv",
        "안전·재해·사고·도급 관련 1,109건",
      ],
      [
        "내부규정 목록",
        "alio/data/internal_rules.csv",
        "안전·계약·입찰·적격심사 관련 3,974건(원문 링크)",
      ],
      [
        "정부 지침 목록",
        "alio/data/guidelines.csv",
        "공공기관 안전관리 지침 등 80건",
      ],
    ],
  },
  {
    id: "links",
    title: "원문 위치 색인",
    lead: "원문 파일(약 8GB)은 다시 배포하지 않고, 원래 사이트에서 바로 받는 주소를 분류해 두었습니다. 표의 ‘내려받기’ 주소를 열면 ALIO·국가법령정보센터에서 원문이 받아집니다(2026-10-01 확인). ALIO 주소는 기관이 새로 공시하면 바뀔 수 있어 화면 주소를 함께 둡니다.",
    files: [
      [
        "안전경영책임보고서 원문",
        "alio/data/links/safety_reports.csv",
        "1,681개: 기관·보고서 연도·파일명 → 내려받기·공시 화면",
      ],
      [
        "내부규정 원문",
        "alio/data/links/internal_rules.csv",
        "3,646건: 분류(안전·보건 1,518 / 계약·입찰 1,796 / 기타 332)·최신 원문 → 내려받기·규정 화면",
      ],
      [
        "정부 지침 원문",
        "alio/data/links/guidelines.csv",
        "85개: 공공기관 안전관리 지침 전 판본 등 → 내려받기·게시 화면",
      ],
      [
        "안전 공시 원문 PDF",
        "alio/data/links/disclosures.csv",
        "2,321건: 기관·공시 항목별 공시 PDF·공시 화면",
      ],
      [
        "법령·입찰기준 원문",
        "alio/data/links/laws.csv",
        "921건: 입찰기준·계약법령·안전법령 본문 화면과 별표·서식 내려받기",
      ],
    ],
  },
];

// Rows and columns counted from serving/current on 2026-10-06; sources from its README files
// and data/sources.csv.
const file = (label: string, path: string) => ({
  label,
  href: `${DOWNLOAD}${path}`,
});
const indexTables: readonly IndexTable[] = [
  {
    name: "입찰 점수기준",
    file: file("criteria_scoring.csv", "data/criteria_scoring.csv"),
    size: "47행 × 10칸",
    row: "심사기준의 안전 항목 1개의 등급 조건과 점수",
    source: "조달청 적격심사·종합심사 세부기준 4건, (계약예규) 적격심사기준",
  },
  {
    name: "법정 의무 적용 기준",
    file: file("duty_thresholds.csv", "data/duty_thresholds.csv"),
    size: "233행 × 5칸",
    row: "의무 1개 × 업종(KSIC 중분류)의 상시근로자 기준",
    source: "산업안전보건법 시행령·시행규칙 별표",
  },
  {
    name: "판정 항목",
    file: file("checklist.csv", "data/checklist.csv"),
    size: "31행 × 11칸",
    row: "점검 항목 1개: 판정 규칙·영향·준비할 것·근거",
    source: "위 기준과 중대재해처벌법, 고용노동부 매뉴얼(2020)에서 정리",
  },
  {
    name: "근거 인용",
    file: file("criteria_citations.csv", "data/criteria_citations.csv"),
    size: "63행 × 4칸",
    row: "항목의 근거 1개: 문서·위치·원문 인용",
    source: "근거 문서 12건의 원문",
  },
  {
    name: "근거 문서",
    file: file("sources.csv", "data/sources.csv"),
    size: "12행 × 8칸",
    row: "문서 1건: 시행일·번호·원문 주소·받은 파일의 SHA-256",
    source: "국가법령정보센터, ALIO 법령자료, 고용노동부",
  },
  {
    name: "기관 목록",
    file: file("institutions.csv", "alio/data/institutions.csv"),
    size: "355행 × 4칸",
    row: "공공기관 1곳: 유형·주무부처",
    source: "ALIO",
  },
  {
    name: "기관별 안전 요약",
    file: file("safety_summary.csv", "alio/data/safety_summary.csv"),
    size: "355행 × 21칸",
    row: "공공기관 1곳의 연도별 사고사망자·중대재해 부상자·안전관리등급",
    source: "안전 공시 표 전체에서 만듦",
  },
  {
    name: "안전 공시 표 전체",
    file: file("safety_disclosures.csv", "alio/data/safety_disclosures.csv"),
    size: "38,625행 × 14칸",
    row: "공시 표의 값 1칸: 기관 × 항목 × 구분 × 기간",
    source: "ALIO ‘ESG 운영 > 안전관리’ 공시",
  },
  {
    name: "안전경영책임보고서 목록",
    file: file("safety_reports.csv", "alio/data/safety_reports.csv"),
    size: "1,681행 × 8칸",
    row: "첨부 파일 1개: 기관·연도·원문 주소",
    source: "ALIO 안전관리 공시 첨부",
  },
  {
    name: "국회·감사 지적사항",
    file: file("audit_points.csv", "alio/data/audit_points.csv"),
    size: "1,109행 × 8칸",
    row: "지적사항 1건. 제목에 안전·재해·사고·도급 등 낱말이 든 것",
    source: "ALIO 지적사항 공시",
  },
  {
    name: "내부규정 목록",
    file: file("internal_rules.csv", "alio/data/internal_rules.csv"),
    size: "3,974행 × 8칸",
    row: "기관 내부규정 1건. 제목에 안전·계약·입찰 등 낱말이 든 것",
    source: "ALIO 내부규정 공시",
  },
  {
    name: "정부 지침 목록",
    file: file("guidelines.csv", "alio/data/guidelines.csv"),
    size: "80행 × 4칸",
    row: "게시물 1건",
    source: "ALIO 법령자료",
  },
  {
    name: "원문 위치 색인 5종",
    size: "8,654행 (보고서 1,681 · 내부규정 3,646 · 지침 85 · 공시 PDF 2,321 · 법령 921)",
    row: "원문 파일 1개를 원래 사이트에서 바로 받는 주소",
    source: "ALIO, 국가법령정보센터",
  },
  {
    name: "임직원 수 공시 표",
    size: "244,518행 (ALIO zip 안 staff.csv)",
    row: "임직원 수 공시 표의 값 1칸. 분모 계산용",
    source: "ALIO 임직원 수 공시",
  },
];
const indexSources: readonly IndexSource[] = [
  {
    name: "ALIO 공공기관 경영정보 공개시스템",
    href: "https://www.alio.go.kr",
    got: "2026-10-01 수집. 기관 355곳의 안전관리 공시 전부와 임직원 수·지적사항·내부규정·법령자료 목록. 그날의 최신 공시만 담음",
    terms:
      "ALIO 저작권 정책: 공공데이터법에 따라 영리 목적 포함 자유 이용(제3자 권리가 있는 자료 제외)",
  },
  {
    name: "국가법령정보센터",
    href: "https://www.law.go.kr",
    got: "2026-10-01 받음. 조달청 심사세부기준 4건, (계약예규) 적격심사기준, 산업안전보건법·시행령·시행규칙, 중대재해처벌법·시행령의 본문과 별표",
    terms: "법령·행정규칙(저작권법 제7조, 보호받지 못하는 저작물)",
  },
  {
    name: "공공기관의 안전관리에 관한 지침 (ALIO 법령자료)",
    href: "https://www.alio.go.kr/etc/etcLawList.do",
    got: "2026-10-01 받음. 2026-04-09 개정판 첨부(hwp)",
    terms: "정부 지침",
  },
  {
    name: "고용노동부 도급사업 안전보건관리 운영 매뉴얼 (2020)",
    href: "https://1350.moel.go.kr/home/hp/assets/file/faqCont/faqCont_20220707_1129_1_1.pdf",
    got: "2026-10-01 받음(PDF). 수급업체 평가표는 ‘예시’",
    terms: "고용노동부 공개 문서",
  },
];

const downloads: readonly DownloadGroup[] = sections.map((s) => ({
  ...s,
  files: s.files.map(([label, path, note]) => ({
    label,
    href: `${DOWNLOAD}${path}`,
    note,
  })),
}));

export default async function PublicOhsPage() {
  if (!publicOhsPublic && !(await isAdmin())) notFound();
  return (
    <DatasetPage
      badge="실제 자료 · 2026-10-01 수집"
      title="공공기관 안전보건 분석"
      intro={
        <p className="osh-copy">
          공공기관의 안전보건 공시와, 공공기관 입찰·계약에서 업체에 요구되는
          안전보건 기준을 함께 모았습니다. “우리 회사가 공공기관 용역 입찰에서
          안전 점수를 잃는 부분은?”, “이 기관은 최근 사고사망자가 있었나?”에
          답하기 위한 자료입니다.
        </p>
      }
      stats="공공기관 355곳 · 안전 공시 38,625행 · 판정 항목 31개 · 입찰 점수기준 47행 · 근거 법령·행정규칙 32건"
      actions={[
        { label: "데이터 받기", href: "#download" },
        { label: "DEMO 보기", href: TOOL, secondary: true },
      ]}
    >
      <DataIndex
        lead="두 묶음입니다. 입찰·계약 판정기준은 법령과 조달청 기준의 원문에서 정리했고, 공공기관 안전 공시는 ALIO에서 모았습니다. 아래 표는 파일마다 무엇이 들어 있고 원천을 어디에서 받았는지입니다."
        tables={indexTables}
        sources={indexSources}
        note="받은 원문 파일은 근거 문서 표(sources.csv)에 문서별 주소와 SHA-256으로 적었습니다. 원문 파일(약 8GB)은 다시 배포하지 않고 원문 위치 색인으로 안내합니다. 가공: OSH AI Hub. 별도 라이선스 표기 없음."
      />

      <UseCases
        items={[
          {
            title: "업체 점검 (MVP)",
            body: "하려는 일(공공 건설공사·용역·물품·현장 작업)을 고르고 업체를 글로 설명하면 AI가 칸을 채웁니다. 항목마다 충족·부족·확인 필요와 가·감점, 준비할 것, 근거 조항이 나옵니다.",
          },
          {
            title: "기준 자체를 내려받기",
            body: "점수기준·법정 의무 기준표·판정 항목·근거 인용을 따로 받을 수 있습니다. 모든 인용은 만들 때 원문과 대조했습니다.",
          },
          {
            title: "발주 기관 살펴보기",
            body: "기관별 사고사망자·중대재해 부상자·안전관리등급 추이와 안전경영책임보고서, 국회·감사 지적사항을 확인합니다.",
          },
        ]}
      />

      <Downloads groups={downloads} />

      <Limits
        credit={
          <>
            출처: 국가법령정보센터(법령·행정규칙), ALIO 공공기관 경영정보
            공개시스템, 고용노동부, 국토안전관리원. 가공: OSH AI Hub. 별도
            라이선스 표기 없음.
          </>
        }
      >
        <p className="osh-copy">
          점수기준은 조달청 기준입니다. 공공기관마다 자체 적격심사·계약 기준이
          있을 수 있어 입찰공고가 우선합니다. 기관별 내부규정 원문은 수집 중이며
          다음 판에서 반영합니다. PQ(입찰참가자격사전심사)·용역
          종합심사·협상계약 제안서 평가의 안전 항목도 원문을 받아 두었고 아직
          판정에 넣지 않았습니다.
        </p>
        <p className="osh-copy">
          원청이 수급업체를 평가하는 항목은 고용노동부 매뉴얼(2020)의 예시
          평가표를 따랐습니다. 법정 의무의 업종 기준은 KSIC 중분류로 단순화해
          같은 분류 안에 기준이 다르면 ‘확인 필요’로 둡니다. 법률 자문이 아니며,
          충족해도 낙찰을 보장하지 않습니다.
        </p>
        <p className="osh-copy">
          ALIO 공시는 2026-10-01 시점의 최신 공시입니다. 사고사망자 ‘발생’은
          분기 공시, ‘승인’은 연도별 5개년이며 둘을 더하지 않습니다.
          직영·도급·건설발주는 책임 범위로 근로자 범위와 다릅니다.
        </p>
      </Limits>
    </DatasetPage>
  );
}
