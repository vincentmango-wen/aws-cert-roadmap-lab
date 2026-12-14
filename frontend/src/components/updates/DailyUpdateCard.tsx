import type { DailyUpdateGroup } from "@/contents/updates/group-by-date";
import { firstPublicationId } from "@/contents/updates/first-publication";
import type { Locale } from "@/contents/updates/types";
import { UpdateEntry } from "./UpdateEntry";

export function DailyUpdateCard({ group, locale, showPendingPreview }: { group: DailyUpdateGroup; locale: Locale; showPendingPreview?: boolean }) {
  const id = group.date ? `date-${group.date}` : "undated-announcements";
  return <section id={id} data-update-date={group.date || undefined} aria-labelledby={group.date ? `${id}-heading` : undefined}
    className="min-w-0 scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
    {group.date && <h2 id={`${id}-heading`} className="text-xl font-bold text-slate-950"><time dateTime={group.date}>{group.date}</time></h2>}
    <div className={`divide-y divide-slate-200 ${group.date ? "mt-5" : ""}`}>{group.items.map(item =>
      <article key={item.id} id={item.id} data-update-id={item.id} data-first-publication-id={firstPublicationId(item)} className="min-w-0 scroll-mt-24 py-6 first:pt-0 last:pb-0">
        <UpdateEntry item={item} locale={locale} headingLevel={group.date ? 3 : 2} showPendingPreview={showPendingPreview} />
      </article>)}
    </div>
  </section>;
}
