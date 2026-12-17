"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore, type ReactElement } from "react";
import { certificationLanguageHref } from "@/contents/certifications/navigation";
import {
  getAvailableLocalesForPathname,
  getHtmlLang,
  removeLocalePrefix,
  getLocaleFromPathname,
  getLocaleConfig,
  type Locale,
} from "@/i18n/locales";

type LanguageSwitcherProps = {
  onNavigate?: () => void;
  blogLocales: Record<string, readonly Locale[]>;
};

type LanguageSwitcherText = {
  ariaLabel: string;
  current: string;
  switchTo: (language: string) => string;
};

const languageSwitcherText: Record<Locale, LanguageSwitcherText> = {
  ja: {
    ariaLabel: "表示言語を選択",
    current: "現在の表示言語",
    switchTo: (language: string) => `${language}へ切り替え`,
  },
  en: {
    ariaLabel: "Select display language",
    current: "Current language",
    switchTo: (language: string) => `Switch to ${language}`,
  },
  zh: {
    ariaLabel: "選擇顯示語言",
    current: "目前顯示語言",
    switchTo: (language: string) => `切換到${language}`,
  },
};

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
const readHash = () => window.location.hash;
const serverHash = () => "";

export function LanguageSwitcher({ onNavigate, blogLocales }: LanguageSwitcherProps): ReactElement | null {
  const pathname = usePathname();
  const hash = useSyncExternalStore(subscribeHash, readHash, serverHash);
  const blogSlug = removeLocalePrefix(pathname).match(/^\/blog\/(page\/[1-9][0-9]*|[^/]+)$/)?.[1];
  const availableLocales = blogSlug
    ? (blogLocales[blogSlug] ?? [])
    : getAvailableLocalesForPathname(pathname);
  const currentLocale = getLocaleFromPathname(pathname);
  const text = languageSwitcherText[currentLocale];

  if (availableLocales.length < 2) {
    return null;
  }

  return (
    <nav
      aria-label={text.ariaLabel}
      className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 p-1"
    >
      {availableLocales.map((locale) => {
        const config = getLocaleConfig(locale);
        const isCurrent = locale === currentLocale;
        const href = certificationLanguageHref(locale, pathname, hash);

        return (
          <Link
            key={locale}
            href={href}
            hrefLang={getHtmlLang(locale)}
            lang={getHtmlLang(locale)}
            onClick={onNavigate}
            aria-current={isCurrent ? "page" : undefined}
            title={
              isCurrent
                ? `${config.nativeLabel} - ${text.current}`
                : text.switchTo(config.nativeLabel)
            }
            className={[
              "inline-flex h-8 min-w-10 items-center justify-center rounded-full px-3 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2",
              isCurrent
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-white hover:text-slate-950",
            ].join(" ")}
          >
            <span aria-hidden="true">{config.shortLabel}</span>
            <span className="sr-only">
              {isCurrent
                ? `${config.nativeLabel} - ${text.current}`
                : text.switchTo(config.nativeLabel)}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
