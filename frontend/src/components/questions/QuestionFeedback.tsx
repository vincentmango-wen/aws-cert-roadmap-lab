"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { commentApiEndpoint, parsePublishedComments, privateFeedbackHref,
  type FeedbackLocale, type PublishedComment } from "@/lib/practice-feedback";

const copy = {
  ja: {
    heading: "この問題へのフィードバック", privateLabel: "運営者に非公開で送る", publicLabel: "公開コメントを投稿する",
    comments: "公開コメント", loading: "コメントを読み込み中…", empty: "公開コメントはまだありません。",
    unavailable: "コメントを読み込めませんでした。非公開の連絡は引き続き利用できます。",
    disclosure: "投稿は匿名です。運営者の確認後にのみ公開されます。氏名、メールアドレス、個人情報、機密情報は書かないでください。審査中の投稿は30日で期限切れになります。",
    consent: "上記を読み、公開のための審査を依頼します。", label: "コメント（最大1,000文字）",
    send: "審査に送る", sending: "送信中…", sent: "審査に送信しました。まだ公開されていません。",
    invalid: "個人情報、リンク、HTMLを含まないテキストを入力してください。", retry: "送信できませんでした。時間をおいて再試行してください。",
    limited: "送信回数が上限に達しました。少し時間をおいてください。", staff: "運営者からの返信", anonymous: "匿名",
  },
  en: {
    heading: "Feedback on this question", privateLabel: "Send private feedback to the site owner", publicLabel: "Write a public comment",
    comments: "Public comments", loading: "Loading comments…", empty: "No public comments yet.",
    unavailable: "Comments could not be loaded. You can still send private feedback.",
    disclosure: "Your submission is anonymous and is published only after human review. Do not include your name, email, personal information, or confidential details. Pending submissions expire after 30 days.",
    consent: "I have read this and request review for public posting.", label: "Comment (up to 1,000 characters)",
    send: "Submit for review", sending: "Submitting…", sent: "Submitted for review; your comment is not public yet.",
    invalid: "Enter plain text without personal information, links, or HTML.", retry: "The comment could not be sent. Try again in a moment.",
    limited: "The submission limit was reached. Please wait before trying again.", staff: "Official reply from the site owner", anonymous: "Anonymous",
  },
  zh: {
    heading: "這一題的意見回饋", privateLabel: "只私下送給站方", publicLabel: "撰寫公開留言",
    comments: "公開留言", loading: "留言載入中…", empty: "目前沒有公開留言。",
    unavailable: "無法載入留言，仍可私下回饋。",
    disclosure: "送出時不需姓名或電子郵件，留言只有經人工審核後才會公開。請勿填寫姓名、電子郵件、個資或機密資訊。待審留言會在 30 天後到期。",
    consent: "我已閱讀說明，並同意送交審核後公開。", label: "留言（最多 1,000 字）",
    send: "送交審核", sending: "正在送出…", sent: "已送交審核，留言尚未公開。",
    invalid: "請輸入不含個資、連結或 HTML 的純文字。", retry: "無法送出留言，請稍後再試。",
    limited: "已達送出次數上限，請稍後再試。", staff: "站方正式回覆", anonymous: "匿名",
  },
} as const;

type Props = { locale: FeedbackLocale; questionId: string; publicLocaleEnabled: boolean };
type Sent = "idle" | "sending" | "sent" | "invalid" | "retry" | "limited";

const settings = {
  enabled: process.env.NEXT_PUBLIC_PRACTICE_COMMENTS_ENABLED,
  base: process.env.NEXT_PUBLIC_PRACTICE_COMMENTS_API_BASE_URL,
};

export function QuestionFeedback({ locale, questionId, publicLocaleEnabled }: Props) {
  const text = copy[locale];
  const endpoint = publicLocaleEnabled ? commentApiEndpoint(settings.enabled, settings.base, locale, questionId) : null;

  return (
    <section aria-labelledby="question-feedback-title" className="mx-auto max-w-4xl px-4 pb-10 sm:px-6 lg:px-8">
      <h2 id="question-feedback-title" className="mb-4 text-xl font-semibold">{text.heading}</h2>
      <a href={privateFeedbackHref(locale, questionId)} className="font-semibold text-blue-700 underline underline-offset-4">
        {text.privateLabel}
      </a>
      {endpoint && <PublicComments key={endpoint} endpoint={endpoint} locale={locale} />}
    </section>
  );
}

