import { describe, expect, it } from "vitest";
import { getQuestionStaticParams } from "@/app/(site)/questions/question-detail-data";
import { commentApiEndpoint, parsePublishedComments, privateFeedbackHref, selectPublicFeedbackId } from "@/lib/practice-feedback";

describe("practice feedback static paths and boundaries", () => {
  it.each(["ja", "en", "zh"] as const)("carries a valid %s public ID to private contact", (locale) => {
    const ids = getQuestionStaticParams(locale).map((item) => item.questionId);
    expect(selectPublicFeedbackId("?question=clf-013", ids)).toBe("clf-013");
    expect(selectPublicFeedbackId("?question=aif-c01-001", ids)).toBe("aif-c01-001");
    expect(selectPublicFeedbackId("?question=saa-001", ids)).toBe("saa-001");
    expect(selectPublicFeedbackId("?question=clf-999999", ids)).toBeNull();
    expect(selectPublicFeedbackId("?question=clf-013&question=clf-014", ids)).toBeNull();
    expect(selectPublicFeedbackId("?question=%3Cscript%3E", ids)).toBeNull();
    expect(privateFeedbackHref(locale, "clf-013")).toBe(
      (locale === "ja" ? "" : "/" + locale) + "/contact?question=clf-013",
    );
  });

  it("only selects HTTPS after explicit public activation", () => {
    expect(commentApiEndpoint(undefined, "https://mock.example.com", "ja", "clf-013")).toBeNull();
    expect(commentApiEndpoint("true", undefined, "ja", "clf-013")).toBeNull();
    expect(commentApiEndpoint("true", "http://mock.example.com", "ja", "clf-013")).toBeNull();
    expect(commentApiEndpoint("true", "https://name:pass@mock.example.com", "en", "clf-013")).toBeNull();
    expect(commentApiEndpoint("true", "https://mock.example.com/staging/", "zh", "clf-013"))
      .toBe("https://mock.example.com/staging/v1/questions/zh/clf-013/comments");
  });

  it("projects only moderated display data and keeps comment strings literal", () => {
    const publishedAt = "2026-12-14T08:00:00+00:00";
    expect(parsePublishedComments({ comments: [{
      id: "safe-id", text: "<example>", publishedAt, actor: "never-render", reply: {
        text: "Thank you.", publishedAt, sourceIp: "never-render",
      },
    }] })).toEqual([{
      id: "safe-id", text: "<example>", publishedAt, reply: { text: "Thank you.", publishedAt },
    }]);
    expect(() => parsePublishedComments({ comments: [{ text: "bad fixture" }] })).toThrow();
  });
});
