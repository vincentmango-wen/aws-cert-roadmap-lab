import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogListContent } from "@/components/blog/BlogListContent";
import {
  getBlogPageData,
  getBlogPageParams,
  getBlogPaginatedMetadata,
} from "@/app/(site)/blog/blog-page-data";
import { createPageMetadata } from "@/lib/seo";

export const dynamicParams = false;

type Props = { params: Promise<{ pageNumber: string }> };

export function generateStaticParams() {
  return getBlogPageParams("zh");
}

async function getPageData(params: Props["params"]) {
  const { pageNumber } = await params;
  // Reject aliases such as /page/1, /page/02 and /page/2.0 rather than clamping.
  if (!/^(?:[2-9]|[1-9][0-9]+)$/.test(pageNumber)) notFound();
  const data = getBlogPageData("zh", Number(pageNumber));
  if (!data) notFound();
  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getPageData(params);
  return createPageMetadata(getBlogPaginatedMetadata(data.locale, data.page));
}

export default async function BlogPaginationPage({ params }: Props) {
  return <BlogListContent {...await getPageData(params)} />;
}
