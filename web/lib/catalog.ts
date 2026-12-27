export const categories = [
  "전체",
  "분류·코드·용어",
  "작업·직무",
  "산재·직업병",
  "법령·판례·지침",
  "기업·기관·정책",
  "화학물질",
  "작업환경·건강",
  "이미지·AI 학습",
  "디자인 리소스",
  "데이터 제작 가이드",
] as const;
export type Category = (typeof categories)[number];
// Axes of the overview table on /datasets: columns are what kind of material it is, rows what it is about.
export const mapNatures = [
  { name: "분류·용어", hint: "기준을 맞출 때" },
  { name: "법령·지침·제도", hint: "요건을 확인할 때" },
  { name: "사례·현황", hint: "실제를 분석할 때" },
] as const;
export const mapSubjects = [
  "기업·업종",
  "작업·직무",
  "유해·위험요인",
  "재해·질병",
  "공통",
] as const;
export type MapCell = {
  subject: (typeof mapSubjects)[number];
  nature: (typeof mapNatures)[number]["name"];
};
export type Dataset = {
  // One main cell per dataset; without it the dataset is listed below the table.
  map?: MapCell;
  isReal?: boolean;
  slug: string;
  title: string;
  description: string;
  category: Category;
  format: "CSV" | "JSON" | "IMAGE" | "ZIP";
  kind: "statistics" | "image" | "text" | "design" | "guide";
  tags: string[];
  updated: string;
  year: number;
  api: boolean;
  ai: boolean;
  accent: "teal" | "blue" | "orange" | "purple";
  sample: Record<string, string | number>[];
  variables: { name: string; description: string; unit: string }[];
};
const statistics = [
  { year: 2021, industry: "건설업", cases: 120 },
  { year: 2022, industry: "건설업", cases: 108 },
  { year: 2023, industry: "건설업", cases: 96 },
  { year: 2024, industry: "건설업", cases: 89 },
  { year: 2025, industry: "건설업", cases: 82 },
  { year: 2025, industry: "제조업", cases: 64 },
];
const variables = [
  { name: "year", description: "관측 연도 (가상)", unit: "년" },
  { name: "industry", description: "산업 분류 (가상)", unit: "범주" },
  { name: "cases", description: "예제 사례 수 — 실제 통계 아님", unit: "건" },
];
export const datasets: Dataset[] = [
  {
    slug: "industrial-accidents",
    title: "업종별 산업재해 발생 현황",
    description:
      "연도와 업종에 따라 산업재해 데이터를 탐색하는 통계형 데이터 예제입니다.",
    category: "산재·직업병",
    format: "CSV",
    kind: "statistics",
    tags: ["산업재해", "업종별", "시계열"],
    updated: "2026-09-10",
    year: 2025,
    api: true,
    ai: false,
    accent: "teal",
    sample: statistics,
    variables,
  },
  {
    slug: "occupational-cancer",
    title: "업종별 직업성 암 분석 데이터",
    description:
      "업종별 암발생 분석과 연구 활용 흐름을 살펴보는 가상 집계 자료입니다.",
    category: "산재·직업병",
    format: "CSV",
    kind: "statistics",
    tags: ["직업성 암", "SIR", "코호트"],
    updated: "2026-09-09",
    year: 2025,
    api: true,
    ai: false,
    accent: "blue",
    sample: [
      { industry: "제조업", observed: 42, expected: 38, sir: 1.11 },
      { industry: "건설업", observed: 31, expected: 29, sir: 1.07 },
      { industry: "운수업", observed: 25, expected: 27, sir: 0.93 },
    ],
    variables: [
      { name: "industry", description: "업종", unit: "범주" },
      { name: "observed", description: "가상 관찰 사례", unit: "건" },
      { name: "expected", description: "가상 기대 사례", unit: "건" },
      { name: "sir", description: "가상 표준화발생비", unit: "비" },
    ],
  },
  {
    slug: "construction-ppe",
    title: "건설현장 안전보호구 이미지",
    description:
      "안전모와 안전조끼 탐지에 필요한 이미지 데이터 구조와 라벨 정보를 소개합니다.",
    category: "이미지·AI 학습",
    format: "IMAGE",
    kind: "image",
    tags: ["안전모", "PPE", "객체 탐지"],
    updated: "2026-09-08",
    year: 2025,
    api: false,
    ai: true,
    accent: "orange",
    sample: [
      { image: "demo-001.jpg", label: "helmet", split: "train" },
      { image: "demo-002.jpg", label: "safety-vest", split: "validation" },
    ],
    variables: [
      {
        name: "image",
        description: "예시 이미지 파일명 (실제 파일 미제공)",
        unit: "문자열",
      },
      { name: "label", description: "탐지 대상 클래스", unit: "범주" },
      { name: "split", description: "학습·검증 분할", unit: "범주" },
    ],
  },
  {
    slug: "workplace-exposure",
    title: "작업환경 유해인자 측정 자료",
    description:
      "작업환경의 소음과 유해인자 측정 결과를 표현하는 샘플 메타데이터입니다.",
    category: "작업환경·건강",
    format: "CSV",
    kind: "statistics",
    tags: ["작업환경측정", "소음", "노출"],
    updated: "2026-09-07",
    year: 2024,
    api: true,
    ai: false,
    accent: "purple",
    sample: [
      { factor: "소음", value: 72, unit: "dB(A)" },
      { factor: "소음", value: 78, unit: "dB(A)" },
    ],
    variables: [
      { name: "factor", description: "가상 측정 항목", unit: "범주" },
      { name: "value", description: "예제 측정값", unit: "항목별" },
      { name: "unit", description: "측정 단위", unit: "문자열" },
    ],
  },
  {
    slug: "working-conditions",
    title: "근로환경조사 연구용 샘플",
    description: "근로시간과 작업 조건을 탐색하는 합성 설문 데이터입니다.",
    category: "작업환경·건강",
    format: "CSV",
    kind: "statistics",
    tags: ["근로시간", "설문", "합성 데이터"],
    updated: "2026-09-06",
    year: 2024,
    api: true,
    ai: false,
    accent: "blue",
    sample: [
      { id: "S001", hours: 40, shift: "주간" },
      { id: "S002", hours: 36, shift: "교대" },
    ],
    variables: [
      { name: "id", description: "합성 응답 ID", unit: "문자열" },
      { name: "hours", description: "주당 근로시간 예제", unit: "시간" },
      { name: "shift", description: "근무 형태", unit: "범주" },
    ],
  },
  {
    slug: "accident-narratives",
    title: "재해 사례 텍스트 데이터",
    description:
      "재해 발생 상황을 분류하고 분석하는 AI 학습용 합성 텍스트입니다.",
    category: "산재·직업병",
    format: "JSON",
    kind: "text",
    tags: ["사례 분석", "텍스트", "추락"],
    updated: "2026-09-05",
    year: 2025,
    api: true,
    ai: true,
    accent: "teal",
    sample: [
      {
        id: "T001",
        type: "추락",
        text: "교육용 합성 사례: 작업 발판에서 균형을 잃은 상황.",
      },
      {
        id: "T002",
        type: "끼임",
        text: "교육용 합성 사례: 장비 점검 중 손이 회전부에 접근한 상황.",
      },
    ],
    variables: [
      { name: "id", description: "합성 사례 ID", unit: "문자열" },
      { name: "type", description: "재해 유형", unit: "범주" },
      { name: "text", description: "합성 문장", unit: "텍스트" },
    ],
  },
  {
    slug: "chemical-inventory",
    title: "화학물질 정보 구조 샘플",
    description: "물질명과 관리 정보를 연결하는 카탈로그 구조 예제입니다.",
    category: "화학물질",
    format: "JSON",
    kind: "text",
    tags: ["물질 정보", "메타데이터"],
    updated: "2026-09-04",
    year: 2025,
    api: true,
    ai: false,
    accent: "purple",
    sample: [{ id: "CHEM-DEMO-01", name: "가상 물질 A", status: "검토 예제" }],
    variables: [
      { name: "id", description: "가상 식별자", unit: "문자열" },
      { name: "name", description: "가상 물질명", unit: "문자열" },
      { name: "status", description: "예제 상태", unit: "범주" },
    ],
  },
  {
    slug: "ergonomic-posture",
    title: "작업 자세 분류 데이터",
    description:
      "작업 자세의 라벨과 분류 체계를 탐색하는 AI 데이터 구성 예제입니다.",
    category: "작업환경·건강",
    format: "JSON",
    kind: "text",
    tags: ["작업 자세", "근골격계", "분류"],
    updated: "2026-09-03",
    year: 2024,
    api: true,
    ai: true,
    accent: "orange",
    sample: [
      { id: "P001", posture: "서기", duration: 10 },
      { id: "P002", posture: "앉기", duration: 20 },
    ],
    variables: [
      { name: "id", description: "예제 ID", unit: "문자열" },
      { name: "posture", description: "작업 자세", unit: "범주" },
      { name: "duration", description: "가상 지속시간", unit: "분" },
    ],
  },
  {
    slug: "fire-smoke-images",
    title: "화재·연기 탐지 이미지",
    description:
      "화재와 연기 탐지 모델의 학습 데이터 구성을 설명하는 메타데이터입니다.",
    category: "이미지·AI 학습",
    format: "IMAGE",
    kind: "image",
    tags: ["화재", "연기", "객체 탐지"],
    updated: "2026-09-02",
    year: 2025,
    api: false,
    ai: true,
    accent: "orange",
    sample: [{ image: "fire-demo.jpg", label: "smoke" }],
    variables: [
      {
        name: "image",
        description: "예시 파일명 (실제 파일 미제공)",
        unit: "문자열",
      },
      { name: "label", description: "예제 클래스", unit: "범주" },
    ],
  },
  {
    slug: "health-check-summary",
    title: "특수건강진단 집계 샘플",
    description:
      "개인 정보 없이 집계 자료의 제공 방식을 살펴보는 합성 통계 예제입니다.",
    category: "작업환경·건강",
    format: "CSV",
    kind: "statistics",
    tags: ["건강진단", "집계", "합성 데이터"],
    updated: "2026-09-01",
    year: 2024,
    api: true,
    ai: false,
    accent: "blue",
    sample: [
      { group: "가상군 A", count: 100 },
      { group: "가상군 B", count: 85 },
    ],
    variables: [
      { name: "group", description: "합성 집단", unit: "문자열" },
      { name: "count", description: "가상 인원", unit: "명" },
    ],
  },
  {
    slug: "forklift-images",
    title: "지게차 작업환경 이미지",
    description:
      "사람과 지게차가 함께 있는 작업 장면의 라벨 구조를 소개합니다.",
    category: "이미지·AI 학습",
    format: "IMAGE",
    kind: "image",
    tags: ["지게차", "충돌", "객체 탐지"],
    updated: "2026-08-28",
    year: 2025,
    api: false,
    ai: true,
    accent: "teal",
    sample: [{ image: "forklift-demo.jpg", label: "forklift" }],
    variables: [
      {
        name: "image",
        description: "예시 파일명 (실제 파일 미제공)",
        unit: "문자열",
      },
      { name: "label", description: "예제 클래스", unit: "범주" },
    ],
  },
  {
    slug: "workplace-noise",
    title: "작업장 소음 시계열 샘플",
    description:
      "시간대에 따른 소음 측정 흐름을 살펴보는 합성 센서 자료입니다.",
    category: "작업환경·건강",
    format: "CSV",
    kind: "statistics",
    tags: ["소음", "센서", "시계열"],
    updated: "2026-08-25",
    year: 2025,
    api: true,
    ai: false,
    accent: "purple",
    sample: [
      { time: "09:00", value: 70 },
      { time: "10:00", value: 74 },
      { time: "11:00", value: 71 },
    ],
    variables: [
      { name: "time", description: "가상 측정 시각", unit: "HH:mm" },
      { name: "value", description: "합성 소음값", unit: "dB(A)" },
    ],
  },
];
export type CatalogFilters = {
  q?: string;
  category?: string;
  format?: string;
  ai?: string;
  api?: string;
  sort?: string;
  // Every tag must match exactly.
  tags?: string[];
};
const normalize = (value: string) =>
  value.toLocaleLowerCase().replace(/\s+/g, "");
