import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadBlogContent } from "../../../app/(site)/blog/blog-content-loader";
import sitemap from "../../../app/sitemap";
import { parseCorrectionNotes } from "../../updates/corrections";
import { blogPosts } from "../blogPosts";

const slug = "lambda-concurrency-reserved-provisioned-sqs";
const destinations = ["/questions/dva-024", "/questions/dva-050", "/terms/lambda", "/terms/sqs", "/terms/cloudwatch", "/comparisons/lambda-invocation-modes", "/architectures/sqs-lambda-async-processing"];
const facts = ["StatusApi", "OrderWorker", "LIVE", "$LATEST", "MaximumConcurrency", "0.25", "36,000", "12", "8", "20", "24", "16", "48", "32", "60", "40", "BatchSize", "Timeout", "VisibilityTimeout", "ConcurrentExecutions", "Throttles", "ProvisionedConcurrencySpilloverInvocations", "ApproximateAgeOfOldestMessage", "ApproximateNumberOfMessagesVisible", "ApproximateNumberOfMessagesNotVisible"];
const sources = ["lambda-concurrency.html", "configuration-concurrency.html", "provisioned-concurrency.html", "services-sqs-scaling.html", "services-sqs-configure.html", "monitoring-metrics-types.html", "sqs-available-cloudwatch-metrics.html", "developer-associate-03-domain1.html", "developer-associate-03-domain4.html"];

describe.each(["zh", "ja", "en"] as const)("Lambda concurrency article %s", (locale) => {
  it("publishes the independent synthetic example with matching metadata and localized learning paths", () => {
    const article = loadBlogContent(locale, slug);
    expect(article?.frontmatter).toMatchObject({ postId: "blog-032", slug, published: true, publishedAt: "2026-12-31", updatedAt: "2026-12-31" });
    expect(blogPosts.find((post) => post.slug === slug)?.examCodes).toEqual(["DVA-C03"]);
    const content = article!.content;
    for (const fact of facts) expect(content).toContain(fact);
    for (const source of sources) expect(content).toContain(source);
    const prefix = locale === "ja" ? "" : `/${locale}`;
    const paths = new Set(sitemap().map((entry) => new URL(entry.url).pathname));
    for (const dest of destinations) {
      expect(content).toContain(`](${prefix}${dest})`);
      expect(paths.has(prefix + dest)).toBe(true);
    }
    expect(paths.has(`${prefix}/blog/${slug}`)).toBe(true);
    expect(parseCorrectionNotes(content, locale)).toMatchObject({entries: [], errors: []});
    const figures = [...content.matchAll(/!\[([^\]]+)\]\(([^)]+)\)/g)];
    expect(figures.map((match) => match[2])).toEqual(["capacity", "queues"].map((figure) => `/images/blog/${slug}/${figure}.${locale}-240.jpg`));
    for (const figure of figures) expect(figure[1].length).toBeGreaterThan(30);
  });

  it("supplies all six bounded JPEG renditions", () => {
    for (const figure of ["capacity", "queues"]) {
      for (const width of [240, 288, 560]) {
        const file = fs.readFileSync(path.join(process.cwd(), "public/images/blog", slug, `${figure}.${locale}-${width}.jpg`));
        expect(file.subarray(0, 2).toString("hex")).toBe("ffd8");
        expect(file.length).toBeLessThanOrEqual((width === 560 ? 65 : 50) * 1024);
      }
    }
  });
});
