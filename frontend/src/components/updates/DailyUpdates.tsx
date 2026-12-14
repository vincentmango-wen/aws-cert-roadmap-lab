"use client";

import type { Locale, UpdateItem } from "@/contents/updates/types";
import { groupUpdatesByDate } from "@/contents/updates/group-by-date";
import { DailyUpdateCard } from "./DailyUpdateCard";
import { useFirstPublicationDates } from "./useFirstPublicationDates";

export function DailyUpdates({ items, locale, showPendingPreview }: { items: UpdateItem[]; locale: Locale; showPendingPreview?: boolean }) {
  return <div className="grid grid-cols-1 gap-6">
    {groupUpdatesByDate(useFirstPublicationDates(items)).map(group =>
      <DailyUpdateCard key={group.date} group={group} locale={locale} showPendingPreview={showPendingPreview} />)}
  </div>;
}
