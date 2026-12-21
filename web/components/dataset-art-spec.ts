import {
  ArrowRightLeft,
  Biohazard,
  BookA,
  BriefcaseBusiness,
  Building2,
  Factory,
  Camera,
  FileText,
  FlaskConical,
  Gavel,
  HandCoins,
  HeartPulse,
  IdCard,
  Landmark,
  Layers3,
  ListChecks,
  Route,
  Scale,
  Network,
  Stethoscope,
  Tags,
  type LucideIcon,
} from "lucide-react";
import type { Category, Dataset } from "@/lib/catalog";

// Card art for real datasets: the top label follows the 분야, the icon and two lines say what
// that dataset holds. Words only, no counts, so the art never drifts from the data.
export type ArtSpec = { icon: LucideIcon; title: string; detail: string };

const EYEBROW: Partial<Record<Category, string>> = {
  "분류·코드·용어": "CODEBOOK",
  "작업·직무": "TASK EXTRACTION",
  "산재·직업병": "CASE RECORDS",
  "법령·판례·지침": "LAW & GUIDANCE",
  "기업·기관·정책": "ORGANIZATIONS",
  화학물질: "CHEMICALS",
  "작업환경·건강": "WORK ENVIRONMENT",
  "이미지·AI 학습": "VISION DATASET",
};

const BY_CATEGORY: Partial<Record<Category, LucideIcon>> = {
  "분류·코드·용어": Layers3,
  "작업·직무": ListChecks,
  "산재·직업병": HeartPulse,
  "법령·판례·지침": Gavel,
  "기업·기관·정책": Building2,
  화학물질: FlaskConical,
  "이미지·AI 학습": Camera,
};

const BY_SLUG: Record<string, ArtSpec> = {
  oshmaster: {
    icon: Layers3,
    title: "OSHMASTER · 표준분류",
    detail: "코드 · 동의어 · 계층",
  },
  "ksic-crosswalk": {
    icon: ArrowRightLeft,
    title: "KSIC 9 · 10 · 11차",
    detail: "업종코드 · 국세청 · 연계표",
  },
  "oiics-kosha-source": {
    icon: ArrowRightLeft,
    title: "OIICS → KOSHA",
    detail: "기인물 · 대·중·소 · 세분류",
  },
  "oiics-field-terms": {
    icon: Tags,
    title: "현장용어 → OIICS",
    detail: "후보 5개 · 임베딩 · 검수 전",
  },
  "osh-hazard-classification": {
    icon: Biohazard,
    title: "유해인자 표준코드",
    detail: "분류 계층 · 별표21·22",
  },
  "osh-work-duties": {
    icon: Scale,
    title: "작업별 법적의무",
    detail: "의무 141 · 근거 조문",
  },
  "osh-synonym-vocab": {
    icon: BookA,
    title: "유사어휘 · 통제어휘",
    detail: "현장 말 · 표준 용어 · 영문",
  },
  "moel-work-code-action-decomposition": {
    icon: ListChecks,
    title: "작업내용 코드 → 행위",
    detail: "행위 · 대상 · 수단 · 조건",
  },
  "kcomwel-occupational-disease-decision-task-extraction": {
    icon: Stethoscope,
    title: "업무상질병 판정서 → 작업",
    detail: "질환군 · 행위 · 대상 · 공간",
  },
  "ncs-competency-unit-task-extraction": {
    icon: BriefcaseBusiness,
    title: "NCS 능력단위 → 작업",
    detail: "직무 · 행위 · 대상 · 수단",
  },
  "sems-air": {
    icon: Factory,
    title: "SEMS 대기배출",
    detail: "배출 · 공정 · 방지시설 · 지역",
  },
  "task-word-code-trace": {
    icon: Route,
    title: "작업 낱말 → v2 코드",
    detail: "판정서 · 판례 · 직업지식서",
  },
  "ksco8-explanatory-task-extraction": {
    icon: IdCard,
    title: "직업분류 해설서 → 작업",
    detail: "직업 · 행위 · 대상 · 수단",
  },
  sanje: {
    icon: HeartPulse,
    title: "SANJE · 7개 질환군",
    detail: "원문 · 직종 · 유해인자",
  },
  copd: {
    icon: HeartPulse,
    title: "COPD · 판정 사례",
    detail: "원문 · 직종 · 유해인자",
  },
  "kosha-guide-graphrag": {
    icon: Network,
    title: "KOSHA GUIDE · 그래프",
    detail: "기술지침 · 조문 · 통제어휘",
  },
  "osh-precedents": {
    icon: Gavel,
    title: "산업안전 판례",
    detail: "판결문 · 조문 · 사건 요약",
  },
  "osh-support-programs": {
    icon: HandCoins,
    title: "안전보건 지원사업",
    detail: "대상 · 업종 · 지원 한도",
  },
  "corporate-ohs-disclosures": {
    icon: Building2,
    title: "기업·기관 공개정보",
    detail: "공시 · ESG · 산재 공표",
  },
  "public-ohs-analysis": {
    icon: Landmark,
    title: "공공기관 · ALIO",
    detail: "입찰 · 적격심사 · 안전등급",
  },
  chemreg: {
    icon: FlaskConical,
    title: "ChemReg · SDS",
    detail: "MSDS · GHS · 경고표지",
  },
  lanyard: {
    icon: Camera,
    title: "LANYARD · 안전대 체결",
    detail: "사진 · 죔줄 · AI 판정",
  },
};

export function artEyebrow(d: Dataset) {
  return EYEBROW[d.category] ?? "STRUCTURED KNOWLEDGE";
}

/** A dataset without its own entry gets the category icon and its first two tags. */
export function artSpec(d: Dataset): ArtSpec {
  return (
    BY_SLUG[d.slug] ?? {
      icon: BY_CATEGORY[d.category] ?? FileText,
      title: d.title,
      detail: d.tags.slice(0, 3).join(" · "),
    }
  );
}