function PublicComments({ endpoint, locale }: { endpoint: string; locale: FeedbackLocale }) {
  const text = copy[locale];
  const [comments, setComments] = useState<PublishedComment[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [body, setBody] = useState("");
  const [consent, setConsent] = useState(false);
  const [sent, setSent] = useState<Sent>("idle");
  const submissionId = useRef<string | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    const timeout = window.setTimeout(() => {
      abort.abort();
      setLoadError(true);
    }, 8000);
    void fetch(endpoint, {
      signal: abort.signal, credentials: "omit", referrerPolicy: "no-referrer",
    }).then(async (response) => {
      if (!response.ok) throw new Error("Comments unavailable");
      const next = parsePublishedComments(await response.json());
      if (!abort.signal.aborted) setComments(next);
    }).catch(() => {
      if (!abort.signal.aborted) setLoadError(true);
    }).finally(() => window.clearTimeout(timeout));
    return () => {
      window.clearTimeout(timeout);
      abort.abort();
    };
  }, [endpoint]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sent === "sending" || !consent || !body.trim()) return;
    setSent("sending");
    const intentId = submissionId.current ?? window.crypto.randomUUID().replace(/-/g, "");
    submissionId.current = intentId;
    const abort = new AbortController();
    const timeout = window.setTimeout(() => abort.abort(), 8000);
    try {
      const response = await fetch(endpoint, {
        method: "POST", credentials: "omit", referrerPolicy: "no-referrer",
        signal: abort.signal, headers: { "content-type": "application/json" },
        body: JSON.stringify({ intent: "public", consent: true, text: body, intentId }),
      });
      if (response.status === 202) {
        submissionId.current = null;
        setBody("");
        setConsent(false);
        setSent("sent");
      } else {
        setSent(response.status === 429 ? "limited" : response.status === 400 ? "invalid" : "retry");
      }
    } catch {
      setSent("retry");
    } finally {
      window.clearTimeout(timeout);
    }
  }

  return (
    <div className="mt-6 space-y-4">
      <h3 className="font-semibold">{text.comments}</h3>
      {loadError ? <p role="status">{text.unavailable}</p>
        : comments === null ? <p role="status">{text.loading}</p>
        : comments.length === 0 ? <p>{text.empty}</p>
        : <ul className="space-y-3">{comments.map((comment) => (
          <li key={comment.id} className="rounded-lg border border-slate-200 p-3">
            <p className="font-semibold">{text.anonymous}</p>
            <p className="whitespace-pre-wrap break-words">{comment.text}</p>
            {comment.reply && <blockquote className="mt-2 border-s-4 border-blue-200 ps-3">
              <p className="font-semibold">{text.staff}</p>
              <p className="whitespace-pre-wrap break-words">{comment.reply.text}</p>
            </blockquote>}
          </li>
        ))}</ul>}
      <details className="rounded-lg border border-slate-200 p-3">
        <summary className="cursor-pointer font-semibold">{text.publicLabel}</summary>
        <form onSubmit={submit} className="mt-3 space-y-3">
          <p id="question-comment-disclosure" className="text-sm">{text.disclosure}</p>
          <label className="block font-medium" htmlFor="question-public-comment">{text.label}</label>
          <textarea id="question-public-comment" value={body} disabled={sent === "sending"} onChange={(event) => {
            submissionId.current = null;
            setBody(event.target.value);
          }}
            aria-describedby="question-comment-disclosure" maxLength={1000} required rows={4}
            className="block w-full rounded-md border border-slate-400 px-3 py-2" />
          <label className="flex gap-2">
            <input type="checkbox" checked={consent} disabled={sent === "sending"} onChange={(event) => setConsent(event.target.checked)} required />
            {text.consent}
          </label>
          <button type="submit" disabled={sent === "sending" || !consent || !body.trim()}
            className="rounded-md bg-slate-900 px-3 py-2 text-white disabled:opacity-50">
            {sent === "sending" ? text.sending : text.send}
          </button>
          <p role="status" aria-live="polite">{sent !== "idle" && sent !== "sending" && text[sent]}</p>
        </form>
      </details>
    </div>
  );
}
