"use client";

import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { GroupedPagination } from "../shared/GroupedPagination";
import { getDictionary } from "../../i18n/dictionaries";
import { createLocalizedPath, type Locale } from "../../i18n/locales";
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
  Question,
  QuestionCategory,
  QuestionDifficulty,
} from "../../types/question";

type CategoryFilter = "all" | QuestionCategory;

type DifficultyFilter = "all" | QuestionDifficulty;

type QuestionListClientProps = {
  questions: Question[];
  locale: Locale;
  categories?: readonly QuestionCategory[];
};

export function QuestionListClient({
  questions,
  locale,
  categories = LEGACY_QUESTION_CATEGORIES,
}: QuestionListClientProps) {
  const labels = getDictionary(locale).questions;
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
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label
              htmlFor="question-category-filter"
              className="block text-sm font-semibold text-slate-900"
            >
              {labels.categoryLabel}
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
              <option value="all">{labels.allCategoriesLabel}</option>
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