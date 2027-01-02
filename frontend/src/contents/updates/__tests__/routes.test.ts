import { beforeIssue443Corrections } from "./fixtures/article-dates-before-issue-443";
import { beforeIssue365Corrections } from "./fixtures/blog-dates-before-issue-365";
import * as articleSources from "../article-sources";
import { beforeIssue348Corrections } from "./fixtures/architecture-dates-before-issue-348";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import JaUpdates, { metadata as jaMetadata } from "@/app/(site)/updates/page";
import EnUpdates, { metadata as enMetadata } from "@/app/(site)/en/updates/page";
import ZhUpdates, { metadata as zhMetadata } from "@/app/(site)/zh/updates/page";
import JaHome from "@/app/(site)/page";
import EnHome from "@/app/(site)/en/page";
import ZhHome from "@/app/(site)/zh/page";
import sitemap from "@/app/sitemap";
import { getDictionary } from "@/i18n/dictionaries";
import { createLocalizedPath } from "@/i18n/locales";
import { getUpdatesInventory } from "../index";
import { selectSectionUpdates } from "../section-updates";
import * as perAnnouncement from "../per-announcement";
import { announcements } from "../announcements";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.doUnmock("@/i18n/release-gate"); vi.resetModules(); });
const ids = (html: string) => [...html.matchAll(/data-update-id="([^"]+)"/g)].map((match) => match[1]);
it.each([["ja", JaUpdates, JaHome], ["en", EnUpdates, EnHome], ["zh", ZhUpdates, ZhHome]] as const)("shows the certification announcement on Updates and home in %s", (locale, Page, Home) => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-03");
  const readAnnouncements = perAnnouncement.readPerAnnouncement;
  vi.spyOn(perAnnouncement, "readPerAnnouncement").mockImplementation((files) => {
    const rows = readAnnouncements(files);
    // This historical homepage predates these undated first-deployment entries.
    rows.delete("clf-c02-193-242");
    rows.delete("clf-c02-243-292");
    rows.delete("aif-c01-141-190");
    rows.delete("aif-c01-191-240");
    rows.delete("issue-584-ecs");
    rows.delete("saa-c03-109-158");
    rows.delete("saa-c03-159-208");
    rows.delete("saa-c03-209-258");
    rows.delete("saa-c03-259-308");
    rows.delete("dva-c03-001-050");
    rows.delete("dva-c03-051-100");
    rows.delete("aif-c01-241-290");
    rows.delete("aif-c01-291-340");
    rows.delete("issue-622-clf-033-s3-https");
    rows.delete("issue-587-cloudtrail");
    rows.delete("issue-618-lambda-pricing");
    rows.delete("issue-618-fargate-pricing");
    rows.delete("issue-626-ebs-adaptive-volume-pricing");
    rows.delete("issue-649-aif-nova-canvas-retirement");
    rows.delete("issue-667-inspector-scan-coverage");
    rows.delete("issue-709-inspector-ecr-pricing");
    return rows;
  });
  for (const Component of [Page, Home]) {
    const html = renderToStaticMarkup(createElement(Component));
    expect(ids(html).filter(id => id === "announcement:aws-certification-overview")).toHaveLength(1);
    expect(html).toContain(`href="${locale === "ja" ? "" : `/${locale}`}/certifications"`);
  }
});
it.each([
  ["ja", JaUpdates, JaHome, jaMetadata, "/updates"],
  ["en", EnUpdates, EnHome, enMetadata, "/en/updates"],
  ["zh", ZhUpdates, ZhHome, zhMetadata, "/zh/updates"],
] as const)("renders the full inventory and metadata for %s", (locale, Page, Home, metadata, route) => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-11-12");
  const inventory = getUpdatesInventory();
  const items = inventory.itemsByLocale[locale];
  const html = renderToStaticMarkup(createElement(Page));
  expect(ids(html)).toEqual(items.map((item) => item.id));
  expect([...html.matchAll(/data-date-kind="effective"[^>]*>[^<]*<time dateTime="([^"]+)"/g)].map((match) => match[1])).toEqual(items.filter((item) => item.date).map((item) => item.date));
  expect([...html.matchAll(/data-date-kind="published"[^>]*>[\s\S]*?<time dateTime="([^"]+)"/g)].map((match) => match[1])).toEqual(items.filter((item) => item.eventKind === "update" && item.publishedAt).map((item) => item.publishedAt));
  expect(html).toContain(getDictionary(locale).updates.title);
  expect(ids(renderToStaticMarkup(createElement(Home)))).toEqual(items.slice(0, 5).map((item) => item.id));
  expect(metadata.title).toBe(getDictionary(locale).updates.title);
  expect(metadata.description).toBe(getDictionary(locale).updates.introduction);
  expect(metadata.alternates?.canonical).toMatch(new RegExp(`${route}$`));
  expect(Object.keys(metadata.alternates?.languages ?? {}).sort()).toEqual(["en", "ja", "x-default", "zh-Hant"]);
  for (const target of ["ja", "en", "zh"] as const) expect(createLocalizedPath(target, route)).toBe(target === "ja" ? "/updates" : `/${target}/updates`);
});
it("includes exactly three updates sitemap entries without fabricated modification dates", () => {
  const entries = sitemap().filter((item) => new URL(item.url).pathname.endsWith("/updates"));
  expect(entries.map((item) => new URL(item.url).pathname).sort()).toEqual(["/en/updates", "/updates", "/zh/updates"]);
  for (const entry of entries) expect(entry.lastModified).toBeUndefined();
});
it("honors sealed locale sitemap and robots behavior", async () => {
  vi.doMock("@/i18n/release-gate", () => ({ LOCALIZED_ROUTES_PUBLISHED: false, publishedLocales: ["ja"], isPublishedLocale: (locale: string) => locale === "ja", isSealedPathname: (pathname: string) => /^\/(en|zh)(\/|$)/.test(pathname) }));
  vi.resetModules();
  const sealedSitemap = (await import("@/app/sitemap")).default;
  expect(sealedSitemap().filter((item) => new URL(item.url).pathname.endsWith("/updates")).map((item) => new URL(item.url).pathname)).toEqual(["/updates"]);
  const sealed = await import("@/app/(site)/en/updates/page");
  expect(sealed.metadata.robots).toMatchObject({ index: false, follow: false });
});

it.each([
  ["ja", JaUpdates, JaHome, "/", "/updates", "「最新記事」と「最新コンテンツとお知らせ」を追加"],
  ["en", EnUpdates, EnHome, "/en", "/en/updates", "Introducing Latest Articles and Latest Content and Announcements"],
  ["zh", ZhUpdates, ZhHome, "/zh", "/zh/updates", "新增「最新文章」與「最新內容與公告」"],
] as const)("renders the complete feature announcement on home and full updates in %s", (locale, Page, Home, homePath, updatesPath, title) => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-11-13");
  vi.spyOn(perAnnouncement, "readPerAnnouncement").mockReturnValue(new Map());
  const historical = beforeIssue348Corrections(beforeIssue365Corrections(beforeIssue443Corrections(articleSources.readArticleCandidates())));
  // Restore cmp-001's June metadata so the fixed November inventory keeps its original entries.
  const cmp001 = historical.find(({ kind, id, slug }) => kind === "comparison" && id === "cmp-001" && slug === "s3-vs-ebs-vs-efs");
  for (const translation of Object.values(cmp001?.translations ?? {})) {
    translation.updatedAt = "2026-06-21";
    translation.correctionNotes = { entries: [], errors: [] };
  }
  vi.spyOn(articleSources, "readArticleCandidates").mockReturnValue(historical);
  const feature = announcements.find((value) => value.id === "latest-articles-and-updates");
  expect(feature).toBeDefined();
  if (!feature) return;
  const escapeText = (value: string) => renderToStaticMarkup(createElement("span", null, value)).slice(6, -7);
  for (const [Component, count] of [[Page, 53], [Home, 5]] as const) {
    const html = renderToStaticMarkup(createElement(Component));
    expect(ids(html)).toHaveLength(count);
    expect(ids(html).slice(0, 3)).toEqual(["announcement:latest-articles-and-updates", "announcement:saa-c03-051-060", "architecture:arc-007"]);
    expect(ids(html).filter((id) => id === "announcement:latest-articles-and-updates")).toHaveLength(1);
    const card = html.match(/<article id="announcement:latest-articles-and-updates"[\s\S]*?<\/article>/)?.[0];
    expect(card).toBeDefined();
    expect(card).toContain(escapeText(title));
    expect(card).toContain(escapeText(feature.translations[locale].summary));
    expect(card).toContain('data-event-kind="new"');
    expect(card).toContain('data-date-kind="effective"');
    expect(card).toContain('<time dateTime="2026-11-13">2026-11-13</time>');
    expect(card).toContain(getDictionary(locale).updates.dates.announced);
    expect(card).toContain('href="' + homePath + '"');
    expect(card).toContain('href="' + updatesPath + '"');
    for (const link of feature.links) expect(card).toContain(escapeText(link.labels[locale]));
    expect(card).not.toContain("data-change-notes");
    expect(card).not.toContain("#announcement:");
    expect(card).not.toContain("line-clamp");
  }
});

