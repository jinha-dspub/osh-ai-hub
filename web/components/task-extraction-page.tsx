import type { ReactNode } from "react";
import {
  DataIndex,
  type IndexSource,
  type IndexTable,
} from "@/components/data-index";
import {
  DatasetPage,
  DatasetSection,
  Limits,
  UseCases,
  type UseCase,
} from "@/components/dataset-page";

// Intro-only page for the 표준분류체계 2.0 task-extraction packages (OSH 데이터 제작 키트 1.2).
// Each package's ACCESS.md sets 소개 draft/admin and 다운로드 not_planned until the licence and
// the responsible researcher are settled, so there is no download section, only a note.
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
            않아 관리자에게만 보입니다.
          </p>
        </>
      }
      stats={spec.stats}
    >
      <DataIndex
        lead={spec.lead}
        tables={spec.tables}
        sources={spec.sources}
        note={spec.note}
      />
      <UseCases items={spec.uses} />
      <DatasetSection title="데이터 받기" id="download">
        <p className="osh-copy">
          다운로드는 열지 않았습니다. 패키지의 이용 조건(ACCESS.md)이 가공물
          라이선스와 연구자 정보가 정해질 때까지 다운로드를 계획하지 않는다고
          적고 있습니다.
        </p>
        {spec.hold && <p className="osh-copy">{spec.hold}</p>}
      </DatasetSection>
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
