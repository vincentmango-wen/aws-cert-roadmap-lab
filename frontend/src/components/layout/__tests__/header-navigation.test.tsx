import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Header } from "../Header";

const context = vi.hoisted(() => ({ pathname: "/", localizedRoutesPublished: true }));

vi.mock("next/navigation", () => ({ usePathname: () => context.pathname }));
vi.mock("@/i18n/release-gate", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/i18n/release-gate")>(),
  get LOCALIZED_ROUTES_PUBLISHED() { return context.localizedRoutesPublished; },
}));

function renderHeader() {
  return renderToStaticMarkup(<Header blogLocales={{ "aws-cert-roadmap": ["ja", "en", "zh"] }} />);
}

beforeEach(() => {
  context.pathname = "/";
  context.localizedRoutesPublished = true;
});

describe("responsive site navigation", () => {
  it("renders a collapsed compact button and one shared region with an initial collapsed state", () => {
    const html = renderHeader();
    const toggles = [...html.matchAll(/<button\b[^>]*\baria-controls="([^"]+)"[^>]*>/g)];
    expect(toggles).toHaveLength(1);
    const [[button, panelId]] = toggles;
    expect(button).toContain('aria-expanded="false"');
    const panel = [...html.matchAll(/<[^/!][^>]*>/g)]
      .map(([tag]) => tag)
      .find((tag) => tag.includes(` id="${panelId}"`));
    expect(panel).toContain('data-expanded="false"');
    // At wide viewports the same region must be visible even before hydration.
    expect(panel).not.toMatch(/\shidden(?:=""|(?=\s|>))/);
  });

  it.each([
    ["/blog/aws-cert-roadmap", "", "ブログ"],
    ["/en/blog/aws-cert-roadmap", "/en", "Blog"],
    ["/zh/blog/aws-cert-roadmap", "/zh", "部落格"],
  ])("keeps exactly one primary link per destination and a localized current section on %s", (pathname, prefix, blogLabel) => {
    context.pathname = pathname;
    const html = renderHeader();
    const links = [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>[^<]*<\/a>/g)];
    for (const href of ["/", "/terms", "/comparisons", "/questions", "/architectures", "/blog", "/roadmap", "/contact"]) {
      const target = prefix ? `${prefix}${href === "/" ? "" : href}` : href;
      expect(links.filter(([, link]) => link === target)).toHaveLength(1);
    }
    const active = links.filter(([anchor]) => anchor.includes('aria-current="page"'));
    expect(active).toHaveLength(1);
    expect(active[0][1]).toBe(`${prefix}/blog`);
    expect(active[0][0]).toContain(`>${blogLabel}</a>`);
    expect(links.filter(([, href]) => href === "#main-content")).toHaveLength(1);
  });

  it("retains available language links only when localized routes are published", () => {
    context.pathname = "/blog/aws-cert-roadmap";
    const published = renderHeader();
    expect(published).toContain('href="/en/blog/aws-cert-roadmap"');
    expect(published).toContain('href="/zh/blog/aws-cert-roadmap"');

    context.localizedRoutesPublished = false;
    const sealed = renderHeader();
    expect(sealed).not.toContain('hrefLang=');
    expect(sealed).not.toContain('href="/en/blog/aws-cert-roadmap"');
    expect(sealed).not.toContain('href="/zh/blog/aws-cert-roadmap"');
  });
});

describe("search entry", () => {
  it.each([
    ["/", "/search", "検索"],
    ["/en", "/en/search", "Search"],
    ["/zh", "/zh/search", "搜尋"],
  ])("renders localized search text and an accessible link on %s", (pathname, destination, label) => {
    context.pathname = pathname;
    const link = renderHeader().match(new RegExp(`<a\\b(?=[^>]*href="${destination}")[^>]*>[\\s\\S]*?<\\/a>`))?.[0];
    expect(link).toContain(`aria-label="${label}"`);
    expect(link).toContain(`>${label}</span>`);
  });

  it.each(["/en", "/zh"])("does not expose the search link to sealed %s", (pathname) => {
    context.pathname = pathname;
    context.localizedRoutesPublished = false;
    expect(renderHeader()).not.toContain(`href="${pathname}/search"`);
  });
});