it.each([
  ["ja", JaUpdates, "SAA-C03 8問とCLF-C02 2問を追加"],
  ["en", EnUpdates, "8 new SAA-C03 and 2 new CLF-C02 practice questions"],
  ["zh", ZhUpdates, "新增 8 題 SAA-C03 與 2 題 CLF-C02 練習題"],
] as const)("publishes the combined #364 question-bank notice in %s", (locale, Page, title) => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-11-20");
  const html = renderToStaticMarkup(createElement(Page));
  const notices = html.match(/<article id="announcement:saa-c03-061-068-clf-c02-051-052"[\s\S]*?<\/article>/g) ?? [];
  expect(notices).toHaveLength(1);
  expect(notices[0]).toContain(title);
  expect(notices[0]).toContain(getDictionary(locale).updates.categories["question-bank"]);
  expect(notices[0]).toContain('data-event-kind="new"');
  expect(notices[0]).toContain('<time dateTime="2026-11-20">2026-11-20</time>');
  for (const exam of ["saa", "clf"]) {
    expect(notices[0]).toContain(`href="${createLocalizedPath(locale, `/questions/${exam}`)}"`);
  }
});

it.each([
  ["ja", JaUpdates, "問題集と用語集の Lambda タイムアウトの説明を訂正"],
  ["en", EnUpdates, "Lambda timeout correction in practice questions and the glossary"],
  ["zh", ZhUpdates, "更正題庫與用語集的 Lambda 逾時說明"],
] as const)("shows the Lambda learning content update in %s", (locale, Page, title) => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-11-22");
  const html = renderToStaticMarkup(createElement(Page));
  const cards = html.match(/<article id="announcement:lambda-event-functions-timeout-correction"[\s\S]*?<\/article>/g) ?? [];
  expect(cards).toHaveLength(1);
  expect(cards[0]).toContain(title);
  expect(cards[0]).toContain('data-event-kind="update"');
  expect(cards[0]).toContain('<time dateTime="2026-11-22">2026-11-22</time>');
  expect(cards[0]).toContain("2026-11-21");
  expect(cards[0]).toContain("2026-11-19");
  expect(cards[0]).toContain("saa-043");
  expect(cards[0]).toContain("Event Functions");
  for (const destination of ["/questions/clf", "/questions/saa", "/terms"]) {
    expect(cards[0]).toContain(`href="${createLocalizedPath(locale, destination)}"`);
  }
  expect(ids(html)).toContain("announcement:aif-c01-001-030");
});

