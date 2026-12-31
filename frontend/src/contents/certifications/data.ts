import { getDvaBank } from "@/contents/questions/dva-bank";
import type { Locale } from "@/i18n/locales";
import facts from "./facts.json";
import copy from "./copy.json";
import ui from "./ui.json";

export const checkedAt = "2026-12-02";
export type ExamStatus = "standard" | "beta" | "registration-open" | "retiring" | "retired";
export type ExamVersion = {
  code: string;
  status: ExamStatus;
  languages?: readonly string[];
  deliveryStarts?: string;
  lastExamDate?: string;
};
export type CertificationGuide = {
  id: string;
  group: number;
  name: string;
  code: string;
  kind: string;
  focus: string;
  audience: string;
  background: string;
  scope: string;
  note: string;
  domains?: readonly string[];
  overviewUrl: string;
  guideUrl: string;
  previousGuideUrl?: string;
  extraSourceUrl?: string;
  localHref?: string;
  versions: readonly ExamVersion[];
  checkedAt: string;
};

type Trilingual = Record<Locale, string>;
const tri = (zh: string, ja: string, en: string): Trilingual => ({ zh, ja, en });
// Editorial starting points, not mandatory exam prerequisites. Numerical experience
// recommendations follow the version-specific AWS guides linked by each record.
const background: Record<string, Trilingual> = {
  "ai-business-strategist": tri("先熟悉 AI 基本概念與商業案例；官方建議約 6 個月參與 AI 專案的經驗，不要求程式設計或 AWS 實作經驗。", "AIの基礎概念とビジネス事例を学びましょう。公式ではAI施策に関わる約6か月の経験を推奨しています。コーディングやAWSの実装経験は必須ではありません。", "Learn basic AI concepts and business cases. AWS recommends about six months working with AI initiatives; coding and AWS implementation experience are not required."),
  "cloud-practitioner": tri("可從零開始，先了解雲端、安全責任與費用概念；不要求既有 IT 經驗。", "クラウド、セキュリティ責任、料金の基礎から始められます。IT経験は必須ではありません。", "Start with cloud concepts, security responsibilities, and costs. Prior IT experience is not required."),
  "solutions-architect-associate": tri("先熟悉運算、儲存、網路與安全；官方指南建議至少 1 年使用 AWS 設計雲端解決方案的實作經驗。", "コンピューティング、ストレージ、ネットワーク、セキュリティの基礎を学びましょう。公式ガイドはAWSでのクラウド設計の実務経験を1年以上推奨しています。", "Build foundations in compute, storage, networking, and security. The guide recommends at least one year designing cloud solutions on AWS."),
  "developer-associate": tri("熟悉至少一種高階程式語言；官方指南建議至少 1 年使用 AWS 開發及維護應用程式的實作經驗。", "少なくとも1つの高水準プログラミング言語に習熟しましょう。公式ガイドはAWSアプリの開発・保守経験を1年以上推奨しています。", "Know at least one high-level programming language. The guide recommends at least one year developing and maintaining AWS applications."),
  "cloudops-engineer-associate": tri("官方指南建議約 1 年 AWS 部署、管理、疑難排解、網路與安全經驗，以及至少 1 年相關維運職務經驗。", "公式ガイドはAWSのデプロイ、管理、トラブルシューティング、ネットワーク、セキュリティの経験を約1年、関連する運用職の経験を1年以上推奨しています。", "The guide recommends one year with AWS deployment, management, troubleshooting, networking, and security, plus at least one year in a related operations role."),
  "data-engineer-associate": tri("官方指南建議 2–3 年資料工程經驗，以及至少 1–2 年 AWS 服務實作經驗。", "公式ガイドはデータエンジニアリングの経験を2〜3年、AWSサービスの実務経験を1〜2年以上推奨しています。", "The guide recommends two to three years of data engineering experience and at least one to two years working with AWS services."),
  "machine-learning-engineer-associate": tri("MLA-C02 指南建議至少 1 年使用 Amazon SageMaker AI、Amazon Bedrock 等服務的 ML 工程經驗，以及至少 1 年相關職務經驗，並熟悉傳統 ML 與生成式 AI。", "MLA-C02ガイドはAmazon SageMaker AI、Amazon Bedrockなどを使うMLエンジニアリングと関連職でそれぞれ1年以上の経験、従来のMLと生成AIの知識を推奨しています。", "The MLA-C02 guide recommends at least one year of ML engineering with Amazon SageMaker AI, Amazon Bedrock, and related services, plus one year in a related role and experience with traditional ML and generative AI."),
  "solutions-architect-professional": tri("官方指南建議至少 2 年使用 AWS 設計及實作雲端解決方案的經驗，並能跨應用程式與專案提供架構建議。", "公式ガイドはAWSでのクラウド設計・実装経験を2年以上、複数のアプリやプロジェクトにわたる設計助言の能力を推奨しています。", "The guide recommends at least two years designing and implementing AWS solutions and the ability to advise across applications and projects."),
  "devops-engineer-professional": tri("官方指南建議至少 2 年佈建、維運與管理 AWS 環境的經驗，並熟悉軟體生命週期及程式或指令碼。", "公式ガイドはAWS環境の構築・運用・管理を2年以上経験し、開発ライフサイクルとプログラミングまたはスクリプトに習熟していることを推奨しています。", "The guide recommends at least two years provisioning, operating, and managing AWS environments, with software lifecycle and programming or scripting experience."),
  "generative-ai-developer-professional": tri("官方指南建議至少 2 年建置正式環境應用程式的經驗、AI／ML 或資料工程基礎，以及 1 年生成式 AI 實作經驗。", "公式ガイドは本番アプリの開発経験を2年以上、AI・MLまたはデータエンジニアリングの基礎、生成AIの実装経験を1年推奨しています。", "The guide recommends at least two years building production applications, AI/ML or data engineering experience, and one year implementing generative AI solutions."),
  "advanced-networking-specialty": tri("官方指南建議至少 5 年網路經驗，其中至少 2 年為雲端與混合網路經驗；規劃應考前請先確認退場日期。", "公式ガイドはネットワーク経験を5年以上、そのうちクラウド・ハイブリッドネットワーク経験を2年以上推奨しています。受験計画では終了日を確認してください。", "The guide recommends at least five years in networking, including two years with cloud and hybrid networks. Check the retirement date before planning an exam."),
  "security-specialty": tri("SCS-C03 指南建議具備相當於 3–5 年保護雲端解決方案的經驗；先熟悉身分、網路、加密與事件應變。", "SCS-C03ガイドはクラウドを保護する実務経験3〜5年相当を推奨しています。ID、ネットワーク、暗号化、インシデント対応の基礎を固めましょう。", "The SCS-C03 guide recommends the equivalent of three to five years securing cloud solutions. Build foundations in identity, networking, encryption, and incident response."),
};
const roles: Record<string, Trilingual> = {
  "ai-business-strategist": tri("評估 AI 投資、治理與組織導入的產品、專案及業務決策者。", "AI投資、ガバナンス、組織導入を判断する製品・プロジェクト・事業の担当者。", "Product, project, and business decision-makers evaluating AI investments, governance, and adoption."),
  "cloud-practitioner": tri("雲端初學者，以及需要與技術團隊溝通的非技術職務。", "クラウドの初学者や技術チームと連携する非技術職の方。", "Cloud beginners and people in nontechnical roles working with technical teams."),
  "solutions-architect-associate": tri("準備設計 AWS 解決方案的架構師與工程師。", "AWSソリューションを設計するアーキテクトやエンジニア。", "Architects and engineers preparing to design AWS solutions."),
  "developer-associate": tri("開發、測試、部署與維護 AWS 應用程式的開發者。", "AWSアプリの開発、テスト、デプロイ、保守を担当する開発者。", "Developers building, testing, deploying, and maintaining AWS applications."),
  "cloudops-engineer-associate": tri("負責 AWS 工作負載維運的雲端工程師與系統管理者。", "AWSワークロードを運用するクラウドエンジニアやシステム管理者。", "Cloud engineers and systems administrators operating AWS workloads."),
  "data-engineer-associate": tri("建立與維護資料管線的資料工程師。", "データパイプラインを構築・保守するデータエンジニア。", "Data engineers building and maintaining data pipelines."),
  "machine-learning-engineer-associate": tri("將 ML 與生成式 AI 模型投入正式環境的 ML、MLOps 與相關工程師。", "MLや生成AIモデルを本番環境で運用するML・MLOpsなどのエンジニア。", "ML, MLOps, and related engineers taking ML and generative AI models into production."),
  "solutions-architect-professional": tri("為複雜、多帳戶組織提供架構決策的資深架構師。", "複雑なマルチアカウント組織で設計判断を担う経験豊富なアーキテクト。", "Experienced architects making design decisions for complex, multi-account organizations."),
  "devops-engineer-professional": tri("負責交付自動化、可靠性與維運的 DevOps 工程師。", "配信の自動化、信頼性、運用を担うDevOpsエンジニア。", "DevOps engineers responsible for delivery automation, reliability, and operations."),
  "generative-ai-developer-professional": tri("將基礎模型整合至正式環境應用程式與工作流程的開發者。", "基盤モデルを本番アプリや業務フローへ統合する開発者。", "Developers integrating foundation models into production applications and workflows."),
  "advanced-networking-specialty": tri("負責大規模 AWS 與混合網路的網路專家。", "大規模なAWS・ハイブリッドネットワークを扱うネットワーク専門家。", "Network specialists working with AWS and hybrid networks at scale."),
  "security-specialty": tri("負責雲端防護、治理與事件應變的資安人員。", "クラウドの保護、ガバナンス、インシデント対応を担うセキュリティ担当者。", "Security practitioners responsible for cloud protection, governance, and incident response."),
};
const guideUrl = (slug: string) => `https://docs.aws.amazon.com/aws-certification/latest/${slug}/${slug}.html`;

