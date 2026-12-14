export type FeedbackLocale = "ja" | "en" | "zh";

const prefixes: Record<FeedbackLocale, string> = { ja: "", en: "/en", zh: "/zh" };
const publicQuestionId = /^(aif-c01|clf|saa)-[0-9]{3,6}$/;

export function privateFeedbackHref(locale: FeedbackLocale, questionId: string): string {
  if (!publicQuestionId.test(questionId)) return prefixes[locale] + "/contact";
  return prefixes[locale] + "/contact?question=" + encodeURIComponent(questionId);
}

export function selectPublicFeedbackId(
  search: string,
  publishedQuestionIds: readonly string[],
): string | null {
  const ids = new URLSearchParams(search).getAll("question");
  if (ids.length !== 1 || !publicQuestionId.test(ids[0])) return null;
  return publishedQuestionIds.includes(ids[0]) ? ids[0] : null;
}

export function commentApiEndpoint(
  enabled: string | undefined,
  rawBase: string | undefined,
  locale: FeedbackLocale,
  questionId: string,
): string | null {
  if (enabled !== "true" || !rawBase || !publicQuestionId.test(questionId)) return null;
  try {
    const url = new URL(rawBase);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) return null;
    return url.href.replace(/\/$/, "") + "/v1/questions/" + locale + "/" + questionId + "/comments";
  } catch {
    return null;
  }
}

export type CommentReply = { text: string; publishedAt: string };
export type PublishedComment = CommentReply & { id: string; reply?: CommentReply };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isReply(value: unknown): value is CommentReply {
  return isRecord(value) && typeof value.text === "string" && value.text.length <= 2000
    && typeof value.publishedAt === "string" && Number.isFinite(Date.parse(value.publishedAt));
}

export function parsePublishedComments(value: unknown): PublishedComment[] {
  if (!isRecord(value) || !Array.isArray(value.comments)) throw new Error("Invalid comments response");
  return value.comments.slice(0, 20).map((comment: unknown) => {
    if (!isRecord(comment)) throw new Error("Invalid comment");
    const { id, reply } = comment;
    if (typeof id !== "string" || (reply !== undefined && !isReply(reply)) || !isReply(comment)) {
      throw new Error("Invalid comment");
    }
    return {
      id, text: comment.text, publishedAt: comment.publishedAt,
      ...(reply && { reply: { text: reply.text, publishedAt: reply.publishedAt } }),
    };
  });
}