export function filterDatasets(
  filters: CatalogFilters,
  source: Dataset[] = datasets,
): Dataset[] {
  const query = normalize((filters.q ?? "").trim());
  return source
    .filter(
      (d) =>
        (!query ||
          normalize([d.title, d.description, ...d.tags].join(" ")).includes(
            query,
          )) &&
        (filters.tags ?? []).every((tag) => d.tags.includes(tag)) &&
        (!filters.category ||
          filters.category === "전체" ||
          d.category === filters.category) &&
        (!filters.format || d.format === filters.format) &&
        (filters.ai !== "true" || d.ai) &&
        (filters.api !== "true" || d.api),
    )
    .sort((a, b) =>
      filters.sort === "title"
        ? a.title.localeCompare(b.title, "ko")
        : b.updated.localeCompare(a.updated),
    );
}
export function tagCounts(source: Dataset[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const d of source)
    for (const tag of new Set(d.tags))
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ko"),
  );
}
export function findDataset(slug: string) {
  return datasets.find((d) => d.slug === slug);
}
export function sampleCsv(dataset: Dataset): string {
  const keys = dataset.variables.map((v) => v.name);
  const escape = (value: string | number) =>
    `"${String(value).replaceAll('"', '""')}"`;
  return (
    [
      keys.map(escape).join(","),
      ...dataset.sample.map((row) =>
        keys.map((key) => escape(row[key] ?? "")).join(","),
      ),
    ].join("\r\n") + "\r\n"
  );
}

