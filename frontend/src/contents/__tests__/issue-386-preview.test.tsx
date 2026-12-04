import { afterEach, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ComparisonDetailContent } from "@/components/comparisons/ComparisonDetailContent";
import { UpdatesPage } from "@/components/updates/UpdatesPage";
import SiteGroupLayout from "@/app/(site)/layout";
import { getComparisons, getPublishedComparisons, getComparisonBySlug, getComparisonStaticParams } from "@/app/(site)/comparisons/comparison-detail-data";
import { getUpdatesInventory } from "../updates";
import { announcements } from "../updates/announcements";
import { readArticleCandidates } from "../updates/article-sources";

// Use historical draft-shaped inputs to preserve the exact old Preview gate
// regression after the real records become eligible for publication.
vi.mock("../../../contents/comparisons/comparisons.en.json", async (importOriginal) => {
  const source = await importOriginal<{ default: typeof import("../../../contents/comparisons/comparisons.en.json") }>();
  return { default: source.default.map((entry) => entry.slug === "sqs-standard-vs-fifo"
    ? { ...entry, published: false, publishedAt: "" } : entry) };
});
vi.mock("../../../contents/comparisons/comparisons.ja.json", async (importOriginal) => {
  const source = await importOriginal<{ default: typeof import("../../../contents/comparisons/comparisons.ja.json") }>();
  return { default: source.default.map((entry) => entry.slug === "sqs-standard-vs-fifo"
    ? { ...entry, published: false, publishedAt: "" } : entry) };
});
vi.mock("../../../contents/comparisons/comparisons.zh.json", async (importOriginal) => {
  const source = await importOriginal<{ default: typeof import("../../../contents/comparisons/comparisons.zh.json") }>();
  return { default: source.default.map((entry) => entry.slug === "sqs-standard-vs-fifo"
    ? { ...entry, published: false, publishedAt: "" } : entry) };
});
vi.mock("../updates/announcements", async (importOriginal) => {
  const source = await importOriginal<typeof import("../updates/announcements")>();
  return { announcements: source.announcements.map((entry) => entry.id === "waf-pricing-correction"
    ? { ...entry, published: false, date: "" } : entry) };
});
vi.mock("../updates/article-sources", async (importOriginal) => {
  const source = await importOriginal<typeof import("../updates/article-sources")>();
  return { ...source, readArticleCandidates: (...args: Parameters<typeof source.readArticleCandidates>) =>
    source.readArticleCandidates(...args).map((entry) => {
      if (entry.id !== "cmp-016" || entry.kind !== "comparison") return entry;
      const draft = structuredClone(entry);
      for (const locale of ["en", "ja", "zh"] as const) {
        const translation = draft.translations[locale];
        if (translation) Object.assign(translation, { published: false, publishedAt: "" });
      }
      return draft;
    }) };
});

const locales = ["zh", "en", "ja"] as const;
const slug = "sqs-standard-vs-fifo";
const branch = "codex/386-waf-sqs-content";
const ids = ["announcement:waf-pricing-correction", "comparison:cmp-016"];
function environment(platform = "1", target = "preview", ref = branch) {
  vi.stubEnv("VERCEL", platform);
  vi.stubEnv("VERCEL_ENV", target);
  vi.stubEnv("VERCEL_GIT_COMMIT_REF", ref);
  vi.stubEnv("UPDATES_BUILD_DATE", "2026-11-29");
}
afterEach(() => vi.unstubAllEnvs());

it.each(locales)("exposes the approved %s comparison and two updates only in the issue Preview", (locale) => {
  environment();
  const raw = structuredClone(getComparisons(locale));
  const rawAnnouncements = structuredClone(announcements);
  const rawArticles = readArticleCandidates();
  const publishedBefore = raw.filter((value) => value.published).map((value) => value.slug);
  expect(getPublishedComparisons(locale).map((value) => value.slug)).toEqual([...publishedBefore, slug]);
  expect(getComparisonBySlug(locale, slug)?.content).toContain("A1 → A2");
  expect(getComparisonStaticParams(locale)).toContainEqual({ comparisonSlug: slug });
  const items = getUpdatesInventory().itemsByLocale[locale];
  for (const id of ids) {
    const matches = items.filter((value) => value.id === id);
    expect(matches).toHaveLength(1);
    expect(matches[0].date).toBe("2026-11-29");
  }
  const prefix = locale === "ja" ? "" : `/${locale}`;
  expect(items.find((value) => value.id === ids[1])?.links[0].href).toBe(`${prefix}/comparisons/${slug}`);
  expect(getComparisons(locale)).toEqual(raw);
  expect(announcements).toEqual(rawAnnouncements);
  expect(readArticleCandidates()).toEqual(rawArticles);
});

it.each([
  ["", "", ""], ["1", "production", branch], ["1", "development", branch],
  ["1", "preview", "dev"], ["1", "preview", "master"], ["1", "preview", "codex/other"],
  ["", "preview", branch], ["1", "", branch], ["1", "preview", ""],
])("keeps drafts hidden for platform=%s target=%s ref=%s", (platform, target, ref) => {
  environment(platform, target, ref);
  for (const locale of locales) {
    expect(getComparisonBySlug(locale, slug)).toBeNull();
    expect(getComparisonStaticParams(locale)).not.toContainEqual({ comparisonSlug: slug });
    expect(getUpdatesInventory().itemsByLocale[locale].filter((value) => ids.includes(value.id))).toEqual([]);
  }
  expect(renderToStaticMarkup(<SiteGroupLayout>Existing page</SiteGroupLayout>)).not.toContain("data-issue-386-preview");
});

it.each(locales)("keeps the %s shared layout clear while labeling only affected review pages", (locale) => {
  environment();
  expect(renderToStaticMarkup(<SiteGroupLayout>Homepage</SiteGroupLayout>)).not.toContain("data-issue-386-preview");
  const comparison = getComparisonBySlug(locale, slug)!;
  const updates = getUpdatesInventory().itemsByLocale[locale];
  const detailHtml = renderToStaticMarkup(<ComparisonDetailContent locale={locale} comparison={comparison} />);
  const updatesHtml = renderToStaticMarkup(<UpdatesPage locale={locale} items={updates} />);
  for (const html of [detailHtml, updatesHtml]) {
    expect(html).toContain("data-issue-386-preview");
    for (const phrase of ["未發布內容預覽", "Unpublished content preview", "未公開コンテンツのプレビュー", "2026-11-29"]) expect(html).toContain(phrase);
    for (const lang of ["zh-Hant", "en", "ja"]) expect(html).toContain(`lang="${lang}"`);
  }
  const other = getComparisonBySlug(locale, "sns-vs-sqs-vs-eventbridge")!;
  expect(renderToStaticMarkup(<ComparisonDetailContent locale={locale} comparison={other} />)).not.toContain("data-issue-386-preview");
  expect(renderToStaticMarkup(<UpdatesPage locale={locale} items={updates.filter((item) => !ids.includes(item.id))} />)).not.toContain("data-issue-386-preview");
});
