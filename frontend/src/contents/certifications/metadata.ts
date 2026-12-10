import type { Locale } from "@/i18n/locales";
import { createPageMetadata } from "@/lib/seo";
import { certificationUi } from "./data";
import { createCertificationHref } from "./navigation";

export function certificationsMetadata(locale: Locale) {
  return createPageMetadata({
    title: certificationUi[locale].title,
    description: certificationUi[locale].intro,
    path: createCertificationHref(locale) as `/${string}`,
    locale,
    enableLanguageAlternates: true,
  });
}
