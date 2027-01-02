import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import * as articleSources from "../article-sources";
import JaArchitectures from "@/app/(site)/architectures/page";
import EnArchitectures from "@/app/(site)/en/architectures/page";
import ZhArchitectures from "@/app/(site)/zh/architectures/page";
import JaComparisons from "@/app/(site)/comparisons/page";
import EnComparisons from "@/app/(site)/en/comparisons/page";
import ZhComparisons from "@/app/(site)/zh/comparisons/page";
import JaTerms from "@/app/(site)/terms/page";
import EnTerms from "@/app/(site)/en/terms/page";
import ZhTerms from "@/app/(site)/zh/terms/page";
import JaQuestions from "@/app/(site)/questions/page";
import EnQuestions from "@/app/(site)/en/questions/page";
import ZhQuestions from "@/app/(site)/zh/questions/page";
import JaBlog from "@/app/(site)/blog/page";
import EnBlog from "@/app/(site)/en/blog/page";
import ZhBlog from "@/app/(site)/zh/blog/page";
import JaUpdates from "@/app/(site)/updates/page";
import EnUpdates from "@/app/(site)/en/updates/page";
import ZhUpdates from "@/app/(site)/zh/updates/page";
import { getDictionary } from "@/i18n/dictionaries";
import { aggregateUpdates } from "../aggregate";
import { selectSectionUpdates } from "../section-updates";
import type { ArticleCandidate, ArticleTranslation, UpdateItem } from "../types";

vi.mock(import("../per-announcement"), async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    readPerAnnouncement: (...args: Parameters<typeof actual.readPerAnnouncement>) => {
      const rows = actual.readPerAnnouncement(...args);
      // Historical landing-page fixtures predate these undated first-deployment notices.
      // Keep the fixture focused without changing how the live archive renders it.
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-27") rows.delete("clf-c02-193-242");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-30") rows.delete("clf-c02-243-292");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-17") rows.delete("issue-496-amplify");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-20") rows.delete("clf-c02-143-192");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-20") rows.delete("issue-547-rds");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-21") rows.delete("aif-c01-141-190");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-26") rows.delete("aif-c01-191-240");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-22") rows.delete("saa-c03-109-158");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-25") rows.delete("saa-c03-159-208");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-28") rows.delete("saa-c03-209-258");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-31") rows.delete("saa-c03-259-308");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-31") rows.delete("dva-c03-001-050");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2027-01-01") rows.delete("dva-c03-051-100");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-29") rows.delete("aif-c01-241-290");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2027-01-02") rows.delete("aif-c01-291-340");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-28") rows.delete("issue-622-clf-033-s3-https");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-21") rows.delete("issue-584-ecs");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-22") rows.delete("issue-587-cloudtrail");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-27") {
        rows.delete("issue-618-lambda-pricing");
        rows.delete("issue-618-fargate-pricing");
      }
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-28") rows.delete("issue-626-ebs-adaptive-volume-pricing");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2026-12-30") rows.delete("issue-649-aif-nova-canvas-retirement");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2027-01-01") rows.delete("issue-667-inspector-scan-coverage");
      if ((process.env.UPDATES_BUILD_DATE ?? "") < "2027-01-02") rows.delete("issue-709-inspector-ecr-pricing");
      return rows;
    },
  };
});

beforeEach(() => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-11");
  vi.stubEnv("VERCEL", "0");
});

afterEach(() => vi.unstubAllEnvs());

function sectionMarkup(html: string) {
  return html.match(/<section\b[^>]*\bdata-section-updates="[^"]+"[^>]*>[\s\S]*?<\/section>/)?.[0] ?? "";
}

function regionIds(region: string) {
  return [...region.matchAll(/data-section-update-id="([^"]+)"/g)].map((match) => match[1]);
}

