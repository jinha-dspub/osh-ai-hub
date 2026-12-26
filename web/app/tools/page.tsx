import { isAdmin } from "@/lib/admin";
import { lanyardPublic } from "@/lib/catalog";
import Link from "next/link";
import {
  Mic,
  ChartNoAxesCombined,
  HeartPulse,
  FlaskConical,
  ScanLine,
  ShieldCheck,
  FileText,
  Search,
  ArrowUpRight,
} from "lucide-react";
import { PageIntro } from "@/components/ui";
export const metadata = { title: "분석·체험" };
export default async function Tools() {
  const admin = await isAdmin();
  return (
    <>
      <PageIntro
        eyebrow="EXPLORE & EXPERIENCE"
        title="직접 살펴보면, 데이터가 달라 보입니다"
        description="분석 도구와 AI 체험을 통해 데이터의 의미를 탐색하세요."
      />
      <div className="container section">
        <div className="tool-grid">
          {(lanyardPublic || admin) && (
            <article className="tool-card">
              <ShieldCheck size={29} />
              <div>
                <span className="badge">AI 판정 · 연구용{lanyardPublic ? "" : " · 관리자 확인 중"}</span>
              </div>
              <h3>안전대 체결 라벨링 데이터셋</h3>
              <p>
                현장 사진을 올리면 작업자 안전대의 죔줄이 구조물에 걸려 있는지 AI가 판정합니다.
                정확도 평가 수치는 아직 공개하지 않았습니다.
              </p>
              <Link href="/demo/lanyard/" className="button secondary">
                체결 판정 열기 <ArrowUpRight size={14} />
              </Link>
              <Link href="/datasets/lanyard" className="text-link">
                자료·모델 소개 <ArrowUpRight size={14} />
              </Link>
            </article>
          )}
          <article className="tool-card"><span className="badge">실제 코드집 · 검토 중</span><h3>표준분류 마스터 검색</h3><p>질병·직업·유해인자 코드와 동의어를 찾고 판본별 상하위 범위를 확인합니다.</p><Link href="/demo/oshmaster/" className="button secondary">표준분류 검색 DEMO <ArrowUpRight size={14}/></Link></article>
          <article className="tool-card">
            <Search size={29} />
            <div>
              <span className="badge">실제 자료 · 검수 중</span>
            </div>
            <h3>업무상질병 판정서 · 7개 질환 검색</h3>
            <p>
              COPD·뇌심혈관·암·감염성질환·난청·근골격계·기타 사례의 원문과 근거를 비교합니다. 검색
              DEMO에서 사례를 살펴볼 수 있습니다.
            </p>
            <Link href="/demo/sanje/" className="button secondary">
              전체 질환 검색 DEMO <ArrowUpRight size={14} />
            </Link>
            <Link href="/demo/copd/" className="text-link">
              COPD 검색 DEMO <ArrowUpRight size={14} />
            </Link>
          </article>
          <article className="tool-card">
            <FileText size={29} />
            <div>
              <span className="badge">웹 도구 · tools.osh.ai.kr</span>
            </div>
            <h3>한글 변환기 · HWPX</h3>
            <p>
              Markdown 원고를 연구보고서 템플릿의 HWPX 문서로 변환합니다.
              비로그인 작업은 24시간 후 만료됩니다.
            </p>
            <a
              href="https://tools.osh.ai.kr/hwpx/"
              className="button secondary"
            >
              한글 변환기 바로가기 <ArrowUpRight size={14} />
            </a>
          </article>
          <article className="tool-card">
            <Mic size={29} />
            <div>
              <span className="badge">웹 도구 · tools.osh.ai.kr</span>
            </div>
            <h3>음성 복제 · Voice AI</h3>
            <p>
              스마트폰 녹음으로 본인 목소리를 복제하고 강의·보고서 원고를
              자연스러운 음성(WAV/MP3)으로 합성합니다.
            </p>
            <a
              href="https://tools.osh.ai.kr/voice-cloning/"
              className="button secondary"
            >
              음성 스튜디오 바로가기 <ArrowUpRight size={14} />
            </a>
          </article>
          <article className="tool-card">
            <HeartPulse size={29} />
            <div>
              <span className="badge">웹 도구 · 연구 참여</span>
            </div>
            <h3>건강검진 확인 · My Health Exam</h3>
            <p>
              본인인증으로 건강검진 이력을 조회하고, 연도별 검진 기록과 검사
              수치의 추이를 확인하는 도구입니다.
            </p>
            <a
              href="https://tools.osh.ai.kr/myhealthexam/"
              className="button secondary"
            >
              건강검진 확인 바로가기 <ArrowUpRight size={14} />
            </a>
          </article>
          {admin && <article className="tool-card">
            <Mic size={29} />
            <div><span className="badge demo">DEMO · 관리자 검증 중</span></div>
            <h3>음성으로 사이트 이용하기</h3>
            <p>음성·자막 안내와 COPD 검색을 검증합니다. OpenAI API 크레딧 충전 후 실제 음성 시험이 필요합니다.</p>
            <Link href="/demo/voice/" className="button secondary">음성 DEMO 검토 <ArrowUpRight size={14} /></Link>
          </article>}
          {admin &&
            [
              {
                title: "직업 코호트 SIR 대시보드",
                desc: "직업 코호트의 표준화발생비를 탐색하는 기존 분석 앱입니다.",
                icon: ChartNoAxesCombined,
              },
              {
                title: "업종별 암발생 탐색기",
                desc: "업종별 암발생 분석 결과를 살펴보는 기존 Streamlit 앱입니다.",
                icon: HeartPulse,
              },
              {
                title: "R 기반 분석 도구",
                desc: "R 기반 분석 도구를 모아 제공할 예정입니다. 실제 앱 연결은 준비 중입니다.",
                icon: FlaskConical,
              },
            ].map(({ title, desc, icon: Icon }) => (
              <article key={title} className="tool-card">
                <Icon size={29} />
                <div>
                  <span className="badge">DEMO · 연결 준비 중</span>
                </div>
                <h3>{title}</h3>
                <p>{desc}</p>
                <button type="button" className="button secondary" disabled>
                  분석 앱 연결 준비 중
                </button>
              </article>
            ))}
          {admin && (
            <article className="tool-card">
              <ScanLine size={29} />
              <div>
                <span className="badge">디자인 프리뷰</span>
              </div>
              <h3>이미지 AI Playground</h3>
              <p>
                이미지를 선택하고 추론 결과를 살펴볼 체험 화면입니다. 실제
                모델은 준비 중입니다.
              </p>
              <Link href="/playground" className="button secondary">
                체험 화면 보기 <ArrowUpRight size={14} />
              </Link>
            </article>
          )}
        </div>
      </div>
    </>
  );
}
