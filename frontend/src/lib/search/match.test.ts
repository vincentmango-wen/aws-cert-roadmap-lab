import { describe, expect, it } from "vitest";
import { prepareSearch, search } from "./match";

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