// The fixed 2026-12-11 inventory includes the now-merged #427, #428, #430 and #431.
const expected = [
  ["comparison", ["comparison:cmp-001", "comparison:cmp-017"], ["/comparisons/s3-vs-ebs-vs-efs", "/comparisons/rds-proxy-vs-read-replica-vs-elasticache"]],
  ["architecture", ["architecture:arc-013", "architecture:arc-012"], ["/architectures/ebs-multi-az-volume-failover", "/architectures/aws-backup-cross-account-ebs-restore"]],
  ["glossary", ["announcement:aws-budgets-alerts-not-spending-cap", "announcement:ebs-az-guidance-correction-415"], ["/updates#announcement:aws-budgets-alerts-not-spending-cap", "/updates#announcement:ebs-az-guidance-correction-415"]],
  ["questions", ["announcement:saa-c03-079-108", "announcement:saa-045-gp3-performance-correction"], ["/updates#announcement:saa-c03-079-108", "/updates#announcement:saa-045-gp3-performance-correction"]],
] as const;

const localizedPages = [
  ["", "このセクションの最新情報", [JaComparisons, JaArchitectures, JaTerms, JaQuestions], JaUpdates],
  ["/en", "Recent updates in this section", [EnComparisons, EnArchitectures, EnTerms, EnQuestions], EnUpdates],
  ["/zh", "本區最新更新", [ZhComparisons, ZhArchitectures, ZhTerms, ZhQuestions], ZhUpdates],
] as const;

describe.each(localizedPages)("%s landing section updates", (prefix, heading, pages, Updates) => {
  it.each(expected)("renders only the latest %s records after the hero", (section, ids, links) => {
    const pageIndex = expected.findIndex(([candidate]) => candidate === section);
    const html = renderToStaticMarkup(createElement(pages[pageIndex]));
    const region = sectionMarkup(html);
    expect(regionIds(region)).toEqual(ids);
    expect(region).toContain(`data-section-updates="${section}"`);
    expect(region).toContain(heading);
    expect(html.indexOf("</h1>")).toBeLessThan(html.indexOf(region));
    expect([...region.matchAll(/href="([^"]+)"/g)].map(([, href]) => href))
      .toEqual(links.map((href) => prefix + href));
    const dates = [...region.matchAll(/<time dateTime="([^"]+)"/g)].map(([, date]) => date);
    if (section === "questions") expect(dates).toEqual(["2026-12-11"]);
    else expect(dates).toHaveLength(2);
  });

  it("links announcements to exact IDs already rendered by standalone Updates", () => {
    const html = renderToStaticMarkup(createElement(Updates));
    for (const id of [
      "announcement:saa-045-gp3-performance-correction",
      "announcement:glossary-comparison-destinations-397",
      "announcement:waf-pricing-correction",
      "announcement:lambda-event-functions-timeout-correction",
    ]) {
      expect([...html.matchAll(new RegExp(`<article id="${id}"`, "g"))]).toHaveLength(1);
    }
  });
});

it("does not leave a heading or container before the first eligible glossary update", () => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-11-21");
  const html = renderToStaticMarkup(createElement(JaTerms));
  expect(sectionMarkup(html)).toBe("");
  expect(html).not.toContain("このセクションの最新情報");
});

it("shows one structured glossary correction without padding the section to two", () => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-11-22");
  const html = renderToStaticMarkup(createElement(ZhTerms));
  const region = sectionMarkup(html);
  expect(regionIds(region)).toEqual(["announcement:lambda-event-functions-timeout-correction"]);
  expect(region).toContain('href="/zh/updates#announcement:lambda-event-functions-timeout-correction"');
});


it("renders the Amplify glossary announcement without a fabricated release date", () => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-17");
  for (const [prefix, , pages, Updates] of localizedPages) {
    const region = sectionMarkup(renderToStaticMarkup(createElement(pages[2])));
    const anchor = "announcement:issue-496-amplify";
    expect(regionIds(region)[0]).toBe(anchor);
    expect(region).toContain(`href="${prefix}/updates#${anchor}"`);
    const updatePage = renderToStaticMarkup(createElement(Updates));
    expect(updatePage).toContain(`id="${anchor}"`);
    expect(updatePage).toContain('data-first-publication-id="issue-496-amplify"');
  }
});

