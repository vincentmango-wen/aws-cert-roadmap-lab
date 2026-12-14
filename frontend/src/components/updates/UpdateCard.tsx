import type { Locale, UpdateItem } from "@/contents/updates/types";
import { UpdateEntry } from "./UpdateEntry";

export function UpdateCard({ item, locale, headingLevel = 2, showPendingPreview = false }: { item: UpdateItem; locale: Locale; headingLevel?: 2 | 3; showPendingPreview?: boolean }) {
  return <article id={item.id} data-update-id={item.id} className="min-w-0 scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
    <UpdateEntry item={item} locale={locale} headingLevel={headingLevel} showPendingPreview={showPendingPreview} />
  </article>;
}
