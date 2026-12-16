import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuestionPlayer } from "@/components/questions/QuestionPlayer";
import type { ResolvedLink } from "@/components/questions/QuestionPlayer";
import { questionPlayerLabelsByLocale } from "@/components/questions/question-player-labels";
import { createPageMetadata } from "@/lib/seo";
import { isExistingTerm, isExistingComparison } from "@/lib/termGuards";
import {
  createQuestionDetailMetadataInput,
  getAdjacentQuestionIds,
  getQuestionForDetailPage,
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

export default async function EnglishQuestionDetailPage({
  params,
}: PageProps): Promise<React.JSX.Element> {
  const { questionId } = await params;
  const question = getQuestionForDetailPage(LOCALE, questionId);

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
  );
}
