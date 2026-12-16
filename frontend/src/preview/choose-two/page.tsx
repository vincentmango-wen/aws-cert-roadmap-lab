import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getQuestionCategoryDisplayLabel } from "@/app/(site)/questions/question-detail-data";
import { QuestionPlayer } from "@/components/questions/QuestionPlayer";
import { chooseTwoExamples, type PreviewLocale } from "./data";

const labels = {
  ja: { title: "複数選択のプレビュー", note: "レビュー用のサンプルです。正式な問題集には含まれません。" },
  en: { title: "Choose two preview", note: "Examples for review only. They are not part of the published question bank." },
  zh: { title: "複選題預覽", note: "這些是審查用示範題，不計入正式題庫。" },
} as const;

export function previewMetadata(locale: PreviewLocale): Metadata {
  return { title: labels[locale].title, robots: { index: false, follow: false } };
}

export function previewParams(locale: PreviewLocale) {
  return chooseTwoExamples[locale].map(({ questionId }) => ({ questionId }));
}

export async function renderChooseTwoPreview(
  locale: PreviewLocale,
  params: Promise<{ questionId: string }>,
) {
  if (process.env.VERCEL !== "1"
    || process.env.VERCEL_ENV !== "preview"
    || process.env.VERCEL_GIT_COMMIT_REF !== "preview/465-choose-two-examples") notFound();
  const { questionId } = await params;
  const items = chooseTwoExamples[locale];
  const question = items.find((entry) => entry.questionId === questionId);
  if (!question) notFound();
  const prefix = locale === "ja" ? "" : `/${locale}`;
  const { title, note } = labels[locale];
  return (
    <>
      <aside className="mx-auto mt-6 max-w-4xl px-4 text-slate-900 sm:px-6 lg:px-8">
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm">{note}</p>
        <nav aria-label={title} className="mt-3 flex flex-wrap gap-2">
          {items.map(({ questionId: id }) => (
            <Link
              key={id}
              href={`${prefix}/preview/choose-two/${id}`}
              aria-current={id === questionId ? "page" : undefined}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm aria-[current=page]:bg-slate-200"
            >
              {id.toUpperCase()}
            </Link>
          ))}
        </nav>
      </aside>
      <QuestionPlayer
        locale={locale}
        question={question}
        categoryLabel={getQuestionCategoryDisplayLabel(locale, question)}
        resolvedServices={[]}
        resolvedTerms={[]}
        resolvedComparisons={[]}
      />
    </>
  );
}
