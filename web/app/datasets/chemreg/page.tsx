import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { chemregPublic } from "@/lib/catalog";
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
} from "@/components/dataset-page";
export const dynamic = "force-dynamic";
export const metadata = { title: "ChemReg 화학제품 SDS·MSDS 도구" };

// Counts from the ChemReg 1.0.0 package docs/DATASET.md (2026-10-22). The app runs as its own
// process behind the /demo gateway; nothing from it is bundled into the web build.
const TOOL = "/demo/chemreg/";

// Rows of the former "무엇이 들어 있나" table. 원천 is the provider the row note names; no
// per-table source column exists in DATASET.md as summarised here.
const indexTables: readonly IndexTable[] = [
  {
    name: "참고물질",
    size: "69종",
    row: "CAS별 공단 참고물질. 68종은 MSDS 16항목 확보, 1종은 식별자 후보",
    source: "안전보건공단(KOSHA)",
  },
  {
    name: "제품",
    size: "7개 + 후보 107개",
    row: "SDS 1·2·3항을 대조한 제품과, 제조사·제품 코드·지역 기준 후보",
    source: "제조사 SDS 발행자",
  },
  {
    name: "SDS 문서 기록",
    size: "127행",
    row: "하나의 원본이 여러 기록과 연결될 수 있어 고유 PDF 수와 다릅니다",
    source: "제조사 SDS 발행자",
  },
  {
    name: "출처 문서",
    size: "1,532개",
    row: "고유 원본 1,377개. 웹 목록·XML·PDF·참조 이미지, SHA-256으로 보존",
    source: "아래 원천 전체",
  },
  {
    name: "규제 검색",
    size: "47,520행",
    row: "KOSHA 목록 20,664 · 등록 현황 2,540 · H/P 문구 198 · 업무 매뉴얼 18. 고유 물질 수로 합산하지 않습니다",
    source: "KOSHA, KREACH",
  },
  {
    name: "국제 식별자",
    size: "22,898행",
    row: "독일 GESTIS 8,741행 · UBA WGK 14,157행",
    source: "DGUV GESTIS, UBA WGK",
  },
  {
    name: "공개 CSV 스냅샷",
    size: "20개",
    row: "물질·제품·SDS·GHS·식별자·규제 등. 도구 안에서 내려받습니다",
    source: "위 자료에서 만듦",
  },
];
const TERMS = "권리는 각 제공자에게 있음. 단일 오픈 라이선스 선언 없음";
const indexSources: readonly IndexSource[] = [
  {
    name: "제조사 SDS 발행자",
    got: "제품 SDS 원본 PDF · 문서별 개정일",
    terms: TERMS,
  },
  {
    name: "안전보건공단(KOSHA)",
    got: "참고물질 MSDS, 물질 목록 · 수집 시점 기준",
    terms: TERMS,
  },
  {
    name: "화학물질정보처리시스템(KREACH)",
    got: "등록·규제 현황, 업무 매뉴얼 · 수집 시점 기준",
    terms: TERMS,
  },
  {
    name: "ECHA · DGUV GESTIS · UBA WGK · OSHA · PubChem",
    got: "국제 식별자·분류 · 수집 시점 기준",
    terms: TERMS,
  },
];

const menus = [
  [
    "라벨 분석",
    "제품 사진의 글자를 브라우저 안에서 읽어 제품·CAS 후보를 찾습니다. 사진은 서버로 보내지 않습니다.",
  ],
  [
    "MSDS 작성 및 보관",
    "빈 양식·보유 PDF·기존 SDS·공단 참고물질에서 시작해 16항목 초안을 저장하고 버전을 남깁니다.",
  ],
  [
    "라벨 만들기",
    "H·P 문구와 그림문자를 원문과 연결해 mm 단위 경고표지 초안을 만들고 인쇄 미리보기를 엽니다.",
  ],
  [
    "물질 및 제품 찾기",
    "제품명·제조사·CAS로 검색하고 원본 SDS, 국가·개정일, 검토 상태를 확인합니다.",
  ],
  [
    "등록 규제 문구",
    "KREACH·KOSHA·ECHA 목록, 규제·등록 현황과 공식 조회 링크를 검색합니다.",
  ],
  [
    "노출 사고 시 대처",
    "대피·신고 순서와 참고물질 MSDS 4항(응급조치) 원문을 바로 봅니다.",
  ],
] as const;

