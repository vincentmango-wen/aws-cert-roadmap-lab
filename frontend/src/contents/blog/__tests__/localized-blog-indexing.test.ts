import { createHash } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { loadBlogContent } from "../../../app/(site)/blog/blog-content-loader";
import { createBlogDetailMetadataInput } from "../../../app/(site)/blog/blog-detail-data";
import sitemap, { getBlogSitemapRoutes } from "../../../app/sitemap";
import { createPageMetadata } from "../../../lib/seo";
import { parseCorrectionNotes } from "../../updates/corrections";
import { aggregateUpdates } from "../../updates/aggregate";
import { readArticleCandidates } from "../../updates/article-sources";
import { isPublicUpdatesPath } from "../../updates/index";

const previousSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
process.env.NEXT_PUBLIC_SITE_URL = "https://www.aws-cert-roadmap-lab.com";
afterAll(() => {
  if (previousSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
  else process.env.NEXT_PUBLIC_SITE_URL = previousSiteUrl;
});

const cases = [
  ["clf-shared-responsibility-model", "2026-12-29"],
  ["clf-aws-global-infrastructure", "2026-12-24"],
  ["clf-aws-pricing-basics", "2026-12-24"],
  ["clf-iam-basics", "2026-12-30"],
  ["clf-monitoring-cloudwatch-basics", "2026-12-20"],
  ["saa-multi-az-high-availability", "2026-12-27"],
  ["saa-vpc-public-private-subnet", "2026-12-28"],
  ["saa-s3-cloudfront-oac-design", "2026-12-24"],
  ["saa-database-selection-rds-dynamodb", "2026-12-20"],
  ["saa-decoupling-sqs-sns-eventbridge", "2027-01-02"],
  ["s3-beginner-object-storage", "2026-12-17"],
  ["lambda-beginner-serverless", "2026-12-18"],
  ["apigateway-beginner-http-api", "2026-12-20"],
  ["dynamodb-beginner-nosql", "2026-12-28"],
  ["cloudfront-beginner-cdn", "2026-12-25"],
  ["aws-portfolio-serverless-architecture", "2026-12-28"],
  ["aws-budgets-cost-guardrail", "2026-12-28"],
  ["github-actions-oidc-deploy", "2026-12-17"],
  ["serverless-contact-api-flow", "2026-12-20"],
  ["lambda-cloudwatch-logs-check", "2026-12-29"],
] as const;

describe.each(["en", "zh", "ja"] as const)("%s approved blog indexing", (locale) => {
  it.each(cases)("allows indexing of %s with its recorded publication and revision dates", (slug, updatedAt) => {
    const loaded = loadBlogContent(locale, slug);
    expect(loaded?.frontmatter.noIndex).toBe(false);
    const input = createBlogDetailMetadataInput(locale, slug);
    expect(input.publishedTime).toBe("2026-06-07");
    expect(input.modifiedTime).toBe(updatedAt);
    const metadata = createPageMetadata(input);
    expect(metadata.robots).toMatchObject({ index: true, follow: true });
    const pathname = `${locale === "ja" ? "" : `/${locale}`}/blog/${slug}`;
    expect(metadata.alternates?.canonical).toBe(`https://www.aws-cert-roadmap-lab.com${pathname}`);
    expect(getBlogSitemapRoutes().filter((entry) => entry.pathname === `/blog/${slug}`)).toHaveLength(1);
    const entries = sitemap().filter((entry) => new URL(entry.url).pathname === pathname);
    expect(entries).toHaveLength(1);
    expect(new Date(entries[0].lastModified!).toISOString().slice(0, 10)).toBe(updatedAt);
    expect(entries[0].alternates?.languages).toMatchObject({
      ja: `https://www.aws-cert-roadmap-lab.com/blog/${slug}`,
      en: `https://www.aws-cert-roadmap-lab.com/en/blog/${slug}`,
      "zh-Hant": `https://www.aws-cert-roadmap-lab.com/zh/blog/${slug}`,
    });
  });
});

it.each(["en", "zh", "ja"] as const)("keeps blog-001's original public date after the quiet editorial revision in %s", (locale) => {
  const slug = "aws-cloud-practitioner-roadmap";
  const loaded = loadBlogContent(locale, slug);
  expect(loaded?.frontmatter).toMatchObject({ postId: "blog-001", publishedAt: "2026-06-01", updatedAt: "2026-12-30", noIndex: false });
  expect(createBlogDetailMetadataInput(locale, slug)).toMatchObject({ publishedTime: "2026-06-01", modifiedTime: "2026-12-30" });
  expect(parseCorrectionNotes(loaded?.content ?? "", locale)).toMatchObject({ entries: [], errors: [] });
  const path = (locale === "ja" ? "" : `/${locale}`) + `/blog/${slug}`;
  const route = sitemap().find((entry) => new URL(entry.url).pathname === path);
  expect(route).toBeDefined();
  expect(new Date(route!.lastModified!).toISOString().slice(0, 10)).toBe("2026-12-30");
  const articles = readArticleCandidates();
  const article = articles.find((entry) => entry.kind === "blog" && entry.id === "blog-001");
  expect(article?.publicUpdatesDate).toBe("2026-06-01");
  const inventory = aggregateUpdates({ articles, announcements: [], today: "2026-12-30", isPublicPath: (target, language) => isPublicUpdatesPath(target, language, articles) });
  expect(inventory.itemsByLocale[locale].filter((entry) => entry.id === "blog:blog-001")).toMatchObject([
    { date: "2026-06-01", publishedAt: "2026-06-01", eventKind: "new", dateLabel: "published", changeNotes: { status: "not-applicable" } },
  ]);
});

it("retains 81 prior blog URLs and 15 localized URLs for Lambda, sign-in, Cluster, S3 Tables, and concurrency", () => {
  const entries = sitemap().filter((entry) => new URL(entry.url).pathname.includes("/blog/"));
  const priorSlug = "agentcore-guardrails-vs-tool-authorization";
  const priorPaths = [`/blog/${priorSlug}`, `/en/blog/${priorSlug}`, `/zh/blog/${priorSlug}`];
  const slug = "lambda-durable-execution-pause-resume";
  const newPaths = [
    "/blog/lambda-durable-execution-pause-resume",
    "/en/blog/lambda-durable-execution-pause-resume",
    "/zh/blog/lambda-durable-execution-pause-resume",
  ];
  const signInSlug = "aws-login-sign-in-duration-vs-sts-session";
  const signInPaths = ["", "/en", "/zh"].map((prefix) => `${prefix}/blog/${signInSlug}`);
  const clusterSlug = "elastic-beanstalk-cluster-mode-java";
  const clusterPaths = ["", "/en", "/zh"].map((prefix) => `${prefix}/blog/${clusterSlug}`);
  const s3TablesSlug = "s3-tables-replication-cloudwatch-metrics";
  const s3TablesPaths = ["", "/en", "/zh"].map((prefix) => `${prefix}/blog/${s3TablesSlug}`);
  const paths = entries.map((entry) => new URL(entry.url).pathname);
  const concurrencySlug = "lambda-concurrency-reserved-provisioned-sqs";
  const concurrencyPaths = ["", "/en", "/zh"].map((prefix) => `${prefix}/blog/${concurrencySlug}`);
  const ecrArtifactsSlug = "ecr-image-tags-digests-lifecycle";
  const ecrArtifactsPaths = ["", "/en", "/zh"].map((prefix) => `${prefix}/blog/${ecrArtifactsSlug}`);
  const existingPaths = paths.filter((pathname) =>
    !newPaths.includes(pathname) && !signInPaths.includes(pathname) && !clusterPaths.includes(pathname) && !s3TablesPaths.includes(pathname) && !concurrencyPaths.includes(pathname) && !ecrArtifactsPaths.includes(pathname),
  );
  expect(existingPaths.filter((pathname) => pathname.endsWith(`/${priorSlug}`)).sort()).toEqual(priorPaths.sort());
  expect(existingPaths.filter((pathname) => !priorPaths.includes(pathname))).toHaveLength(78);
  expect(existingPaths).toHaveLength(81);
  expect(paths.filter((pathname) => pathname.endsWith(`/${slug}`)).sort()).toEqual(newPaths.sort());
  expect(paths.filter((pathname) => pathname.endsWith(`/${signInSlug}`)).sort()).toEqual(signInPaths.sort());
  expect(paths.filter((pathname) => pathname.endsWith(`/${clusterSlug}`)).sort()).toEqual(clusterPaths.sort());
  expect(paths.filter((pathname) => pathname.endsWith(`/${s3TablesSlug}`)).sort()).toEqual(s3TablesPaths.sort());
  expect(paths.filter((pathname) => pathname.endsWith(`/${concurrencySlug}`)).sort()).toEqual(concurrencyPaths.sort());
  expect(paths.filter((pathname) => pathname.endsWith(`/${ecrArtifactsSlug}`)).sort()).toEqual(ecrArtifactsPaths.sort());
  expect(entries).toHaveLength(99);
  expect(new Set(entries.map((entry) => entry.url)).size).toBe(99);
  expect(createPageMetadata({ title: "Private", description: "Private", path: "/en/private", noIndex: true }).robots)
    .toMatchObject({ index: false, follow: true });
  expect(createPageMetadata(createBlogDetailMetadataInput("zh", "not-a-real-article")).robots)
    .toMatchObject({ index: false });
});

it.each(["en", "zh", "ja"] as const)("publishes the Lambda HTTP entry-point correction and learning links in %s", (locale) => {
  const slug = "lambda-beginner-serverless";
  const content = loadBlogContent(locale, slug)?.content ?? "";
  const notes = parseCorrectionNotes(content, locale);
  expect(notes).toMatchObject({ errors: [], entries: [{ date: "2026-12-18" }] });
  const correction = JSON.stringify(notes.entries[0]);
  for (const source of ["urls-configuration", "apig-http-invoke-decision", "services-alb"]) {
    expect(correction).toContain(`https://docs.aws.amazon.com/lambda/latest/dg/${source}.html`);
  }
  for (const marker of ["AWS_IAM", "NONE", "JWT", "POST /contact", "HTTP 200", "HTTP 400"]) {
    expect(content).toContain(marker);
  }
  const prefix = locale === "ja" ? "" : `/${locale}`;
  const publishedPaths = new Set(sitemap().map((entry) => new URL(entry.url).pathname));
  for (const path of ["/terms/lambda", "/architectures/serverless-api-basic"]) {
    const localizedPath = `${prefix}${path}`;
    expect(content).toContain(`](${localizedPath})`);
    expect(publishedPaths.has(localizedPath)).toBe(true);
  }
});

it.each(["en", "zh", "ja"] as const)("publishes the independent expiry example in %s", (locale) => {
  const slug = "aws-login-sign-in-duration-vs-sts-session";
  const localized = loadBlogContent(locale, slug);
  expect(localized?.frontmatter.postId).toBe("blog-029");
  expect(localized?.content).toContain(`/images/blog/${slug}/timeline.${locale}-240.jpg`);
  expect(localized?.content).toContain("--query 'expiresAt'");
  expect(localized?.content).toContain("--query 'Credentials.Expiration'");
  expect(localized?.content).toContain("arn:aws:iam::<ACCOUNT_ID>:role/<ROLE_NAME>");
  expect(localized?.content).not.toMatch(/arn:aws:[^\s]+:[0-9]{12}:/);
  const route = `${locale === "ja" ? "" : `/${locale}`}/blog/${slug}`;
  const metadata = createPageMetadata(createBlogDetailMetadataInput(locale, slug));
  expect(metadata.alternates?.canonical).toBe(`https://www.aws-cert-roadmap-lab.com${route}`);
});

it.each(["en", "zh", "ja"] as const)("links to two published non-blog learning resources in %s", (locale) => {
  const content = loadBlogContent(locale, "aws-login-sign-in-duration-vs-sts-session")?.content ?? "";
  const prefix = locale === "ja" ? "" : `/${locale}`;
  const learningLinks = Array.from(content.matchAll(/\]\(([^)]+)\)/g), ([, href]) => href)
    .filter((href) => /^\/(?:en\/|zh\/)?(?:comparisons|questions|terms|architecture)\//.test(href));
  const expected = [
    `${prefix}/comparisons/iam-user-vs-role-vs-policy`,
    `${prefix}/questions/clf-010`,
  ];
  expect(learningLinks).toEqual(expect.arrayContaining(expected));
  const publishedPaths = new Set(sitemap().map((entry) => new URL(entry.url).pathname));
  expect(expected.every((href) => publishedPaths.has(href))).toBe(true);
});