it("renders the new CLF-C02 batch once per locale with a first-deployment date slot", () => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-20");
  const anchor = "announcement:clf-c02-143-192";
  for (const [prefix, , pages, Updates] of localizedPages) {
    const section = sectionMarkup(renderToStaticMarkup(createElement(pages[3])));
    expect(regionIds(section).filter((id) => id === anchor)).toHaveLength(1);
    expect(section).toContain(`href="${prefix}/updates#${anchor}"`);
    const updates = renderToStaticMarkup(createElement(Updates));
    expect(updates.split(`<article id="${anchor}"`)).toHaveLength(2);
    expect(updates).toContain('data-first-publication-id="clf-c02-143-192"');
  }
});

it.each(["2026-12-20", "2026-12-21"])("renders the RDS glossary correction once per locale on %s with a first-deployment date slot", (date) => {
  vi.stubEnv("UPDATES_BUILD_DATE", date);
  const anchor = "announcement:issue-547-rds";
  for (const [prefix, , pages, Updates] of localizedPages) {
    const section = sectionMarkup(renderToStaticMarkup(createElement(pages[2])));
    expect(regionIds(section).filter((id) => id === anchor)).toHaveLength(1);
    expect(section).toContain(`href="${prefix}/updates#${anchor}"`);
    const updates = renderToStaticMarkup(createElement(Updates));
    expect(updates.split(`<article id="${anchor}"`)).toHaveLength(2);
    expect(updates).toContain('data-first-publication-id="issue-547-rds"');
  }
});

it("renders the ECS glossary correction once per locale with a first-deployment date slot", () => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-21");
  const announcementId = "issue-584-ecs";
  const anchor = `announcement:${announcementId}`;
  for (const [prefix, , , Updates] of localizedPages) {
    const updates = renderToStaticMarkup(createElement(Updates));
    const cards = updates.match(new RegExp(`<article id="${anchor}"[\\s\\S]*?</article>`, "g")) ?? [];
    expect(cards).toHaveLength(1);
    expect(cards[0]).toContain(`href="${prefix}/terms"`);
    expect(cards[0]).toContain(`data-first-publication-id="${announcementId}"`);
  }
});

it("renders the independent CloudTrail glossary correction once per locale with its own first-deployment date slot", () => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-22");
  const announcementId = "issue-587-cloudtrail";
  const anchor = `announcement:${announcementId}`;
  for (const [prefix, , , Updates] of localizedPages) {
    const updates = renderToStaticMarkup(createElement(Updates));
    const cards = updates.match(new RegExp(`<article id="${anchor}"[\\s\\S]*?</article>`, "g")) ?? [];
    expect(cards).toHaveLength(1);
    expect(cards[0]).toContain(`href="${prefix}/terms"`);
    expect(cards[0]).toContain(`data-first-publication-id="${announcementId}"`);
    expect(cards[0]).toContain("2027-01-18");
    expect(updates.split('<article id="announcement:issue-584-ecs"')).toHaveLength(2);
  }
});

it("renders the AIF-C01 batch once per locale with a first-deployment date slot", () => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-21");
  const announcementId = "aif-c01-141-190";
  const anchor = `announcement:${announcementId}`;
  for (const [prefix, , pages, Updates] of localizedPages) {
    const section = sectionMarkup(renderToStaticMarkup(createElement(pages[3])));
    expect(regionIds(section).filter((id) => id === anchor)).toHaveLength(1);
    expect(section).toContain(`href="${prefix}/updates#${anchor}"`);
    const updates = renderToStaticMarkup(createElement(Updates));
    const matches = [...updates.matchAll(new RegExp(`<article id="${anchor}"`, "g"))];
    expect(matches).toHaveLength(1);
    const announcement = updates.slice(matches[0].index).split("</article>")[0];
    expect(announcement).toContain(`data-first-publication-id="${announcementId}"`);
  }
});

