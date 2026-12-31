export type ExamCode = "CLF-C02" | "SAA-C03" | "AIF-C01" | "DVA-C03";

export type QuestionDifficulty = "easy" | "normal" | "hard";

export type QuestionCategory =
  | "Cloud Concepts"
  | "Security and Compliance"
  | "Cloud Technology and Services"
  | "Billing, Pricing, and Support"
  | "Secure Architectures"
  | "Resilient Architectures"
  | "High-Performing Architectures"
  | "Cost-Optimized Architectures"
  | "Fundamentals of AI and ML"
  | "Fundamentals of GenAI"
  | "Applications of Foundation Models"
  | "Guidelines for Responsible AI"
  | "Security, Compliance, and Governance for AI Solutions"
  | "Development with AWS Services"
  | "Security"
  | "Testing and Deployment"
  | "Troubleshooting and Optimization";

export type SingleChoiceId = "A" | "B" | "C" | "D";
export type ChoiceId = SingleChoiceId | "E";

export type QuestionChoice = {
  choiceId: ChoiceId;
  text: string;
};

import type { OfficialDoc } from "@/types/official-doc";
export type { OfficialDoc };

export type Question = {
  questionId: string;
  exam: ExamCode;
  category: QuestionCategory;
  domain: string;
  difficulty: QuestionDifficulty;
  question: string;
  choices: QuestionChoice[];
  explanation: string;
  choiceExplanations?: Partial<Record<ChoiceId, string>>;
  /**
   * Objective practical uses and common misconceptions; no personal anecdotes or first-person opinions.
   * Separate multiple paragraphs with double newlines (\n\n).
   */
  practicalNote?: string;
  /**
   * External official-document links. Hide the section when undefined or empty.
   */
  officialDocs?: OfficialDoc[];
  relatedServices?: string[];
  relatedTerms?: string[];
  relatedComparisons?: string[];
  tags?: string[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
} & (
  | { questionType?: "single"; correctChoiceId: SingleChoiceId; correctChoiceIds?: never }
  | { questionType: "multiple"; correctChoiceIds: [ChoiceId, ChoiceId]; correctChoiceId?: never }
);

export type QuestionCategorySummary = {
  category: QuestionCategory;
  label: string;
  description: string;
  count: number;
};

export type QuestionDifficultySummary = {
  difficulty: QuestionDifficulty;
  label: string;
  count: number;
};