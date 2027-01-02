import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";

it.each(["zh", "ja", "en"])("publishes the AgentCore learning example with official references in %s", (locale) => {
  const article = readFileSync(
    resolve(__dirname, "../../../../contents/blog", locale, "agentcore-guardrails-vs-tool-authorization.mdx"),
    "utf8",
  );
  expect(article).toContain('postId: "blog-027"');
  expect(article).toContain("https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy.html");
  expect(article).toContain("https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy-guardrails-in-policies.html");
  expect(article).toContain("suppressOutput");
  expect(article).toContain("ap-northeast-1");
  expect(article).toContain("ai-practitioner-01-domain5.html#ai-practitioner-01-domain5-task5-1");
  expect(article).toContain("https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails.html");
  expect(article).toContain("https://docs.aws.amazon.com/aws-certification/latest/ai-practitioner-01/ai-practitioner-01.html");
});

it.each(["zh", "ja", "en"] as const)("teaches the synthetic order authorization and output checks in %s", (locale) => {
  const article = readFileSync(
    resolve(__dirname, "../../../../contents/blog", locale, "agentcore-guardrails-vs-tool-authorization.mdx"),
    "utf8",
  );
  for (const evidence of [
    "C-A", "C-B", "ORD-1001", "ORD-2002", "Orders___getOrderStatus",
    "ENFORCE", "ACTIVE", "LOG_ONLY", "permit", "forbid",
    "$.result.content[*].text", "$.result.structuredContent.customerEmail",
    "redactOutput", "suppressOutput",
    "https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy-test-a-policy.html",
  ]) expect(article).toContain(evidence);
  const docsPrefix = locale === "ja" ? "/ja_jp" : locale === "zh" ? "/zh_tw" : "";
  expect(article).toContain(`https://docs.aws.amazon.com${docsPrefix}/bedrock-agentcore/latest/devguide/policy-enforcement-modes.html`);
  const prefix = locale === "ja" ? "" : `/${locale}`;
  for (const destination of ["/questions/aif-c01-229", "/questions/aif-c01-024", "/terms/bedrock"]) {
    expect(article).toContain(`](${prefix}${destination})`);
  }
  expect(article).toContain('publishedAt: "2026-11-20"');
  expect(article).toContain('updatedAt: "2027-01-01"');
});
