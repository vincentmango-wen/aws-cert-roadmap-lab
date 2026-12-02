import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { existsSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

describe.each(["ja", "en", "zh"] as const)("certification route %s", (locale) => {
  it("renders a complete index and guides with native anchors and local resources", async () => {
    const prefix = locale === "ja" ? "" : `/${locale}`;
    expect(existsSync(path.join(process.cwd(), `src/app/(site)${prefix}/certifications/page.tsx`))).toBe(true);
    const modulePath = `../(site)${prefix}/certifications/page`;
    const { default: Page, metadata } = await import(modulePath);
    const html = renderToStaticMarkup(<Page />);
    expect((html.match(/<h1\b/g) ?? [])).toHaveLength(1);
    expect((html.match(/<article\b/g) ?? [])).toHaveLength(13);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const match of html.matchAll(/href="#([^"]+)"/g)) expect(ids).toContain(match[1]);
    expect(html).toContain('id="ai-practitioner"');
    expect(html).toContain(`href="${prefix}/questions/aif"`);
    expect(html).toContain(`href="${prefix}/roadmap"`);
    expect(html).toContain("ME1-C02");
    expect(html).toContain("2027-01-14");
    expect(metadata.alternates.canonical).toContain(`${prefix}/certifications`);
    expect(Object.keys(metadata.alternates.languages).sort()).toEqual(["en", "ja", "x-default", "zh-Hant"]);
    const roadmapPath = `../(site)${prefix}/roadmap/page`;
    const { default: Roadmap } = await import(roadmapPath);
    expect(renderToStaticMarkup(<Roadmap />)).toContain(`href="${prefix}/certifications"`);
  });
});

it("includes three reciprocal certification sitemap entries", async () => {
  const { default: sitemap } = await import("../sitemap");
  const items = sitemap().filter(item => item.url.endsWith("/certifications"));
  expect(items).toHaveLength(3);
  for (const item of items) expect(Object.keys(item.alternates?.languages ?? {}).sort()).toEqual(["en", "ja", "x-default", "zh-Hant"]);
});

it("respects sealed locales without changing the production publication flag", async () => {
  vi.doMock("../../i18n/release-gate", () => ({
    LOCALIZED_ROUTES_PUBLISHED: false, publishedLocales: ["ja"],
    isPublishedLocale: (locale: string) => locale === "ja",
    isSealedPathname: (pathname: string) => /^\/(en|zh)(\/|$)/.test(pathname),
  }));
  try {
    const { default: sitemap } = await import("../sitemap");
    expect(sitemap().filter(item => item.url.endsWith("/certifications"))).toHaveLength(1);
    const modulePath = "../../contents/certifications/metadata";
    const { certificationsMetadata } = await import(modulePath);
    expect(certificationsMetadata("zh").robots.index).toBe(false);
    expect(certificationsMetadata("en").robots.index).toBe(false);
    expect(certificationsMetadata("ja").robots.index).toBe(true);
  } finally { vi.doUnmock("../../i18n/release-gate"); }
});
