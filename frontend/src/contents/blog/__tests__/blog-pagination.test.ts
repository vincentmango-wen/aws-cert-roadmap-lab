import { describe, expect, it } from "vitest";
import {
  BLOG_POSTS_PER_PAGE,
  getBlogListAlternateLocales,
  getBlogListPath,
  getBlogPageData,
  getBlogPageParams,
  getBlogPaginationLocaleMap,
  getBlogPaginatedMetadata,
} from "@/app/(site)/blog/blog-page-data";
import { getPublishedBlogPosts } from "@/app/(site)/blog/blog-detail-data";
import sitemap, { getBlogPaginationSitemapRoutes, getBlogSitemapRoutes } from "@/app/sitemap";
import { isPublishedLocale } from "@/i18n/release-gate";
import { createAbsoluteUrl, createPageMetadata } from "@/lib/seo";

describe.each(["ja", "en", "zh"] as const)("%s blog pagination", (locale) => {
  const prefix = locale === "ja" ? "" : `/${locale}`;

  it("keeps the existing order, emits no page-1 alias, and has no gaps or duplicates", () => {
    const published = getPublishedBlogPosts(locale);
    const pageCount = Math.ceil(published.length / BLOG_POSTS_PER_PAGE);
    const params = getBlogPageParams(locale);
    expect(params.map(({ pageNumber }) => Number(pageNumber))).toEqual(
      Array.from({ length: pageCount - 1 }, (_, i) => i + 2),
    );
    expect(getBlogListPath(locale, 1)).toBe(`${prefix}/blog`);

    const posts = [1, ...params.map(({ pageNumber }) => Number(pageNumber))].flatMap((page) => {
      const data = getBlogPageData(locale, page);
      expect(data?.page).toBe(page);
      expect(data?.totalPosts).toBe(published.length);
      expect(data?.totalPages).toBe(pageCount);
      expect(data?.visibleRange).toEqual({
        start: (page - 1) * BLOG_POSTS_PER_PAGE + 1,
        end: Math.min(page * BLOG_POSTS_PER_PAGE, published.length),
      });
      expect(data?.posts.length).toBeLessThanOrEqual(BLOG_POSTS_PER_PAGE);
      return data?.posts ?? [];
    });
    expect(posts.map(({ slug }) => slug)).toEqual(published.map(({ slug }) => slug));
    expect(new Set(posts.map(({ slug }) => slug)).size).toBe(published.length);
    for (const page of [-1, 0, 2.5, Infinity, pageCount + 1]) {
      expect(getBlogPageData(locale, page)).toBeNull();
    }
  });

  it("serves a self-canonical page 2 with only existing, published locale alternates", () => {
    const metadata = createPageMetadata(getBlogPaginatedMetadata(locale, 2));
    expect(metadata.alternates?.canonical).toBe(createAbsoluteUrl(`${prefix}/blog/page/2`));
    expect(metadata.robots).toMatchObject({
      index: isPublishedLocale(locale),
      follow: isPublishedLocale(locale),
    });
    if (isPublishedLocale(locale)) {
      const languageNames = { ja: "ja", en: "en", zh: "zh-Hant" } as const;
      expect(metadata.alternates?.languages).toEqual(Object.fromEntries([
        ...getBlogListAlternateLocales(2).map((language) => [
          languageNames[language],
          createAbsoluteUrl(getBlogListPath(language, 2)),
        ]),
        ["x-default", createAbsoluteUrl("/blog/page/2")],
      ]));
    } else {
      expect(metadata.alternates?.languages).toBeUndefined();
    }
    expect(getBlogPaginationLocaleMap()["page/2"]).toEqual(getBlogListAlternateLocales(2));
    expect(getBlogListAlternateLocales(Number.MAX_SAFE_INTEGER)).toEqual([]);
  });
});

it("keeps every eligible article in the sitemap while excluding all pagination URLs", () => {
  const paths = new Set(sitemap().map(({ url }) => new URL(url).pathname));
  expect([...paths].some((pathname) => /\/blog\/page\//.test(pathname))).toBe(false);
  for (const { pathname, availableLocales } of getBlogSitemapRoutes()) {
    for (const locale of availableLocales ?? []) {
      expect(paths.has(`${locale === "ja" ? "" : `/${locale}`}${pathname}`)).toBe(true);
    }
  }
});

it("can opt into sitemap coverage for the existing locale pages only", () => {
  const routes = getBlogPaginationSitemapRoutes(true);
  expect(routes.some(({ pathname }) => pathname === "/blog/page/1")).toBe(false);
  expect(routes.find(({ pathname }) => pathname === "/blog/page/2")?.availableLocales)
    .toEqual(getBlogListAlternateLocales(2));
  expect(routes.every(({ availableLocales }) => (availableLocales?.length ?? 0) > 0)).toBe(true);
});

it("omits an alternate if that locale does not have enough articles for the same page", () => {
  const articleLocales = Object.fromEntries(Array.from({ length: 21 }, (_, index) => [
    `fixture-${index}`,
    index < 10 ? ["ja", "en", "zh"] as const : index < 20 ? ["ja", "zh"] as const : ["ja"] as const,
  ]));
  const pages = getBlogPaginationLocaleMap(Object.fromEntries(Object.entries(articleLocales)
    .map(([slug, availableLocales]) => [slug, [...availableLocales]])));
  expect(pages["page/2"]).toEqual(isPublishedLocale("zh") ? ["ja", "zh"] : ["ja"]);
  expect(pages["page/3"]).toEqual(["ja"]);
});
