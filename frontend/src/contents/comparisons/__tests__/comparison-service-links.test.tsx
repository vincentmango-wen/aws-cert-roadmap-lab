import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { getComparisonBySlug, getPublishedComparisons } from "@/app/(site)/comparisons/comparison-detail-data";
import { getTerms, getTermStaticParams } from "@/app/(site)/terms/term-detail-data";
import { ComparisonDetailContent } from "@/components/comparisons/ComparisonDetailContent";
import type { ComparisonArticle, ComparisonLocale } from "@/types/comparison";

const cases = [
  { locale: "zh", prefix: "/zh", heading: "比較對象服務", target: "/zh/terms/step-functions" },
  { locale: "en", prefix: "/en", heading: "Services compared", target: "/en/terms/step-functions" },
  { locale: "ja", prefix: "", heading: "比較対象サービス", target: "/terms/step-functions" },
] as const;
const slug = "step-functions-standard-vs-express";

function serviceSection(locale: ComparisonLocale, comparison: ComparisonArticle, heading: string) {
  const html = renderToStaticMarkup(createElement(ComparisonDetailContent, { locale, comparison }));
  const section = [...html.matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/g)]
    .map((match) => match[0]).find((value) => value.includes(`>${heading}</h2>`));
  expect(section, `Missing service section for ${locale}/${comparison.slug}`).toBeDefined();
  return section!;
}

it.each(cases)("links Step Functions to its existing localized glossary entry in $locale", ({ locale, heading, target }) => {
  const comparison = getComparisonBySlug(locale, slug)!;
  expect(comparison).not.toBeNull();
  const section = serviceSection(locale, comparison, heading);
  expect(section).toMatch(new RegExp(`<a[^>]*href="${target}"[^>]*>Step Functions</a>`));
  expect(getTerms(locale).filter((term) => term.termId === "step-functions")).toHaveLength(1);
  expect(getTermStaticParams(locale)).toContainEqual({ termId: "step-functions" });
});

it.each(cases)("preserves canonical service links across published comparisons in $locale", ({ locale, prefix, heading }) => {
  const termIds = new Set(getTerms(locale).map((term) => term.termId));
  for (const comparison of getPublishedComparisons(locale)) {
    const section = serviceSection(locale, { ...comparison, content: "" }, heading);
    for (const service of comparison.services.filter((id) => termIds.has(id))) {
      expect(section, `${locale}/${comparison.slug}: ${service}`)
        .toContain(`href="${prefix}/terms/${service}"`);
    }
  }
});

it.each(cases)("keeps an unknown service noninteractive in $locale", ({ locale, heading }) => {
  const comparison = { ...getComparisonBySlug(locale, slug)!, services: ["nonexistent-service"] };
  const section = serviceSection(locale, comparison, heading);
  expect(section).toMatch(/<span[^>]*>NONEXISTENT-SERVICE<\/span>/);
  expect(section).not.toContain("<a");
});
