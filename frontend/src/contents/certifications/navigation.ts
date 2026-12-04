import { createLocalizedPath, removeLocalePrefix, type Locale } from "@/i18n/locales";

// Keep this small client-safe inventory separate from the server-rendered guide copy.
export const certificationAnchors = [
  "cert-index", "exam-status", "group-0", "group-1", "group-2", "group-3", "group-4",
  "ai-business-strategist", "cloud-practitioner", "ai-practitioner", "solutions-architect-associate",
  "developer-associate", "cloudops-engineer-associate", "data-engineer-associate",
  "machine-learning-engineer-associate", "solutions-architect-professional", "devops-engineer-professional",
  "generative-ai-developer-professional", "advanced-networking-specialty", "security-specialty",
] as const;

export function createCertificationHref(locale: Locale, hash = ""): string {
  const anchor = hash.startsWith("#") ? hash.slice(1) : hash;
  const valid = certificationAnchors.some(value => value === anchor);
  return `${createLocalizedPath(locale, "/certifications")}${valid ? `#${anchor}` : ""}`;
}

export function certificationLanguageHref(locale: Locale, pathname: string, hash: string): string {
  return removeLocalePrefix(pathname) === "/certifications"
    ? createCertificationHref(locale, hash)
    : createLocalizedPath(locale, pathname);
}
