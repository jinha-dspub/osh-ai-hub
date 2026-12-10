import type { ReactNode } from "react";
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
  type DownloadFile,
  type UseCase,
} from "@/components/dataset-page";

// Intro page for the 표준분류체계 2.0 task-extraction packages (OSH 데이터 제작 키트 1.2), public
// at the owner's decision (2026-12-10). Packages with `files` get signed-link downloads through the
// /demo gateway; a package without them shows why downloads stay closed (`hold`).
export type TaskExtractionSpec = {
  title: string;
  version: string;
  badge: string;
  intro: ReactNode;
  stats: string;
  lead: string;
  tables: readonly IndexTable[];
  sources: readonly IndexSource[];
  note?: string;
  uses: readonly UseCase[];
  limits: readonly ReactNode[];
  files?: readonly DownloadFile[];
  hold?: ReactNode;
};

export function TaskExtractionPage({ spec }: { spec: TaskExtractionSpec }) {
  return (
    <DatasetPage
      badge={spec.badge}
      title={spec.title}
      intro={
        <>
          {spec.intro}
          <p className="osh-help">
            버전 {spec.version} · 표준분류체계 2.0 연구 작업 공간에서 만든 초안
            패키지입니다. 연구책임자·공개 문의처·가공물 라이선스는 아직 정해지지
            않았습니다.
          </p>
        </>
      }
      stats={spec.stats}
      actions={
        spec.files ? [{ label: "데이터 받기", href: "#download" }] : undefined
      }
    >
      <DataIndex
        lead={spec.lead}
        tables={spec.tables}
        sources={spec.sources}
        note={spec.note}
      />
      <UseCases items={spec.uses} />
      {spec.files ? (
        <Downloads groups={[{ files: spec.files }]}>
          <p className="osh-help">
            CSV는 UTF-8(BOM 없음)입니다. 행위·대상 등 여러 값은 JSON 배열
            문자열이고, 코드는 앞자리 0이 있는 문자열이니 텍스트로 읽으세요.
          </p>
        </Downloads>
      ) : (
        <DatasetSection title="데이터 받기" id="download">
          {spec.hold}
        </DatasetSection>
      )}
      <Limits
        credit={
          <>
            인용할 때는 원문 제공자·자료명과 이 자료의 이름·버전({spec.version}
            )을 함께 적고, 라벨이 LLM 생성임을 밝혀 주세요.
          </>
        }
      >
        {spec.limits.map((p, i) => (
          <p key={i} className="osh-copy">
            {p}
          </p>
        ))}
      </Limits>
    </DatasetPage>
  );
}
