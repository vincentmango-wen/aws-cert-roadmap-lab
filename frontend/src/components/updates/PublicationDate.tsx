import type { Locale, DateLabel } from "@/contents/updates/types";
import { getDictionary } from "@/i18n/dictionaries";

const pending: Record<Locale, string> = { zh: "等待發布", en: "Awaiting publication", ja: "公開待ち" };

export function PublicationDate({ locale, date, label, showPendingPreview = false, separateLabel = false }: {
  locale: Locale; date: string; label: DateLabel; showPendingPreview?: boolean; separateLabel?: boolean;
}) {
  if (!date) return showPendingPreview ? <span>{pending[locale]}</span> : null;
  const copy = getDictionary(locale).updates.dates[label];
  return <>{separateLabel ? <span>{copy}</span> : copy + " "}<time dateTime={date}>{date}</time></>;
}
