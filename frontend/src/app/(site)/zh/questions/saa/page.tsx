import { ExamTag } from "@/components/certifications/ExamTag";
import type { Metadata } from "next";
import Link from "next/link";
import { QuestionListClient } from "@/components/questions/QuestionListClient";
import { getPublishedSaaQuestionsByLocale, getSaaQuestionListForPage } from "../../../questions/question-detail-data";
import { createPageMetadata } from "@/lib/seo";

const LOCALE = "zh" as const;

export const metadata: Metadata = createPageMetadata({
  title: "SAA-C03 模擬題",
  description:
    "AWS Solutions Architect Associate（SAA-C03）四選一模擬題練習。",
  path: "/zh/questions/saa",
  keywords: ["SAA-C03", "AWS Solutions Architect Associate", "模擬題"],
});

const questions = getPublishedSaaQuestionsByLocale(LOCALE);

export default function ChineseSaaQuestionsPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <nav className="text-sm text-slate-600" aria-label="麵包屑">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/zh" className="hover:text-blue-700">
              首頁
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/zh/questions" className="hover:text-blue-700">
              模擬題
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-semibold text-slate-900">SAA-C03</li>
        </ol>
      </nav>

      <section className="mt-6 rounded-3xl bg-slate-950 px-6 py-10 text-white md:px-10 md:py-14">
        <ExamTag code="SAA-C03" />
        <h1 className="mt-4 text-3xl font-bold tracking-tight md:text-5xl">
          AWS Solutions Architect Associate 模擬題
        </h1>
        <p className="mt-5 max-w-3xl text-base leading-8 text-slate-200 md:text-lg">
          沿著 SAA-C03 考試領域，練習安全性、可用性、效能與成本最佳化的架構設計選擇。
        </p>
      </section>

      <section className="mt-10">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold text-emerald-700">Questions</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-950">題目列表</h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              可依分類與難度篩選。
            </p>
          </div>

          <Link
            href="/zh/questions"
            className="text-sm font-bold text-emerald-700 hover:text-emerald-900"
          >
            返回模擬題首頁 →
          </Link>
        </div>

        <div className="mt-6">
          {questions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <p className="font-semibold text-slate-900">
                繁體中文 SAA-C03 模擬題即將推出。
              </p>
              <p className="mt-2 text-sm text-slate-600">
                目前可參考日文版：{" "}
                <Link
                  href="/questions/saa"
                  className="text-emerald-700 hover:text-emerald-900"
                >
                  /questions/saa
                </Link>
                。
              </p>
            </div>
          ) : (
            <QuestionListClient questions={getSaaQuestionListForPage(LOCALE)} locale="zh" />
          )}
        </div>
      </section>
    </div>
  );
}
