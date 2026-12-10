import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { ksco8TasksPublic } from "@/lib/catalog";
import { TaskExtractionPage } from "@/components/task-extraction-page";
import preview from "@/data/previews/ksco8-explanatory-task-extraction.json";
export const dynamic = "force-dynamic";
export const metadata = { title: "한국표준직업분류 해설서 작업 추출" };

// Counts from the package's QUALITY.md and reports/STATS.json (2026-12-10.1), rechecked against
// files.csv on intake (docs/TASK-EXTRACTION-INTAKE-REVIEW.md). The package was marked 공개 보류
// (KOGL type 3, no derivatives); downloads opened at the owner's explicit decision, 2026-12-10.
export default async function Ksco8TasksPage() {
  if (!ksco8TasksPublic && !(await isAdmin())) notFound();
  return (
    <TaskExtractionPage
      spec={{
        title: "한국표준직업분류 해설서 작업 추출",
        version: "2026-12-10.1",
        overview: "/datasets/ksco8-explanatory-task-extraction/overview",
        demo: "/datasets/ksco8-explanatory-task-extraction/demo",
        preview,
        badge: "실제 자료 + LLM 가공 · 초안",
        intro: (
          <p className="osh-copy">
            한국표준직업분류 8차 해설서의 직무 설명 문장 3,466개에서 작업
            5,994개를 가려내고 행위·대상·수단·공간을 원문 낱말로 적었습니다.
            라벨은 Claude Haiku 5.5가 만들었고 사람 검수는 없습니다.
          </p>
        ),
        stats:
          "작업 5,994개 · 해설서 문장 3,466개 · 값이 채워진 비율 행위 99.9% · 대상 98.6% · 수단 20.9% · 공간 15.4% (채움은 정확도가 아님)",
        lead: "해설서 문장 하나가 documents.csv 한 행, 그 안의 작업 하나가 records.csv 한 행입니다. 작업 0건 문장 75개도 까닭과 함께 남겼습니다.",
        tables: [
          {
            name: "records.csv",
            size: "5,994행 · 약 1.6MB",
            row: "해설서 문장 속 작업 하나(record_id = doc_id#순서)",
            source:
              "작업 이름, 원문 대목, 행위·대상·수단·공간(JSON 배열), 네 요소 판정, 원문 글자와 안 맞은 값",
          },
          {
            name: "documents.csv",
            size: "3,466행",
            row: "해설서 문장 하나",
            source: "원자료 판 표지, 직업분류 코드, 가려낸 작업 수",
          },
        ],
        sources: [
          {
            name: "통계청 한국표준직업분류 제8차 해설서 (2025-01-01 시행)",
            href: "https://kssc.mods.go.kr:8443/ksscNew_web/",
            got: "직무 설명 문장. 수집일 미확인",
            terms:
              "해설서는 고시 범위 밖이고 통계분류포털 자료실 자료는 공공누리 제3유형(출처표시·변경금지)",
          },
        ],
        note: "네 요소 판정: 충족 91.2% · 일부 8.1% · 애매 0.6% · 안됨 0.1%. 원문 대목이 원문 글자와 그대로 같지 않은 작업 1.3%.",
        uses: [
          {
            title: "직업별 작업 낱말",
            body: "직업분류 코드마다 어떤 작업이 적혀 있는지 행위·대상 낱말로 모읍니다.",
          },
          {
            title: "다른 작업 추출과 잇기",
            body: "직업분류 코드로 NCS·업무상질병 판정서 작업 추출과 견줍니다.",
          },
        ],
        files: [
          {
            label: "작업",
            href: "/demo/ksco8-explanatory-task-extraction/download/idx-records",
            file: "records.csv",
            note: "5,994행 · 약 1.6MB",
          },
          {
            label: "문서",
            href: "/demo/ksco8-explanatory-task-extraction/download/idx-documents",
            file: "documents.csv",
            note: "해설서 문장 3,466행",
          },
          {
            label: "전체 패키지",
            href: "/demo/ksco8-explanatory-task-extraction/download/full-zip",
            file: "ksco8-explanatory-task-extraction-2026-12-10.1-full.zip",
            note: "두 표·열 사전·지시문·품질·이용 조건 문서",
          },
        ],
        limits: [
          "라벨은 LLM이 만들었고 사람 정답과 견준 정확도가 없습니다.",
          "원문 대목을 담고 있어 원문 이용 조건(공공누리 제3유형, 출처표시·변경금지)이 그대로 걸립니다. 패키지는 ‘공개 보류’를 권고했으나 자료 소유자의 결정으로 공개했습니다.",
          "가공물 라이선스와 연구책임자·공개 문의처가 정해지지 않았습니다(패키지 ACCESS.md).",
        ],
      }}
    />
  );
}
