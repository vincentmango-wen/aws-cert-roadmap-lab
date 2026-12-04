import { existsSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";

it("preserves only known overview anchors and leaves other routes unchanged", async () => {
  expect(existsSync(path.resolve(__dirname, "../navigation.ts"))).toBe(true);
  const modulePath = "../navigation";
  const { createCertificationHref, certificationLanguageHref } = await import(modulePath);
  expect(createCertificationHref("ja", "#ai-practitioner")).toBe("/certifications#ai-practitioner");
  expect(createCertificationHref("en", "#group-2")).toBe("/en/certifications#group-2");
  expect(createCertificationHref("zh", "#cert-index")).toBe("/zh/certifications#cert-index");
  expect(createCertificationHref("zh", "#missing-guide")).toBe("/zh/certifications");
  expect(createCertificationHref("en", "#ai-practitioner?evil")).toBe("/en/certifications");
  expect(certificationLanguageHref("zh", "/en/certifications", "#security-specialty")).toBe("/zh/certifications#security-specialty");
  expect(certificationLanguageHref("ja", "/en/roadmap", "#ai-practitioner")).toBe("/roadmap");
  expect(certificationLanguageHref("en", "/zh/terms/s3", "#cert-index")).toBe("/en/terms/s3");
});
