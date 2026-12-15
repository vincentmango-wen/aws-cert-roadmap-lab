import type { Metadata } from "next";
import { SearchPage } from "@/components/search/SearchPage";
import { searchCopy } from "@/components/search/copy";
import { isSealedPathname } from "@/i18n/release-gate";

export const metadata: Metadata = {
  title: searchCopy.zh.title,
  robots: { index: false, follow: !isSealedPathname("/zh/search") },
};

export default function Page() {
  return <SearchPage locale="zh" />;
}
