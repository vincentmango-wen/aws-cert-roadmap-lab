"use client";

import Link from "next/link";
import type { ReactElement } from "react";
import { selectSectionUpdates, type SectionUpdatesKind } from "@/contents/updates/section-updates";
import { getDictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import type { UpdateItem } from "@/contents/updates/types";
import { PublicationDate } from "./PublicationDate";
import { useFirstPublicationDates } from "./useFirstPublicationDates";

const headings: Record<Locale, string> = {
  ja: "このセクションの最新情報",
  en: "Recent updates in this section",
  zh: "本區最新更新",
};

export function SectionUpdateList({ section, locale, items, showPendingPreview = false }: { section: SectionUpdatesKind; locale: Locale; items: UpdateItem[]; showPendingPreview?: boolean }): ReactElement | null {
  const entries = selectSectionUpdates(useFirstPublicationDates(items), section, locale);
  if (entries.length === 0) return null;

  const headingId = `section-updates-${section}-heading`;
  const copy = getDictionary(locale).updates;
  return (
    <section data-section-updates={section} aria-labelledby={headingId} className="mx-auto mt-8 w-full max-w-6xl">
      <h2 id={headingId} className="text-xl font-bold text-slate-950">{headings[locale]}</h2>
      <ol className={`mt-3 grid gap-3 ${entries.length === 2 ? "md:grid-cols-2" : ""}`}>
        {entries.map(({ id, title, date, dateLabel, eventKind, dateSource, href }) => (
          <li key={id} data-section-update-id={id} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
            {(date || (showPendingPreview && dateSource === "first-deployment")) && <div className="flex flex-wrap gap-x-2 gap-y-1 text-sm text-slate-600">
              <PublicationDate locale={locale} date={date} label={dateLabel} showPendingPreview={showPendingPreview} separateLabel />
              {dateLabel === "announced" && eventKind === "update" ? <span>{copy.eventDescriptions[eventKind]}</span> : null}
            </div>}
            <Link href={href} className="mt-1 inline-block max-w-full rounded-sm font-semibold text-sky-800 underline-offset-4 [overflow-wrap:anywhere] hover:underline focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">
              {title}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
