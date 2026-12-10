import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { ncsTasksPublic } from "@/lib/catalog";
import { TaskExtractionPage } from "@/components/task-extraction-page";
import preview from "@/data/previews/ncs-competency-unit-task-extraction.json";
export const dynamic = "force-dynamic";
export const metadata = { title: "NCS 능력단위 작업 추출" };

// Counts from the package's QUALITY.md and reports/STATS.json (2026-12-10.1), rechecked against
// files.csv on intake (docs/TASK-EXTRACTION-INTAKE-REVIEW.md).
export default async function NcsTasksPage() {
  if (!ncsTasksPublic && !(await isAdmin())) notFound();
  return (
    <TaskExtractionPage
      spec={{
        title: "NCS 능력단위 작업 추출",
        version: "2026-12-10.1",
        overview: "/datasets/ncs-competency-unit-task-extraction/overview",
        demo: "/datasets/ncs-competency-unit-task-extraction/demo",
        preview,
        badge: "실제 자료 + LLM 가공 · 초안",
        intro: (
          <p className="osh-copy">
            국가직무능력표준(NCS) 능력단위 문장 30,741개에서 작업 34,270개를
            가려내고 행위·대상·수단·공간을 원문 낱말로 적었습니다. 라벨은 Claude
            Haiku 5.5가 만들었고 사람 검수는 없습니다.
          </p>
        ),
        stats:
          "작업 34,270개 · NCS 문장 30,741개 · 값이 채워진 비율 행위 100.0% · 대상 99.7% · 수단 28.6% · 공간 6.5% (채움은 정확도가 아님)",
        lead: "NCS 문장 하나가 documents.csv 한 행, 그 안의 작업 하나가 records.csv 한 행입니다. 작업 0건 문장 22개도 까닭과 함께 남겼습니다.",
        tables: [
          {
            name: "records.csv",
            size: "34,270행 · 약 10MB",
            row: "NCS 문장 속 작업 하나(record_id = doc_id#순서)",
            source:
              "작업 이름, 원문 대목, 행위·대상·수단·공간(JSON 배열), 네 요소 판정, 원문 글자와 안 맞은 값",
          },
          {
            name: "documents.csv",
            size: "30,741행",
            row: "NCS 문장 하나",
            source: "원자료 판 표지, 붙은 직업분류 코드, 가려낸 작업 수",
          },
        ],
        sources: [
          {
            name: "국가직무능력표준(NCS) 능력단위 (2025-03 공식 판)",
            href: "https://www.ncs.go.kr",
            got: "능력단위 문장. 수집일 미확인",
            terms:
              "한국산업인력공단 저작물은 공공누리 제1유형(출처표시) 자유이용(패키지 기록, 2026-12-10 확인)",
          },
        ],
        note: "네 요소 판정: 충족 89.4% · 일부 10.1% · 애매 0.5%. 원문 대목이 원문 글자와 그대로 같지 않은 작업 0.3%.",
        uses: [
          {
            title: "직무 기준 작업 낱말",
            body: "NCS가 직무를 어떤 행위·대상 낱말로 적는지 모아 작업 낱말 사전에 씁니다.",
          },
          {
            title: "재해 기록과 견주기",
            body: "업무상질병 판정서 작업 추출과 비교해, 직무 기준 문장에는 수단·공간이 적다는 점 등을 확인합니다.",
          },
          {
            title: "작업 추출 모델 평가",
            body: "검수 표본을 골라 정확도를 재는 출발점으로 씁니다.",
          },
        ],
        limits: [
          "라벨은 LLM이 만들었고 사람 정답과 견준 정확도가 없습니다.",
          "같은 뜻의 다른 낱말은 묶지 않았습니다. 원문 대목을 담고 있어 원문 이용 조건(공공누리 제1유형, 출처표시)을 따릅니다.",
          "가공물 라이선스와 연구책임자·공개 문의처가 정해지지 않았습니다(패키지 ACCESS.md).",
        ],
        files: [
          {
            label: "작업",
            href: "/demo/ncs-competency-unit-task-extraction/download/idx-records",
            file: "records.csv",
            note: "34,270행 · 약 10MB",
          },
          {
            label: "문장",
            href: "/demo/ncs-competency-unit-task-extraction/download/idx-documents",
            file: "documents.csv",
            note: "30,741행",
          },
          {
            label: "전체 패키지",
            href: "/demo/ncs-competency-unit-task-extraction/download/full-zip",
            file: "ncs-competency-unit-task-extraction-2026-12-10.1-full.zip",
            note: "두 표·열 사전·지시문·품질·이용 조건 문서",
          },
        ],
      }}
    />
  );
}
