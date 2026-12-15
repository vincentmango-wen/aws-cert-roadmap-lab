import type { Metadata } from "next";
import { SearchPage } from "@/components/search/SearchPage";
import { searchCopy } from "@/components/search/copy";

export const metadata: Metadata = {
  title: searchCopy.en.title,
  robots: { index: false, follow: true },
};

export default function Page() {
  return <SearchPage locale="en" />;
}
