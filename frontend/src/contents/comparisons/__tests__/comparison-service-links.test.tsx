import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { getComparisonBySlug, getPublishedComparisons } from "@/app/(site)/comparisons/comparison-detail-data";
import { getTerms, getTermStaticParams } from "@/app/(site)/terms/term-detail-data";
import { ComparisonDetailContent } from "@/components/comparisons/ComparisonDetailContent";
import type { ComparisonArticle, ComparisonLocale } from "@/types/comparison";
import { ComparisonsListClient } from "@/components/comparisons/ComparisonsListClient";
import { getComparisonsPageData } from "@/app/(site)/comparisons/comparisons-page-data";

const cases = [
  { locale: "zh", prefix: "/zh", heading: "比較對象服務", target: "/zh/terms/step-functions" },
  { locale: "en", prefix: "/en", heading: "Services compared", target: "/en/terms/step-functions" },
  { locale: "ja", prefix: "", heading: "比較対象サービス", target: "/terms/step-functions" },
] as const;
const slug = "step-functions-standard-vs-express";

const requiredPairs = [
  ["nat-gateway-vs-nat-instance-vs-vpc-endpoint", "nat-gateway", "NAT Gateway"],
  ["nat-gateway-vs-nat-instance-vs-vpc-endpoint", "nat-instance", "NAT Instance"],
  ["nat-gateway-vs-nat-instance-vs-vpc-endpoint", "vpc-endpoint", "VPC Endpoint"],
  ["bedrock-vs-sagemaker", "bedrock", "Bedrock"],
  ["bedrock-vs-sagemaker", "sagemaker", "SageMaker"],
  ["cloudwatch-vs-cloudtrail-vs-config", "aws-config", "AWS Config"],
] as const;
const requiredCases = cases.flatMap(({ locale, prefix, heading }) =>
  requiredPairs.map(([slug, termId, label]) => ({ locale, prefix, heading, slug, termId, label })),
);

it("always requires all 18 unique issue-397 mappings", () => {
  expect(requiredCases).toHaveLength(18);
  expect(new Set(requiredCases.map(c => `${c.locale}/${c.slug}/${c.termId}`)).size).toBe(18);
});

function assertRequiredMapping(
  { locale, prefix, heading, termId, label }: (typeof requiredCases)[number],
  comparison: ComparisonArticle | null,
  terms = getTerms(locale),
) {
  expect(comparison).not.toBeNull();
  expect(comparison!.published).toBe(true);
  expect(comparison!.services).toContain(termId);
  expect(terms.filter(term => term.termId === termId)).toHaveLength(1);
  expect(getTermStaticParams(locale)).toContainEqual({ termId });
  expect(serviceSection(locale, comparison!, heading)).toMatch(
    new RegExp(`<a[^>]*href="${prefix}/terms/${termId}"[^>]*>${label}</a>`),
  );
  if (termId === "aws-config") expect(comparison!.services).not.toContain("config");
}

it.each(requiredCases)("requires $locale/$slug -> $termId", required => {
  assertRequiredMapping(required, getComparisonBySlug(required.locale, required.slug));
});

it("detects a missing English term without dropping a required case", () => {
  const required = requiredCases.find(value => value.locale === "en" && value.termId === "bedrock")!;
  const missingTermFixture = getTerms("en").filter(term => term.termId !== "bedrock");
  expect(() => assertRequiredMapping(required, getComparisonBySlug("en", required.slug), missingTermFixture)).toThrow();
  expect(requiredCases).toHaveLength(18);
});

it("detects a reverted Config mapping without dropping a required case", () => {
  const required = requiredCases.find(value => value.locale === "en" && value.termId === "aws-config")!;
  const original = getComparisonBySlug("en", required.slug)!;
  const revertedFixture = { ...original, services: original.services.map(id => id === "aws-config" ? "config" : id) };
  expect(() => assertRequiredMapping(required, revertedFixture)).toThrow();
  expect(requiredCases).toHaveLength(18);
});

it.each(cases)("renders canonical AWS Config on the comparison list and detail in $locale", ({ locale, prefix, heading }) => {
  const data = getComparisonsPageData(locale);
  const original = getComparisonBySlug(locale, "cloudwatch-vs-cloudtrail-vs-config")!;
  const comparison = { ...original, services: original.services.map(id => id === "config" ? "aws-config" : id) };
  const list = renderToStaticMarkup(createElement(ComparisonsListClient, {
    ...data, comparisons: [comparison], recommendedComparisons: [],
  }));
  for (const html of [list, serviceSection(locale, comparison, heading)]) {
    expect(html).toMatch(new RegExp(`<a[^>]*href="${prefix}/terms/aws-config"[^>]*>AWS Config</a>`));
    expect(html).not.toContain("AWS-CONFIG");
  }
});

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
