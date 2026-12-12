import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  getArchitectureBySlug,
  resolveDiagramPath,
} from "@/app/(site)/architectures/architecture-detail-data";
import { ArchitectureDetailContent } from "@/components/architectures/ArchitectureDetailContent";

const slug = "ebs-multi-az-volume-failover";
const copy = {
  ja: { transcript: "図の説明：通常時から切り替えまで", stop: "昇格しない" },
  en: { transcript: "Figure in words: normal operation and recovery", stop: "do not promote" },
  zh: { transcript: "圖解文字版：從平時到故障切換", stop: "不提升備援副本" },
} as const;
const locales = ["ja", "en", "zh"] as const;

describe("Amazon EBS Multi-AZ volume failover architecture", () => {
  it.each(locales)("%s localizes a JPEG canonical path without changing the existing SVG route", (locale) => {
    const svgArchitecture = getArchitectureBySlug(locale, "aws-backup-cross-account-ebs-restore")!;
    const suffix = locale === "ja" ? "" : `.${locale}`;
    expect(resolveDiagramPath(locale, svgArchitecture)).toBe(
      `/images/architectures/aws-backup-cross-account-ebs-restore${suffix}.svg`,
    );
    const jpegArchitecture = { ...svgArchitecture, diagramPath: `/images/architectures/${slug}.jpg` };
    expect(resolveDiagramPath(locale, jpegArchitecture)).toBe(`/images/architectures/${slug}${suffix}.jpg`);
  });

  it.each(locales)("%s presents a focusable horizontal JPEG and an accessible operator runbook", (locale) => {
    const architecture = getArchitectureBySlug(locale, slug);
    expect(architecture).toMatchObject({
      architectureId: "arc-013",
      diagramPath: `/images/architectures/${slug}.jpg`,
      services: ["ebs", "ec2"],
    });
    const html = renderToStaticMarkup(createElement(ArchitectureDetailContent, { locale, architecture: architecture! }));
    const frame = html.match(/<div[^>]*role="region"[^>]*>[\s\S]*?<\/div>/)?.[0];
    const suffix = locale === "ja" ? "" : `.${locale}`;
    const asset = `/images/architectures/${slug}${suffix}.jpg`;
    expect(frame).toContain(`src="${asset}"`);
    expect(frame).toContain("width:1000px");
    expect(frame).toContain('tabindex="0"');
    expect(frame).toContain("overflow-x-auto");
    expect(frame).toContain("focus-visible:ring-2");
    expect(frame).toMatch(/aria-label="[^"]+"/);
    expect(frame).toContain(`alt="${architecture!.title}`);
    expect(
      fs.readFileSync(path.join(process.cwd(), "public", asset)).subarray(0, 3),
    ).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
    expect(html).toContain(copy[locale].transcript);
    expect(html).toContain(copy[locale].stop);
    expect(html).toContain("DescribeVolumes");
    expect(html).toContain("DryRun");
    const prefix = locale === "ja" ? "" : `/${locale}`;
    expect(html).toContain(`href="${prefix}/architectures/aws-backup-cross-account-ebs-restore"`);
    expect(html).toContain(`href="${prefix}/terms/ebs"`);
  });
});
