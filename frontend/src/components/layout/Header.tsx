"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import {
  createLocalizedPath,
  getLocaleFromPathname,
  removeLocalePrefix,
} from "@/i18n/locales";
import type { Locale } from "@/i18n/locales";
import { LOCALIZED_ROUTES_PUBLISHED } from "@/i18n/release-gate";
import styles from "./SiteLayout.module.css";
import { searchCopy } from "@/components/search/copy";

type NavItem = {
  label: Record<Locale, string>;
  href: string;
};

type HeaderText = {
  skipLink: string;
  siteName: string;
  tagline: string;
  homeAriaLabel: string;
  mainNavigationAriaLabel: string;
  menuLabel: string;
};

const headerText: Record<Locale, HeaderText> = {
  ja: {
    skipLink: "メインコンテンツへ移動",
    siteName: "AWS資格ロードマップラボ",
    tagline: "Cloud Practitioner / SAA 学習サイト",
    homeAriaLabel: "AWS資格ロードマップラボのトップページへ移動",
    mainNavigationAriaLabel: "メインナビゲーション",
    menuLabel: "メニュー",
  },
  en: {
    skipLink: "Skip to main content",
    siteName: "AWS Cert Roadmap Lab",
    tagline: "Cloud Practitioner / SAA learning site",
    homeAriaLabel: "Go to AWS Cert Roadmap Lab home page",
    mainNavigationAriaLabel: "Main navigation",
    menuLabel: "Menu",
  },
  zh: {
    skipLink: "跳到主要內容",
    siteName: "AWS證照路線圖實驗室",
    tagline: "Cloud Practitioner / SAA 學習網站",
    homeAriaLabel: "前往AWS證照路線圖實驗室首頁",
    mainNavigationAriaLabel: "主要導覽",
    menuLabel: "選單",
  },
};

const navItems: NavItem[] = [
  {
    label: {
      ja: "ホーム",
      en: "Home",
      zh: "首頁",
    },
    href: "/",
  },
  {
    label: {
      ja: "用語集",
      en: "Terms",
      zh: "術語集",
    },
    href: "/terms",
  },
  {
    label: {
      ja: "比較",
      en: "Comparisons",
      zh: "服務比較",
    },
    href: "/comparisons",
  },
  {
    label: {
      ja: "模擬問題",
      en: "Questions",
      zh: "模擬題",
    },
    href: "/questions",
  },
  {
    label: {
      ja: "構成図",
      en: "Architectures",
      zh: "架構圖",
    },
    href: "/architectures",
  },
  {
    label: {
      ja: "ブログ",
      en: "Blog",
      zh: "部落格",
    },
    href: "/blog",
  },
  {
    label: {
      ja: "ロードマップ",
      en: "Roadmap",
      zh: "學習路線圖",
    },
    href: "/roadmap",
  },
  {
    label: {
      ja: "問い合わせ",
      en: "Contact",
      zh: "聯絡我們",
    },
    href: "/contact",
  },
];

function isActivePath(pathname: string, href: string): boolean {
  const contentPathname = removeLocalePrefix(pathname);

  if (href === "/") {
    return contentPathname === "/";
  }

  return contentPathname === href || contentPathname.startsWith(`${href}/`);
}

type DisclosureState = "closed" | "hover" | "pinned";

// Keep this focus-handoff boundary aligned with the CSS layout boundary.
const desktopNavigationQuery = "(min-width: 1200px) and (min-height: 320px)";
const usesDesktopNavigation = (): boolean => window.matchMedia(desktopNavigationQuery).matches;