it.each([["ja", JaUpdates, JaHome], ["en", EnUpdates, EnHome], ["zh", ZhUpdates, ZhHome]] as const)(
  "does not re-announce the current HTTP API editorial revision in %s",
  (locale, Page, Home) => {
    vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-20");
    const inventory = getUpdatesInventory().itemsByLocale[locale];
    const html = renderToStaticMarkup(createElement(Page));
    const entry = html.match(/<article id="blog:blog-018"[\s\S]*?<\/article>/g) ?? [];
    expect(entry).toHaveLength(1);
    expect(entry[0]).toContain('dateTime="2026-08-20"');
    expect(entry[0]).not.toContain("2026-12-20");
    expect(entry[0]).not.toContain("http-api-cors.html");
    expect(ids(renderToStaticMarkup(createElement(Home)))).not.toContain("blog:blog-018");
    expect(selectSectionUpdates(inventory, "blog", locale).map((item) => item.id)).not.toContain("blog:blog-018");
    const edited = articleSources.readArticleCandidates().find((article) => article.id === "blog-018");
    expect(edited?.translations[locale]).toMatchObject({
      updatedAt: "2026-12-20", correctionNotes: { errors: [], entries: [{ date: "2026-12-20" }] },
    });
  },
);

it.each([
  ["ja", JaUpdates, JaHome],
  ["en", EnUpdates, EnHome],
  ["zh", ZhUpdates, ZhHome],
] as const)("keeps the 014 quality rewrite out of public updates in %s", (locale, Page, Home) => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-20");
  const html = renderToStaticMarkup(createElement(Page));
  const cards = html.match(/<article id="blog:blog-014"[^>]*>[\s\S]*?<\/article>/g) ?? [];
  expect(cards).toHaveLength(1);
  expect(cards[0]).toContain('<time dateTime="2026-08-02">');
  expect(cards[0]).not.toContain("2026-12-20");
  expect(cards[0]).toContain('data-change-notes="missing"');
  const inventory = getUpdatesInventory().itemsByLocale[locale];
  expect(selectSectionUpdates(inventory, "blog", locale).map((item) => item.id)).not.toContain("blog:blog-014");
  expect(ids(renderToStaticMarkup(createElement(Home)))).not.toContain("blog:blog-014");
});

