import { describe, expect, it } from "vitest";
import { prepareSearch, search, type SearchEntry } from "./match";
import { orderSearchResults, paginateSearchResults, searchPageButtons } from "./result-state";

describe("site search matching", () => {
  it.each([
    ["ja", "/terms/s3", "オブジェクトストレージ"],
    ["en", "/en/terms/s3", "object storage"],
    ["zh", "/zh/terms/s3", "物件儲存"],
  ] as const)("finds %s storage terms and normalizes full-width AWS abbreviations", (locale, href, term) => {
    const entries = prepareSearch([
      { type: "question", href: href.replace("terms/s3", "questions/clf-001"), title: "CLF-001", summary: "Amazon S3", keywords: ["CLF-C02"] },
      { type: "term", href, title: "Amazon S3", summary: term, keywords: ["S3"] },
    ], locale);
    expect(search(entries, term, locale)[0]?.href).toBe(href);
    expect(search(entries, "Ｓ３", locale)[0]?.href).toBe(href);
    expect(search(entries, "amazo", locale)[0]?.href).toBe(href);
    expect(search(entries, "%%", locale)).toEqual([]);
    expect(search(entries, "xylophone", locale)).toEqual([]);
  });
});

describe("search output ordering and pages", () => {
  it("keeps relevance, moves missing dates to the end, and breaks equal dates by existing relevance order", () => {
    const rows = [
      { type: "term", title: "S3", href: "/terms/s3", summary: "", u: "2026-12-02" },
      { type: "comparison", title: "S3", href: "/comparisons/b", summary: "", p: "2026-10-05", u: "2026-12-02" },
      { type: "architecture", title: "S3", href: "/architectures/a", summary: "", p: "2026-12-12", u: "2026-12-15" },
      { type: "blog", title: "S3", href: "/blog/invalid", summary: "", p: "2026-02-30" },
      { type: "question", title: "S3", href: "/questions/clf-001", summary: "" },
    ] satisfies SearchEntry[];
    expect(orderSearchResults(rows, "relevance")).toEqual(rows);
    expect(orderSearchResults(rows, "updated")).toEqual([rows[2], rows[0], rows[1], rows[3], rows[4]]);
    expect(orderSearchResults(rows, "published")).toEqual([rows[2], rows[1], rows[0], rows[3], rows[4]]);
    expect(rows[0].href).toBe("/terms/s3");
  });

  it("returns all 34 results across two 30-item pages and clamps invalid pages", () => {
    const rows = Array.from({ length: 34 }, (_, index) => index + 1);
    expect(paginateSearchResults(rows, 1)).toEqual({ page: 1, totalPages: 2, first: 1, last: 30, items: rows.slice(0, 30) });
    expect(paginateSearchResults(rows, 2)).toEqual({ page: 2, totalPages: 2, first: 31, last: 34, items: [31, 32, 33, 34] });
    expect(paginateSearchResults(rows, 99).page).toBe(2);
    expect(paginateSearchResults(rows, NaN).page).toBe(1);
    expect(paginateSearchResults([], 2)).toEqual({ page: 1, totalPages: 0, first: 0, last: 0, items: [] });
    expect(searchPageButtons(5, 11)).toEqual([1, "gap-before", 4, 5, 6, "gap-after", 11]);
  });
});
