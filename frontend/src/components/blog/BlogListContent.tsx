import { ExamTag } from "@/components/certifications/ExamTag";
import { getBlogDisplayTags } from "./blog-tag-display";
import Link from "next/link";
import type { ReactElement } from "react";
import { SectionUpdates } from "@/components/updates/SectionUpdates";
import { createLocalizedPath } from "@/i18n/locales";
import { getBlogListPath, type BlogPageData } from "@/app/(site)/blog/blog-page-data";

const pageControl = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";
const pageLink = `${pageControl} border-slate-200 bg-white text-slate-800 hover:border-blue-500 hover:text-blue-800`;

export function BlogListContent({
  locale,
  labels,
  posts,
  page,
  totalPages,
  totalPosts,
  visibleRange,
}: BlogPageData): ReactElement {
  const homePath = createLocalizedPath(locale, "/");
  const roadmapPath = createLocalizedPath(locale, "/roadmap");
  const termsPath = createLocalizedPath(locale, "/terms");
  const questionsPath = createLocalizedPath(locale, "/questions");

  return (
    <div className="bg-slate-50">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <nav
            className="text-sm text-slate-500"
            aria-label={labels.breadcrumbAriaLabel}
          >
            <Link href={homePath} className="hover:text-slate-900">
              {labels.homeLabel}
            </Link>
            <span className="mx-2">/</span>
            <span className="font-medium text-slate-900">
              {labels.blogLabel}
            </span>
          </nav>

          <div className="mt-8 max-w-3xl rounded-2xl border border-blue-100 bg-blue-50/60 p-5 sm:p-6">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-700">
              {labels.heroEyebrow}
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
              {labels.heroTitle}
            </h1>
            <p className="mt-5 text-base leading-8 text-slate-600">
              {labels.heroDescription}
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-3xl font-bold text-slate-950">
                {totalPosts}
              </p>
              <p className="mt-1 text-sm font-medium text-slate-600">
                {labels.publishedCountLabel}
              </p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-3xl font-bold text-slate-950">
                {labels.clfTitle}
              </p>
              <p className="mt-1 text-sm font-medium text-slate-600">
                {labels.clfDescription}
              </p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-3xl font-bold text-slate-950">
                {labels.saaTitle}
              </p>
              <p className="mt-1 text-sm font-medium text-slate-600">
                {labels.saaDescription}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
        <SectionUpdates section="blog" locale={locale} />
        <section className="pt-10">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-950">
                {labels.latestSectionTitle}
              </h2>
              <p className="mt-2 text-sm leading-7 text-slate-600">
                {labels.latestSectionDescription}
              </p>
              {totalPosts > 0 ? (
                <p className="mt-1 text-sm text-slate-600">
                  {labels.rangeLabel(visibleRange.start, visibleRange.end, totalPosts)} · {labels.newestFirstLabel}
                </p>
              ) : null}
            </div>
          </div>

          {posts.length > 0 ? (
            <ul className="grid gap-4">
              {posts.map((post) => (
                <li key={post.slug}>
                  <Link
                    href={createLocalizedPath(locale, `/blog/${post.slug}`)}
                    className="group block rounded-2xl border border-slate-200 border-l-4 border-l-blue-500 bg-white p-5 shadow-sm transition hover:border-blue-400 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:p-6"
                  >
                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
                        {labels.articleLabel}
                      </span>
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {post.category}
                      </span>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                        {post.publishedAt}
                      </span>
                    </div>

                    <h3 className="mt-2 text-xl font-bold leading-7 text-slate-950 group-hover:text-blue-700">
                      {post.title}
                    </h3>

                    <p className="mt-1 line-clamp-3 text-sm leading-6 text-slate-600">
                      {post.description}
                    </p>

                    {getBlogDisplayTags(post).length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {getBlogDisplayTags(post).map(({ label: tag, code }) => code ? (
                          <ExamTag key={code} code={code} size="compact" />
                        ) : (
                          <span
                            key={tag}
                            className="rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-500"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    <p className="mt-3 text-sm font-semibold text-blue-700 sm:text-right">
                      {labels.readArticleLabel}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <h3 className="text-lg font-bold text-slate-950">
                {labels.emptyTitle}
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                {labels.emptyDescription}
              </p>
            </div>
          )}
          {totalPages > 1 ? (
            <nav aria-label={labels.paginationLabel} className="mt-7 border-t border-slate-200 pt-5">
              <ul className="flex flex-wrap items-center gap-2">
                {page > 1 ? (
                  <li><Link className={pageLink} href={getBlogListPath(locale, page - 1)}>{labels.previousLabel}</Link></li>
                ) : (
                  <li><span aria-disabled="true" className={`${pageControl} border-slate-200 text-slate-500`}>{labels.previousLabel}</span></li>
                )}
                {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
                  <li key={number}>
                    {number === page ? (
                      <span aria-current="page" aria-label={labels.pageLabel(number)} className={`${pageControl} border-blue-700 bg-blue-700 text-white`}>
                        {number}
                      </span>
                    ) : (
                      <Link className={pageLink} href={getBlogListPath(locale, number)} aria-label={labels.pageLabel(number)}>
                        {number}
                      </Link>
                    )}
                  </li>
                ))}
                {page < totalPages ? (
                  <li><Link className={pageLink} href={getBlogListPath(locale, page + 1)}>{labels.nextLabel}</Link></li>
                ) : (
                  <li><span aria-disabled="true" className={`${pageControl} border-slate-200 text-slate-500`}>{labels.nextLabel}</span></li>
                )}
              </ul>
            </nav>
          ) : null}
        </section>

        <section className="mt-12 rounded-3xl bg-slate-950 p-8 text-white">
          <div className="max-w-3xl">
            <h2 className="text-2xl font-bold">{labels.introTitle}</h2>
            <p className="mt-3 text-sm leading-7 text-slate-300">
              {labels.introBody}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={roadmapPath}
                className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-slate-100"
              >
                {labels.roadmapCtaLabel}
              </Link>
              <Link
                href={termsPath}
                className="rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                {labels.termsCtaLabel}
              </Link>
              <Link
                href={questionsPath}
                className="rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                {labels.questionsCtaLabel}
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
