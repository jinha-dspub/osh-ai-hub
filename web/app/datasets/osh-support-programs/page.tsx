import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { supportProgramsPublic } from "@/lib/catalog";
import { codebookGroups } from "@/lib/support-programs-codebook";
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
export const metadata = { title: "안전보건 지원사업 요건" };

// Counts from the v0.7 package README and STATS.json (2026-09-28); table rows stay behind /demo/.
const evidence = [
  ["공식 문서·법령", 52, "보도자료·공고·법령해설"],
  ["포털·공고 안내", 37, "산업안전포털 사업안내 등"],
  ["언론·민간", 25, "공고 원문 대조가 남아 있음"],
] as const;

const DATASET = "osh-support-programs-0.7-hub.1";
// Served by the /demo gateway from NAS serving/current (pinned set, ai-api/app/support_programs.py).
const DOWNLOAD = "/demo/osh-support-programs/download/";
const downloads = [
  [
    "전체 데이터셋 (zip)",
    `${DATASET}.zip`,
    "아래 파일 모두와 데이터 사전, 약 80KB",
  ],
  [
    "AI용 JSONL",
    "data/programs.jsonl",
    "사업 1건 = JSON 1줄. 라벨·요건·지원내용·품목을 뜻별로 묶음",
  ],
  [
    "사업 표 (CSV)",
    "data/programs.csv",
    "사업 114건 × 원 요건 55칸 + Hub 라벨 8칸",
  ],
  [
    "필터 표 (CSV)",
    "data/program_filters.csv",
    "사업·필터·값 1,081행. 각 사업이 걸리는 모든 필터 값",
  ],
] as const;

// Rows and columns counted from serving/current (hub edition 0.7-hub.1) on 2026-10-06.
const indexTables: readonly IndexTable[] = [
  {
    name: "사업 표 (코드북)",
    file: { label: "programs.csv", href: `${DOWNLOAD}data/programs.csv` },
    size: "114행 × 63칸",
    row: "신청 단위인 세부사업 1건. 원 요건 55칸 + Hub 라벨 8칸",
    source: "각 기관의 공고·보도자료·사업안내 페이지. 행마다 근거URL",
  },
  {
    name: "AI용 사업 목록",
    file: { label: "programs.jsonl", href: `${DOWNLOAD}data/programs.jsonl` },
    size: "114줄",
    row: "사업 표와 같은 사업 1건을 뜻별 묶음으로 쓴 JSON 1줄",
    source: "사업 표에서 만듦",
  },
  {
    name: "필터 표",
    file: {
      label: "program_filters.csv",
      href: `${DOWNLOAD}data/program_filters.csv`,
    },
    size: "1,081행",
    row: "(사업, 필터, 값) 하나. 사업이 걸리는 모든 필터 값",
    source: "사업 표와 화면의 판정 규칙으로 만듦",
  },
  {
    name: "지정 지원품목",
    size: "114행 × 13칸 (zip 안 items.csv)",
    row: "공고문이 지정한 품목 1건. 안전보건공단 재정지원 8개 사업만",
    source: "산업안전포털 사업안내의 지원품목 원문",
  },
  {
    name: "업종 선택지",
    size: "98행 (zip 안 ksic.csv)",
    row: "KSIC 11차 대분류 21 + 중분류 77",
    source: "SHIELD 산업안전보건 표준분류의 KSIC 코드 CSV",
  },
  {
    name: "칸 설명",
    size: "92행 (zip 안 data_dictionary.csv)",
    row: "표의 칸 1개: 뜻·형식·빈칸 처리",
    source: "원 패키지 설명 그대로 + Hub 라벨 설명",
  },
];
// From the package's 2_자료/raw (출처_발췌.md, 보강_20260928, KSIC_11차_2024_출처.md) and 4_근거/reports.
const indexSources: readonly IndexSource[] = [
  {
    name: "산업안전포털 사업안내 (안전보건공단)",
    href: "https://portal.kosha.or.kr",
    got: "2026-09-22 브라우저로 열어 발췌. 사업 목록 43건과 사업안내 페이지(출처ID P0–P24)",
    terms: "기관 공개 페이지",
  },
  {
    name: "기업마당 공고·고용노동부 보도자료·중소기업중앙회 안내, 언론·민간 글",
    got: "2026-09-21 조회해 발췌(출처ID S1–S9). 공식 페이지 3건은 2026-09-22 브라우저로 확인(B1–B3)",
    terms: "기관·매체별 공개 문서. 언론·민간 근거는 공고 원문 대조가 남음",
  },
  {
    name: "근로복지공단·타 중앙부처·지자체·금융세제보험 조사보고",
    got: "2026-09-22 AI 조사(출처ID R1–R5). 찾기쉬운 생활법령정보·고용노동부 보도자료·언론 기사를 읽음. 근로복지공단 누리집 원문은 열리지 않아 직접 확인하지 못함",
    terms: "기관·매체별 공개 문서",
  },
  {
    name: "중앙부처·지자체 공식 출처 원문 채록",
    got: "2026-09-28 조회(출처ID N1·N2). 일부는 전문이 아닌 문장 단위 채록",
    terms: "기관 공개 문서",
  },
  {
    name: "KSIC 11차(2024) 코드 CSV (SHIELD 표준분류)",
    href: "https://dspubs.org/oshmaster/tree/?domain=industry",
    got: "2026-09-28 브라우저로 받음. 2,038개 중 대·중분류 98개만 사용",
    terms: "한국표준산업분류(통계청)",
  },
];