// Public metadata only. Case text remains behind the authenticated demo gateway.
export const copdDataset: Dataset = {
  isReal: true,
  slug: "copd",
  title: "COPD 산재 판정 사례",
  description:
    "COPD 2,049개 사례의 원문·가공 라벨·측정치·근무시간을 함께 확인합니다.",
  category: "산재·직업병",
  format: "CSV",
  kind: "text",
  tags: ["COPD", "만성폐쇄성폐질환", "산재 판정"],
  updated: "2026-09-20",
  year: 2021,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
export const sanjeDataset: Dataset = {
  isReal: true,
  slug: "sanje",
  map: { subject: "재해·질병", nature: "사례·현황" },
  title: "업무상질병 판정서 (7개 질환군)",
  description:
    "근로복지공단 업무상질병 판정서 61,566건을 COPD·뇌심혈관·암·감염성질환·난청·근골격계·기타 7개 질환군으로 나눠 살펴봅니다. 법원 판례가 아닙니다. 연구자 윤진하 · 연세대학교 산업보건연구소.",
  category: "산재·직업병",
  format: "CSV",
  kind: "text",
  tags: [
    "산재 판정",
    "판정서",
    "COPD",
    "만성폐쇄성폐질환",
    "뇌심혈관",
    "암",
    "감염성질환",
    "난청",
    "근골격계",
    "분진",
    "업무상질병",
    "질병",
  ],
  updated: "2026-09-20",
  year: 2021,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
export const oshmasterDataset: Dataset = {
  isReal: true,
  slug: "oshmaster",
  map: { subject: "공통", nature: "분류·용어" },
  title: "산업안전보건 표준분류 마스터",
  description:
    "19개 표준 식별자의 원 코드 98,638개와 동의어·판본별 계층을 탐색합니다. 질병·직업·산업·유해인자 분류를 연구자료에 연결하세요.",
  category: "분류·코드·용어",
  format: "CSV",
  kind: "text",
  tags: [
    "OSHMASTER",
    "표준분류",
    "코드북",
    "KCD",
    "KSCO",
    "KSIC",
    "직업",
    "유해인자",
    "업종",
    "질병",
    "동의어",
  ],
  updated: "2026-09-21",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
export const lanyardDataset: Dataset = {
  isReal: true,
  slug: "lanyard",
  map: { subject: "작업·직무", nature: "사례·현황" },
  title: "안전대 체결 라벨링 데이터셋",
  description:
    "공사현장 사진에서 안전대 죔줄이 구조물에 걸려 있는지 판정합니다. AIHub 공사현장 안전장비 사진으로 학습한 검출기·형태 규칙과 Claude 확인을 결합했습니다.",
  category: "이미지·AI 학습",
  format: "IMAGE",
  kind: "image",
  tags: [
    "안전대",
    "죔줄",
    "추락",
    "PPE",
    "보호구",
    "이미지 판정",
    "건설현장",
    "AI 학습",
  ],
  updated: "2026-09-30",
  year: 2026,
  api: false,
  ai: true,
  accent: "blue",
  sample: [],
  variables: [],
};
// Flip after .3 opens /demo/lanyard/ without Basic auth (docs/LANYARD-DESIGN-BRIEF.md).
export const lanyardPublic = true;
export const supportProgramsDataset: Dataset = {
  isReal: true,
  slug: "osh-support-programs",
  map: { subject: "기업·업종", nature: "법령·지침·제도" },
  title: "안전보건 지원사업 요건",
  description:
    "산업안전보건 지원사업 114건의 규모·업종·지역·유해인자 요건과 지원비율·한도를 한 표로 모았습니다. 우리 사업장이 받을 수 있는 지원을 찾아보세요.",
  category: "기업·기관·정책",
  format: "CSV",
  kind: "text",
  tags: [
    "지원사업",
    "재정지원",
    "안전보건공단",
    "근로복지공단",
    "지자체",
    "KSIC",
    "JSONL",
    "업종",
    "유해인자",
  ],
  updated: "2026-10-01",
  year: 2026,
  api: false,
  // programs.jsonl (one labelled programme per line) is built for AI readers and RAG.
  ai: true,
  accent: "blue",
  sample: [],
  variables: [],
};
// Public since 2026-10-01 at the owner's request, with downloads (0.7-hub.1); no licence notice by the
// owner's decision (docs/SUPPORT-PROGRAMS-INTAKE-REVIEW.md).
export const supportProgramsPublic = true;
export const corporateOhsDataset: Dataset = {
  isReal: true,
  slug: "corporate-ohs-disclosures",
  map: { subject: "기업·업종", nature: "사례·현황" },
  title: "기업·기관 안전보건 공개정보",
  description:
    "기업·공공기관 47곳의 안전보건 공개지표 845행을 DART 사고 공시·고용노동부 산재공표와 원문 근거로 연결했습니다. 기업·업종·지표별로 무엇이 공개됐는지 살펴보세요.",
  category: "기업·기관·정책",
  format: "CSV",
  kind: "text",
  tags: [
    "안전보건 공시",
    "ESG",
    "DART",
    "ALIO",
    "산재공표",
    "중대재해",
    "지속가능경영보고서",
    "공공기관",
    "업종",
  ],
  updated: "2026-10-01",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
// Public since 2026-10-01 at the owner's request; source rights review HR01–HR07 still open
// (docs/CORPORATE-OHS-INTAKE-REVIEW.md).
export const corporateOhsPublic = true;
export const publicOhsDataset: Dataset = {
  isReal: true,
  slug: "public-ohs-analysis",
  map: { subject: "기업·업종", nature: "사례·현황" },
  title: "공공기관 안전보건 분석",
  description:
    "공공기관 355곳의 ALIO 안전 공시와, 공공기관 입찰·계약에서 업체에 요구되는 안전보건 판정기준(점수기준·법정 의무·근거 인용)을 모았습니다. 우리 업체의 입찰 준비 상태를 점검해 보세요.",
  category: "기업·기관·정책",
  format: "CSV",
  kind: "text",
  tags: [
    "ALIO",
    "공공기관",
    "입찰",
    "적격심사",
    "안전관리등급",
    "중대재해",
    "JSONL",
    "안전보건 공시",
    "법적의무",
  ],
  updated: "2026-10-01",
  year: 2026,
  api: false,
  ai: true,
  accent: "blue",
  sample: [],
  variables: [],
};
// Public since 2026-10-01 at the owner's request (docs/PUBLIC-OHS-READINESS-DESIGN-BRIEF.md).
export const publicOhsPublic = true;
export const koshaGraphragDataset: Dataset = {
  isReal: true,
  slug: "kosha-guide-graphrag",
  map: { subject: "공통", nature: "법령·지침·제도" },
  title: "KOSHA GUIDE 지침 자료",
  description:
    "한국산업안전보건공단 기술지침 940편을 섹션·문단으로 나누고 AI용 청크와 법령 조문·지침·판례 연결표를 붙인 자료입니다. 현장 용어로 검색하고, 선택한 근거만으로 AI가 짧게 답합니다.",
  category: "법령·판례·지침",
  format: "JSON",
  kind: "text",
  tags: [
    "KOSHA GUIDE",
    "기술지침",
    "GraphRAG",
    "법령 조문",
    "통제어휘",
    "BM25",
    "KOSHA",
    "법령",
    "현장 용어",
  ],
  updated: "2026-12-26",
  year: 2026,
  api: false,
  ai: true,
  accent: "blue",
  sample: [],
  variables: [],
};
// Public since 2026-10-06 at the owner's decision (KOSHA GUIDE use permitted per the owner;
// the package itself is still status "review" — docs/KOSHA-GRAPHRAG-INTAKE-REVIEW.md).
export const koshaGraphragPublic = true;
export const precedentsDataset: Dataset = {
  isReal: true,
  slug: "osh-precedents",
  map: { subject: "재해·질병", nature: "사례·현황" },
  title: "산업안전 판례 데이터",
  description:
    "산업안전보건법 위반·업무상과실치사상·산재 손해배상 등 공개 판결문 169건과, 판결문에서 뽑은 사건 요약·조문별 판단·선고형, 조문 인용 관계를 검색합니다. 첫 공개분이며 판례를 계속 추가해 전수 공개가 목표입니다.",
  category: "법령·판례·지침",
  format: "CSV",
  kind: "text",
  tags: [
    "판례",
    "판결문",
    "산업안전보건법",
    "중대재해처벌법",
    "업무상과실치사",
    "조문",
    "법령",
    "산업재해",
  ],
  updated: "2026-10-06",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
// Public since 2026-10-06 at the owner's decision; the owner reviewed the machine name removal
// and had four remaining name strings removed (docs/PRECEDENTS-INTAKE-REVIEW.md).
export const precedentsPublic = true;
export const synonymVocabDataset: Dataset = {
  isReal: true,
  slug: "osh-synonym-vocab",
  map: { subject: "공통", nature: "분류·용어" },
  title: "산업안전 유사어휘 데이터",
  description:
    "개념 22,365개에 한글 표기 26,119개와 영문·한자 표기 24,228개를 이은 어휘 자료입니다. ‘아시바’, ‘공구리’ 같은 현장 말을 표준 용어로 찾고 검색어를 넓힙니다.",
  category: "분류·코드·용어",
  format: "CSV",
  kind: "text",
  tags: [
    "용어",
    "동의어",
    "현장 용어",
    "통제어휘",
    "KOSHA",
    "검색어 확장",
    "표준 용어",
  ],
  updated: "2026-10-06",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
// Public since 2026-10-06 at the owner's decision; four of nine sources have unconfirmed terms
// (docs/SYNONYM-VOCAB-INTAKE-REVIEW.md).
export const synonymVocabPublic = true;
export const chemregDataset: Dataset = {
  isReal: true,
  slug: "chemreg",
  map: { subject: "유해·위험요인", nature: "법령·지침·제도" },
  title: "ChemReg 화학제품 SDS·MSDS 도구",
  description:
    "화학제품 사진에서 제품과 SDS를 확인하고, 참고물질 69종의 MSDS 16항목, 규제·등록 현황 47,520행, 국제 식별자를 조회합니다. MSDS 작성·보관과 경고표지 출력 초안까지 한 곳에서 다룹니다.",
  category: "화학물질",
  format: "CSV",
  kind: "text",
  tags: [
    "SDS",
    "MSDS",
    "GHS",
    "경고표지",
    "KOSHA",
    "KREACH",
    "OCR",
    "WGK",
    "화학물질",
    "유해인자",
    "규제",
  ],
  updated: "2026-10-22",
  year: 2026,
  api: false,
  ai: false,
  accent: "teal",
  sample: [],
  variables: [],
};
// Public since 2026-10-22 at the owner's decision (SDS redistribution allowed per the owner);
// open without login like the other demos (docs/CHEMREG-INTAKE-REVIEW.md).
export const chemregPublic = true;
export const ksicDataset: Dataset = {
  isReal: true,
  slug: "ksic-crosswalk",
  map: { subject: "기업·업종", nature: "분류·용어" },
  title: "업종 분류(KSIC) 표준분류표·분류연계표",
  description:
    "KSIC 9·10·11차 코드 6,016개와 국세청 업종코드 2,533개, 차수·체계 사이 연계 9,460행을 한 표로 모았습니다. 업종 코드의 차수를 확인하고 분석할 차수로 옮겨 보세요.",
  category: "분류·코드·용어",
  format: "CSV",
  kind: "text",
  tags: [
    "KSIC",
    "표준산업분류",
    "업종코드",
    "국세청",
    "분류연계표",
    "코드북",
    "업종",
    "표준분류",
  ],
  updated: "2026-12-10",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
// Public at the owner's decision (2026-12-10); source reuse terms (통계청·국세청·KSIC R package)
// unconfirmed (docs/KSIC-INTAKE-REVIEW.md).
export const ksicPublic = true;
export const oiicsDataset: Dataset = {
  isReal: true,
  slug: "oiics-kosha-source",
  map: { subject: "유해·위험요인", nature: "분류·용어" },
  title: "기인물 분류 OIICS–KOSHA 매핑표",
  description:
    "미국 OIICS 기인물 코드 1,651개를 KOSHA 기인물 대·중·소분류와 5자리 세분류에 연결한 매핑표입니다(2026-12-09판 1,889행, 이전판 v1.0 포함). 해외와 국내 재해 자료의 기인물을 같은 기준으로 묶어 보세요.",
  category: "분류·코드·용어",
  format: "CSV",
  kind: "text",
  tags: [
    "OIICS",
    "기인물",
    "KOSHA",
    "재해분류",
    "매핑표",
    "코드북",
    "산업재해",
    "표준분류",
  ],
  updated: "2026-12-10",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
// Public at the owner's decision (2026-12-10) as a work in progress (보류 142 rows); reuse terms
// of OIICS and the KOSHA classification unconfirmed (docs/OIICS-KOSHA-INTAKE-REVIEW.md).
export const oiicsPublic = true;
export const oiicsTermsDataset: Dataset = {
  isReal: true,
  slug: "oiics-field-terms",
  map: { subject: "유해·위험요인", nature: "분류·용어" },
  title: "기인물 현장용어–OIICS 후보 매핑",
  description:
    "현장용어 묶음 22,222개마다 OIICS 기인물 코드 후보 5개를 임베딩 유사도 순으로 붙인 111,110행 표입니다. 검수 전 후보이니 기인물 분류 검수의 초안으로 쓰세요.",
  category: "분류·코드·용어",
  format: "CSV",
  kind: "text",
  tags: [
    "OIICS",
    "기인물",
    "현장 용어",
    "임베딩",
    "후보 매핑",
    "재해분류",
    "산업재해",
  ],
  updated: "2026-12-10",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
// Hidden at the owner's decision (2026-12-26): the term sources are unconfirmed and may be accident
// reports. The gateway's download route is off too (docs/OIICS-KOSHA-INTAKE-REVIEW.md).
export const oiicsTermsPublic = false;
export const hazardDataset: Dataset = {
  isReal: true,
  slug: "osh-hazard-classification",
  map: { subject: "유해·위험요인", nature: "분류·용어" },
  title: "유해인자 표준분류체계·표준코드(안)",
  description:
    "산업안전보건법령의 유해인자 목록과 국내외 분류를 대분류 10·중분류 48·소분류 218의 계층 코드로 묶은 유해인자 1,115개 표입니다(v2.3.0). 작업환경측정·특수건강진단 대상 여부와 외부 사전 대응, KOSHA 발생형태·기인물 연결을 함께 봅니다. AI가 작성했고 사람 검수 전입니다.",
  category: "분류·코드·용어",
  format: "CSV",
  kind: "text",
  tags: [
    "유해인자",
    "표준코드",
    "별표21",
    "별표22",
    "KOSHA",
    "분류체계",
    "표준분류",
    "기인물",
    "발생형태",
    "작업환경측정",
    "특수건강진단",
    "법령",
  ],
  updated: "2026-12-10",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
// Public at the owner's decision (2026-12-10), case-based tables included; raw/ snapshots and the
// workbook left out (docs/HAZARD-CLASSIFICATION-INTAKE-REVIEW.md).
export const hazardPublic = true;
export const workDutiesDataset: Dataset = {
  isReal: true,
  slug: "osh-work-duties",
  map: { subject: "작업·직무", nature: "법령·지침·제도" },
  title: "작업별 안전보건 법적의무",
  description:
    "산업안전보건 법령에서 작업을 조건으로 생기는 사업주 의무 141건(특별교육·자격 등 취업제한·관리감독자 직무·작업시작 전 점검·사전조사·작업계획서·보호구·신호·작업지휘자 지정)을 세부 요구 517항목과 근거 조문까지 이어 정리한 표입니다(0.3). 값은 법령 원문 그대로이고, 공정 묶음은 AI 임시 판단입니다.",
  category: "법령·판례·지침",
  format: "CSV",
  kind: "text",
  tags: [
    "법적의무",
    "특별교육",
    "취업제한",
    "작업계획서",
    "관리감독자",
    "작업시작 전 점검",
    "법령",
    "보호구",
  ],
  updated: "2026-12-10",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
// Public with downloads at the Hub operator's decision (2026-12-10); the package's ACCESS.md lists no
// approval and the researcher, licence and contact are unconfirmed (docs/WORK-DUTIES-INTAKE-REVIEW.md).
export const workDutiesPublic = true;
export const moelWorkCodeDataset: Dataset = {
  isReal: true,
  slug: "moel-work-code-action-decomposition",
  map: { subject: "작업·직무", nature: "분류·용어" },
  title: "고용노동부 작업코드 행위 분해표",
  description:
    "산업재해조사표에 쓰는 고용노동부 작업내용 코드 268개의 이름을 행위·대상·수단·함께 하던 작업·조건으로 나눈 표입니다. 라벨은 LLM이 만들고 178개를 사람이 확인했습니다.",
  category: "작업·직무",
  format: "CSV",
  kind: "text",
  tags: [
    "작업코드",
    "고용노동부",
    "행위",
    "작업 추출",
    "LLM 라벨",
    "산업재해",
    "산업재해조사표",
    "직무",
  ],
  updated: "2026-12-10",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
// Public at the owner's decision (2026-12-10) with downloads, though the package's ACCESS.md left the
// licence and researcher undecided (docs/TASK-EXTRACTION-INTAKE-REVIEW.md).
export const moelWorkCodePublic = true;
export const kcomwelTasksDataset: Dataset = {
  isReal: true,
  slug: "kcomwel-occupational-disease-decision-task-extraction",
  map: { subject: "작업·직무", nature: "사례·현황" },
  title: "업무상질병 판정서 작업 추출",
  description:
    "근로복지공단 업무상질병 판정서 61,566건에서 작업 309,976개를 가려내 행위·대상·수단·공간을 원문 낱말로 적은 자료입니다. 라벨은 LLM 생성입니다.",
  category: "작업·직무",
  format: "CSV",
  kind: "text",
  tags: [
    "업무상질병",
    "판정서",
    "근로복지공단",
    "작업 추출",
    "LLM 라벨",
    "산재 판정",
    "질병",
    "직무",
  ],
  updated: "2026-12-10",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
// Public with downloads at the owner's explicit decision (2026-12-10) although quoted passages name
// workplaces and no re-identification review was done (docs/TASK-EXTRACTION-INTAKE-REVIEW.md).
export const kcomwelTasksPublic = true;
export const ncsTasksDataset: Dataset = {
  isReal: true,
  slug: "ncs-competency-unit-task-extraction",
  map: { subject: "작업·직무", nature: "분류·용어" },
  title: "NCS 능력단위 작업 추출",
  description:
    "NCS 능력단위 문장 30,741개에서 작업 34,270개를 가려내 행위·대상·수단·공간을 원문 낱말로 적은 자료입니다. 라벨은 LLM 생성입니다.",
  category: "작업·직무",
  format: "CSV",
  kind: "text",
  tags: ["NCS", "직무", "능력단위", "작업 추출", "LLM 라벨"],
  updated: "2026-12-10",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
// Public at the owner's decision (2026-12-10) with downloads, though the package's ACCESS.md left the
// licence and researcher undecided (docs/TASK-EXTRACTION-INTAKE-REVIEW.md).
export const ncsTasksPublic = true;
export const ksco8TasksDataset: Dataset = {
  isReal: true,
  slug: "ksco8-explanatory-task-extraction",
  map: { subject: "작업·직무", nature: "분류·용어" },
  title: "한국표준직업분류 해설서 작업 추출",
  description:
    "한국표준직업분류 8차 해설서 문장 3,466개에서 작업 5,994개를 가려내 행위·대상·수단·공간을 원문 낱말로 적은 자료입니다. 라벨은 LLM 생성입니다.",
  category: "작업·직무",
  format: "CSV",
  kind: "text",
  tags: [
    "직업분류",
    "KSCO",
    "통계청",
    "작업 추출",
    "LLM 라벨",
    "직업",
    "직무",
    "표준분류",
  ],
  updated: "2026-12-10",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
// Public with downloads at the owner's explicit decision (2026-12-10) although the package advised
// 공개 보류 (해설서 is KOGL type 3, no derivatives, and the records quote it).
export const ksco8TasksPublic = true;
// Admin-only draft (owner's choice, 2026-12-11): creator, method and source terms unknown, and no
// download route because the gateway's download links do not check the admin role
// (docs/TASK-WORD-TRACE-INTAKE-REVIEW.md).
export const taskWordTracePublic = false;
export const taskWordTraceDataset: Dataset = {
  isReal: true,
  slug: "task-word-code-trace",
  map: { subject: "작업·직무", nature: "분류·용어" },
  title: "작업 낱말–v2 코드 대응 샘플",
  description:
    "KG직업지식서·업무상질병 판정서·산업안전 판례에서 뽑은 작업 낱말(행위·대상·수단·공간)이 묶음과 v2 코드(ACT-·ENT-)에 어떻게 붙었는지 한 줄씩 따라가는 샘플 1,233줄입니다. 원본 전체의 대응 결과 집계를 함께 담았습니다.",
  category: "작업·직무",
  format: "CSV",
  kind: "text",
  tags: [
    "작업 낱말",
    "v2 코드",
    "대응",
    "판정서",
    "판례",
    "KG직업지식서",
    "샘플",
    "직무",
  ],
  updated: "2026-12-11",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
// sems-server 1.1.0. Intro, downloads and DEMO public at the owner's decision (2026-12-21) although
// the package's ACCESS.md says it is for internal review only; the package's logins are switched off
// with SEMS_PUBLIC=1 (docs/SEMS-AIR-INTAKE-REVIEW.md).
export const semsAirPublic = true;
export const semsAirDataset: Dataset = {
  isReal: true,
  slug: "sems-air",
  map: { subject: "유해·위험요인", nature: "사례·현황" },
  title: "SEMS 1~5종 대기배출 데이터셋",
  description:
    "대기배출원관리시스템(SEMS) 1~5종 사업장의 2020~2024년 연간 배출량을 가명 사업장 단위로 정리하고 업종·지역 집계, 대기 측정값, 행정경계, NIOSH 노출 경로와 연결한 CSV 14개입니다. 배출 통계·사업장 비교·유해성 지도·조사 대상 선정 DEMO가 있습니다.",
  category: "작업환경·건강",
  format: "CSV",
  kind: "statistics",
  tags: ["SEMS", "대기배출", "배출량", "방지시설", "대기질", "NIOSH", "업종"],
  updated: "2026-12-21",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
// 2026-12-26 handoffs (docs/HIGHWAY-PPE-EXPOSURE-INTAKE-REVIEW.md): intro, DEMO and dataset
// downloads public at the owner's decision although source terms are unconfirmed. Models are DEMO only.
export const highwayPublic = true;
export const highwayDataset: Dataset = {
  isReal: true,
  slug: "highway-crash-weather-traffic",
  map: { subject: "재해·질병", nature: "사례·현황" },
  title: "고속도로 사고·기상·교통량 결합 자료",
  description:
    "한국도로공사 고속도로 사고 4,458건(2023~2025)에 기상청 시간 관측과 AVC 차종별 교통량을 시간 단위로 붙였습니다. 날씨·시간대·화물차 비율별 사고율을 비교하며, 위성지도와 위험 계산기 DEMO가 있습니다.",
  category: "산재·직업병",
  format: "CSV",
  kind: "statistics",
  tags: [
    "고속도로",
    "교통사고",
    "화물차",
    "기상",
    "교통량",
    "사고율",
    "운수업",
  ],
  updated: "2026-12-26",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
export const materialPpePublic = true;
export const materialPpeDataset: Dataset = {
  isReal: true,
  slug: "osh-material-ppe-images",
  map: { subject: "유해·위험요인", nature: "사례·현황" },
  title: "산업재해 기인물·보호구 이미지",
  description:
    "기인물 35종과 보호구의 합성 이미지 4,824장, 원본 사진 기반 마스킹 샘플 162개, OIICS·KOSHA 코드표를 묶은 자료입니다. 코드·명칭으로 찾아 이미지와 마스크를 보는 DEMO가 있습니다.",
  category: "이미지·AI 학습",
  format: "IMAGE",
  kind: "image",
  tags: ["기인물", "보호구", "합성 이미지", "마스크", "OIICS", "객체 탐지"],
  updated: "2026-12-26",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
export const exposureEvidencePublic = true;
export const exposureEvidenceDataset: Dataset = {
  isReal: true,
  slug: "workplace-exposure-evidence",
  map: { subject: "유해·위험요인", nature: "사례·현황" },
  title: "OSH MASTER 네 직종 작업환경 노출자료",
  description:
    "용접공·도장공·분체 취급원·연마 작업자의 노출 문헌, 미국 OSHA 측정 통계, 공정계수, 월별 기상을 정리한 표 31개, 7,326행입니다. 자료 조회와 작업장 노출 시뮬레이션 DEMO가 있습니다.",
  category: "작업환경·건강",
  format: "CSV",
  kind: "statistics",
  tags: [
    "유해인자",
    "노출평가",
    "용접",
    "도장",
    "분체",
    "연마",
    "환기",
    "시뮬레이션",
    "기상",
  ],
  updated: "2026-12-27",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
export const familyDesignDataset: Dataset = {
  isReal: true,
  slug: "family-design",
  title: "OSH Family Design",
  description:
    "OSH AI Hub와 같은 색상·폰트·카드·버튼으로 앱을 만드는 공통 UI 키트입니다. CSS, 한글 폰트, 디자인 가이드와 예시 화면을 제공합니다.",
  category: "디자인 리소스",
  format: "ZIP",
  kind: "design",
  tags: ["Family Design", "UI 디자인", "패밀리 디자인", "CSS", "폰트"],
  updated: "2026-09-19",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
export const openDataGuideDataset: Dataset = {
  isReal: true,
  slug: "opendata-guide",
  title: "데이터 제작 가이드",
  description:
    "협업자를 위한 데이터 패키지 양식과 AI 작업 지시문. 출처·연구자·버전·검증 결과와 Python 실행 환경을 함께 준비하세요.",
  category: "데이터 제작 가이드",
  format: "ZIP",
  kind: "guide",
  tags: ["OpenData", "협업 템플릿", "Python", "requirements"],
  updated: "2026-09-19",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
export const collaborationTemplates = [
  openDataGuideDataset,
  familyDesignDataset,
];
export const lifeYearsDataset: Dataset = {
  slug: "ei-nhis-life-years-lost",
  map: { subject: "재해·질병", nature: "사례·현황" },
  title: "고용보험–건보 집계표·손실연수 계산 DEMO",
  description:
    "고용보험–국민건강보험 연계자료의 집계표 작성 기준과 합성자료 기반 생명표·손실연수·YPLL 계산 도구입니다. 합성 예제 9종과 입력 양식·계산 코드를 제공하며, 실제 반출 집계자료는 포함하지 않습니다.",
  category: "산재·직업병",
  format: "CSV",
  kind: "guide",
  tags: [
    "DEMO 합성자료",
    "손실연수",
    "생명표",
    "YPLL",
    "고용보험",
    "건강보험",
    "집계표",
  ],
  updated: "2026-11-05",
  year: 2026,
  api: false,
  ai: false,
  accent: "blue",
  sample: [],
  variables: [],
};
export function visibleDatasets(admin = false): Dataset[] {
  const optional = [
    [lanyardDataset, lanyardPublic],
    [supportProgramsDataset, supportProgramsPublic],
    [corporateOhsDataset, corporateOhsPublic],
    [publicOhsDataset, publicOhsPublic],
    [koshaGraphragDataset, koshaGraphragPublic],
    [precedentsDataset, precedentsPublic],
    [synonymVocabDataset, synonymVocabPublic],
    [chemregDataset, chemregPublic],
    [ksicDataset, ksicPublic],
    [oiicsDataset, oiicsPublic],
    [oiicsTermsDataset, oiicsTermsPublic],
    [hazardDataset, hazardPublic],
    [workDutiesDataset, workDutiesPublic],
    [moelWorkCodeDataset, moelWorkCodePublic],
    [kcomwelTasksDataset, kcomwelTasksPublic],
    [ncsTasksDataset, ncsTasksPublic],
    [ksco8TasksDataset, ksco8TasksPublic],
    [taskWordTraceDataset, taskWordTracePublic],
    [semsAirDataset, semsAirPublic],
    [highwayDataset, highwayPublic],
    [materialPpeDataset, materialPpePublic],
    [exposureEvidenceDataset, exposureEvidencePublic],
  ] as const;
  const published = [
    lifeYearsDataset,
    sanjeDataset,
    oshmasterDataset,
    ...optional.filter(([, p]) => p).map(([d]) => d),
  ];
  const drafts = optional.filter(([, p]) => !p).map(([d]) => d);
  return admin ? [...published, ...drafts, ...datasets] : published;
}
