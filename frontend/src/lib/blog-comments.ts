import type { Locale } from "@/i18n/locales";
import { isBlogPostId } from "./blog-comment-eligibility";

export const blogCommentsCopy = {
  ja: {
    heading: "この記事へのコメント", loading: "コメントを読み込み中…", empty: "この記事にはまだコメントがありません。",
    unavailable: "コメントを読み込めませんでした。", reload: "もう一度読み込む",
    disclosure: "匿名で投稿できます。運営者の確認後にのみ公開されます。氏名、メールアドレス、個人情報を書かないでください。審査中の投稿は30日で期限切れになります。",
    consent: "上記を読み、公開のための審査を依頼します。", label: "コメント（最大1,000文字）",
    send: "審査に送る", sending: "送信中…", sent: "審査に送信しました。まだ公開されていません。",
    invalid: "個人情報、リンク、HTMLを含まないテキストを入力してください。", retry: "送信できませんでした。時間をおいて再試行してください。",
    limited: "送信回数が上限に達しました。少し時間をおいてください。", staff: "運営者からの返信", anonymous: "匿名",
  },
  en: {
    heading: "Comments on this article", loading: "Loading comments…", empty: "There are no comments on this article yet.",
    unavailable: "Comments could not be loaded.", reload: "Try loading comments again",
    disclosure: "You can post anonymously. Comments are published only after human review. Do not include your name, email address, or personal information. Pending comments expire after 30 days.",
    consent: "I have read this and request review for public posting.", label: "Comment (up to 1,000 characters)",
    send: "Submit for review", sending: "Submitting…", sent: "Submitted for review. Your comment is not public yet.",
    invalid: "Enter plain text without personal information, links, or HTML.", retry: "The comment could not be sent. Try again in a moment.",
    limited: "The submission limit was reached. Please wait before trying again.", staff: "Site owner reply", anonymous: "Anonymous",
  },
  zh: {
    heading: "本篇文章的留言", loading: "留言載入中…", empty: "本篇文章沒有留言",
    unavailable: "無法載入留言。", reload: "重新載入留言",
    disclosure: "你可以匿名留言，通過人工審核後才會公開。請勿填寫姓名、電子郵件或個人資料。待審留言會在 30 天後到期。",
    consent: "我已閱讀說明，並同意送交審核後公開。", label: "留言（最多 1,000 字）",
    send: "送交審核", sending: "正在送出…", sent: "已送交審核，留言尚未公開。",
    invalid: "請輸入不含個人資料、連結或 HTML 的純文字。", retry: "無法送出留言，請稍後再試。",
    limited: "已達送出次數上限，請稍後再試。", staff: "站方回覆", anonymous: "匿名",
  },
} as const;

export function blogCommentsEndpoint(
  enabled: string | undefined, rawBase: string | undefined, locale: Locale, postId: string,
): string | null {
  if (enabled !== "true" || !rawBase || !isBlogPostId(postId) || !["ja", "en", "zh"].includes(locale)) return null;
  try {
    const url = new URL(rawBase);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) return null;
    return url.href.replace(/\/$/, "") + "/v1/blog/" + locale + "/" + postId + "/comments";
  } catch {
    return null;
  }
}

type Reply = { text: string; publishedAt: string };
export type PublishedBlogComment = Reply & { id: string; reply?: Reply };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isReply(value: unknown): value is Reply {
  return isRecord(value) && typeof value.text === "string" && value.text.length <= 2000
    && typeof value.publishedAt === "string" && Number.isFinite(Date.parse(value.publishedAt));
}

export function parsePublishedBlogComments(value: unknown): PublishedBlogComment[] {
  if (!isRecord(value) || !Array.isArray(value.comments) || value.comments.length > 20) {
    throw new Error("Invalid blog comments response");
  }
  return value.comments.map((comment: unknown) => {
    if (!isRecord(comment)) throw new Error("Invalid blog comment");
    const { id, reply } = comment;
    if (typeof id !== "string" || !/^[a-f0-9]{32}$/.test(id) || !isReply(comment)
      || (reply !== undefined && !isReply(reply))) throw new Error("Invalid blog comment");
    return {
      id, text: comment.text, publishedAt: comment.publishedAt,
      ...(reply && { reply: { text: reply.text, publishedAt: reply.publishedAt } }),
    };
  });
}
