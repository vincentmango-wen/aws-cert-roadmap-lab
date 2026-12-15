"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import type { Locale } from "@/i18n/locales";
import { searchCopy } from "./copy";
import type { SearchEntry, prepareSearch } from "@/lib/search/match";

type SearchStatus = "empty" | "loading" | "error" | "results";
const limit = 30;

export function SearchPage({ locale }: { locale: Locale }) {
  const copy = searchCopy[locale];
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchEntry[]>([]);
  const [status, setStatus] = useState<SearchStatus>("empty");
  const composition = useRef(false);
  const active = useRef(false);
  const assets = useRef<Promise<[typeof import("@/lib/search/match"), ReturnType<typeof prepareSearch>]> | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (composition.current || active.current) return;
    if (query.trim().normalize("NFKC").length < 2) {
      setStatus("empty");
      setResult([]);
      return;
    }
    active.current = true;
    setStatus("loading");
    try {
      assets.current ??= Promise.all([
        import("@/lib/search/match"),
        fetch(`/search-data/${locale}/index.json`).then((response) => {
          if (!response.ok) throw new Error("Search data could not be loaded.");
          return response.json() as Promise<SearchEntry[]>;
        }),
      ]).then(([module, entries]) => [module, module.prepareSearch(entries, locale)]);
      const [module, entries] = await assets.current;
      setResult(module.search(entries, query, locale));
      setStatus("results");
    } catch {
      assets.current = null;
      setResult([]);
      setStatus("error");
    } finally {
      active.current = false;
    }
  }

  const feedback = status === "loading" ? copy.loading
    : status === "error" ? copy.error
      : status === "empty" ? copy.empty
        : result.length ? copy.results(Math.min(result.length, limit), result.length) : copy.none;

  return (
    <section className="mx-auto w-full max-w-3xl min-w-0 space-y-5">
      <h1 className="text-3xl font-bold text-slate-950">{copy.title}</h1>
      <p className="text-slate-700">{copy.hint}</p>
      <form role="search" onSubmit={onSubmit} className="space-y-2">
        <label htmlFor="site-search" className="block font-semibold">{copy.label}</label>
        <div className="flex flex-wrap gap-2">
          <input id="site-search" type="search" autoComplete="off" maxLength={160} placeholder={copy.example}
            className="min-h-11 min-w-0 flex-1 rounded-md border border-slate-400 px-3"
            value={query} onChange={(event) => setQuery(event.target.value)}
            onCompositionStart={() => { composition.current = true; }}
            onCompositionEnd={() => { composition.current = false; }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (composition.current || event.nativeEvent.isComposing)) event.preventDefault();
            }}
          />
          <button type="submit" aria-disabled={status === "loading"} className="min-h-11 rounded-md bg-slate-900 px-4 font-semibold text-white">{copy.submit}</button>
        </div>
      </form>
      <p role="status" aria-live="polite" className="text-slate-700">{feedback}</p>
      {status === "results" && result.length > 0 && (
        <ul className="divide-y divide-slate-200 break-words">
          {result.slice(0, limit).map((entry) => (
            <li key={entry.href} className="py-4">
              <p className="text-sm text-slate-700">{copy.types[entry.type]}</p>
              <Link prefetch={false} className="inline-block py-1 font-semibold text-blue-800 underline" href={entry.href}>{entry.title}</Link>
              <p className="text-slate-700">{entry.summary}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
