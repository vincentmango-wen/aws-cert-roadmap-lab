import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { Footer } from "../Footer";

const context = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => context.pathname }));

const repository = "https://github.com/vincentmango-wen/aws-cert-roadmap-lab";

it.each([
  ["/", "", "ポートフォリオ"],
  ["/en", "/en", "Portfolio"],
  ["/zh", "/zh", "作品集"],
])("keeps only the GitHub repository in the footer portfolio for %s", (pathname, prefix, heading) => {
  context.pathname = pathname;
  const html = renderToStaticMarkup(<Footer />);
  const section = html.match(/<section aria-labelledby="footer-portfolio">([\s\S]*?)<\/section>/)?.[1] ?? "";
  expect(section).toContain('id="footer-portfolio"');
  expect(section).toContain(`>${heading}</h2>`);
  const links = [...section.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>[^<]*<\/a>/g)];
  expect(links.map(([, href]) => href)).toEqual([repository]);
  expect(links[0][0]).toContain(">GitHub</a>");
  expect(links[0][0]).toContain('target="_blank"');
  expect(links[0][0]).toContain('rel="noopener noreferrer"');
  expect(html).not.toMatch(/href="https?:\/\/(?:www\.)?(?:note\.com|x\.com)\//);
  expect(html).toContain(`href="${prefix}/updates"`);
  expect(html).toContain(`href="${prefix}/about"`);
});
