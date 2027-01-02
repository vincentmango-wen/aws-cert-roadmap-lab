"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  blogCommentsCopy, blogCommentsEndpoint, parsePublishedBlogComments, type PublishedBlogComment,
} from "@/lib/blog-comments";
import type { Locale } from "@/i18n/locales";

type Sent = "idle" | "sending" | "sent" | "invalid" | "retry" | "limited";
type Loaded = { state: "loading" } | { state: "failed" } | { state: "ready"; comments: PublishedBlogComment[] };
const requestSettings = { credentials: "omit", referrerPolicy: "no-referrer", redirect: "error" } as const;
const dateLocales = { ja: "ja-JP", en: "en", zh: "zh-TW" };

export function BlogComments({ locale, postId }: { locale: Locale; postId: string }) {
  const endpoint = blogCommentsEndpoint(
    process.env.NEXT_PUBLIC_BLOG_COMMENTS_ENABLED,
    process.env.NEXT_PUBLIC_BLOG_COMMENTS_API_BASE_URL, locale, postId,
  );
  return endpoint ? <BlogCommentsPanel key={endpoint} endpoint={endpoint} locale={locale} /> : null;
}

export function BlogCommentsPanel({ endpoint, locale }: { endpoint: string; locale: Locale }) {
  const copy = blogCommentsCopy[locale];
  const label = useId();
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });
  const [refresh, setRefresh] = useState(0);
  const [body, setBody] = useState("");
  const [consent, setConsent] = useState(false);
  const [sent, setSent] = useState<Sent>("idle");
  const intent = useRef<string | null>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    const abort = new AbortController();
    const timeout = window.setTimeout(() => {
      abort.abort();
      setLoaded({ state: "failed" });
    }, 8000);
    void fetch(endpoint, { ...requestSettings, signal: abort.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Comments unavailable");
        const comments = parsePublishedBlogComments(await response.json());
        if (!abort.signal.aborted) setLoaded({ state: "ready", comments });
      })
      .catch(() => { if (!abort.signal.aborted) setLoaded({ state: "failed" }); })
      .finally(() => window.clearTimeout(timeout));
    return () => { window.clearTimeout(timeout); abort.abort(); };
  }, [endpoint, refresh]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || !consent || !body.trim()) return;
    inFlight.current = true;
    setSent("sending");
    const abort = new AbortController();
    const timeout = window.setTimeout(() => abort.abort(), 8000);
    try {
      const intentId = intent.current ?? window.crypto.randomUUID().replace(/-/g, "");
      intent.current = intentId;
      const response = await fetch(endpoint, {
        ...requestSettings, method: "POST", signal: abort.signal,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ intent: "public", consent: true, text: body, intentId }),
      });
      if (response.status === 202) {
        intent.current = null;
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
      inFlight.current = false;
    }
  }

  const date = new Intl.DateTimeFormat(dateLocales[locale], { dateStyle: "medium", timeZone: "Asia/Taipei" });

  return (
    <section aria-labelledby={label + "-heading"} className="mt-8 rounded-3xl border border-slate-200 bg-white p-5 sm:p-8">
      <h2 id={label + "-heading"} className="text-xl font-bold text-slate-950">{copy.heading}</h2>
      {loaded.state === "loading" ? <p role="status" className="mt-3">{copy.loading}</p>
        : loaded.state === "failed" ? (
          <div className="mt-3">
            <p role="status">{copy.unavailable}</p>
            <button type="button" className="mt-2 font-semibold text-blue-700 underline" onClick={() => {
              setLoaded({ state: "loading" });
              setRefresh((value) => value + 1);
            }}>{copy.reload}</button>
          </div>
        ) : loaded.comments.length === 0 ? <p role="status" className="mt-3">{copy.empty}</p> : (
          <ul className="mt-4 space-y-3">
            {loaded.comments.map((comment) => (
              <li key={comment.id} className="rounded-lg border border-slate-200 p-3">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <strong>{copy.anonymous}</strong>
                  <time dateTime={comment.publishedAt} className="text-sm text-slate-600">{date.format(new Date(comment.publishedAt))}</time>
                </p>
                <p className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{comment.text}</p>
                {comment.reply && (
                  <div className="mt-3 border-s-4 border-blue-200 ps-3">
                    <p><strong>{copy.staff}</strong> <time dateTime={comment.reply.publishedAt} className="text-sm text-slate-600">{date.format(new Date(comment.reply.publishedAt))}</time></p>
                    <p className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{comment.reply.text}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      <p className="mt-3 text-slate-700">{copy.invite}</p>
      <form onSubmit={submit} className="mt-6 space-y-3 border-t border-slate-200 pt-5">
        <p id={label + "-disclosure"} className="text-sm text-slate-700">{copy.disclosure}</p>
        <label className="block font-semibold" htmlFor={label + "-comment"}>{copy.label}</label>
        <textarea id={label + "-comment"} value={body} disabled={sent === "sending"} onChange={(event) => {
          intent.current = null;
          setBody(event.target.value);
          setSent("idle");
        }} aria-describedby={label + "-disclosure"} maxLength={1000} required rows={4}
          className="block w-full resize-y rounded-md border border-slate-400 px-3 py-2 focus-visible:outline-2 focus-visible:outline-blue-700" />
        <label className="flex items-start gap-2">
          <input type="checkbox" className="mt-1" checked={consent} disabled={sent === "sending"} onChange={(event) => setConsent(event.target.checked)} required />
          <span>{copy.consent}</span>
        </label>
        <button type="submit" disabled={sent === "sending" || !consent || !body.trim()}
          className="rounded-md bg-slate-900 px-4 py-2 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-50">
          {sent === "sending" ? copy.sending : copy.send}
        </button>
        <p role="status" aria-live="polite">{sent !== "idle" && sent !== "sending" && copy[sent]}</p>
      </form>
    </section>
  );
}
