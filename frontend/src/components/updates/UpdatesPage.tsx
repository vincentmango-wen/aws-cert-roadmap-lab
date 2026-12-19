import { Issue386PreviewNotice } from "@/components/Issue386PreviewNotice";
import type { Locale, UpdateItem } from "@/contents/updates/types";
import { getDictionary } from "@/i18n/dictionaries";
import { DailyUpdates } from "./DailyUpdates";
import { isPublicationPreview } from "@/contents/updates/publication-preview";

export function UpdatesPage({ items, locale, showPendingPreview = isPublicationPreview() }: { items: UpdateItem[]; locale: Locale; showPendingPreview?: boolean }) {
  const copy = getDictionary(locale).updates;
  return <section aria-labelledby="updates-heading" className="mx-auto w-full max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
    {items.some((item) => item.id === "comparison:cmp-016" || item.id === "announcement:waf-pricing-correction") ? <Issue386PreviewNotice /> : null}
    <header className="space-y-4"><h1 id="updates-heading" className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{copy.title}</h1>
      <p className="leading-8 text-slate-600">{copy.introduction}</p></header>
    {items.length === 0 ? <p className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-600">{copy.empty}</p> :
      <DailyUpdates items={items} locale={locale} showPendingPreview={showPendingPreview} />}
  </section>;
}
