"use client";

import Link from "next/link";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GroupedPagination } from "../shared/GroupedPagination";
import { getDictionary } from "../../i18n/dictionaries";
import { createLocalizedPath, type Locale } from "../../i18n/locales";
import { isPublishedLocale } from "../../i18n/release-gate";
import { questionPlayerLabelsByLocale } from "./question-player-labels";
import {
  LEGACY_QUESTION_CATEGORIES,
  QUESTION_DIFFICULTIES,
  formatRelatedServices,
} from "../../lib/questions";
import {
  getTotalPages,
  getVisibleRange,
  paginate,
  QUESTIONS_PER_PAGE,
} from "../../lib/pagination";
import type {
  ExamCode,
  Question,
  QuestionCategory,
  QuestionDifficulty,
} from "../../types/question";

type CategoryFilter = "all" | QuestionCategory;

type DifficultyFilter = "all" | QuestionDifficulty;

type QuestionListClientProps = {
  exam: ExamCode;
  questions: Question[];
  locale: Locale;
  categories?: readonly QuestionCategory[];
  domainFilterLabels?: { label: string; all: string };
};

const randomListScope = {
  ja: (count: number) => count
    ? `この試験の全 ${count} 問から出題（絞り込み・ページに関係なく）。`
    : "出題できる公開済みの問題がありません。",
  zh: (count: number) => count
    ? `從本考試全部 ${count} 題抽選，不受篩選或分頁限制。`
    : "目前沒有可抽選的已發布題目。",
  en: (count: number) => count === 0
    ? "No published questions available."
    : count === 1
      ? "Pick the only published question in this exam, regardless of filters or page."
      : `Pick from all ${count} questions in this exam, regardless of filters or page.`,
} satisfies Record<Locale, (count: number) => string>;

export function pickListRandomQuestionPath(
  locale: Locale,
  candidateIds: readonly string[],
  random: () => number = Math.random,
) {
  if (!candidateIds.length) return undefined;
  const candidateId = candidateIds[Math.floor(random() * candidateIds.length)];
  return candidateId
    ? createLocalizedPath(locale, `/questions/${candidateId}`)
    : undefined;
}

