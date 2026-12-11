import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { taskWordTracePublic } from "@/lib/catalog";
import {
  DataIndex,
  type IndexSource,
  type IndexTable,
} from "@/components/data-index";
import { DataPreview } from "@/components/dataset-preview";
import preview from "@/data/previews/task-word-code-trace.json";
import { DatasetPage, Limits, UseCases } from "@/components/dataset-page";
export const dynamic = "force-dynamic";
export const metadata = { title: "작업 낱말–v2 코드 대응 샘플" };

// Counts from the three sample workbooks of 2026-12-11 (their 안내 sheets, rechecked by
// ai-api/scripts/prepare_task_word_trace.py). Admin-only draft: no download route yet, because the
// gateway's /demo/<slug>/download/ links do not check the admin role. See
// docs/TASK-WORD-TRACE-INTAKE-REVIEW.md.

const indexTables: readonly IndexTable[] = [
  {
    name: "문서 샘플",
    size: "1,035행 · 14열",
    row: "낱말 하나: 원문 → 작업 → 낱말(구실) → 묶음 → v2 코드",
    source:
      "원천마다 무작위 문서 20개(낱말 5~40개, 구실 2종 이상인 문서 가운데)의 모든 낱말. KG직업지식서 525 · 판정서 321 · 판례 189",
  },
  {
    name: "대응별 예시",
    size: "198행 · 14열",
    row: "문서 샘플과 같은 열, 대응 값마다 무작위 최대 5줄",
    source: "KG직업지식서 120(대응 값 24종) · 판정서 50(10종) · 판례 28(7종)",
  },
  {
    name: "대응 집계",
    size: "41행 · 4열",
    row: "원천 하나의 대응 값 하나와 원본 전체에서의 줄 수·비율",
    source: "각 샘플 파일 안내 시트에 적힌 원본 전체 집계(샘플이 아님)",
  },
  {
    name: "원천",
    size: "3행 · 8열",
    row: "원천 하나: 원본 파일, 원본 전체 줄·문서 수, 샘플 추출 규칙",
    source:
      "KG직업지식서 482,908줄 · 1,270문서, 판정서 1,690,262줄 · 61,543문서, 판례 37,932줄 · 5,308문서",
  },
];
const indexSources: readonly IndexSource[] = [
  {
    name: "샘플 파일 3종 (작성자 미확인)",
    got: "KG직업지식서_샘플.xlsx · 판정서_샘플.xlsx · 판례_샘플.xlsx, 2026-12-11 만듦(만든 스크립트 build/word_source_trace_20261211/make_samples.py, 씨앗 20261211)",
    terms:
      "가공 주체·연구책임자와 원문(KG직업지식서·판정서·판례)의 이용 조건은 확인하지 않았습니다",
  },
];

export default async function TaskWordTracePage() {
  if (!taskWordTracePublic && !(await isAdmin())) notFound();
  return (
    <DatasetPage
      badge="실제 자료 · 샘플 · 2026-12-11 · 관리자 초안"
      title="작업 낱말–v2 코드 대응 샘플"
      intro={
        <>
          <p className="osh-copy">
            작업 문서에서 뽑은 낱말(행위·대상·수단·공간)이 어떤 묶음과 v2
            코드(ACT-·ENT-)에 붙었는지 한 줄씩 따라가 보는 샘플입니다.
            KG직업지식서, 업무상질병 판정서, 산업안전 판례 세 원천에서 문서
            20개씩의 모든 낱말과, 대응 결과(맞음·없음·여럿 등)마다 무작위 예시를
            뽑았습니다.
          </p>
          <p className="osh-help">
            2026-12-11 샘플 · 원본 전체가 아닌 일부입니다 · 가공
            주체·연구책임자· 공개 문의처와 갱신 계획은 아직 정해지지 않았습니다.
          </p>
        </>
      }
      stats="샘플 1,233줄 (문서 샘플 1,035 · 대응별 예시 198) · 원본 전체 2,211,102줄 · 68,121문서 · 원본 대응 ‘맞음’ 판정서 82.4% · 판례 70.8%"
    >
      <DataIndex
        lead="모든 표는 원천(KG직업지식서·판정서·판례)으로 묶이고, 샘플 두 표의 각 줄에는 record_id(예: DEC-S-0001)를 붙였습니다. 판정서의 문서 열은 ‘업무상질병 판정서 작업 추출’의 doc_id와 같습니다(샘플 66건 모두 확인)."
        tables={indexTables}
        sources={indexSources}
        note="빈 칸은 그 단계에서 붙은 값이 없다는 뜻입니다(예: 대응이 ‘없음’이면 묶음·v2 코드가 비어 있음). KG직업지식서는 구실과 대응 값의 표기가 다른 두 원천과 다릅니다(대상(OBJ)·꼬리표(MTH), ‘맞음(v2 행위)’ 등)."
      />
      <DataPreview data={preview} />

      <UseCases
        items={[
          {
            title: "코드가 붙는 과정 되짚기",
            body: "원문 문장 → 작업 이름 → 원래꼴·맞춘꼴 → 묶음·대표어 → v2 코드가 한 줄에 있어, 어느 단계에서 코드가 붙거나 빠졌는지 바로 봅니다.",
          },
          {
            title: "대응 결과별 오류 유형 검토",
            body: "대응별 예시는 ‘없음’, ‘여럿(2)’, ‘별칭으로’, ‘제외(상대 위치)’ 같은 결과마다 실제 줄을 보여 줍니다. 원본 전체 비율은 대응 집계 표에 있습니다.",
          },
          {
            title: "원천끼리 비교",
            body: "같은 열 구조로 직업 사전(KG직업지식서), 판정서, 판례의 낱말 분포와 코드 연결 정도를 나란히 놓고 봅니다.",
          },
        ]}
      />

      <Limits
        credit={
          <>
            인용할 때는 「작업 낱말–v2 코드 대응 샘플」(2026-12-11, 샘플)과 각
            원천명을 함께 적어 주세요. 가공 주체가 정해지면 인용 문구를
            고칩니다.
          </>
        }
      >
        <p className="osh-copy">
          샘플입니다. 문서 샘플은 원천마다 문서 20개, 대응별 예시는 대응 값마다
          최대 5줄이라 원본 전체의 분포를 대표하지 않습니다. 원본 전체 비율은
          작성자가 안내 시트에 적은 값이고, Hub는 원본 파일을 받지 않아 다시
          세지 않았습니다.
        </p>
        <p className="osh-copy">
          낱말 추출과 묶음·코드 대응이 사람 검수를 거쳤는지, 어떤 모델·규칙으로
          만들었는지는 기록이 없습니다. 원문 인용 문장에는 판정서의 ‘○○○
          주식회사’, 판례의 ‘피해자 K(22세)’처럼 이미 가려진 이름이 있고, 따로
          재식별 검토는 하지 않았습니다.
        </p>
        <p className="osh-copy">
          관리자 초안이라 파일 받기는 아직 열지 않았습니다. 공개를 결정하면 샘플
          표 4개와 원본 샘플 파일을 다른 자료처럼 비공개 저장소의 짧은 서명
          링크로 제공합니다.
        </p>
      </Limits>
    </DatasetPage>
  );
}
