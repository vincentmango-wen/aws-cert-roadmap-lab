import { statSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { loadBlogContent } from "../../../app/(site)/blog/blog-content-loader";

const slug = "s3-tables-replication-cloudwatch-metrics";
const locales = ["ja", "en", "zh"] as const;
const dimensions = [
  "SourceRegion", "TableBucketName", "Namespace", "TableName",
  "DestinationTableBucketName", "DestinationRegion", "DestinationAccount",
];
const metrics = [
  "TableReplicationLatency", "TableUpdatesPendingReplication", "TableReplicationFailed",
];
const figures = ["location", "signals", "triage"];

it.each(locales)("keeps the same example, metrics, dimensions and learning links in %s", (locale) => {
  const article = loadBlogContent(locale, slug);
  const content = article?.content ?? "";
  expect(article?.frontmatter).toMatchObject({ postId: "blog-031", slug });
  for (const name of [...dimensions, ...metrics, "AWS/S3/Tables", "GetTableReplicationStatus"]) {
    expect(content).toContain(`\`${name}\``);
  }
  for (const value of ["Namespace=ALL", "Namespace=orders", "TableName=ALL", "TableName=events", "180", "300", "360"]) {
    expect(content).toContain(value);
  }
  const prefix = locale === "ja" ? "" : `/${locale}`;
  expect(content).toContain(`(${prefix}/terms/s3)`);
  expect(content).toContain(`(${prefix}/terms/cloudwatch)`);
  expect(content).toContain("2026/12/s3-tables-cloudwatch-metrics/");
  for (const name of ["s3-tables-replication-tables.html", "s3-tables-replication-metrics.html"]) {
    expect(content).toContain(`https://docs.aws.amazon.com/AmazonS3/latest/userguide/${name}`);
  }
  for (const figure of figures) {
    expect(content).toContain(`/images/blog/${slug}/${figure}.${locale}-240.jpg`);
  }
});

it("keeps all three graphical figures within the existing article and rendition budgets", () => {
  let total = 0;
  for (const figure of figures) {
    for (const locale of locales) {
      for (const width of [240, 288, 560]) {
        const file = join(process.cwd(), "public", "images", "blog", slug, `${figure}.${locale}-${width}.jpg`);
        const size = statSync(file).size;
        expect(size, file).toBeLessThanOrEqual((width === 560 ? 65 : 50) * 1024);
        total += size;
      }
    }
  }
  expect(total).toBeLessThanOrEqual(Math.floor(0.97 * 1024 * 1024));
});
