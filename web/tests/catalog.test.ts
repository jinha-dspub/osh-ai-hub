import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import {
  datasets,
  filterDatasets,
  findDataset,
  sampleCsv,
} from "../lib/catalog";
import { safeReturnPath } from "../lib/auth";
import { pagination } from "../lib/api";
describe("catalog search", () => {
  it("normalizes whitespace and combines filters", () => {
    expect(filterDatasets({ q: "직업 성암" }).map((d) => d.slug)).toEqual([
      "occupational-cancer",
    ]);
    expect(
      filterDatasets({ category: "산재·직업병", ai: "true", api: "true" }).map(
        (d) => d.slug,
      ),
    ).toEqual(["accident-narratives"]);
  });
  it("does not silently return all rows for an unknown category", () => {
    expect(filterDatasets({ category: "unknown" })).toEqual([]);
    expect(findDataset("../../etc/passwd")).toBeUndefined();
  });
  it("has unique ids and complete sample variable definitions", () => {
    expect(new Set(datasets.map((d) => d.slug)).size).toBe(datasets.length);
    for (const d of datasets) {
      for (const row of d.sample)
        expect(Object.keys(row).sort()).toEqual(
          d.variables.map((v) => v.name).sort(),
        );
    }
  });
  it("escapes quotes and commas in CSV", () => {
    const d = {
      ...datasets[0],
      variables: [{ name: "value", description: "", unit: "" }],
      sample: [{ value: 'a,"b"\nc' }],
    };
    expect(sampleCsv(d)).toBe('"value"\r\n"a,""b""\nc"\r\n');
  });
});
describe("request boundaries", () => {
  it.each(["0", "-1", "1.2", "abc", "101", "Infinity"])(
    "rejects invalid limit %s",
    (limit) => {
      expect(pagination(new URLSearchParams({ limit }))).toBeNull();
    },
  );
  it("bounds page size", () => {
    expect(pagination(new URLSearchParams())).toEqual({ page: 1, limit: 10 });
    expect(pagination(new URLSearchParams({ limit: "100" }))).toEqual({
      page: 1,
      limit: 100,
    });
  });
  it.each(["https://evil.test", "//evil.test", "/\\evil.test", "/\nevil"])(
    "rejects unsafe redirects %s",
    (path) => {
      expect(safeReturnPath(path)).toBe("/account");
    },
  );
  it("allows internal return paths", () => {
    expect(safeReturnPath("/datasets?q=test")).toBe("/datasets?q=test");
  });
});

describe("support programme dataset visibility", () => {
  it("lists the support programme dataset for every visitor once published", async () => {
    const { visibleDatasets, supportProgramsPublic } = await import(
      "../lib/catalog"
    );
    const slugs = (admin: boolean) => visibleDatasets(admin).map((d) => d.slug);
    expect(slugs(true)).toContain("osh-support-programs");
    expect(slugs(false).includes("osh-support-programs")).toBe(
      supportProgramsPublic,
    );
  });
});

describe("corporate safety and health disclosures visibility", () => {
  it("lists the dataset for every visitor once published", async () => {
    const { visibleDatasets, corporateOhsPublic } = await import(
      "../lib/catalog"
    );
    const slugs = (admin: boolean) => visibleDatasets(admin).map((d) => d.slug);
    expect(slugs(true)).toContain("corporate-ohs-disclosures");
    expect(slugs(false).includes("corporate-ohs-disclosures")).toBe(
      corporateOhsPublic,
    );
  });
});

describe("ChemReg dataset visibility", () => {
  it("lists the ChemReg tool for every visitor once published", async () => {
    const { visibleDatasets, chemregPublic } = await import("../lib/catalog");
    const slugs = (admin: boolean) => visibleDatasets(admin).map((d) => d.slug);
    expect(slugs(true)).toContain("chemreg");
    expect(slugs(false).includes("chemreg")).toBe(chemregPublic);
  });
});

describe("KOSHA GUIDE GraphRAG dataset visibility", () => {
  it("stays an admin draft until the owner opens it", async () => {
    const { visibleDatasets, koshaGraphragPublic } = await import(
      "../lib/catalog"
    );
    const slugs = (admin: boolean) => visibleDatasets(admin).map((d) => d.slug);
    expect(slugs(true)).toContain("kosha-guide-graphrag");
    expect(slugs(false).includes("kosha-guide-graphrag")).toBe(
      koshaGraphragPublic,
    );
  });
});

describe("precedents and synonym vocabulary visibility", () => {
  it("lists both datasets for every visitor once published", async () => {
    const { visibleDatasets, precedentsPublic, synonymVocabPublic } =
      await import("../lib/catalog");
    const slugs = (admin: boolean) => visibleDatasets(admin).map((d) => d.slug);
    for (const [slug, flag] of [
      ["osh-precedents", precedentsPublic],
      ["osh-synonym-vocab", synonymVocabPublic],
    ] as const) {
      expect(slugs(true)).toContain(slug);
      expect(slugs(false).includes(slug)).toBe(flag);
    }
  });
});

describe("KSIC crosswalk visibility", () => {
  it("lists the KSIC dataset for every visitor once published", async () => {
    const { visibleDatasets, ksicPublic } = await import("../lib/catalog");
    const slugs = (admin: boolean) => visibleDatasets(admin).map((d) => d.slug);
    expect(slugs(true)).toContain("ksic-crosswalk");
    expect(slugs(false).includes("ksic-crosswalk")).toBe(ksicPublic);
  });
});

