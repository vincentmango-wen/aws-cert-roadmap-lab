import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { loadBlogContent } from "../../../app/(site)/blog/blog-content-loader";
import { getBlogSitemapRoutes } from "../../../app/sitemap";

const slug = "elastic-beanstalk-cluster-mode-java";
const locales = ["ja", "en", "zh"] as const;

it.each(locales)("publishes matching, indexable Java Cluster guidance in %s", (locale) => {
  const article = loadBlogContent(locale, slug);
  const content = article?.content ?? "";
  expect(article?.frontmatter).toMatchObject({
    postId: "blog-030",
    slug,
    publishedAt: "2026-12-20",
    updatedAt: "2026-12-20",
  });
  const prefix = locale === "ja" ? "" : `/${locale}`;
  expect(getBlogSitemapRoutes().find(({ pathname }) => pathname === `/blog/${slug}`)?.availableLocales).toContain(locale);
  for (const term of ["codebuild", "ecr"]) expect(content).toContain(`(${prefix}/terms/${term})`);
  for (const source of ["beanstalk-cluster-app-versions.html", "monitoring-cluster-environments.html"]) {
    expect(content).toContain(`https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/${source}`);
  }
  for (const literal of ["ap-northeast-1", "DEMO-001", "PROCESSED", "UNPROCESSED", "version", "500"]) {
    expect(content).toContain(literal);
  }
  for (const figure of ["paths", "checks"]) {
    expect(content).toContain(`/images/blog/${slug}/${figure}.${locale}-240.jpg`);
  }
});

it("provides two figures in all supported responsive sizes without exceeding the article budget", () => {
  let total = 0;
  for (const figure of ["paths", "checks"]) {
    for (const locale of locales) {
      for (const width of [240, 288, 560]) {
        const file = join(process.cwd(), "public", "images", "blog", slug, `${figure}.${locale}-${width}.jpg`);
        expect(existsSync(file), file).toBe(true);
        const bytes = statSync(file).size;
        expect(bytes, file).toBeLessThanOrEqual((width === 560 ? 65 : 50)*1024);
        total += bytes;
      }
    }
  }
  expect(total).toBeLessThanOrEqual(Math.floor(0.97*1024*1024));
});