it.each(["en", "zh", "ja"] as const)("keeps one consolidated OIDC correction and a generic tutorial in %s", (locale) => {
  const localized = loadBlogContent(locale, "github-actions-oidc-deploy");
  const content = localized?.content ?? "";
  const corrections = parseCorrectionNotes(content, locale);
  expect(corrections).toMatchObject({
    errors: [],
    entries: [{ date: "2026-12-16" }],
  });
  const note = JSON.stringify(corrections.entries[0]);
  expect(note).toContain("sub");
  expect(note).toContain("https://docs.github.com/en/actions/reference/security/oidc");
  expect(note).toContain("https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_iam-condition-keys.html");
  expect(note).not.toContain("/.github/workflows/deploy-frontend.yml");
  const code = /\x60\x60\x60json\n([\s\S]+?)\n\x60\x60\x60/.exec(content)?.[1];
  expect(code).toBeDefined();
  const tutorial = content.split(/^### 2026-12-16$/m)[0];
  expect(tutorial).not.toMatch(/\/\.github\/workflows\/deploy-frontend\.yml|\baws-production\b/u);
  expect(JSON.parse(code!).Statement[0].Condition.StringEquals).toEqual({
    "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
    "token.actions.githubusercontent.com:sub": "repo:<OWNER>/<REPOSITORY>:environment:<ENVIRONMENT_NAME>",
    "token.actions.githubusercontent.com:ref": "refs/heads/<DEPLOY_BRANCH>",
    "token.actions.githubusercontent.com:workflow": "<WORKFLOW_NAME>",
  });
  expect(JSON.parse(code!).Statement[0].Principal.Federated)
    .toBe("arn:aws:iam::<ACCOUNT_ID>:oidc-provider/token.actions.githubusercontent.com");
});

it.each(["en", "zh", "ja"] as const)("keeps the OIDC grants separate and limited to placeholders in %s", (locale) => {
  const content = loadBlogContent(locale, "github-actions-oidc-deploy")?.content ?? "";
  const examples = [...content.matchAll(/\x60\x60\x60json\n([\s\S]+?)\n\x60\x60\x60/g)].map((match) => JSON.parse(match[1]));
  expect(examples).toHaveLength(2);
  const rules = examples[1].Statement;
  expect(examples[1].Version).toBe("2012-10-17");
  expect(rules).toEqual([
    {
      Sid: "InspectDeploymentBucket",
      Effect: "Allow",
      Action: ["s3:GetBucketLocation", "s3:ListBucket"],
      Resource: "arn:aws:s3:::<SITE_BUCKET>",
    },
    {
      Sid: "SyncDeploymentObjects",
      Effect: "Allow",
      Action: ["s3:PutObject", "s3:DeleteObject"],
      Resource: "arn:aws:s3:::<SITE_BUCKET>/*",
    },
    {
      Sid: "RefreshOneDistribution",
      Effect: "Allow",
      Action: ["cloudfront:CreateInvalidation", "cloudfront:GetInvalidation"],
      Resource: "arn:aws:cloudfront::<ACCOUNT_ID>:distribution/<DISTRIBUTION_ID>",
    },
  ]);
});

it.each(["en", "zh", "ja"] as const)("publishes the HTTP API browser boundary correction in %s", (locale) => {
  const slug = "apigateway-beginner-http-api";
  const content = loadBlogContent(locale, slug)?.content ?? "";
  const notes = parseCorrectionNotes(content, locale);
  expect(notes).toMatchObject({ errors: [], entries: [{ date: "2026-12-20" }] });
  const correction = JSON.stringify(notes.entries[0]);
  for (const source of ["http-api-cors", "http-api-jwt-authorizer", "http-api-throttling"]) {
    expect(correction).toContain(`https://docs.aws.amazon.com/apigateway/latest/developerguide/${source}.html`);
  }
  for (const marker of ["/feedback", "https://preview.example.test", "OPTIONS /{proxy+}", "HTTP 200", "HTTP 400", "HTTP 429"]) {
    expect(content).toContain(marker);
  }
  for (const figure of ["request-to-integration", "api-type-choice"]) {
    expect(content).toContain(`/images/blog/${slug}/${figure}.${locale}-240.jpg`);
  }
  const prefix = locale === "ja" ? "" : `/${locale}`;
  const publishedPaths = new Set(sitemap().map((entry) => new URL(entry.url).pathname));
  for (const path of ["/terms/api-gateway", "/architectures/serverless-api-basic"]) {
    const localizedPath = `${prefix}${path}`;
    expect(content).toContain(`](${localizedPath})`);
    expect(publishedPaths.has(localizedPath)).toBe(true);
  }
});


it("publishes the independent CloudFront cache-refresh correction and learning evidence in all locales", () => {
  const slug = "cloudfront-beginner-cdn";
  const date = "2026-12-25";
  const articles = readArticleCandidates();
  const inventory = aggregateUpdates({
    articles, announcements: [], today: date,
    isPublicPath: (path, locale) => isPublicUpdatesPath(path, locale, articles),
  });
  const publicPaths = new Set(sitemap().map((entry) => new URL(entry.url).pathname));
  for (const locale of ["ja", "en", "zh"] as const) {
    const content = loadBlogContent(locale, slug)?.content ?? "";
    const notes = parseCorrectionNotes(content, locale);
    expect(notes).toMatchObject({ errors: [], entries: [{ date }] });
    expect(notes.entries).toHaveLength(1);
    const correction = JSON.stringify(notes.entries[0]);
    for (const source of ["UpdatingExistingObjects", "Invalidation", "cnames-and-https-requirements"]) {
      expect(correction).toContain(`https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/${source}.html`);
    }
    for (const marker of ["revision=v1", "revision=v2", "/index.html", "/assets/app.v2.js", "X-Cache", "Age", "us-east-1", "86400"]) {
      expect(content).toContain(marker);
    }
    const prefix = locale === "ja" ? "" : `/${locale}`;
    for (const target of ["/terms/cloudfront", "/comparisons/alb-vs-nlb-vs-cloudfront"]) {
      expect(content).toContain(`](${prefix}${target})`);
      expect(publicPaths.has(`${prefix}${target}`)).toBe(true);
    }
    for (const key of ["edge-hit-miss", "cached-update"]) {
      expect(content).toContain(`/images/blog/${slug}/${key}.${locale}-240.jpg`);
    }
    const visible = inventory.itemsByLocale[locale].filter(({ id }) => id === "blog:blog-020");
    expect(visible).toHaveLength(1);
    expect(visible[0]).toMatchObject({ date, publishedAt: "2026-06-07", eventKind: "update", changeNotes: { status: "available", entry: { date } } });
  }
});


it("publishes the independent static-site origin and cache correction in all locales", () => {
  const slug = "s3-cloudfront-static-site";
  const date = "2026-12-25";
  const articles = readArticleCandidates();
  const inventory = aggregateUpdates({
    articles, announcements: [], today: date,
    isPublicPath: (path, locale) => isPublicUpdatesPath(path, locale, articles),
  });
  const publicPaths = new Set(sitemap().map((entry) => new URL(entry.url).pathname));
  const unsignedAlt = { ja: "未署名", zh: "匿名", en: "unsigned" } as const;
  for (const locale of ["ja", "en", "zh"] as const) {
    const loaded = loadBlogContent(locale, slug);
    const content = loaded?.content ?? "";
    const notes = parseCorrectionNotes(content, locale);
    expect(notes).toMatchObject({ errors: [], entries: [{ date }] });
    expect(notes.entries).toHaveLength(1);
    expect(loaded?.frontmatter).toMatchObject({ postId: "blog-003", publishedAt: "2026-06-01", updatedAt: date });
    const correction = JSON.stringify(notes.entries[0]);
    for (const source of ["private-content-restricting-access-to-s3", "Invalidation", "UpdatingExistingObjects"]) {
      expect(correction).toContain(`https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/${source}.html`);
    }
    for (const marker of ["out/", "s3:GetObject", "AWS:SourceArn", "cloudfront.amazonaws.com", "<ACCOUNT_ID>", "HTTP 200", "HTTP 403", "app.v2.js"]) {
      expect(content).toContain(marker);
    }
    const prefix = locale === "ja" ? "" : `/${locale}`;
    for (const target of ["/terms/s3", "/architectures/static-site-s3-cloudfront"]) {
      expect(content).toContain(`](${prefix}${target})`);
      expect(publicPaths.has(`${prefix}${target}`)).toBe(true);
    }
    expect(content).toContain(`/images/blog/${slug}/private-origin-flow.${locale}-240.jpg`);
    const secondFigure = content.split("\n").find((line) => line.includes(`/images/blog/${slug}/static-export-check.${locale}-240.jpg`));
    expect(secondFigure).toContain(unsignedAlt[locale]);
    const visible = inventory.itemsByLocale[locale].filter(({ id }) => id === "blog:blog-003");
    expect(visible).toHaveLength(1);
    expect(visible[0]).toMatchObject({ date, publishedAt: "2026-06-01", eventKind: "update", changeNotes: { status: "available", entry: { date } } });
  }
});

it("publishes the independent database-model, responsibility and cost correction in all locales", () => {
  const slug = "dynamodb-vs-rds-beginner";
  const date = "2026-12-27";
  const articles = readArticleCandidates();
  const inventory = aggregateUpdates({
    articles, announcements: [], today: date,
    isPublicPath: (path, locale) => isPublicUpdatesPath(path, locale, articles),
  });
  const publicPaths = new Set(sitemap().map((entry) => new URL(entry.url).pathname));
  for (const locale of ["ja", "en", "zh"] as const) {
    const loaded = loadBlogContent(locale, slug);
    const content = loaded?.content ?? "";
    const notes = parseCorrectionNotes(content, locale);
    expect(notes).toMatchObject({ errors: [], entries: [{ date }] });
    expect(notes.entries).toHaveLength(1);
    expect(loaded?.frontmatter).toMatchObject({ postId: "blog-005", publishedAt: "2026-06-01", updatedAt: date });
    const correction = JSON.stringify(notes.entries[0]);
    for (const source of [
      "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transactions.html",
      "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/capacity-mode.html",
      "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/rds-custom.html",
      "https://aws.amazon.com/rds/pricing/",
    ]) expect(correction).toContain(source);
    for (const marker of ["CONTACT#42", "ORDER#42", "ORDER#43", "STOCK#A", "TransactWriteItems", "TransactGetItems", "GetItem", "JOIN", "ACID", "RDS Custom"]) {
      expect(content).toContain(marker);
    }
    const prefix = locale === "ja" ? "" : `/${locale}`;
    for (const target of ["/terms/dynamodb", "/terms/rds", "/comparisons/rds-vs-dynamodb"]) {
      expect(content).toContain(`](${prefix}${target})`);
      expect(publicPaths.has(`${prefix}${target}`)).toBe(true);
    }
    for (const figure of ["database-models", "contact-storage-choice"]) {
      expect(content).toContain(`/images/blog/${slug}/${figure}.${locale}-240.jpg`);
    }
    expect(createBlogDetailMetadataInput(locale, slug)).toMatchObject({ publishedTime: "2026-06-01", modifiedTime: date });
    const visible = inventory.itemsByLocale[locale].filter(({ id }) => id === "blog:blog-005");
    expect(visible).toHaveLength(1);
    expect(visible[0]).toMatchObject({ date, publishedAt: "2026-06-01", eventKind: "update", changeNotes: { status: "available", entry: { date } } });
  }
});

it("publishes the independent Multi-AZ and ALB high-availability correction in all locales", () => {
  const slug = "saa-multi-az-high-availability";
  const date = "2026-12-27";
  const articles = readArticleCandidates();
  const inventory = aggregateUpdates({
    articles, announcements: [], today: date,
    isPublicPath: (path, locale) => isPublicUpdatesPath(path, locale, articles),
  });
  const publicPaths = new Set(sitemap().map((entry) => new URL(entry.url).pathname));
  for (const locale of ["ja", "en", "zh"] as const) {
    const loaded = loadBlogContent(locale, slug);
    const content = loaded?.content ?? "";
    const notes = parseCorrectionNotes(content, locale);
    expect(notes).toMatchObject({ errors: [], entries: [{ date }] });
    expect(notes.entries).toHaveLength(1);
    expect(loaded?.frontmatter).toMatchObject({ postId: "blog-011", publishedAt: "2026-06-07", updatedAt: date });
    const correction = JSON.stringify(notes.entries[0]);
    for (const source of [
      "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html",
      "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.Failover.html",
      "https://docs.aws.amazon.com/elasticloadbalancing/latest/application/target-group-health-checks.html",
    ]) expect(correction).toContain(source);
    for (const marker of ["fail-open", "HealthyHostCount", "DEMO-42", "10 req/s", "15 req/s", "20 req/s", "25 req/s", "Multi-AZ DB instance", "Multi-AZ DB cluster", "Read Replica", "https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateways-regional.html"]) {
      expect(content).toContain(marker);
    }
    const prefix = locale === "ja" ? "" : `/${locale}`;
    for (const target of ["/terms/rds", "/comparisons/multi-az-vs-read-replica", "/architectures/high-availability-web-app"]) {
      expect(content).toContain(`](${prefix}${target})`);
      expect(publicPaths.has(`${prefix}${target}`)).toBe(true);
    }
    for (const figure of ["az-failure", "alb-asg"]) {
      expect(content).toContain(`/images/blog/${slug}/${figure}.${locale}-240.jpg`);
    }
    expect(createBlogDetailMetadataInput(locale, slug)).toMatchObject({ publishedTime: "2026-06-07", modifiedTime: date });
    const visible = inventory.itemsByLocale[locale].filter(({ id }) => id === "blog:blog-011");
    expect(visible).toHaveLength(1);
    expect(visible[0]).toMatchObject({ date, publishedAt: "2026-06-07", eventKind: "update", changeNotes: { status: "available", entry: { date } } });
  }
});

it.each([
  ["en", "Corrections", "9449882a98b5a25ebba045d38eace089c5dbc142ccada050f184d6b775d1d277"],
  ["zh", "更正說明", "c54e52b3dca4bf5b23053b1b29b13effb3a5b2cbcd0eb2c79458885909f16b4e"],
  ["ja", "訂正内容", "0eafa2ea8b07ac64f92bb7c9765c7b62ec255a693bf49a4f258965f5e0e190be"],
] as const)("preserves blog-015 correction history, public date and local learning routes in %s", (locale, heading, historyDigest) => {
  const loaded = loadBlogContent(locale, "saa-decoupling-sqs-sns-eventbridge");
  expect(loaded?.frontmatter).toMatchObject({ postId: "blog-015", publishedAt: "2026-06-07", updatedAt: "2027-01-02" });
  const content = loaded!.content;
  expect(parseCorrectionNotes(content, locale)).toMatchObject({ entries: [{ date: "2026-11-09" }], errors: [] });
  expect(createHash("sha256").update(content.slice(content.indexOf(`## ${heading}\n`)).trimEnd() + "\n").digest("hex")).toBe(historyDigest);
  const prefix = locale === "ja" ? "" : `/${locale}`;
  expect([...content.matchAll(/\]\((\/(?:en\/|zh\/)?(?:terms|comparisons|architectures)\/[^)]+)\)/g)].map((match) => match[1])).toEqual(
    ["/terms/sqs", "/terms/sns", "/terms/eventbridge", "/comparisons/sns-vs-sqs-vs-eventbridge", "/architectures/eventbridge-lambda-batch"].map((route) => prefix + route),
  );
  const articles = readArticleCandidates();
  expect(articles.find(({ id }) => id === "blog-015")?.publicUpdatesDate).toBe("2026-11-09");
  const inventory = aggregateUpdates({ articles, announcements: [], today: "2027-01-02", isPublicPath: (target, language) => isPublicUpdatesPath(target, language, articles) });
  expect(inventory.itemsByLocale[locale].filter(({ id }) => id === "blog:blog-015")).toMatchObject([
    { date: "2026-11-09", publishedAt: "2026-06-07", eventKind: "update", dateLabel: "updated", changeNotes: { status: "available", entry: { date: "2026-11-09" } } },
  ]);
});
