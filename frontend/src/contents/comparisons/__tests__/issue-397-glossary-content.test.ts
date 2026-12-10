import fs from "node:fs";
import { expect, it } from "vitest";
import { getTerms } from "@/app/(site)/terms/term-detail-data";

const terms = [
  ["nat-gateway", "NAT Gateway", "NAT Gateway", "nat-gateway-vs-nat-instance-vs-vpc-endpoint", "https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-gateway.html"],
  ["nat-instance", "NAT Instance", "NAT Instance", "nat-gateway-vs-nat-instance-vs-vpc-endpoint", "https://docs.aws.amazon.com/vpc/latest/userguide/VPC_NAT_Instance.html"],
  ["vpc-endpoint", "VPC Endpoint", "VPC Endpoint", "nat-gateway-vs-nat-instance-vs-vpc-endpoint", "https://docs.aws.amazon.com/vpc/latest/privatelink/concepts.html"],
  ["bedrock", "Amazon Bedrock", "Bedrock", "bedrock-vs-sagemaker", "https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html"],
  ["sagemaker", "Amazon SageMaker AI", "SageMaker AI", "bedrock-vs-sagemaker", "https://docs.aws.amazon.com/sagemaker/latest/dg/whatis.html"],
] as const;

it.each((["zh", "ja", "en"] as const).flatMap(locale => terms.map(([termId, name, shortName, slug, url]) => ({ locale, termId, name, shortName, slug, url }))))(
  "requires minimal sourced content for $locale/$termId", ({ locale, termId, name, shortName, slug, url }) => {
    const matches = getTerms(locale).filter(term => term.termId === termId);
    expect(matches).toHaveLength(1);
    const term = matches[0];
    expect(term).toMatchObject({ termId, name, shortName, locale, level: "intermediate" });
    for (const text of [term.summary, term.oneLine, term.practicalNote]) expect(text?.trim().length).toBeGreaterThan(0);
    for (const values of [term.useCases, term.examPoints]) {
      expect(values.length).toBeGreaterThan(0);
      for (const text of values) expect(text.trim().length).toBeGreaterThan(0);
    }
    expect(term.comparisonSlugs).toEqual([slug]);
    expect(term.officialDocs).toContainEqual(expect.objectContaining({ url }));
    expect(term.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  },
);

it("retains five equivalent Japanese legacy records for sitemap generation", () => {
  const legacy = JSON.parse(fs.readFileSync("contents/terms/terms.json", "utf8"));
  const additions = legacy.filter((term: {termId: string}) => terms.some(([id]) => id === term.termId));
  expect(additions).toHaveLength(5);
  for (const [id] of terms) {
    const ja = getTerms("ja").find(term => term.termId === id);
    expect(ja).toBeDefined();
    const expected = { ...ja }; delete expected.locale;
    expect(additions.find((term: {termId: string}) => term.termId === id)).toEqual(expected);
  }
});

it.each(["zh", "ja", "en"] as const)("reuses the canonical AWS Config record in %s", locale => {
  expect(getTerms(locale).filter(term => term.termId === "aws-config")).toEqual([
    expect.objectContaining({ name: "AWS Config", shortName: "AWS Config" }),
  ]);
});