function update(id: string, category: UpdateItem["category"], hrefs: string[], eventKind: UpdateItem["eventKind"] = "new"): UpdateItem {
  return {
    id, category, title: id, summary: "Update summary", date: "2026-12-11", dateLabel: "announced",
    links: hrefs.map((href) => ({ href, label: href })), eventKind, changeNotes: { status: "not-applicable" },
  };
}

it("uses exact declared announcement links, not matching category words in the title or near-match URLs", () => {
  const input = [
    update("announcement:site-feature-glossary", "feature", ["/en/terms", "/en/questions/saa"], "update"),
    update("announcement:terms-unrelated", "question-bank", ["/en/questions-editor", "/en/terms-and-conditions"], "update"),
    update("announcement:new-cross-linked", "question-bank", ["/en/terms", "/en/questions/clf"]),
    update("announcement:cross-language", "question-bank", ["/zh/terms", "/zh/questions/saa"], "update"),
    update("announcement:cross-section-correction", "question-bank", ["/en/questions/saa", "/en/terms"], "update"),
    update("announcement:glossary-addition", "glossary", ["/en/terms", "/en/comparisons"]),
  ];

  expect(selectSectionUpdates(input, "glossary", "en").map(({ id, href }) => [id, href])).toEqual([
    ["announcement:cross-section-correction", "/en/updates#announcement:cross-section-correction"],
    ["announcement:glossary-addition", "/en/updates#announcement:glossary-addition"],
  ]);
  expect(selectSectionUpdates(input, "questions", "en").map(({ id }) => id)).toEqual([
    "announcement:new-cross-linked", "announcement:cross-section-correction",
  ]);
  expect(selectSectionUpdates(input, "comparison", "en")).toEqual([]);
});

it("takes only the original order's first two unique, same-locale article destinations", () => {
  const first = update("comparison:cmp-001", "comparison", ["/zh/comparisons/first"], "update");
  const input = [
    update("comparison:cmp-000", "comparison", ["/en/comparisons/not-zh"]),
    update("comparison:cmp-redirect", "comparison", ["/zh/comparisons/"]),
    update("architecture:arc-001", "architecture", ["/zh/comparisons/wrong-kind"]),
    first,
    first,
    update("comparison:duplicate-stable-url", "comparison", ["/zh/comparisons/first"]),
    update("comparison:cmp-002", "comparison", ["/zh/comparisons/second"]),
    update("comparison:cmp-003", "comparison", ["/zh/comparisons/third"]),
  ];
  expect(selectSectionUpdates(input, "comparison", "zh").map(({ id, href, eventKind }) => [id, href, eventKind]))
    .toEqual([
      ["comparison:cmp-001", "/zh/comparisons/first", "update"],
      ["comparison:cmp-002", "/zh/comparisons/second", "new"],
    ]);
});

it("keeps the aggregator's same-day ID ordering and never recovers draft, future, noindex, missing or sealed records", () => {
  const article = (slug: string, overrides: Partial<ArticleTranslation> = {}): ArticleCandidate => {
    const translation = {
      id: slug, slug, title: slug, summary: "Summary", publishedAt: "2026-12-11",
      published: true, noIndex: false, bodyPresent: true, ...overrides,
    };
    return { kind: "comparison", id: slug, slug, translations: { ja: translation, en: translation, zh: translation } };
  };
  const missing = article("missing-translation");
  delete missing.translations.en;
  const articles = [
    article("second"), article("metadata-conflict", { metadataConflict: true }), article("draft", { published: false }),
    article("noindex", { noIndex: true }), article("first"), article("future", { publishedAt: "2026-12-12" }),
    article("empty-body", { bodyPresent: false }), missing, article("unpublished-route"),
  ];
  const { itemsByLocale } = aggregateUpdates({
    articles, announcements: [], today: "2026-12-11",
    isPublicPath: (path, locale) => !(path === "/comparisons/unpublished-route" && locale === "en"),
  });
  expect(itemsByLocale.zh.map(({ id }) => id)).toEqual(["comparison:first", "comparison:second"]);
  expect(selectSectionUpdates(itemsByLocale.zh, "comparison", "zh").map(({ id }) => id))
    .toEqual(["comparison:first", "comparison:second"]);
  const sealed = aggregateUpdates({
    articles, announcements: [], today: "2026-12-11", isPublicPath: (_, locale) => locale === "ja",
  });
  expect(selectSectionUpdates(sealed.itemsByLocale.ja, "comparison", "ja")).toEqual([]);
});

