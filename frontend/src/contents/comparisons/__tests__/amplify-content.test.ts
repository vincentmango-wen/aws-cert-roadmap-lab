import fs from "node:fs";
import { expect, it } from "vitest";
import { getComparisonBySlug } from "../../../app/(site)/comparisons/comparison-detail-data";
import en from "../../../../contents/terms/terms.en.json";
import ja from "../../../../contents/terms/terms.ja.json";
import zh from "../../../../contents/terms/terms.zh.json";

const terms = { en, ja, zh };
const slug = "amplify-hosting-vs-s3-cloudfront";

it.each(["ja", "en", "zh"] as const)("publishes linked Amplify resources and accurate exam scopes (%s)", (locale) => {
  const term = terms[locale].find(({ termId }) => termId === "amplify");
  expect(term).toBeDefined();
  expect(term?.examScopes).toEqual(["CLF-C02", "SAA-C03"]);
  expect(term?.comparisonSlugs).toContain(slug);
  expect(term?.practicalNote).toMatch(/DVA-C03.*AIP-C01.*AIF-C01/);
  expect(term?.officialDocs?.map(({url}) => url)).toEqual(expect.arrayContaining([
    "https://docs.aws.amazon.com/aws-certification/latest/ai-professional-01/aip-01-in-scope-services.html",
    "https://docs.aws.amazon.com/aws-certification/latest/ai-practitioner-01/aif-01-out-of-scope-services.html",
  ]));

  const comparison = getComparisonBySlug(locale, slug);
  expect(comparison).toMatchObject({ comparisonId: "cmp-018", published: true, examScopes: ["CLF-C02", "SAA-C03"], services: ["amplify", "s3", "cloudfront"] });
  const markdown = fs.readFileSync(`contents/comparisons/${locale}/${slug}.mdx`, "utf8");
  const prefix = locale === "ja" ? "" : `/${locale}`;
  expect(markdown).toContain(`(${prefix}/terms/amplify)`);
  expect(markdown).toContain('output: "export"');
  expect(markdown).toContain("https://docs.aws.amazon.com/amplify/hosting/userguide/ssr-amplify-support.html");
  expect(markdown).toContain("https://docs.aws.amazon.com/amplify/latest/userguide/ssr-amplify-support.html");
});
