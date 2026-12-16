import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuestionPlayer } from "@/components/questions/QuestionPlayer";
import type { ResolvedLink } from "@/components/questions/QuestionPlayer";
import { questionPlayerLabelsByLocale } from "@/components/questions/question-player-labels";
import { buildQuestionQuizJsonLd } from "@/lib/questionJsonLd";
import { createPageMetadata } from "@/lib/seo";
import { isExistingTerm, isExistingComparison } from "@/lib/termGuards";
import {
  createQuestionDetailMetadataInput,
  getAdjacentQuestionIds,
  getQuestionForDetailPage,
  getQuestionStaticParams,
  getQuestionCategoryDisplayLabel,
  getRandomQuestionCandidateIds,
} from "../question-detail-data";

type QuestionDetailPageProps = {
  params: Promise<{
    questionId: string;
  }>;
};

const LOCALE = "ja" as const;

export const dynamicParams = false;

export function generateStaticParams() {
  return getQuestionStaticParams(LOCALE);
}

export async function generateMetadata({
  params,
}: QuestionDetailPageProps): Promise<Metadata> {
  const { questionId } = await params;
  const result = createPageMetadata(createQuestionDetailMetadataInput(LOCALE, questionId));
  const question = getQuestionForDetailPage(LOCALE, questionId);
  if (question && !question.published) {
    return {
      ...result,
      title: `${question.questionId.toUpperCase()} | SAA-C03 · Preview`,
      description: question.question,
      robots: { index: false, follow: false },
    };
  }
  return result;
}

export default async function QuestionDetailPage({
  params,
}: QuestionDetailPageProps): Promise<React.JSX.Element> {
  const { questionId } = await params;
  const question = getQuestionForDetailPage(LOCALE, questionId);

  if (!question) {
    notFound();
  }

  const { previousQuestionId, nextQuestionId } = getAdjacentQuestionIds(
    LOCALE,
    questionId,
  );

  // Check existence on the server and pass resolved structures to the client.
  // Keep the termGuards import (terms.json, 85KB) out of the use-client QuestionPlayer
  // to avoid including the large data file in the client bundle.
  const resolvedServices: ResolvedLink[] = (question.relatedServices ?? []).map(
    (id) => ({ id, exists: isExistingTerm(id) }),
  );
  const resolvedTerms: ResolvedLink[] = (question.relatedTerms ?? []).map(
    (id) => ({ id, exists: isExistingTerm(id) }),
  );
  const resolvedComparisons: ResolvedLink[] = (
    question.relatedComparisons ?? []
  ).map((id) => ({ id, exists: isExistingComparison(id) }));

  // Quiz structured data (Japanese only). To comply with structured-data policies, output only
  // text that QuestionPlayer always renders in static HTML.
  const quizJsonLd = buildQuestionQuizJsonLd(question, LOCALE);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(quizJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <QuestionPlayer
        locale={LOCALE}
        labels={questionPlayerLabelsByLocale[LOCALE]}
        question={question}
        categoryLabel={getQuestionCategoryDisplayLabel(LOCALE, question)}
        previousQuestionId={previousQuestionId ?? undefined}
        nextQuestionId={nextQuestionId ?? undefined}
        randomQuestionCandidateIds={getRandomQuestionCandidateIds(LOCALE, questionId)}
        resolvedServices={resolvedServices}
        resolvedTerms={resolvedTerms}
        resolvedComparisons={resolvedComparisons}
      />
    </>
  );
}