export function Header({ blogLocales }: { blogLocales: Record<string, readonly Locale[]> }): ReactElement {
  const currentPathname = usePathname() ?? "/";
  const currentLocale = getLocaleFromPathname(currentPathname);
  const text = headerText[currentLocale];
  const [disclosure, setDisclosure] = useState<DisclosureState>("closed");
  const disclosureRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const primaryNavigationRef = useRef<HTMLElement>(null);
  const isOpen = disclosure !== "closed";

  const dismiss = useCallback((returnFocus = false): void => {
    if (returnFocus) {
      triggerRef.current?.focus({ preventScroll: true });
    }
    setDisclosure("closed");
  }, []);

  const revealFocusedItem = useCallback((): void => {
    const panel = panelRef.current;
    const focused = document.activeElement;
    if (!panel || !focused || !panel.contains(focused) || panel.dataset.expanded !== "true" || usesDesktopNavigation()) return;

    const item = focused.getBoundingClientRect();
    const region = panel.getBoundingClientRect();
    const inset = 4;
    if (item.height + inset * 2 > panel.clientHeight) {
      dismiss(true);
      return;
    }

    // Do not use scrollIntoView here: it can scroll the article as well as the panel.
    const clippedTop = item.top - region.top - inset;
    const clippedBottom = item.bottom - region.top - panel.clientHeight + inset;
    if (clippedTop < 0) panel.scrollTop += clippedTop;
    else if (clippedBottom > 0) panel.scrollTop += clippedBottom;
  }, [dismiss]);

  useEffect(() => {
    const media = window.matchMedia(desktopNavigationQuery);
    const handleLayoutChange = (): void => {
      const focused = document.activeElement;
      const trigger = triggerRef.current;
      if (media.matches && focused === trigger) {
        const primary = primaryNavigationRef.current;
        const destination = primary?.querySelector<HTMLAnchorElement>('a[aria-current="page"]')
          ?? primary?.querySelector<HTMLAnchorElement>("a");
        destination?.focus({ preventScroll: true });
      } else if (!media.matches && panelRef.current?.contains(focused)) {
        trigger?.focus({ preventScroll: true });
      }
      dismiss();
    };
    media.addEventListener("change", handleLayoutChange);
    return () => media.removeEventListener("change", handleLayoutChange);
  }, [dismiss]);

  useEffect(() => {
    const panel = panelRef.current;
    if (!isOpen || !panel || usesDesktopNavigation()) return;

    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || event.defaultPrevented || usesDesktopNavigation()) return;
      const restoreFocus = disclosureRef.current?.contains(document.activeElement) ?? false;
      if (restoreFocus) event.preventDefault();
      dismiss(restoreFocus);
    };
    const handleOutsideClick = (event: MouseEvent): void => {
      if (!usesDesktopNavigation() && event.target instanceof Node && !disclosureRef.current?.contains(event.target)) {
        dismiss(panel.contains(document.activeElement));
      }
    };
    const observer = new ResizeObserver(revealFocusedItem);
    observer.observe(panel);
    document.addEventListener("keydown", handleEscape);
    document.addEventListener("click", handleOutsideClick);

    return () => {
      observer.disconnect();
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("click", handleOutsideClick);
    };
  }, [dismiss, isOpen, revealFocusedItem]);

  const closeAfterNavigation = (): void => {
    if (!usesDesktopNavigation()) dismiss(panelRef.current?.contains(document.activeElement));
  };

  return (
    <header className={`${styles.header} border-b border-slate-200 bg-white`}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {text.skipLink}
      </a>

      <div className={`${styles.headerRow} mx-auto flex min-h-[3.75rem] w-full max-w-7xl items-center py-3 pl-4 pr-28 sm:pl-6 lg:pl-8`}>
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <Link
            href={createLocalizedPath(currentLocale, "/")}
            onClick={closeAfterNavigation}
            className="flex min-w-0 flex-col text-slate-950"
            aria-label={text.homeAriaLabel}
          >
            <span className="truncate text-base font-bold tracking-tight sm:text-lg">
              {text.siteName}
            </span>
            <span className="hidden text-xs text-slate-500 sm:inline">{text.tagline}</span>
          </Link>
          {(currentLocale === "ja" || LOCALIZED_ROUTES_PUBLISHED) && (
            <Link
              aria-label={searchCopy[currentLocale].title}
              title={searchCopy[currentLocale].title}
              href={createLocalizedPath(currentLocale, "/search")}
              prefetch={false}
              className="inline-flex size-11 shrink-0 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-slate-50 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus-visible:outline-2 focus-visible:-outline-offset-2 md:w-auto md:px-2.5"
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="m16 16 4 4" strokeLinecap="round" />
              </svg>
              <span className="hidden whitespace-nowrap md:inline">{searchCopy[currentLocale].title}</span>
            </Link>
          )}
        </div>
        <div
          ref={disclosureRef}
          className={`${styles.disclosure} pointer-events-none fixed right-[max(0.5rem,env(safe-area-inset-right))] top-[max(0.5rem,env(safe-area-inset-top))] z-50 flex flex-col items-end`}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse" && !usesDesktopNavigation()) {
              setDisclosure((current) => current === "closed" ? "hover" : current);
            }
          }}
          onPointerLeave={(event) => {
            if (!usesDesktopNavigation() && !event.currentTarget.contains(document.activeElement)) {
              setDisclosure((current) => current === "hover" ? "closed" : current);
            }
          }}
          onBlur={(event) => {
            if (!usesDesktopNavigation() && !event.currentTarget.contains(event.relatedTarget)) dismiss();
          }}
        >
          <button
            ref={triggerRef}
            type="button"
            className={`${styles.trigger} pointer-events-auto inline-flex h-11 min-w-11 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-sm font-semibold text-slate-900 shadow-sm hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-slate-900`}
            aria-controls="site-navigation"
            aria-expanded={isOpen}
            onClick={(event) => {
              if (usesDesktopNavigation()) return;
              const keyboardOrAssistiveClick = event.detail === 0;
              // A pointer click should pin a hover preview rather than immediately close it.
              setDisclosure((current) =>
                current === "pinned" || (current === "hover" && keyboardOrAssistiveClick)
                  ? "closed"
                  : "pinned"
              );
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M2 4h12M2 8h12M2 12h12" />
            </svg>
            {text.menuLabel}
          </button>

          <div
            ref={panelRef}
            id="site-navigation"
            data-expanded={isOpen}
            onFocus={revealFocusedItem}
            className={`${styles.panel} pointer-events-auto max-h-[max(0px,calc(100dvh-max(0.5rem,env(safe-area-inset-top))-2.75rem-max(0.5rem,env(safe-area-inset-bottom))))] w-[min(17rem,calc(100vw-1rem-env(safe-area-inset-left)-env(safe-area-inset-right)))] overflow-y-auto overscroll-contain rounded-md border border-slate-200 bg-white p-2 shadow-lg`}
          >
            <nav ref={primaryNavigationRef} className={`${styles.primaryNavigation} grid gap-1`} aria-label={text.mainNavigationAriaLabel}>
              {navItems.map((item) => {
                const active = isActivePath(currentPathname, item.href);

                return (
                  <Link
                    key={item.href}
                    href={createLocalizedPath(currentLocale, item.href)}
                    onClick={closeAfterNavigation}
                    className={[
                      `${styles.primaryLink} flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:-outline-offset-2`,
                      active
                        ? "bg-slate-900 text-white focus-visible:outline-white"
                        : "text-slate-700 hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-slate-900",
                    ].join(" ")}
                    aria-current={active ? "page" : undefined}
                  >
                    {item.label[currentLocale]}
                  </Link>
                );
              })}
            </nav>

            {/* ACR-012 (#322): no internal links from Japanese pages to en/zh while sealed. */}
            {LOCALIZED_ROUTES_PUBLISHED ? (
              <div className={`${styles.languageSwitcher} mt-2 border-t border-slate-200 pt-2`}>
                <LanguageSwitcher blogLocales={blogLocales} onNavigate={closeAfterNavigation} />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