export function QuestionListClient({
  exam,
  questions,
  locale,
  categories = LEGACY_QUESTION_CATEGORIES,
  domainFilterLabels,
}: QuestionListClientProps) {
  const labels = getDictionary(locale).questions;
  const randomScopeId = useId();
  // The exam's published locale-specific list is the source, not the filtered/paginated view.
  const randomCandidateIds = useMemo(() => {
    if (!isPublishedLocale(locale)) return [];
    return Array.from(new Set(questions
      .filter((question) => question.exam === exam && question.published)
      .map((question) => question.questionId)));
  }, [exam, locale, questions]);

  const handleRandomQuestion = () => {
    const path = pickListRandomQuestionPath(locale, randomCandidateIds);
    if (path) window.location.assign(path);
  };
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>("all");
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<DifficultyFilter>("all");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const resultsTopRef = useRef<HTMLElement>(null);
  const currentPageButtonRef = useRef<HTMLButtonElement>(null);
  const focusAfterPaging = useRef(false);

  const filteredQuestions = useMemo(() => {
    return questions.filter((question) => {
      const categoryMatched =
        selectedCategory === "all" || question.category === selectedCategory;
      const difficultyMatched =
        selectedDifficulty === "all" ||
        question.difficulty === selectedDifficulty;

      return categoryMatched && difficultyMatched;
    });
  }, [questions, selectedCategory, selectedDifficulty]);

  const totalPages = getTotalPages(filteredQuestions.length, QUESTIONS_PER_PAGE);

  const paginatedQuestions = useMemo(
    () => paginate(filteredQuestions, currentPage, QUESTIONS_PER_PAGE),
    [filteredQuestions, currentPage],
  );

  const visibleRange = getVisibleRange(
    filteredQuestions.length,
    currentPage,
    QUESTIONS_PER_PAGE,
  );

  useLayoutEffect(() => {
    if (!focusAfterPaging.current) return;
    focusAfterPaging.current = false;
    const button = currentPageButtonRef.current;
    if (!button) return;
    button.focus({ preventScroll: true });
    // Reconcile after the updated result list has taken its new height.
    const frame = requestAnimationFrame(() => {
      if (document.activeElement !== button) return;
      const rect = button.getBoundingClientRect();
      if (rect.top < 8 || rect.bottom > window.innerHeight - 8) {
        button.scrollIntoView({ behavior: "instant", block: "center" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [currentPage]);

  const handlePageChange = (page: number, keyboard: boolean): void => {
    if (keyboard && page === currentPage) return;
    focusAfterPaging.current = keyboard;
    setCurrentPage(page);
    if (!keyboard) {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      resultsTopRef.current?.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth", block: "start" });
    }
  };

  return (
    <section className="space-y-8" ref={resultsTopRef}>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <p id={randomScopeId} className="min-w-0 text-sm leading-relaxed text-slate-600">
            {randomListScope[locale](randomCandidateIds.length)}
          </p>
          <button
            type="button"
            aria-describedby={randomScopeId}
            disabled={randomCandidateIds.length === 0}
            onClick={handleRandomQuestion}
            className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500 disabled:cursor-not-allowed disabled:bg-slate-500 sm:w-auto"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5 shrink-0">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c1.2 0 2.2-.7 3.1-1.8M14 7.8C15.1 6.7 16.4 6 18 6h3m-4-4 4 4-4 4" />
            </svg>
            <span>{questionPlayerLabelsByLocale[locale].randomQuestionLabel}</span>
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label
              htmlFor="question-category-filter"
              className="block text-sm font-semibold text-slate-900"
            >
              {domainFilterLabels?.label ?? labels.categoryLabel}
            </label>
            <select
              id="question-category-filter"
              value={selectedCategory}
              onChange={(event) => {
                setSelectedCategory(event.target.value as CategoryFilter);
                setCurrentPage(1);
              }}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="all">{domainFilterLabels?.all ?? labels.allCategoriesLabel}</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {labels.categoryLabels[category]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="question-difficulty-filter"
              className="block text-sm font-semibold text-slate-900"
            >
              {labels.difficultyLabel}
            </label>
            <select
              id="question-difficulty-filter"
              value={selectedDifficulty}
              onChange={(event) => {
                setSelectedDifficulty(event.target.value as DifficultyFilter);
                setCurrentPage(1);
              }}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="all">{labels.allDifficultiesLabel}</option>
              {QUESTION_DIFFICULTIES.map((difficulty) => (
                <option key={difficulty} value={difficulty}>
                  {labels.difficultyLabels[difficulty]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p role="status" className="mt-4 text-sm text-slate-600">
          {filteredQuestions.length > QUESTIONS_PER_PAGE ? (
            <>
              {labels.paginationRangeBefore}
              {visibleRange.start}
              {labels.paginationRangeBetweenStartEnd}
              {visibleRange.end}
              {labels.paginationRangeBetweenEndTotal}
              {filteredQuestions.length}
              {labels.paginationRangeAfter}
            </>
          ) : (
            <>
              {labels.filteredCountPrefix}
              {filteredQuestions.length}
              {labels.filteredCountSeparator}
              {questions.length}
              {labels.filteredCountSuffix}
            </>
          )}
        </p>
      </div>

      {filteredQuestions.length > 0 ? (
        <>
          <div className="grid gap-4">
            {paginatedQuestions.map((question) => (
              <Link
                key={question.questionId}
                href={createLocalizedPath(
                  locale,
                  `/questions/${question.questionId}`,
                )}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
              >
                <div className="flex flex-col gap-3">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {question.questionId.toUpperCase()}
                      </span>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                        {labels.categoryLabels[question.category]}
                      </span>
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                        {labels.difficultyLabels[question.difficulty]}
                      </span>
                    </div>

                    <h2 className="text-base font-bold leading-relaxed text-slate-950 group-hover:text-blue-700 md:text-lg">
                      {question.question}
                    </h2>

                    <p className="text-sm text-slate-600">
                      {labels.relatedServicesLabel}
                      {labels.labelSeparator}
                      {formatRelatedServices(
                        question.relatedServices,
                        labels.noRelatedServicesLabel,
                      )}
                    </p>
                  </div>

                  <span className="text-sm font-semibold text-blue-700">
                    {labels.viewQuestionLabel}
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <GroupedPagination
            currentPage={currentPage}
            totalPages={totalPages}
            navigation={{ onPageChange: handlePageChange }}
            currentPageButtonRef={currentPageButtonRef}
            labels={{
              nav: labels.paginationNavAriaLabel,
              page: (page) => `${labels.paginationGoToPageAriaLabelPrefix}${page}${labels.paginationGoToPageAriaLabelSuffix}`,
              group: (direction, start, end) => {
                const range = start === end ? String(start) : `${start}${labels.paginationGroupRangeSeparator}${end}`;
                const text = labels.paginationGroupLabel.replace("{range}", range);
                const template = direction === "previous" ? labels.paginationPreviousGroupAriaLabel : labels.paginationNextGroupAriaLabel;
                return { text, aria: template.replace("{range}", text).replace("{start}", String(start)) };
              },
            }}
          />
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
          <p className="font-semibold text-slate-900">
            {labels.emptyStateTitle}
          </p>
          <p className="mt-2 text-sm text-slate-600">
            {labels.emptyStateDescription}
          </p>
        </div>
      )}
    </section>
  );
}