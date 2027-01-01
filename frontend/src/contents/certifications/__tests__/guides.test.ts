import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const dataModule = "../data";
const expectedIds = ["ai-business-strategist", "cloud-practitioner", "ai-practitioner", "solutions-architect-associate", "developer-associate", "cloudops-engineer-associate", "data-engineer-associate", "machine-learning-engineer-associate", "solutions-architect-professional", "devops-engineer-professional", "generative-ai-developer-professional", "advanced-networking-specialty", "security-specialty"];

describe.each(["zh", "ja", "en"] as const)("certification guide data (%s)", (locale) => {
  it("provides complete guides and only reachable same-language practice resources", async () => {
    expect(existsSync(path.resolve(__dirname, "../data.ts")), "guide data implementation").toBe(true);
    const { getCertificationGuides } = await import(dataModule);
    const guides = getCertificationGuides(locale);
    expect(guides.map((guide: { id: string }) => guide.id)).toEqual(expectedIds);
    for (const guide of guides) {
      for (const value of [guide.name, guide.audience, guide.background, guide.scope, guide.checkedAt]) expect(value).toBeTruthy();
      expect(guide.overviewUrl).toMatch(/^https:\/\/aws\.amazon\.com\/certification\//);
      expect(guide.guideUrl).toMatch(/^https:\/\/docs\.aws\.amazon\.com\/aws-certification\/latest\//);
      if (guide.localHref) {
        const prefix = locale === "ja" ? "" : `/${locale}`;
        expect(guide.localHref).toMatch(new RegExp(`^${prefix}/questions/(clf|saa|aif|dva)$`));
        expect(existsSync(path.join(process.cwd(), "src/app/(site)", guide.localHref, "page.tsx"))).toBe(true);
      }
    }
    expect(guides.filter((g: { localHref?: string }) => g.localHref)).toHaveLength(4);
  });
  it("uses the verified current DVA exam and keeps unresolved MLA claims distinct", async () => {
    expect(existsSync(path.resolve(__dirname, "../data.ts"))).toBe(true);
    const { getCertificationGuides } = await import(dataModule);
    const guides = getCertificationGuides(locale);
    const mla = guides.find((g: { id: string }) => g.id === "machine-learning-engineer-associate");
    expect(mla.kind).toBe("review");
    expect(mla.note).toContain("ME1-C02");
    expect(mla.note).toContain("2027-01-14");
    expect(mla.previousGuideUrl).toBe("https://d1.awsstatic.com/training-and-certification/docs-machine-learning-engineer-associate/AWS-Certified-Machine-Learning-Engineer-Associate_Exam-Guide.pdf");
    expect(mla.versions).toEqual(expect.arrayContaining([expect.objectContaining({ code: "MLA-C02", status: "beta", languages: ["en"] }), expect.objectContaining({ code: "MLA-C01", languages: ["ja", "ko", "zh-Hans"] })]));
    const dva = guides.find((g: { id: string }) => g.id === "developer-associate");
    expect(dva.code).toBe("DVA-C03");
    expect(dva.kind).toBe("standard");
    expect(dva.versions).toEqual([
      { code: "DVA-C02", status: "retired", lastExamDate: "2026-11-30" },
      { code: "DVA-C03", status: "standard", deliveryStarts: "2026-12-01" },
    ]);
    expect(dva.note).toContain({ zh: "已於 2026-12-01 啟用", ja: "2026-12-01から実施されています", en: "has been available since 2026-12-01" }[locale]);
    expect(dva.previousGuideUrl).toContain("developer-associate-02");
    expect(guides.every((guide: { checkedAt: string }) => guide.checkedAt === "2026-12-02")).toBe(true);
    const aif = guides.find((g: { id: string }) => g.id === "ai-practitioner");
    expect(aif.domains).toHaveLength(5);
    expect(aif.localHref).toBe(`${locale === "ja" ? "" : `/${locale}`}/questions/aif`);
  });
});
