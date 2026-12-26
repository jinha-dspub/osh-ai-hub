import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { moelWorkCodePublic } from "@/lib/catalog";
import { TaskExtractionPage } from "@/components/task-extraction-page";
import preview from "@/data/previews/moel-work-code-action-decomposition.json";
export const dynamic = "force-dynamic";
export const metadata = { title: "고용노동부 작업코드 행위 분해표" };

// Counts from the package's QUALITY.md and reports/STATS.json (2026-12-10.1), rechecked against
// files.csv on intake (docs/TASK-EXTRACTION-INTAKE-REVIEW.md).
export default async function MoelWorkCodePage() {
  if (!moelWorkCodePublic && !(await isAdmin())) notFound();
  return (
    <TaskExtractionPage
      spec={{
        title: "고용노동부 작업코드 행위 분해표",
        version: "2026-12-10.1",
        overview: "/datasets/moel-work-code-action-decomposition/overview",
        demo: "/datasets/moel-work-code-action-decomposition/demo",
        preview,
        badge: "실제 자료 + LLM 가공 · 초안",
        intro: (
          <p className="osh-copy">
            산업재해조사표에서 재해자가 하던 작업을 기록할 때 쓰는 고용노동부
            작업내용 코드 268개의 이름을 행위와 그 밖의 요소(대상·수단·함께 하던
            작업·조건)로 나눈 표입니다. 라벨은 Claude Opus 5.5가 만들었고,
            사용자가 268개 중 178개를 ‘맞음’으로 확인했습니다.
          </p>
        ),
        stats:
          "코드 268개 · 사람 확인 ‘맞음’ 178 · 안 봄 90 · 코드와 행위: 행위 여럿을 묶음 133 · 행위에 조건이 붙음 97 · 행위 하나 33 · 없음 5",
        lead: "코드 하나가 한 행입니다. 행위·대상·수단 등은 JSON 배열 문자열이고, 코드 이름에서 그 행위가 나온 구절도 함께 적었습니다.",
        tables: [
          {
            name: "records.csv",
            size: "268행 · 15열",
            row: "작업내용 코드 하나(기본키 = 코드, 앞자리 0이 있는 문자열)",
            source:
              "원래 코드·단계·위 코드와 AI가 나눈 행위·대상·수단·함께 하던 작업·그 밖, 규칙으로 센 코드–행위 관계, 사람 확인 결과",
          },
        ],
        sources: [
          {
            name: "고용노동부 산업재해자 작업내용 코드 (공공데이터포털 15049599, 2022-08-04판)",
            href: "https://www.data.go.kr/data/15049599/fileData.do",
            got: "작업내용 코드 268개와 이름. 2026-11-29 수집. 2025-07-31판과 대조해 세부 코드 199개의 코드와 이름이 모두 같음을 확인(2026-12-26)",
            terms:
              "공공데이터포털 이용허락범위 ‘제한 없음’(패키지 기록, 2026-12-10 확인)",
          },
          {
            name: "KOSHA A-G-8-2025 표27",
            got: "맨 위 한 자리 분류 이름 9개만",
            terms: "공공누리 표시가 없어 허락 근거 없음. 패키지에서 검토 중",
          },
        ],
        uses: [
          {
            title: "작업 추출 모델 평가",
            body: "직무·사고 문서에서 ‘무엇을, 무엇에, 무엇으로’를 뽑는 모델의 기준 예시로 씁니다.",
          },
          {
            title: "작업 낱말 사전",
            body: "행위·대상·수단 낱말을 모아 산업안전 작업 낱말 사전의 출발점으로 삼습니다.",
          },
          {
            title: "다른 분류와 잇기",
            body: "같은 방식으로 만든 NCS·직업분류·업무상질병 판정서 작업 추출과 행위 낱말을 견줄 수 있습니다.",
          },
        ],
        limits: [
          "코드표입니다. 산업재해조사표에 적힌 재해 사례나 재해 건수는 들어 있지 않습니다.",
          "라벨은 LLM이 만들었습니다. 사람이 본 178개는 모두 ‘맞음’이었지만 90개는 보지 않았고, 틀린 값이 있을 수 있습니다.",
          "같은 뜻의 다른 낱말(운반·이송 등)은 묶지 않았습니다. 상세정보 부족·기타 코드는 위 코드를 따랐습니다.",
          "가공물 라이선스와 연구책임자·공개 문의처가 정해지지 않았습니다(패키지 ACCESS.md). calc_code_action_relation 열의 ‘=’ 33칸은 관계 기호이며 수식이 아닙니다.",
        ],
        files: [
          {
            label: "분해표",
            href: "/demo/moel-work-code-action-decomposition/download/idx-records",
            file: "records.csv",
            note: "268행 · 15열",
          },
          {
            label: "전체 패키지",
            href: "/demo/moel-work-code-action-decomposition/download/full-zip",
            file: "moel-work-code-action-decomposition-2026-12-10.1-full.zip",
            note: "분해표·열 사전·지시문·품질·이용 조건 문서",
          },
        ],
      }}
    />
  );
}
