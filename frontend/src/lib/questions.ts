import { getDictionary } from "../i18n/dictionaries";
import type {
  Question,
  QuestionCategory,
  QuestionCategorySummary,
  QuestionDifficulty,
  QuestionDifficultySummary,
} from "../types/question";

/**
 * Japanese category labels from questions.categoryLabels in the Japanese dictionary. Reuse the same
 * single definition as localized pages rather than duplicating Japanese labels. Record<QuestionCategory,
 * string> causes a compile error if the dictionary's QuestionCategoryKey omits a QuestionCategory.
 */
export const QUESTION_CATEGORY_LABELS: Record<QuestionCategory, string> =
  getDictionary("ja").questions.categoryLabels;

export const QUESTION_CATEGORY_DESCRIPTIONS: Record<QuestionCategory, string> = {
  "Cloud Concepts":
    "クラウドの価値、責任共有モデル、スケーラビリティ、可用性などを確認します。",
  "Security and Compliance":
    "IAM、責任共有モデル、暗号化、コンプライアンス、セキュリティサービスを確認します。",
  "Cloud Technology and Services":
    "EC2、S3、Lambda、RDS、DynamoDB、VPCなど主要AWSサービスを確認します。",
  "Billing, Pricing, and Support":
    "AWS料金、無料枠、Budgets、Cost Explorer、サポートプランを確認します。",
  "Secure Architectures":
    "IAM、暗号化、ネットワーク分離、最小権限、監査ログなど、セキュアな設計判断を確認します。",
  "Resilient Architectures":
    "Multi-AZ、フェイルオーバー、疎結合、バックアップ、災害対策など、障害に強い設計を確認します。",
  "High-Performing Architectures":
    "CloudFront、キャッシュ、読み取りスケーリング、非同期処理など、性能を高める設計を確認します。",
  "Cost-Optimized Architectures":
    "S3ライフサイクル、Spot、Savings Plans、VPC Endpoint、ログ保持など、コストを抑える設計を確認します。",
  "Fundamentals of AI and ML": "AIと機械学習の基礎を確認します。",
  "Fundamentals of GenAI": "生成AIの基礎を確認します。",
  "Applications of Foundation Models": "基盤モデルの活用を確認します。",
  "Guidelines for Responsible AI": "責任あるAIの指針を確認します。",
  "Security, Compliance, and Governance for AI Solutions": "AIソリューションのセキュリティ、コンプライアンス、ガバナンスを確認します。",
  "Development with AWS Services": "AWSサービスを活用したアプリケーション開発を確認します。",
  Security: "認証、認可、暗号化、AIサービスの保護を確認します。",
  "Testing and Deployment": "テスト、デプロイ、開発ワークフローを確認します。",
  "Troubleshooting and Optimization": "トラブルシューティング、監視、パフォーマンスと最適化を確認します。",
};

/**
 * Japanese difficulty labels from the dictionary's questions.difficultyLabels, like
 * QUESTION_CATEGORY_LABELS. Centralizing the definition prevents the list, detail and hub pages from
 * showing different difficulty labels for the same question.
 */
export const QUESTION_DIFFICULTY_LABELS: Record<QuestionDifficulty, string> =
  getDictionary("ja").questions.difficultyLabels;

export const LEGACY_QUESTION_CATEGORIES: QuestionCategory[] = [
  "Cloud Concepts",
  "Security and Compliance",
  "Cloud Technology and Services",
  "Billing, Pricing, and Support",
  "Secure Architectures",
  "Resilient Architectures",
  "High-Performing Architectures",
  "Cost-Optimized Architectures",
];

export const AIF_QUESTION_CATEGORIES: QuestionCategory[] = [
  "Fundamentals of AI and ML",
  "Fundamentals of GenAI",
  "Applications of Foundation Models",
  "Guidelines for Responsible AI",
  "Security, Compliance, and Governance for AI Solutions",
];

export const DVA_QUESTION_CATEGORIES: QuestionCategory[] = ["Development with AWS Services", "Security", "Testing and Deployment", "Troubleshooting and Optimization"];

export const QUESTION_CATEGORIES = [...LEGACY_QUESTION_CATEGORIES, ...AIF_QUESTION_CATEGORIES, ...DVA_QUESTION_CATEGORIES];

export const QUESTION_DIFFICULTIES: QuestionDifficulty[] = [
  "easy",
  "normal",
  "hard",
];

export function getPublishedQuestions(questions: Question[]): Question[] {
  return questions.filter((question) => question.published);
}

export function getQuestionCategorySummaries(
  questions: Question[],
): QuestionCategorySummary[] {
  return QUESTION_CATEGORIES.map((category) => {
    const count = questions.filter(
      (question) => question.category === category,
    ).length;

    return {
      category,
      label: QUESTION_CATEGORY_LABELS[category],
      description: QUESTION_CATEGORY_DESCRIPTIONS[category],
      count,
    };
  }).filter((summary) => summary.count > 0);
}

export function getQuestionDifficultySummaries(
  questions: Question[],
): QuestionDifficultySummary[] {
  return QUESTION_DIFFICULTIES.map((difficulty) => {
    const count = questions.filter(
      (question) => question.difficulty === difficulty,
    ).length;

    return {
      difficulty,
      label: QUESTION_DIFFICULTY_LABELS[difficulty],
      count,
    };
  });
}

export function getBeginnerRecommendedQuestions(
  questions: Question[],
  limit: number,
): Question[] {
  return questions
    .filter((question) => question.difficulty === "easy")
    .slice(0, limit);
}

/**
 * Build the related-services display string. Joining and uppercasing service names is
 * locale-independent, but the empty fallback is localized; callers pass emptyLabel from their
 * dictionary.
 */
export function formatRelatedServices(
  relatedServices: string[] | undefined,
  emptyLabel: string,
): string {
  if (!relatedServices || relatedServices.length === 0) {
    return emptyLabel;
  }

  return relatedServices.join(" / ").toUpperCase();
}