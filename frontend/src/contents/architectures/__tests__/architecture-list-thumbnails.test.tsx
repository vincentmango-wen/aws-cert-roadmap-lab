import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { resolveDiagramPath } from "@/app/(site)/architectures/architecture-detail-data";
import { getArchitecturesPageData } from "@/app/(site)/architectures/architectures-page-data";
import { ArchitecturesListClient } from "@/components/architectures/ArchitecturesListClient";

describe("architecture list diagrams", () => {
  it.each(["ja", "en", "zh"] as const)("%s keeps all localized diagrams and detail links", (locale) => {
    const data = getArchitecturesPageData(locale);
    const markup = renderToStaticMarkup(<ArchitecturesListClient {...data} />);
    const cards = Array.from(markup.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g))
      .map((match) => match[1])
      .filter((card) => /href="[^"]*\/architectures\//.test(card) && card.includes("<h3"));
    expect(data.architectures.length).toBeGreaterThanOrEqual(13);
    const prefix = locale === "ja" ? "" : `/${locale}`;
    for (const architecture of data.architectures) {
      const card = cards.find((html) => html.includes(`href="${prefix}/architectures/${architecture.slug}"`));
      const diagram = resolveDiagramPath(locale, architecture)!;
      const ebs = architecture.slug === "ebs-multi-az-volume-failover";
      const expected = ebs ? diagram.replace(/\.jpg$/, ".thumb-640.webp") : diagram;
      const image = card?.match(/<img\b[^>]*>/)?.[0];
      expect(image).toContain(`src="${expected}"`);
      expect(image).toContain(data.detailLabels.diagramAltSuffix);
      expect(image).toContain('loading="lazy"');
      const thumbnailLink = Array.from(card!.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g))
        .find(([anchor]) => anchor.includes(image!))?.[0];
      expect(thumbnailLink).toContain(`href="${prefix}/architectures/${architecture.slug}"`);
      expect(existsSync(join(process.cwd(), "public", expected))).toBe(true);
      if (ebs) {
        const webp = readFileSync(join(process.cwd(), "public", expected));
        expect(webp.toString("ascii", 8, 12)).toBe("WEBP");
        expect(webp.length).toBeLessThan(32 * 1024);
        expect(existsSync(join(process.cwd(), "public", diagram))).toBe(true);
      }
    }
  });

  it("uses the whole card for text when no diagram exists", () => {
    const data = getArchitecturesPageData("ja");
    const architecture = { ...data.architectures[0]!, diagramPath: undefined };
    const markup = renderToStaticMarkup(
      <ArchitecturesListClient {...data} architectures={[architecture]} />,
    );
    const card = markup.match(/<article\b[^>]*>[\s\S]*?<\/article>/g)
      ?.find((article) => article.includes(`href="/architectures/${architecture.slug}"`) && article.includes("<h3"));
    expect(card).toBeDefined();
    expect(card).not.toContain("<img");
    expect(card).not.toContain("minmax(0,36%)");
  });
});