describe("OIICS–KOSHA mapping visibility", () => {
  it("lists the OIICS mapping for every visitor once published", async () => {
    const { visibleDatasets, oiicsPublic } = await import("../lib/catalog");
    const slugs = (admin: boolean) => visibleDatasets(admin).map((d) => d.slug);
    expect(slugs(true)).toContain("oiics-kosha-source");
    expect(slugs(false).includes("oiics-kosha-source")).toBe(oiicsPublic);
  });
});

describe("OIICS field-term candidates visibility", () => {
  it("keeps the field-term candidates hidden from visitors", async () => {
    const { visibleDatasets, oiicsTermsPublic } = await import(
      "../lib/catalog"
    );
    const slugs = (admin: boolean) => visibleDatasets(admin).map((d) => d.slug);
    expect(slugs(true)).toContain("oiics-field-terms");
    expect(oiicsTermsPublic).toBe(false);
    expect(slugs(false)).not.toContain("oiics-field-terms");
  });
});

describe("task-extraction drafts", () => {
  it("lists the four task-extraction packages once published", async () => {
    const catalog = await import("../lib/catalog");
    const slugs = (admin: boolean) =>
      catalog.visibleDatasets(admin).map((d) => d.slug);
    const drafts = [
      ["moel-work-code-action-decomposition", catalog.moelWorkCodePublic],
      [
        "kcomwel-occupational-disease-decision-task-extraction",
        catalog.kcomwelTasksPublic,
      ],
      ["ncs-competency-unit-task-extraction", catalog.ncsTasksPublic],
      ["ksco8-explanatory-task-extraction", catalog.ksco8TasksPublic],
    ] as const;
    for (const [slug, isPublic] of drafts) {
      expect(slugs(true)).toContain(slug);
      expect(slugs(false).includes(slug)).toBe(isPublic);
    }
  });
});

describe("task word → v2 code trace samples", () => {
  it("stays an admin draft until the owner opens it", async () => {
    const { visibleDatasets, taskWordTracePublic } = await import(
      "../lib/catalog"
    );
    const slugs = (admin: boolean) => visibleDatasets(admin).map((d) => d.slug);
    expect(taskWordTracePublic).toBe(false);
    expect(slugs(true)).toContain("task-word-code-trace");
    expect(slugs(false)).not.toContain("task-word-code-trace");
  });
});

describe("SEMS air emissions", () => {
  it("lists the intro for every visitor since the owner opened it", async () => {
    const { visibleDatasets, semsAirPublic } = await import("../lib/catalog");
    const slugs = (admin: boolean) => visibleDatasets(admin).map((d) => d.slug);
    expect(semsAirPublic).toBe(true);
    expect(slugs(true)).toContain("sems-air");
    expect(slugs(false)).toContain("sems-air");
  });
});

describe("highway, image and exposure datasets", () => {
  it("lists the three 2026-12-26 datasets once published", async () => {
    const catalog = await import("../lib/catalog");
    const slugs = (admin: boolean) =>
      catalog.visibleDatasets(admin).map((d) => d.slug);
    for (const [slug, isPublic] of [
      ["highway-crash-weather-traffic", catalog.highwayPublic],
      ["osh-material-ppe-images", catalog.materialPpePublic],
      ["workplace-exposure-evidence", catalog.exposureEvidencePublic],
    ] as const) {
      expect(slugs(true)).toContain(slug);
      expect(slugs(false).includes(slug)).toBe(isPublic);
    }
  });
});

describe("dataset page format", () => {
  // docs/DATASET-PAGE-DESIGN-BRIEF.md: one layout, 데이터 받기 first, then DEMO.
  it("uses the shared layout with a 데이터 받기 section on every public page", async () => {
    const { visibleDatasets } = await import("../lib/catalog");
    for (const { slug } of visibleDatasets()) {
      const page = readFileSync(`app/datasets/${slug}/page.tsx`, "utf8");
      if (page.includes("<TaskExtractionPage")) continue;
      expect(page, slug).toContain("<DatasetPage");
      expect(page, slug).toContain("<UseCases");
      expect(page, slug).toMatch(
        /<Downloads|title="데이터 받기" id="download"/,
      );
      expect(page, slug).toContain("<Limits");
      // ChemReg is a tool without data files.
      if (slug !== "chemreg")
        expect(page, slug).toMatch(
          /actions=\{\[\s*\{\s*label: "데이터 받기",\s*href: "#download"/,
        );
    }
  });
});

describe("overview table and tags", () => {
  it("places every published dataset and gives it several unique tags", async () => {
    const { visibleDatasets } = await import("../lib/catalog");
    for (const d of visibleDatasets()) {
      expect(d.map, d.slug).toBeDefined();
      expect(d.tags.length, d.slug).toBeGreaterThan(1);
      expect(new Set(d.tags).size, d.slug).toBe(d.tags.length);
    }
  });
  it("requires every selected tag to match exactly", async () => {
    const { visibleDatasets, tagCounts } = await import("../lib/catalog");
    const all = visibleDatasets(true);
    const slugs = (tags: string[]) =>
      filterDatasets({ tags }, all).map((d) => d.slug);
    expect(slugs(["기인물", "현장 용어"])).toEqual(["oiics-field-terms"]);
    expect(slugs(["기인"])).toEqual([]);
    for (const [tag, n] of tagCounts(all)) expect(slugs([tag])).toHaveLength(n);
  });
});

describe("paused datasets", () => {
  it("stay listed for visitors", async () => {
    const { visibleDatasets } = await import("../lib/catalog");
    const { pausedDatasets } = await import("../lib/paused-datasets");
    const slugs = visibleDatasets(false).map((d) => d.slug);
    expect(pausedDatasets).toHaveLength(5);
    for (const slug of pausedDatasets) expect(slugs).toContain(slug);
  });
});