const blogPages = [
  ["ja", "", "このセクションの最新情報", "最新記事", JaBlog],
  ["en", "/en", "Recent updates in this section", "Latest articles", EnBlog],
  ["zh", "/zh", "本區最新更新", "最新文章", ZhBlog],
] as const;

it.each(blogPages)("renders the two localized %s blog updates between the hero and full list", (locale, prefix, heading, listHeading, Page) => {
  // Restore only blog-009 to its recorded Dec 11 snapshot. The Dec 30 revision
  // did not yet exist; preserve the historical Nov 21 correction.
  const historical = structuredClone(articleSources.readArticleCandidates());
  const blog009 = historical.find(({ kind, id }) => kind === "blog" && id === "blog-009");
  for (const translation of Object.values(blog009?.translations ?? {})) {
    translation.updatedAt = "2026-11-21";
    if (translation.correctionNotes) {
      translation.correctionNotes.entries = translation.correctionNotes.entries.filter(({ date }) => date === "2026-11-21");
    }
  }
  const readHistory = vi.spyOn(articleSources, "readArticleCandidates").mockReturnValue(historical);
  onTestFinished(() => { readHistory.mockRestore(); });
  const html = renderToStaticMarkup(createElement(Page));
  const region = sectionMarkup(html);
  const dates = getDictionary(locale).updates.dates;
  expect(regionIds(region)).toEqual(["blog:blog-028", "blog:blog-009"]);
  expect(region).toContain('data-section-updates="blog"');
  expect(region).toContain(heading);
  expect([...region.matchAll(/href="([^"]+)"/g)].map(([, href]) => href)).toEqual([
    prefix + "/blog/lambda-durable-execution-pause-resume",
    prefix + "/blog/clf-iam-basics",
  ]);
  expect(region).toContain(`>${dates.published}</span><time dateTime="2026-12-11">2026-12-11</time>`);
  expect(region).toContain(`>${dates.updated}</span><time dateTime="2026-11-21">2026-11-21</time>`);
  expect(html.indexOf("</section>")).toBeLessThan(html.indexOf(region));
  expect(html.indexOf(region)).toBeLessThan(html.indexOf(`>${listHeading}</h2>`));
});

it("renders no blog update heading or container before there are any dated records", () => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2000-01-01");
  const html = renderToStaticMarkup(createElement(ZhBlog));
  expect(sectionMarkup(html)).toBe("");
  expect(html).not.toContain("本區最新更新");
  expect(html).toContain("最新文章");
});