it.each([
  ["ja", JaUpdates, JaHome],
  ["en", EnUpdates, EnHome],
  ["zh", ZhUpdates, ZhHome],
] as const)("keeps the 024 quality rewrite out of public updates in %s", (locale, Page, Home) => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-20");
  const html = renderToStaticMarkup(createElement(Page));
  const cards = html.match(/<article id="blog:blog-024"[^>]*>[\s\S]*?<\/article>/g) ?? [];
  expect(cards).toHaveLength(1);
  expect(cards[0]).toContain('<time dateTime="2026-08-20">');
  expect(cards[0]).not.toContain("2026-12-20");
  expect(cards[0]).toContain('data-change-notes="missing"');
  const inventory = getUpdatesInventory().itemsByLocale[locale];
  expect(selectSectionUpdates(inventory, "blog", locale).map((item) => item.id)).not.toContain("blog:blog-024");
  expect(ids(renderToStaticMarkup(createElement(Home)))).not.toContain("blog:blog-024");
  const edited = articleSources.readArticleCandidates().find((article) => article.id === "blog-024");
  expect(edited?.translations[locale]).toMatchObject({
    publishedAt: "2026-06-07", updatedAt: "2026-12-20",
    correctionNotes: { errors: [], entries: [] },
  });
});

it.each([
  ["ja", JaUpdates],
  ["en", EnUpdates],
  ["zh", ZhUpdates],
] as const)("publishes only the supported CPU-credit correction for 010 in %s", (locale, Page) => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-12-20");
  const article = articleSources.readArticleCandidates().find(({ id }) => id === "blog-010");
  const notes = article?.translations[locale]?.correctionNotes?.entries;
  expect(notes?.map(({ date }) => date)).toEqual(["2026-11-21", "2026-12-20"]);
  const html = renderToStaticMarkup(createElement(Page));
  const cards = html.match(/<article id="blog:blog-010"[^>]*>[\s\S]*?<\/article>/g) ?? [];
  expect(cards).toHaveLength(1);
  expect(cards[0]).toContain('<time dateTime="2026-12-20">');
  expect(cards[0]).toContain('data-change-notes="available"');
  expect(cards[0]).toContain("viewing_metrics_with_cloudwatch.html#cpu-credit-metrics");
  expect(cards[0]).not.toContain("MonitoringLogData.html");
  expect(cards[0]).not.toContain("ec2-performance-status-checks");
});

it.each(["ja", "en", "zh"] as const)("keeps blog-027's public Updates date unchanged after its quiet revision in %s", (locale) => {
  vi.stubEnv("UPDATES_BUILD_DATE", "2027-01-01");
  const items = getUpdatesInventory().itemsByLocale[locale].filter((item) => item.id === "blog:blog-027");
  expect(items).toMatchObject([
    { date: "2026-12-29", publishedAt: "2026-11-20", eventKind: "update", dateLabel: "updated", changeNotes: { status: "missing" } },
  ]);
});