export default async function ChemregPage() {
  if (!chemregPublic && !(await isAdmin())) notFound();
  return (
    <DatasetPage
      badge="실제 자료 · 1.0.0 (2026-10-22)"
      title="ChemReg 화학제품 SDS·MSDS 도구"
      intro={
        <>
          <p className="osh-copy">
            화학제품 사진에서 제품과 SDS를 확인하고, MSDS 작성·보관과 경고표지
            출력으로 이어지는 산업안전보건 업무 도구입니다. 제조사 SDS와
            공단·KREACH·국제 기관의 공개 자료를 원본 그대로 보존하고, 검색과
            작성 보조에 씁니다.
          </p>
          <p className="osh-help">
            다른 DEMO와 같이 로그인 없이 바로 엽니다. 올린 PDF와 작성본은 이
            도구를 쓰는 모든 사람이 함께 봅니다.
          </p>
        </>
      }
      stats="참고물질 69종 · 제품 7개 · 규제 47,520행 · 출처 문서 1,532개 · 메뉴 6개"
      actions={[{ label: "DEMO 보기", href: TOOL }]}
    >
      <DataIndex
        lead="제조사 SDS와 공단·KREACH·국제 기관의 공개 자료를 원본 그대로 보존했습니다. 아래 표는 자료마다 규모와 원천입니다."
        tables={indexTables}
        sources={indexSources}
        note="CSV 20개는 도구 안의 ‘물질 및 제품 찾기’와 ‘등록 규제 문구’ 화면에서 내려받습니다. 사용자가 작성한 MSDS와 라벨은 각 작성본의 JSON·인쇄 기능으로 내보냅니다. 문서별 출처·URL·수집일·SHA-256은 도구 안 자료 설명(DATASET.md)과 seed 목록에 있습니다. 공단 API 키는 설정하지 않아 새 자료의 온라인 조회는 꺼져 있고 보존 자료만 검색합니다."
      />

      <UseCases items={menus.map(([title, body]) => ({ title, body }))} />

      <DatasetSection title="데이터 받기" id="download">
        <p className="osh-copy">
          따로 내려받는 데이터 파일은 없습니다. MSDS와 경고표지는 DEMO에서
          작성한 뒤 출력합니다.
        </p>
      </DatasetSection>
      <Limits
        credit={
          <>
            인용할 때는 자료명·버전(ChemReg 1.0.0, 2026-10-22)과 각 원문 문서의
            출처·개정일을 함께 적어 주세요.
          </>
        }
      >
        <p className="osh-copy">
          이 도구가 만드는 MSDS와 경고표지는 검토용 초안입니다. 공단 제출,
          제출번호 발급, 혼합물의 자동 유해성 판정은 하지 않습니다. OCR 일치나
          CAS 발견만으로 실제 제품의 성분·분류를 확정하지 마세요.
        </p>
        <p className="osh-copy">
          원문 제공자의 권리는 각 제공자에게 있으며 이 패키지는 전체 자료에 단일
          오픈 라이선스를 선언하지 않습니다. 소유자의 결정으로 2026-10-22
          공개했습니다. 법령·자료 최신성과 실제 용도·농도별 규제 적용은 별도로
          확인하세요.
        </p>
        <p className="osh-copy">
          저장 공간은 하나뿐이라 올린 PDF와 작성본은 모든 이용자가 함께 봅니다.
          개인 의료정보나 영업비밀은 올리지 마세요.
        </p>
      </Limits>
    </DatasetPage>
  );
}
