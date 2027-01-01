import { ExamTag } from "@/components/certifications/ExamTag";
import Link from "next/link";
import { QuestionDomainCountTiles } from "@/components/questions/QuestionDomainCountTiles";
import { QuestionListClient } from "@/components/questions/QuestionListClient";
import { getDictionary } from "@/i18n/dictionaries";
import { DVA_QUESTION_CATEGORIES, getQuestionCategorySummaries } from "@/lib/questions";
import { createPageMetadata } from "@/lib/seo";
import {
  createDvaQuestionsListPath,
  createLocalizedQuestionPath,
  createQuestionsListPath,
  getPublishedDvaQuestionsByLocale,
  type QuestionDetailLocale,
} from "./question-detail-data";

const text = {
  "zh": {
    "title": "DVA-C03 模擬題",
    "description": "透過原創單選題與複選題，練習 AWS 應用開發、安全、測試與部署、疑難排解與最佳化，並涵蓋 AI 輔助開發。",
    "listdesc": "練習 AWS Certified Developer – Associate（DVA-C03）的四個考試領域，包含單選、複選與解題解析。",
    "link": "查看 DVA-C03 題庫",
    "unit": "題",
    "listUnit": "題",
    "guide": "考綱配重與題庫分布",
    "filter": "依考試領域與難度篩選",
    "allDomains": "所有領域"
  },
  "ja": {
    "title": "DVA-C03 模擬問題",
    "description": "オリジナルの単一選択・複数選択問題で、AWSアプリケーションの開発、セキュリティ、テストとデプロイ、トラブルシューティングと最適化、AI支援開発を学びましょう。",
    "listdesc": "AWS Certified Developer – Associate（DVA-C03）の4つの試験分野を、単一選択・複数選択問題と解説で確認しましょう。",
    "link": "DVA-C03の問題を見る",
    "unit": "問",
    "listUnit": "問",
    "guide": "試験の配点比率と問題数",
    "filter": "試験分野・難易度で絞り込む",
    "allDomains": "すべての分野"
  },
  "en": {
    "title": "DVA-C03 Practice Questions",
    "description": "Practice AWS application development, security, testing and deployment, troubleshooting and optimization, including AI-assisted development, with original single- and multiple-answer questions.",
    "listdesc": "Practice the four AWS Certified Developer – Associate (DVA-C03) exam domains with single- and multiple-answer questions and explanations.",
    "link": "View DVA-C03 questions",
    "unit": "",
    "listUnit": "questions",
    "guide": "Exam weights and question counts",
    "filter": "Filter by domain and difficulty",
    "allDomains": "All domains"
  }
} as const;

export function dvaListMetadata(locale: QuestionDetailLocale) {
  const copy = text[locale];
  return createPageMetadata({
    title: copy.title, description: copy.listdesc, path: createDvaQuestionsListPath(locale),
    enableLanguageAlternates: true,
    keywords: ["DVA-C03", "AWS Certified Developer – Associate", copy.title],
  });
}

export function DvaQuestionCard({ locale }: { locale: QuestionDetailLocale }) {
  const copy = text[locale];
  const count = getPublishedDvaQuestionsByLocale(locale).length;
  return (
    <article className="rounded-2xl border border-rose-200 bg-rose-50 p-6 shadow-sm">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <ExamTag code="DVA-C03" size="compact" />
          <h2 className="mt-2 break-words text-2xl font-bold text-slate-950">{copy.title}</h2>
        </div>
        <span className="rounded-full bg-white px-3 py-1 text-sm font-bold whitespace-nowrap text-rose-700">{count}{locale === "zh" ? " " : ""}{copy.unit}</span>
      </div>
      <p className="mt-4 text-sm leading-7 text-slate-700">{copy.description}</p>
      <Link href={createDvaQuestionsListPath(locale)} className="mt-6 inline-flex min-h-11 items-center rounded-full bg-rose-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-rose-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-700">{copy.link}</Link>
    </article>
  );
}

export function DvaQuestionsPage({ locale }: { locale: QuestionDetailLocale }) {
  const copy = text[locale];
  const labels = getDictionary(locale).questions;
  const questions = getPublishedDvaQuestionsByLocale(locale);
  const summaries = getQuestionCategorySummaries(questions);
  const categorySummaries = DVA_QUESTION_CATEGORIES.flatMap((category) => {
    const summary = summaries.find((entry) => entry.category === category);
    return summary ? [{ category, label: labels.categoryLabels[category], count: summary.count, weight: [30, 26, 22, 22][DVA_QUESTION_CATEGORIES.indexOf(category)] }] : [];
  });

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <nav className="text-sm text-slate-600" aria-label={labels.breadcrumbQuestions}>
        <ol className="flex flex-wrap items-center gap-2">
          <li><Link href={createLocalizedQuestionPath(locale, "/")} className="hover:text-rose-700">{labels.breadcrumbHome}</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link href={createQuestionsListPath(locale)} className="hover:text-rose-700">{labels.breadcrumbQuestions}</Link></li>
          <li aria-hidden="true">/</li>
          <li className="font-semibold text-slate-900" aria-current="page">DVA-C03</li>
        </ol>
      </nav>
      <header className="mt-6 mb-8 rounded-3xl border border-rose-200 bg-rose-50 p-7 md:p-10">
        <ExamTag code="DVA-C03" />
        <h1 className="mt-2 text-3xl font-bold text-slate-950 md:text-4xl">{copy.title}</h1>
        <p className="mt-4 max-w-3xl leading-7 text-slate-700">{copy.listdesc}</p>
        {categorySummaries.length > 0 && (
          <div>
            <p className="mt-6 text-sm font-semibold text-rose-950">{copy.guide}</p>
            <QuestionDomainCountTiles summaries={categorySummaries} variant="dva" unit={copy.listUnit} />
          </div>
        )}
      </header>
      <QuestionListClient exam="DVA-C03" locale={locale} questions={questions} categories={DVA_QUESTION_CATEGORIES} domainFilterLabels={{ label: copy.filter, all: copy.allDomains }} />
    </div>
  );
}
