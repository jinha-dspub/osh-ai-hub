import Link from "next/link";
import { DataIndex } from "@/components/data-index";
import {
  DatasetPage,
  DatasetSection,
  Downloads,
  Limits,
  UseCases,
} from "@/components/dataset-page";
import { sanjeCatalog as data, studyDemo, studyPage } from "@/lib/sanje";
export const metadata = { title: "업무상질병 판정서 (7개 질환군)" };

const n = (v: number) => v.toLocaleString("ko-KR");

export default function SanjePage() {
  return (
    <DatasetPage
      badge="실제 자료 · 연구용 검토"
      title="업무상질병 판정서 (7개 질환군)"
      intro={
        <>
          <p className="osh-copy">
            근로복지공단 업무상질병판정위원회가 쓴 판정서 {n(data.total_cases)}
            건을 병 종류에 따라 7개 질환군으로 나눴습니다. 신청한 병이 업무
            때문인지 심의한 문서이며, 법원 판례가 아닙니다.
          </p>
          <p className="osh-copy">
            같은 판정서에서 작업만 뽑은 자료는{" "}
            <Link
              className="osh-link"
              href="/datasets/kcomwel-occupational-disease-decision-task-extraction"
            >
              업무상질병 판정서 작업 추출
            </Link>
            , 법원 판결문은{" "}
            <Link className="osh-link" href="/datasets/osh-precedents">
              산업안전 판례 데이터
            </Link>
            에 있습니다.
          </p>
          <p className="osh-help">
            연구자: {data.researcher} · {data.affiliation} · 버전 {data.version}{" "}
            · 최종 버전 날짜 {data.version_date} · 업데이트 계획{" "}
            {data.update_plan}
          </p>
        </>
      }
      stats={`판정서 ${n(data.total_cases)}건 · 7개 질환군 · 청구 연도 2015–2021`}
      actions={[
        { label: "데이터 받기", href: "#download" },
        { label: "DEMO 보기", href: "#studies", secondary: true },
      ]}
    >
      <DataIndex
        lead="질환군마다 사례, 측정치, 근무시간, 표준 라벨 후보가 있습니다."
        tables={data.groups.map((g) => ({
          name: g.title,
          size: `${n(g.cases)}개 사례`,
          row: `판정서 한 건. 측정치 ${n(g.measurements)}행 · 근무시간 ${n(g.worktime_cases)}사례 · 표준 라벨 후보 ${n(g.labels)}개`,
          source: "근로복지공단 업무상질병 판정서",
        }))}
        sources={[
          {
            name: "근로복지공단",
            href: data.source_url,
            got: "판정서 원문. 청구 연도 2015–2021",
            terms: "최종 라이선스 검수 진행 중",
          },
        ]}
      />
      <DatasetSection title="질환군별 소개와 DEMO" id="studies">
        <div className="osh-grid">
          {data.groups.map((g) => (
            <article className="osh-card" key={g.id}>
              <h3 className="osh-card-title">{g.title}</h3>
              <p>{n(g.cases)}개 사례</p>
              <div className="osh-actions">
                <a
                  href={studyPage(g.id)}
                  className="osh-button osh-button--secondary"
                >
                  {g.name} 자료 소개
                </a>
                <a href={studyDemo(g.id)} className="osh-link">
                  {g.name} 검색 DEMO →
                </a>
              </div>
            </article>
          ))}
        </div>
      </DatasetSection>
      <UseCases
        items={[
          {
            title: "검색 조건 정하기",
            body: "직종·연도·판정 조건을 여러 개 선택해 범위를 좁힙니다.",
          },
          {
            title: "원문과 근거 비교하기",
            body: "AI 요약·표준 라벨 후보·측정치·근무시간을 원문과 비교합니다.",
          },
          {
            title: "자료 내려받기",
            body: "파일·활용법에서 해당 질환 ZIP·CSV·JSONL을 내려받습니다.",
          },
        ]}
      />
      <Downloads
        lead="질환군마다 DEMO의 파일·활용법 화면에서 받습니다."
        groups={[
          {
            files: data.groups.map((g) => ({
              label: g.title,
              href: `${studyDemo(g.id)}?tab=files`,
              file: "파일 화면 열기",
              note: "ZIP·CSV·JSONL",
              page: true,
            })),
          },
        ]}
      />
      <Limits>
        <p className="osh-copy">
          뇌심혈관·암·감염성질환·난청·근골격계 분류를 우선하고, 남은 사례 중
          COPD 조건에 해당하는 사례와 기타를 구분했습니다. 임상적 재진단이 아닌
          인수 자료의 분할 규칙입니다.
        </p>
        <p className="osh-copy">
          이전 COPD 2,082건에서 암 20건·감염성질환 13건을 해당 군으로 배정해
          COPD는 2,049건입니다. 기존 자료와 비교할 때 버전과 분모를 함께
          확인하세요.
        </p>
        <p className="osh-copy">
          표준 라벨은 미검토 후보이고 최종 라이선스·내용 검수는 진행 중입니다.
          Hugging Face 게시 계획은 없습니다.
        </p>
      </Limits>
    </DatasetPage>
  );
}
