"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import type { Locale } from "@/i18n/locales";
import { searchCopy } from "./copy";
import type { SearchEntry, prepareSearch } from "@/lib/search/match";
import { orderSearchResults, paginateSearchResults, searchOrders, searchPageButtons, type SearchOrder } from "@/lib/search/result-state";

type SearchStatus = "empty" | "loading" | "error" | "results";
const pageControl = "min-h-11 min-w-11 rounded-md border border-slate-300 px-2.5 text-sm font-medium text-slate-900 hover:bg-slate-100 focus-visible:outline-2 disabled:cursor-default disabled:bg-slate-50 disabled:text-slate-500";

export function SearchPage({ locale }: { locale: Locale }) {
  const copy = searchCopy[locale];
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchEntry[]>([]);
  const [status, setStatus] = useState<SearchStatus>("empty");
  const [order, setOrder] = useState<SearchOrder>("relevance");
  const [page, setPage] = useState(1);
  const focusAfterPageChange = useRef(false);
  const resultSummary = useRef<HTMLParagraphElement>(null);
  const ordered = useMemo(() => orderSearchResults(result, order), [result, order]);
  const pageResults = paginateSearchResults(ordered, page);
  const showResults = status === "results" && result.length > 0;
  const composition = useRef(false);
  const active = useRef(false);
  const assets = useRef<Promise<[typeof import("@/lib/search/match"), ReturnType<typeof prepareSearch>]> | null>(null);

  useEffect(() => {
    if (!focusAfterPageChange.current) return;
    focusAfterPageChange.current = false;
    const summary = resultSummary.current;
    summary?.focus({ preventScroll: true });
    summary?.scrollIntoView({ block: "start" });
  }, [page]);

  function changePage(next: number) {
    if (next < 1 || next > pageResults.totalPages || next === pageResults.page) return;
    focusAfterPageChange.current = true;
    setPage(next);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (composition.current || active.current) return;
    setPage(1);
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
        : result.length ? copy.results(pageResults.first, pageResults.last, result.length) : copy.none;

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
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <p ref={resultSummary} tabIndex={-1} role="status" aria-live="polite" className="scroll-mt-4 text-slate-700">{feedback}</p>
        {showResults && (
          <label className="flex min-w-0 max-w-full items-center gap-2 text-sm text-slate-700">
            <span className="shrink-0">{copy.sort}</span>
            <select className="min-h-11 min-w-0 rounded-md border border-slate-400 bg-white px-2 text-slate-900" value={order}
              onChange={(event) => { setOrder(event.target.value as SearchOrder); setPage(1); }}
            >
              {searchOrders.map((value) => <option key={value} value={value}>{copy.orders[value]}</option>)}
            </select>
          </label>
        )}
      </div>
      {showResults && (
        <ul className="divide-y divide-slate-200 break-words">
          {pageResults.items.map((entry) => (
            <li key={entry.href} className="py-4">
              <p className="text-sm text-slate-700">{copy.types[entry.type]}</p>
              <Link prefetch={false} className="inline-block py-1 font-semibold text-blue-800 underline" href={entry.href}>{entry.title}</Link>
              <p className="text-slate-700">{entry.summary}</p>
              {(entry.u || entry.p) && (
                <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                  {entry.u && <span>{copy.updated}: <time dateTime={entry.u}>{entry.u}</time></span>}
                  {entry.p && <span>{copy.published}: <time dateTime={entry.p}>{entry.p}</time></span>}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {showResults && pageResults.totalPages > 1 && (
        <nav aria-label={copy.pagination} className="border-t border-slate-200 pt-4">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button type="button" className={pageControl} disabled={pageResults.page === 1}
              onClick={() => changePage(pageResults.page - 1)}>
              <span aria-hidden="true">‹ </span>{copy.previous}
            </button>
            {searchPageButtons(pageResults.page, pageResults.totalPages).map((item) =>
              typeof item !== "number" ? <span aria-hidden="true" key={item} className="px-1">…</span> : (
                <button type="button" key={item} aria-label={copy.page(item)}
                  aria-current={item === pageResults.page ? "page" : undefined}
                  className={`${pageControl} ${item === pageResults.page ? "border-slate-900 bg-slate-900 text-white hover:bg-slate-800" : ""}`}
                  onClick={() => changePage(item)}>
                  {item}
                </button>
              ),
            )}
            <button type="button" className={pageControl} disabled={pageResults.page === pageResults.totalPages}
              onClick={() => changePage(pageResults.page + 1)}>
              {copy.next}<span aria-hidden="true"> ›</span>
            </button>
          </div>
          <p className="mt-2 text-center text-sm text-slate-600">{copy.currentPage(pageResults.page, pageResults.totalPages)}</p>
        </nav>
      )}
    </section>
  );
}
