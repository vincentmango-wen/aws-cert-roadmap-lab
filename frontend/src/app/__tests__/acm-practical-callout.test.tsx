import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TermDetailContent } from "../(site)/terms/TermDetailContent";
import { getTermById } from "../(site)/terms/term-detail-data";

const schedule = "https://aws.amazon.com/blogs/security/aws-certificate-manager-will-discontinue-email-validation-to-prove-domain-validation-for-certificates/";
const migration = "https://docs.aws.amazon.com/acm/latest/userguide/email-to-dns-overview.html";

describe("localized ACM practical-use callout", () => {
  it.each(["zh", "ja", "en"] as const)("renders each milestone and migration once in %s", (locale) => {
    const term = getTermById(locale, "acm")!;
    const html = renderToStaticMarkup(<TermDetailContent locale={locale} term={term} />);
    const callout = html.match(/<aside[^>]*data-term-practical-callout=""[^>]*>[\s\S]*?<\/aside>/)?.[0];
    expect(callout).toBeDefined();
    expect(callout).toContain('aria-labelledby="term-practical-callout-heading"');
    expect(callout).not.toContain('role="alert"');
    for (const date of ["2027-01-01", "2027-03-31", "2027-09-30"]) {
      expect(callout).toContain(`dateTime="${date}"`);
      expect(html.match(new RegExp(`>${date}<`, "g"))).toHaveLength(1);
    }
    for (const source of [schedule, migration]) expect(callout).toContain(`href="${source}"`);
    expect(callout).toContain("CNAME");
    expect(callout).toContain("ARN");
    expect(html.replace(callout!, "")).toContain("Distribution Tenants");
    expect(term.updatedAt).toBe("2026-12-16");
    expect(renderToStaticMarkup(<TermDetailContent locale={locale} term={getTermById(locale, "s3")!} />)).not.toContain("data-term-practical-callout");
  });

  it("does not render a callout source outside the term's validated official-doc list", () => {
    const term = getTermById("en", "acm")!;
    const callout = term.practicalCallout!;
    const html = renderToStaticMarkup(
      <TermDetailContent locale="en" term={{
        ...term,
        practicalCallout: {
          ...callout,
          references: [
            { label: "Known source", url: migration },
            { label: "Unlisted source", url: "https://docs.aws.amazon.com/another-guide" },
            { label: "Untrusted source", url: "https://example.invalid" },
          ],
        },
      }} />,
    );
    expect(html).toContain("Known source");
    expect(html).not.toContain("Unlisted source");
    expect(html).not.toContain("Untrusted source");
  });
});
