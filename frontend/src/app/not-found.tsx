"use client";

import { usePathname } from "next/navigation";
import type { ReactElement } from "react";
import { getLocaleFromPathname } from "@/i18n/locales";
import { renderRecoveryPanel } from "@/components/not-found/recovery.mjs";
import "@/components/not-found/recovery.css";

export default function NotFound(): ReactElement {
  const locale = getLocaleFromPathname(usePathname() ?? "/");
  // Shared static copy and illustration only; never insert the requested URL.
  return <div dangerouslySetInnerHTML={{ __html: renderRecoveryPanel(locale) }} />;
}
