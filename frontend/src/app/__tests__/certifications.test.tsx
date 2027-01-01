import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { existsSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import styles from "@/components/certifications/certifications.module.css";

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

describe.each(["ja", "en", "zh"] as const)("certification route %s", (locale) => {
  it("omits unavailable-resource badges while preserving practice badges and guide copy", async () => {
    const { CertificationsPage } = await import("@/components/certifications/CertificationsPage");
    const { certificationUi } = await import("@/contents/certifications/data");
    const text = certificationUi[locale];
    const html = renderToStaticMarkup(<CertificationsPage locale={locale} />);
    expect(html).not.toContain(text.none);
    expect(html.split(`<span class="${styles.local}">${text.practice}</span>`)).toHaveLength(5);
    expect(html.split(`<p>${text.detailNone}</p>`)).toHaveLength(10);
  });

  it("places the overview entry after the hero and before learning steps", async () => {
    const prefix = locale === "ja" ? "" : `/${locale}`;
    const modulePath = `../(site)${prefix}/roadmap/page`;
    const { default: Page } = await import(modulePath);
    const html = renderToStaticMarkup(<Page />);
    const heroEnd = html.indexOf("</section>");
    const entry = html.indexOf(`href="${prefix}/certifications"`);
    const stepsStart = html.indexOf("<section", heroEnd + 1);
    expect(heroEnd).toBeGreaterThan(0);
    expect(entry).toBeGreaterThan(heroEnd);
    expect(entry).toBeLessThan(stepsStart);
  });

  it("emphasizes complete exam identifiers in both the index and guides", async () => {
    const prefix = locale === "ja" ? "" : `/${locale}`;
    const modulePath = `../(site)${prefix}/certifications/page`;
    const { default: Page } = await import(modulePath);
    const html = renderToStaticMarkup(<Page />);
    const codes = [...html.matchAll(/<span\b[^>]*style="background-color:#[A-Fa-f0-9]{6};color:#[A-Fa-f0-9]{6}"[^>]*>([A-Z]{3}-C[0-9]{2})<\/span>/g)].map(match => match[1]);
    expect(codes).toHaveLength(28);
    for (const code of ["CLF-C02", "AIF-C01", "SAA-C03", "DVA-C03", "SOA-C03", "MLA-C01", "MLA-C02"]) {
      expect(codes.filter(value => value === code)).toHaveLength(2);
    }
  });

  it("features exactly the four certifications with real localized practice links", async () => {
    const prefix = locale === "ja" ? "" : `/${locale}`;
    const modulePath = `../(site)${prefix}/certifications/page`;
    const { default: Page } = await import(modulePath);
    const html = renderToStaticMarkup(<Page />);
    const articles = [...html.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g)].map(match => match[0]);
    const featured = articles.filter(article => article.includes(`class="${styles.featured}"`));
    expect(featured).toHaveLength(4);
    for (const [id, exam] of [["cloud-practitioner", "clf"], ["ai-practitioner", "aif"], ["solutions-architect-associate", "saa"], ["developer-associate", "dva"]]) {
      const article = featured.find(value => value.includes(`aria-labelledby="${id}"`));
      expect(article).toContain(`href="${prefix}/questions/${exam}"`);
      expect(article).toContain(`class="${styles.cta}"`);
    }
    expect(html.split(`class="${styles.tile} ${styles.resourceTile}"`)).toHaveLength(5);
    expect(articles.filter(article => !article.includes(`class="${styles.featured}"`))).toHaveLength(9);
  });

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
