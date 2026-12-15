import { isLocale, locales } from "@/i18n/locales";
import { isPublishedLocale } from "@/i18n/release-gate";
import { createSearchIndex } from "@/lib/search/catalog";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.filter(isPublishedLocale).map((locale) => ({ locale }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale) || !isPublishedLocale(locale)) return new Response(null, { status: 404 });
  return Response.json(createSearchIndex(locale), { headers: { "X-Robots-Tag": "noindex" } });
}