export default async function SupportProgramsPage() {
  if (!supportProgramsPublic && !(await isAdmin())) notFound();
  return (
    <DatasetPage
      badge="실제 자료 · 수요조사 시험판"
      title="안전보건 지원사업 요건"
      intro={
        <>
          <p className="osh-copy">
            고용노동부·안전보건공단·근로복지공단·타 중앙부처·지자체의
            산업안전보건 지원사업을 대상 요건과 지원 조건 중심으로 한 표에
            모았습니다. “상시근로자 30명 금속가공업이 받을 수 있는 지원은?”,
            “프레스 안전장치는 어느 사업에서 몇 %를 받나?”에 답하기 위한
            자료입니다.
          </p>
          <p className="osh-help">
            원 패키지 0.7 (2026-09-28) · Hub 판 0.7-hub.1 (2026-10-01) ·
            업데이트 계획 미정
          </p>
        </>
      }
      stats="지원사업 114건 · 지정 지원품목 114건 · 지원 종류 9가지(Hub 분류) · 기준연도 2021–2027 (2026년 106건)"
      actions={[
        { label: "데이터 받기", href: "#download" },
        {
          label: "DEMO 보기",
          href: "/demo/osh-support-programs/",
          secondary: true,
        },
      ]}
    >
      <DataIndex
        lead="이 자료의 중심은 사업 표입니다. 지원사업 114건을 1행씩, 대상 요건과 지원 조건을 55칸에 옮겼습니다. 아래 표는 내려받는 파일마다 무엇이 들어 있고 값을 어디에서 읽었는지입니다."
        tables={indexTables}
        sources={indexSources}
        note="원문은 기관별 공개 문서이며 이 자료는 별도 라이선스 표기를 두지 않습니다. 원문을 숫자 칸으로 옮기는 데 AI(Claude)를 썼고 사람이 대조한 행은 아직 없습니다."
      >
        <h3 className="osh-card-title" style={{ marginTop: 32 }}>
          사업 표 코드북 · 원 요건 55칸
        </h3>
        <p className="osh-copy">
          칸 설명은 원 패키지 0.7의 데이터 사전 그대로입니다. 빈칸은 원문에
          없다는 뜻이며 0이 아닙니다. 여러 값은 세미콜론(;)으로 잇습니다. 설명
          속 폴더 이름(2_자료, 3_코드, 4_근거)은 원 패키지의 폴더입니다.
        </p>
        <div className="osh-stack">
          {codebookGroups.map((g, i) => (
            <details key={g.title} open={i === 0} style={{ minWidth: 0 }}>
              <summary style={{ cursor: "pointer", padding: "12px 0" }}>
                <strong>{g.title}</strong> · {g.columns.length}칸 · {g.about}
              </summary>
              <div
                className="osh-table-scroll"
                tabIndex={0}
                role="region"
                aria-label={`코드북: ${g.title}`}
              >
                <table className="osh-table">
                  <thead>
                    <tr>
                      <th>칸</th>
                      <th>형식</th>
                      <th>뜻</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.columns.map(([name, type, text]) => (
                      <tr key={name}>
                        <td>{name}</td>
                        <td>{type}</td>
                        <td>{text}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          ))}
        </div>
      </DataIndex>
      <UseCases
        items={[
          {
            title: "사업장 설명 또는 조건 입력",
            body: "사업장을 글로 설명하면 AI(Claude)가 근로자 수·업종·지역·필요한 지원을 제안하고, 맞는 것만 골라 적용합니다. 조건을 직접 고르거나 지원품목·위험요인으로 검색할 수도 있습니다.",
          },
          {
            title: "필요한 지원 고르기",
            body: "설비개선·환경개선·장비지원·컨설팅·점검·기술지도·측정·검진·교육·보험료·감면·인증·건강상담·산재복귀 9개 분류와 받는 방식(보조금, 융자, 무료 서비스, 보험료·세금 혜택)을 여러 개 고르면 받을 수 있는 사업과 확인할 조건이 나옵니다.",
          },
          {
            title: "공식 페이지에서 신청",
            body: "신청기간·접수상태·잔여예산은 자료에 없습니다. 카드의 공식 페이지·신청 링크에서 최신 공고를 확인하세요.",
          },
        ]}
      >
        <p className="osh-help">
          판정은 요건표의 규칙으로만 합니다. AI는 설명을 읽어 조건을 제안할 뿐
          지원 가능 여부를 말하지 않으며, 실제 지원 여부는 각 기관의 공고와
          심사로 정해집니다.
        </p>
      </UseCases>
      <DatasetSection title="값을 어디에서 읽었나">
        <div
          className="osh-table-scroll"
          tabIndex={0}
          role="region"
          aria-label="근거 수준별 사업 수"
        >
          <table className="osh-table">
            <thead>
              <tr>
                <th>근거</th>
                <th>사업 수</th>
                <th>내용</th>
              </tr>
            </thead>
            <tbody>
              {evidence.map(([k, n, note]) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td>{n}건</td>
                  <td>{note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="osh-help">
          각 사업 카드에 근거 수준을 함께 표시합니다. 행마다 실제로 읽은 근거
          URL이 있습니다.
        </p>
      </DatasetSection>
      <Downloads
        lead={
          <>
            지원사업 찾기 화면이 쓰는 자료 전부입니다. 사업 114건마다 원 요건과
            함께 화면의 분류·받는 방식·신청 주체·업종·지역·유해인자 필터에 어디
            해당하는지 라벨을 붙였습니다. 이 파일들과 공개된 판정 규칙으로
            화면을 다시 만들 수 있습니다.
          </>
        }
        groups={[
          {
            files: downloads.map(([label, file, note]) => ({
              label,
              href: `${DOWNLOAD}${file}`,
              note,
            })),
          },
        ]}
      >
        <p className="osh-help">
          판 {DATASET} (2026-10-01) · 원 패키지 v0.7 + Hub 라벨 · 칸 설명은 압축
          안 data_dictionary.csv에 있습니다. 신청기간·예산은 담지 않으니 각
          사업의 공식 링크에서 확인하세요.
        </p>
      </Downloads>
      <Limits>
        <p className="osh-copy">
          제작자 검사는 지원비율·한도·금리·근로자 수 등 수치 152개가 출처 문구에
          있는지 확인했습니다 (152/152). 그 수치가 해당 세부사업의 값인지는
          사람이 대조하지 않았습니다.
        </p>
        <p className="osh-copy">
          지원품목은 안전보건공단 8개 사업에만 있고, 품목의 위험요인은 키워드
          규칙으로 붙인 추정값입니다. 한글 업종명과 KSIC 코드를 잇는 대응표는
          임시표여서 정식 대응표로 바꾸면 판정이 달라질 수 있습니다. 지자체
          사업은 해마다 바뀝니다.
        </p>
        <p className="osh-copy">
          원문 제공자는 기관별로 다릅니다. 행마다 값을 읽은 근거 URL과 공식
          링크가 있습니다. 분류·라벨과 데이터셋 구성은 OSH AI Hub가
          만들었습니다.
        </p>
        <p className="osh-copy">
          DEMO 화면은 수요조사 시험판입니다. 고른 분류·받는 방식, 검색어, 사업장
          조건, 목록에 보인 사업, 이동한 공식·신청 페이지를 기록하며
          이름·연락처·IP는 받지 않습니다. AI 조건 채우기를 쓰면 직접 쓴 사업장
          설명 원문(전화번호·이메일·사업자번호는 가림)이 Anthropic으로 전송되고
          AI 제안과 함께 기록됩니다.
        </p>
      </Limits>
    </DatasetPage>
  );
}
