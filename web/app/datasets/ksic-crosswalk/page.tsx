import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { ksicPublic } from "@/lib/catalog";
import {
  DataIndex,
  type IndexSource,
  type IndexTable,
} from "@/components/data-index";
import { DataPreview } from "@/components/dataset-preview";
import preview from "@/data/previews/ksic-crosswalk.json";
import {
  DatasetPage,
  Downloads,
  Limits,
  UseCases,
  type DownloadFile,
} from "@/components/dataset-page";
export const dynamic = "force-dynamic";
export const metadata = { title: "업종 분류(KSIC) 표준분류표·분류연계표" };

// Counts recounted on 2026-12-10 by ai-api/scripts/prepare_ksic.py from 신의섭's workbook
// (reports/STATS.json; all match the workbook's 작성가이드 sheet). See docs/KSIC-INTAKE-REVIEW.md.
// Files are 60-second signed links from the private ksic-crosswalk-research bucket, handed out by
// the /demo gateway, never bundled into the web build.
const DOWNLOAD = "/demo/ksic-crosswalk/download/";

const indexTables: readonly IndexTable[] = [
  {
    name: "표준분류표",
    size: "코드 8,549개",
    row: "분류체계 × 버전 × 코드 하나: 명칭·분류단계·상위코드·정의·유효기간",
    source:
      "KSIC 9·10·11차 6,016개(대·중·소·세·세세분류) + 국세청 업종코드 2,533개(2018·2019년 귀속)",
  },
  {
    name: "분류연계표",
    size: "9,460행",
    row: "원천 코드 → 대상 코드 연결 하나: 대응유형(1:1·1:N·N:1·N:M)과 대응수준",
    source:
      "KSIC 9→10차 2,369 · 10→11차 2,081 · 국세청 2018→2019년 1,589 · 국세청→KSIC 10차 1,684 · →11차 1,737",
  },
  {
    name: "KSIC 개정연혁",
    size: "12행",
    row: "1차(1965)부터 11차 부칙(2024)까지 고시일·근거·시행일",
    source: "통계청 고시",
  },
];
const indexSources: readonly IndexSource[] = [
  {
    name: "통계청 한국표준산업분류 제11차 개정 고시·해설서",
    href: "https://mods.go.kr/board.es?act=view&bid=107&list_no=428660&mid=a10403040000",
    got: "2024-01-01 고시, 2024-07-01 시행. 해설서(신구연계표 포함) 961쪽 PDF는 재게시본에서 받음",
    terms: "권리는 통계청에 있음. 재사용 조건 미확인",
  },
  {
    name: "통계청 한국표준산업분류 제10차 개정 해설서",
    href: "https://mods.go.kr/board.es?act=view&bid=246&list_no=358710&mid=a10301150000",
    got: "2017-07-01 시행. 해설서 HWP(9↔10차 연계 포함)는 재게시본에서 받음",
    terms: "권리는 통계청에 있음. 재사용 조건 미확인",
  },
  {
    name: "한국표준산업분류 제9차 항목표",
    href: "https://seoul.rnbd.kr/client/c040900/c040900_04.jsp?sField=&sWord=&cPage=6&seqNo=3",
    got: "서울경제진흥원 게시물(2009-03-17)의 항목표. 코드·명칭·계층만 있고 정의 원문은 없음",
    terms: "권리는 통계청에 있음. 재사용 조건 미확인",
  },
  {
    name: "국세청 업종코드–표준산업분류 연계표",
    href: "https://nts.go.kr/nts/na/ntt/selectNttInfo.do?mi=2207&nttSn=38012",
    got: "업종분류코드 개편 안내(2019-06-03)와 연계표 엑셀(파일 수정일 2020-01-16)",
    terms: "권리는 국세청에 있음. 재사용 조건 미확인",
  },
  {
    name: "KSIC R package 1.0.2",
    href: "https://urbanjj.r-universe.dev/KSIC",
    got: "2025-08-18 판. 코드·계층·개정 연계의 구조화 기반으로 쓰고 위 공식 문서와 대조",
    terms: "패키지 라이선스 미확인",
  },
];

const files: readonly DownloadFile[] = [
  {
    label: "엑셀 원본",
    href: `${DOWNLOAD}idx-ksic-crosswalk-9-10-11`,
    file: "ksic_crosswalk_9_10_11.xlsx",
    note: "시트 4개(개정연혁·표준분류표·분류연계표·작성가이드). 받은 파일 그대로",
  },
  {
    label: "표준분류표",
    href: `${DOWNLOAD}idx-ksic-codes`,
    file: "ksic_codes.csv",
    note: "코드 8,549개",
  },
  {
    label: "분류연계표",
    href: `${DOWNLOAD}idx-ksic-links`,
    file: "ksic_links.csv",
    note: "9,460행",
  },
  {
    label: "KSIC 개정연혁",
    href: `${DOWNLOAD}idx-ksic-revisions`,
    file: "ksic_revisions.csv",
    note: "12행",
  },
  {
    label: "전체 패키지",
    href: `${DOWNLOAD}full-zip`,
    file: "ksic-crosswalk-2026-09-14-full.zip",
    note: "위 파일과 재집계 결과(STATS.json)",
  },
];

