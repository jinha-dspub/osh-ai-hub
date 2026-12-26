import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { kcomwelTasksPublic } from "@/lib/catalog";
import { TaskExtractionPage } from "@/components/task-extraction-page";
import preview from "@/data/previews/kcomwel-occupational-disease-decision-task-extraction.json";
export const dynamic = "force-dynamic";
export const metadata = { title: "업무상질병 판정서 작업 추출" };

// Counts from the package's QUALITY.md and reports/STATS.json (2026-12-10.1), rechecked against
// files.csv on intake (docs/TASK-EXTRACTION-INTAKE-REVIEW.md).
export default async function KcomwelTasksPage() {
  if (!kcomwelTasksPublic && !(await isAdmin())) notFound();
  return (
    <TaskExtractionPage
      spec={{
        title: "업무상질병 판정서 작업 추출",
        version: "2026-12-10.1",
        overview:
          "/datasets/kcomwel-occupational-disease-decision-task-extraction/overview",
        demo: "/datasets/kcomwel-occupational-disease-decision-task-extraction/demo",
        preview,
        badge: "실제 자료 + LLM 가공 · 초안",
        intro: (
          <p className="osh-copy">
            근로복지공단 업무상질병 판정서 61,566건에서 신청인이 하던 작업
            309,976개를 가려내고, 작업마다 행위·대상·수단·공간을 원문 낱말로
            적었습니다. 라벨은 Claude Haiku 5.5가 만들었고 사람 검수는 없습니다.
            판정서 원문과 질환별 검색은 같은 판정서로 만든{" "}
            <Link className="osh-link" href="/datasets/sanje">
              업무상질병 판정서 (7개 질환군)
            </Link>
            에 있습니다.
          </p>
        ),
        stats:
          "작업 309,976개 · 판정서 61,566건 · 값이 채워진 비율 행위 98.9% · 대상 90.4% · 수단 53.0% · 공간 55.5% (채움은 정확도가 아님)",
        lead: "판정서 한 건이 documents.csv 한 행, 그 안의 작업 하나가 records.csv 한 행입니다. 작업 0건 판정서 22건도 까닭과 함께 남겼습니다.",
        tables: [
          {
            name: "records.csv",
            size: "309,976행 · 약 201MB",
            row: "판정서 속 작업 하나(record_id = doc_id#순서)",
            source:
              "작업 이름, 원문 대목, 행위·대상·수단·공간(JSON 배열), 네 요소 판정, 작업 밖 정보(시간·직위·노출·경위), 원문 글자와 안 맞은 값",
          },
          {
            name: "documents.csv",
            size: "61,566행",
            row: "판정서 한 건",
            source: "질병 묶음, 가려낸 작업 수, 작업이 없다고 본 까닭",
          },
        ],
        sources: [
          {
            name: "근로복지공단 질병판정서 조회 서비스 (공공데이터포털 15110836)",
            href: "https://www.data.go.kr/data/15110836/openapi.do",
            got: "판정서 본문. 문서 기록상 접수 2015~2021. 2026-10-05 수집",
            terms:
              "포털 이용허락범위 ‘제한 없음’. 반입한 묶음이 이 공개 자료와 같은지는 확인 못 함(패키지 기록)",
          },
        ],
        note: "네 요소 판정: 일부 71.5% · 충족 24.8% · 애매 2.7% · 안됨 0.9%. 원문 대목이 원문 글자와 그대로 같지 않은 작업 5.4%.",
        uses: [
          {
            title: "질병별 작업 묘사",
            body: "업무상질병 판정에서 어떤 작업이 어떤 말로 적히는지 낱말 수준으로 모아 봅니다.",
          },
          {
            title: "작업 추출 모델 평가",
            body: "같은 지시문으로 뽑은 NCS·직업분류 작업 추출과 견주어, 문서 종류에 따라 무엇이 빠지는지 봅니다.",
          },
          {
            title: "검수 표본 만들기",
            body: "공개 전에 필요한 사람 검수와 재식별 점검의 표본을 고르는 데 씁니다.",
          },
        ],
        limits: [
          "라벨은 LLM이 만들었고 사람 정답과 견준 정확도가 없습니다.",
          "원문 대목에 사업장 이름·직위·질병 경위가 들어 있습니다. 원문은 원 출처에서 ○○·□□로 가려져 있었지만, 인수 점검에서 ㈜·주식회사 같은 업체 표시가 든 대목이 2,863개 나왔고 재식별 검토는 하지 않았습니다. 특정 사업장이나 사람을 찾는 데 쓰지 마세요. 원문 대목 26칸은 ‘- ’ 글머리로 시작해 Excel에서 수식으로 읽힐 수 있으니 텍스트로 여세요.",
          "가공물 라이선스와 연구책임자·공개 문의처가 정해지지 않았습니다(패키지 ACCESS.md).",
        ],
        files: [
          {
            label: "작업",
            href: "/demo/kcomwel-occupational-disease-decision-task-extraction/download/idx-records",
            file: "records.csv",
            note: "309,976행 · 약 201MB",
          },
          {
            label: "문서",
            href: "/demo/kcomwel-occupational-disease-decision-task-extraction/download/idx-documents",
            file: "documents.csv",
            note: "판정서 61,566행",
          },
          {
            label: "전체 패키지",
            href: "/demo/kcomwel-occupational-disease-decision-task-extraction/download/full-zip",
            file: "kcomwel-occupational-disease-decision-task-extraction-2026-12-10.1-full.zip",
            note: "두 표·열 사전·지시문·품질·이용 조건 문서 · 약 48MB",
          },
        ],
      }}
    />
  );
}
