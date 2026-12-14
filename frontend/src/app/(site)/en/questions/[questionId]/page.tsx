import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuestionFeedback } from "@/components/questions/QuestionFeedback";
import { QuestionPlayer } from "@/components/questions/QuestionPlayer";
import type { ResolvedLink } from "@/components/questions/QuestionPlayer";
import { questionPlayerLabelsByLocale } from "@/components/questions/question-player-labels";
import { isPublishedLocale } from "@/i18n/release-gate";
import { createPageMetadata } from "@/lib/seo";
import { isExistingTerm, isExistingComparison } from "@/lib/termGuards";
import {
  createQuestionDetailMetadataInput,
  getAdjacentQuestionIds,
  getPublishedQuestionByIdLocale,
  getQuestionStaticParams,
  getQuestionCategoryDisplayLabel,
  getRandomQuestionCandidateIds,
} from "../../../questions/question-detail-data";

type PageProps = {
  params: Promise<{ questionId: string }>;
};

const LOCALE = "en" as const;

export const dynamicParams = false;

export function generateStaticParams() {
  return getQuestionStaticParams(LOCALE);
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { questionId } = await params;
  return createPageMetadata(
    createQuestionDetailMetadataInput(LOCALE, questionId),
  );
}

export default async function EnglishQuestionDetailPage({
  params,
}: PageProps): Promise<React.JSX.Element> {
  const { questionId } = await params;
  const question = getPublishedQuestionByIdLocale(LOCALE, questionId);

  if (!question) {
    notFound();
  }

  const { previousQuestionId, nextQuestionId } = getAdjacentQuestionIds(
    LOCALE,
    questionId,
  );

  const resolvedServices: ResolvedLink[] = (question.relatedServices ?? []).map(
    (id) => ({ id, exists: isExistingTerm(id) }),
  );
  const resolvedTerms: ResolvedLink[] = (question.relatedTerms ?? []).map(
    (id) => ({ id, exists: isExistingTerm(id) }),
  );
  const resolvedComparisons: ResolvedLink[] = (
    question.relatedComparisons ?? []
  ).map((id) => ({ id, exists: isExistingComparison(id) }));

  return (
    <>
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
      <QuestionFeedback locale={LOCALE} questionId={questionId} publicLocaleEnabled={isPublishedLocale(LOCALE)} />
    </>
  );
}
