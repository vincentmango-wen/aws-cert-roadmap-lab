import { beforeEach, describe, expect, it, vi } from "vitest";

const release = vi.hoisted(() => ({ sealed: false }));

vi.mock("@/i18n/release-gate", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/i18n/release-gate")>(),
  isSealedPathname: (pathname: string) => release.sealed && /^\/(en|zh)(\/|$)/.test(pathname),
}));

const pages = {
  ja: () => import("@/app/(site)/search/page"),
  en: () => import("@/app/(site)/en/search/page"),
  zh: () => import("@/app/(site)/zh/search/page"),
};

beforeEach(() => {
  vi.resetModules();
  release.sealed = false;
});

describe("search robots metadata", () => {
  it.each(["ja", "en", "zh"] as const)("keeps published %s search noindex, follow", async (locale) => {
    expect((await pages[locale]()).metadata.robots).toMatchObject({ index: false, follow: true });
  });

  it.each(["en", "zh"] as const)("keeps sealed %s search noindex, nofollow", async (locale) => {
    release.sealed = true;
    expect((await pages[locale]()).metadata.robots).toMatchObject({ index: false, follow: false });
  });

  it("keeps the Japanese search followable when other locales are sealed", async () => {
    release.sealed = true;
    expect((await pages.ja()).metadata.robots).toMatchObject({ index: false, follow: true });
  });
});
