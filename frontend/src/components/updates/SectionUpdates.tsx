import { getUpdatesInventory } from "@/contents/updates";
import { selectSectionCandidates, type SectionUpdatesKind } from "@/contents/updates/section-updates";
import { isPublicationPreview } from "@/contents/updates/publication-preview";
import type { Locale } from "@/i18n/locales";
import { isPublishedLocale } from "@/i18n/release-gate";
import { SectionUpdateList } from "./SectionUpdateList";

export function SectionUpdates({ section, locale }: { section: SectionUpdatesKind; locale: Locale }) {
  if (!isPublishedLocale(locale)) return null;
  const items = selectSectionCandidates(getUpdatesInventory().itemsByLocale[locale], section, locale);
  return <SectionUpdateList section={section} locale={locale} items={items} showPendingPreview={isPublicationPreview()} />;
}