export function getCertificationGuides(locale: Locale): readonly CertificationGuide[] {
  return facts.map((fact) => {
    const id = fact.id as keyof typeof copy.zh;
    const localized = copy[locale][id];
    const aif = id === "ai-practitioner";
    let versions: ExamVersion[] = [{ code: fact.code, status: fact.kind === "beta" ? "beta" : fact.kind === "retiring" ? "retiring" : "standard" }];
    if (id === "developer-associate") versions = [{ code: "DVA-C02", status: "retired", lastExamDate: "2026-11-30" }, { code: "DVA-C03", status: "standard", deliveryStarts: "2026-12-01" }];
    if (id === "machine-learning-engineer-associate") versions = [{ code: "MLA-C01", status: "standard", languages: ["ja", "ko", "zh-Hans"] }, { code: "MLA-C02", status: "beta", languages: ["en"] }];
    if (id === "advanced-networking-specialty") versions[0].lastExamDate = "2026-12-31";
    if (id === "ai-business-strategist") versions[0].languages = ["en", "ja"];
    return {
      ...fact, ...localized, name: `AWS Certified ${fact.name}`, checkedAt,
      audience: aif ? ui[locale].aifWho : roles[id][locale],
      background: aif ? ui[locale].aifBackground : background[id][locale],
      domains: aif ? ui[locale].aifDomains : undefined,
      overviewUrl: `https://aws.amazon.com/certification/${fact.page}/`,
      guideUrl: guideUrl(fact.guide),
      previousGuideUrl: fact.previousGuideUrl ?? (fact.oldGuide ? guideUrl(fact.oldGuide) : undefined),
      extraSourceUrl: fact.extra,
      localHref: id === "developer-associate" && getDvaBank(locale).length >= 50
        ? `${locale === "ja" ? "" : `/${locale}`}/questions/dva`
        : fact.local ? `${locale === "ja" ? "" : `/${locale}`}/questions/${fact.local}` : undefined,
      versions,
    };
  });
}

export const certificationUi = ui;