it("uses the shared effective date, tie order and update labels for blog entries", () => {
  const article = (id: string, publishedAt: string, updatedAt?: string): ArticleCandidate => {
    const translation = {
      id, slug: id, title: id, summary: "Summary", publishedAt, updatedAt,
      published: true, noIndex: false, bodyPresent: true,
    };
    return { kind: "blog", id, slug: id, translations: { ja: translation, en: translation, zh: translation } };
  };
  const articles = [
    article("blog-b", "2026-12-10", "2026-12-11"),
    article("blog-a", "2026-12-11"),
    article("blog-c", "2026-12-10"),
    article("blog-future", "2026-12-12"),
  ];
  const inventoryAt = (today: string) => aggregateUpdates({
    articles, announcements: [], today, isPublicPath: () => true,
  }).itemsByLocale.en;

  expect(selectSectionUpdates(inventoryAt("2026-12-11"), "blog", "en")).toMatchObject([
    { id: "blog:blog-a", date: "2026-12-11", dateLabel: "published", href: "/en/blog/blog-a" },
    { id: "blog:blog-b", date: "2026-12-11", dateLabel: "updated", href: "/en/blog/blog-b" },
  ]);
  expect(selectSectionUpdates(inventoryAt("2026-12-10"), "blog", "en")).toMatchObject([
    { id: "blog:blog-c", date: "2026-12-10", dateLabel: "published", href: "/en/blog/blog-c" },
  ]);
  expect(selectSectionUpdates(inventoryAt("2026-12-09"), "blog", "en")).toEqual([]);
});

it("renders the SAA 109–158 notice only in the current fixture without inventing a publication date", () => {
  const anchor = "announcement:saa-c03-109-158";
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-21");
  for (const [, , , Updates] of localizedPages) {
    expect(renderToStaticMarkup(createElement(Updates))).not.toContain(`id="${anchor}"`);
  }
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-22");
  for (const [prefix, , , Updates] of localizedPages) {
    const html = renderToStaticMarkup(createElement(Updates));
    const card = html.match(/<article id="announcement:saa-c03-109-158"[\s\S]*?<\/article>/)?.[0] ?? "";
    expect(card).toContain('data-first-publication-id="saa-c03-109-158"');
    expect(card).toContain(`href="${prefix}/questions/saa"`);
    expect(card).not.toContain("<time");
  }
});

it("renders the CLF 193–242 notice only in the current fixture without inventing a publication date", () => {
  const anchor = "announcement:clf-c02-193-242";
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-26");
  for (const [, , , Updates] of localizedPages) {
    expect(renderToStaticMarkup(createElement(Updates))).not.toContain(`id="${anchor}"`);
  }
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-27");
  for (const [prefix, , , Updates] of localizedPages) {
    const html = renderToStaticMarkup(createElement(Updates));
    const card = html.match(/<article id="announcement:clf-c02-193-242"[\s\S]*?<\/article>/)?.[0] ?? "";
    expect(card).toContain('data-first-publication-id="clf-c02-193-242"');
    expect(card).toContain(`href="${prefix}/questions/clf"`);
    expect(card).not.toContain("<time");
  }
});

it("renders the SAA 159–208 notice only in the current fixture without inventing a publication date", () => {
  const anchor = "announcement:saa-c03-159-208";
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-24");
  for (const [, , , Updates] of localizedPages) {
    expect(renderToStaticMarkup(createElement(Updates))).not.toContain(`id="${anchor}"`);
  }
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-25");
  for (const [prefix, , , Updates] of localizedPages) {
    const html = renderToStaticMarkup(createElement(Updates));
    const card = html.match(/<article id="announcement:saa-c03-159-208"[\s\S]*?<\/article>/)?.[0] ?? "";
    expect(card).toContain('data-first-publication-id="saa-c03-159-208"');
    expect(card).toContain(`href="${prefix}/questions/saa"`);
    expect(card).not.toContain("<time");
  }
});

it("renders the AIF 191–240 notice only in the current fixture without inventing a publication date", () => {
  const anchor = "announcement:aif-c01-191-240";
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-25");
  for (const [, , , Updates] of localizedPages) {
    expect(renderToStaticMarkup(createElement(Updates))).not.toContain(`id="${anchor}"`);
  }
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-26");
  for (const [prefix, , , Updates] of localizedPages) {
    const html = renderToStaticMarkup(createElement(Updates));
    const card = html.match(/<article id="announcement:aif-c01-191-240"[\s\S]*?<\/article>/)?.[0] ?? "";
    expect(card).toContain('data-first-publication-id="aif-c01-191-240"');
    expect(card).toContain(`href="${prefix}/questions/aif"`);
    expect(card).not.toContain("<time");
  }
});