export default async function KsicPage() {
  if (!ksicPublic && !(await isAdmin())) notFound();
  return (
    <DatasetPage
      badge="실제 자료 · 2026-09-14"
      title="업종 분류(KSIC) 표준분류표·분류연계표"
      intro={
        <>
          <p className="osh-copy">
            한국표준산업분류(KSIC) 9·10·11차의 전 계층 코드와 국세청 업종코드를
            한 표로 모으고, 차수 사이와 체계 사이의 연결을 대응유형·대응수준과
            함께 정리했습니다. 산재·건강 자료의 업종 코드가 몇 차 기준인지
            확인하고, 분석할 차수로 옮길 때 어떤 후보가 있는지 찾는 데 씁니다.
          </p>
          <p className="osh-help">
            제작 신의섭 · 확인 기준일 2026-09-14 · 연구책임자·공개 문의처와 갱신
            계획은 아직 정해지지 않았습니다.
          </p>
        </>
      }
      stats="코드 8,549개(KSIC 6,016 · 국세청 2,533) · 연계 9,460행 · 개정연혁 12행"
      actions={[
        { label: "데이터 받기", href: "#download" },
        {
          label: "한눈에 보기",
          href: "/datasets/ksic-crosswalk/overview",
          secondary: true,
        },
        {
          label: "DEMO 보기",
          href: "/datasets/ksic-crosswalk/demo",
          secondary: true,
        },
      ]}
    >
      <DataIndex
        lead="통계청 해설서·항목표와 국세청 연계표를 대조해 만든 엑셀 하나를 표 세 개로 나눴습니다. 코드는 분류체계명 + 버전 + 분류코드로 구분합니다."
        tables={indexTables}
        sources={indexSources}
        note="숫자가 같아도 차수가 다르면 다른 코드입니다. 예: 10차 20121은 산업용 가스 제조업, 11차 20121은 수소 제조업. 1~8차 코드와 연계는 들어 있지 않습니다."
      />
      <DataPreview data={preview} />

      <UseCases
        items={[
          {
            title: "코드 차수 확인",
            body: "자료에 적힌 업종 코드를 같은 차수의 표준분류표에서 찾아 실제로 있는 코드인지, 명칭과 상위분류가 무엇인지 확인합니다. 관측 연도만으로 차수를 정하지 마세요.",
          },
          {
            title: "차수 변환",
            body: "분류연계표에서 원천·대상 체계와 버전을 먼저 고르고 연결을 적용합니다. 1:N·N:M은 후보 목록이므로 사업 내용으로 고르거나 공통 상위분류로 묶습니다.",
          },
          {
            title: "국세청 코드 연결",
            body: "사업자 업종코드(6자리)를 KSIC 10차 5자리로 잇고, 필요하면 11차 후보로 넘깁니다. 국세청→11차는 10차를 거쳐 합성한 후보입니다.",
          },
        ]}
      />

      <Downloads groups={[{ files }]}>
        <p className="osh-help">
          CSV는 Excel에서 한글이 바로 보이도록 BOM이 붙은 UTF-8이며, 내용은 엑셀
          원본과 셀 단위로 같습니다. 코드는 문자열로 읽으세요. 숫자로 읽으면
          앞자리 0이 사라집니다.
        </p>
      </Downloads>

      <Limits
        credit={
          <>
            인용할 때는 자료명·확인 기준일(2026-09-14)·제작자와 함께, 사용한
            KSIC 차수와 통계청 해설서를 적어 주세요.
          </>
        }
      >
        <p className="osh-copy">
          1:N·N:M 연결은 후보 목록이지 최종 배정이 아니며, 배분 비율이나
          가중치를 담고 있지 않습니다. Exact도 사업체의 실제 활동 확인을
          대신하지 않습니다. 9→11차는 직접 연계가 없으므로 10차를 거쳐 합성하고
          중복 후보와 범위 손실을 검토하세요.
        </p>
        <p className="osh-copy">
          국세청 관련 행(5,010행)은 행별 근거가 충분하지 않아, 코드가 비어 있는
          예외 77행을 빼고 대응수준이 모두 ‘검토필요’입니다. KSIC 개정 연계에도
          ‘검토필요’ 401행이 있습니다. 국세청 코드의 앞자리를 KSIC 상위코드로
          해석하면 안 됩니다. 2018년 귀속 코드는 원본에 명칭이 없어 비어 있고,
          개편 공지의 코드 수(979→1,585)와 연계표에서 센 수(944→1,589)가
          다릅니다.
        </p>
        <p className="osh-copy">
          9차 정의 1,957칸은 원문을 확보하지 못해 비워 두었습니다. 공란은 정의가
          없다는 뜻이 아닙니다. 10·11차 정의는 해설서 개요를 발췌한 것이고,
          상위분류 일부(10차 187개, 11차 195개)는 하위분류 범위를 요약한
          것이어서 공식 정의 문장이 아닙니다. 같은 차수의 정오표까지 모두
          대조하지는 않았습니다.
        </p>
        <p className="osh-copy">
          분류 원문의 권리는 통계청·국세청에 있으며 이 자료는 별도 라이선스를
          선언하지 않습니다. 재배포·상업적 이용 전에는 각 원천의 이용 조건을
          확인하세요. 해설서 일부는 공식 게시처가 아닌 재게시본에서 받았습니다.
        </p>
      </Limits>
    </DatasetPage>
  );
}
