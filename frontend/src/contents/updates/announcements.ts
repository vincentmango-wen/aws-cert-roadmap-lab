import type { Announcement } from "./types";
export const announcements: Announcement[] = [{
  id: "saa-c03-051-060", eventKind: "new", category: "question-bank", date: "2026-11-09", published: true,
  translations: {
    zh: { title: "新增 10 道 SAA-C03 情境題", summary: "新增 10 道 SAA-C03 情境題，提供繁體中文、日文與英文版本，附四個選項、正確答案及逐項解析。" },
    ja: { title: "SAA-C03のシナリオ問題を10問追加", summary: "SAA-C03のシナリオ問題を10問追加しました。日本語・英語・繁体字中国語で、4つの選択肢、正解、各選択肢の解説を確認できます。" },
    en: { title: "10 new SAA-C03 scenario questions", summary: "Added 10 SAA-C03 scenario questions in Japanese, English, and Traditional Chinese, with four choices, the correct answer, and explanations for each choice." },
  },
  links: [{ path: "/questions/saa", labels: { ja: "SAA-C03の問題を見る", en: "View SAA-C03 questions", zh: "查看 SAA-C03 題庫" } }],
}, {
  "id": "latest-articles-and-updates",
  "eventKind": "new",
  "category": "feature",
  "date": "2026-11-13",
  "published": true,
  "translations": {
    "zh": {
      "title": "新增「最新文章」與「最新內容與公告」",
      "summary": "首頁新增「最新文章」與「最新內容與公告」，讓你更容易找到近期發布或更新的學習內容，以及網站的新功能與題庫消息。 「最新文章」依文章的發布或更新日期，列出最近的三篇部落格文章，並提供文章連結。 「最新內容與公告」彙整文章、架構與比較內容的發布及更新，以及題庫和網站功能公告。首頁顯示最近三則，完整清單可在「最新內容與公告」頁查看。 每則項目會標示新增或更新及相關日期；更新內容會呈現已記錄的修正說明與來源連結，缺少說明時也會明確標示。上述功能提供繁體中文、英文與日文版本。"
    },
    "en": {
      "title": "Introducing Latest Articles and Latest Content and Announcements",
      "summary": "The home page adds Latest Articles and Latest Content and Announcements, making it easier to find recently published or updated learning content, new site features, and question-bank news. Latest Articles lists the three most recent blog articles by publication or update date and provides links to the articles. Latest Content and Announcements brings together new and updated articles, architecture guides, and comparisons, as well as question-bank and site-feature announcements. The home page shows the three most recent items; the full list is available on the Latest Content and Announcements page. Each item shows whether it is new or updated and its relevant date. Updated content includes recorded correction notes and source links; missing notes are also clearly indicated. These features are available in Traditional Chinese, English, and Japanese."
    },
    "ja": {
      "title": "「最新記事」と「最新コンテンツとお知らせ」を追加",
      "summary": "ホームページに「最新記事」と「最新コンテンツとお知らせ」を追加し、最近公開・更新された学習コンテンツや、サイトの新機能、問題集のお知らせを見つけやすくしました。 「最新記事」では、公開日または更新日が新しいブログ記事を3件表示し、各記事へのリンクを掲載しています。 「最新コンテンツとお知らせ」では、記事、アーキテクチャ解説、比較コンテンツの公開・更新情報と、問題集やサイト機能のお知らせをまとめて確認できます。ホームページには最新の3件を表示し、全件は「最新コンテンツとお知らせ」ページで確認できます。 各項目には新規・更新の区分と関連する日付を表示します。更新されたコンテンツには、記録された修正内容と参照元へのリンクを表示し、説明がない場合もその旨を明示します。これらの機能は繁体字中国語、英語、日本語で利用できます。"
    }
  },
  "links": [
    {
      "path": "/",
      "labels": {
        "zh": "前往首頁查看最新文章",
        "en": "View Latest Articles on the home page",
        "ja": "ホームページで最新記事を見る"
      }
    },
    {
      "path": "/updates",
      "labels": {
        "zh": "查看最新內容與公告",
        "en": "View Latest Content and Announcements",
        "ja": "最新コンテンツとお知らせを見る"
      }
    }
  ]
}, {
  id: "saa-c03-061-068-clf-c02-051-052", eventKind: "new", category: "question-bank", date: "2026-11-20", published: true,
  translations: {
    zh: { title: "新增 8 題 SAA-C03 與 2 題 CLF-C02 練習題", summary: "新增 8 題 SAA-C03 情境題與 2 題 CLF-C02 基礎題。每題提供繁體中文、日文與英文版本，附四個選項、正確答案、逐項解析及 AWS 官方參考資料。" },
    ja: { title: "SAA-C03 8問とCLF-C02 2問を追加", summary: "SAA-C03のシナリオ問題を8問、CLF-C02の基礎問題を2問追加しました。日本語・英語・繁体字中国語で、各問の4つの選択肢、正解、選択肢ごとの解説、AWS公式資料を確認できます。" },
    en: { title: "8 new SAA-C03 and 2 new CLF-C02 practice questions", summary: "Added eight SAA-C03 scenario questions and two CLF-C02 fundamentals questions. Each is available in Japanese, English, and Traditional Chinese with four choices, the correct answer, explanations for each choice, and official AWS references." },
  },
  links: [
    { path: "/questions/saa", labels: { ja: "SAA-C03の問題を見る", en: "View SAA-C03 questions", zh: "查看 SAA-C03 題庫" } },
    { path: "/questions/clf", labels: { ja: "CLF-C02の問題を見る", en: "View CLF-C02 questions", zh: "查看 CLF-C02 題庫" } },
  ],
}, {
  id: "aif-c01-001-030", eventKind: "new", category: "question-bank", date: "2026-11-21", published: true,
  translations: {
    zh: { title: "推出首批 30 題 AIF-C01 練習題", summary: "AWS Certified AI Practitioner 練習題庫首批收錄 30 道原創題，涵蓋五個考試領域。每題提供繁體中文、日文與英文，附逐項解析及 AWS 官方參考資料。" },
    ja: { title: "AIF-C01の練習問題30問を初公開", summary: "AWS Certified AI Practitionerの5分野をカバーするオリジナルの練習問題を30問公開しました。日本語・英語・繁体字中国語で、選択肢ごとの解説とAWS公式資料を確認できます。" },
    en: { title: "First 30 AIF-C01 practice questions", summary: "The AWS Certified AI Practitioner practice bank opens with 30 original questions across all five exam domains. Each is available in Traditional Chinese, Japanese, and English with explanations for each choice and official AWS references." },
  },
  links: [{ path: "/questions/aif", labels: { ja: "AIF-C01の問題を見る", en: "View AIF-C01 questions", zh: "查看 AIF-C01 題庫" } }],
}, {
  id: "lambda-event-functions-timeout-correction", eventKind: "update", category: "question-bank", date: "2026-11-22", published: true,
  translations: {
    zh: {
      title: "更正題庫與用語集的 Lambda 逾時說明",
      summary: "已更正 CLF-C02 的 clf-019、clf-035、SAA-C03 的 saa-043，以及用語集的 Lambda 與 Fargate 條目。題幹、選項與正解未變更。",
      updateNotes: [{ type: "paragraph", children: [{ type: "text", value: "2026-11-21 更正：AWS 於 2026-11-19 公告，商業區域的隨需 Lambda Event Functions 單次呼叫逾時可設定至 30 分鐘。這不是預設值或所有執行模式的共同上限；實際限制須視呼叫方式、整合服務和事件來源而定。" }] }],
    },
    ja: {
      title: "問題集と用語集の Lambda タイムアウトの説明を訂正",
      summary: "CLF-C02 の clf-019、clf-035、SAA-C03 の saa-043、および用語集の Lambda と Fargate を訂正しました。問題文、選択肢、正解に変更はありません。",
      updateNotes: [{ type: "paragraph", children: [{ type: "text", value: "2026-11-21 訂正：AWS は 2026-11-19 に、商用リージョンのオンデマンド Lambda Event Functions で、1 回の呼び出しのタイムアウトを最大 30 分に設定できると発表しました。既定値やすべての実行方式に共通の上限ではなく、実際の制限は呼び出し方式、連携サービス、イベントソースによって異なります。" }] }],
    },
    en: {
      title: "Lambda timeout correction in practice questions and the glossary",
      summary: "Corrected CLF-C02 questions clf-019 and clf-035, SAA-C03 question saa-043, and the Lambda and Fargate glossary entries. Question stems, choices, and correct answers are unchanged.",
      updateNotes: [{ type: "paragraph", children: [{ type: "text", value: "2026-11-21 correction: AWS announced on 2026-11-19 that on-demand Lambda Event Functions in commercial Regions support a configurable timeout of up to 30 minutes per invocation. This is not the default or a limit shared by every execution mode; the applicable limit depends on the invocation method, integration, and event source." }] }],
    },
  },
  links: [
    { path: "/questions/clf", labels: { zh: "查看 CLF-C02 題庫", ja: "CLF-C02の問題を見る", en: "View CLF-C02 questions" } },
    { path: "/questions/saa", labels: { zh: "查看 SAA-C03 題庫", ja: "SAA-C03の問題を見る", en: "View SAA-C03 questions" } },
    { path: "/terms", labels: { zh: "查看 AWS 用語集", ja: "AWS用語集を見る", en: "View the AWS glossary" } },
  ],
},
// The display date is the approved publication PR date; correction dates stay in the notes.
{
  "id": "waf-pricing-correction",
  "eventKind": "update",
  "category": "question-bank",
  "date": "2026-12-04",
  "published": true,
  "translations": {
    "zh": {
      "title": "更正 WAF 用語集與 SAA-031 的計費說明",
      "summary": "區分 WAF 現行計費與 2027-02-01 起的新制，補充基本費與進階費的關係。SAA-031 的題幹、選項及正解 B 不變。",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "更正說明（2026-11-28）：補充 WAF 計費的適用期間，並更正將所有託管規則概括為另收費的說明。AWS 於 2026-11-23 公告新制，2026-11-25 的官方文章澄清計費轉換日期：截至 2027-01-31（含當日）的用量沿用現制，2027-02-01 起適用新制；公告日不是新客戶另行開始計費的日期。此為教材更正，不代表本站帳單變動。依據見下方 AWS 定價頁與官方說明。"
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://aws.amazon.com/waf/pricing/",
              "children": [
                {
                  "type": "text",
                  "value": "AWS WAF 定價與生效日期"
                }
              ]
            },
            {
              "type": "text",
              "value": " / "
            },
            {
              "type": "link",
              "href": "https://aws.amazon.com/about-aws/whats-new/2026/11/aws-waf-introduces-simplified-pricing/",
              "children": [
                {
                  "type": "text",
                  "value": "AWS WAF 簡化計費公告"
                }
              ]
            },
            {
              "type": "text",
              "value": " / "
            },
            {
              "type": "link",
              "href": "https://aws.amazon.com/blogs/security/introducing-aws-waf-simplified-pricing/",
              "children": [
                {
                  "type": "text",
                  "value": "AWS WAF 計費轉換日期澄清"
                }
              ]
            }
          ]
        }
      ]
    },
    "ja": {
      "title": "WAF 用語集と SAA-031 の料金説明を訂正",
      "summary": "現行料金と 2027-02-01 以降の新料金を区別し、基本料金とプレミアム料金の関係を補足しました。SAA-031 の問題文、選択肢、正解 B は変更していません。",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "訂正内容（2026-11-28）：WAF 料金の適用期間を追記し、すべてのマネージドルールに追加料金がかかるという一括した説明を訂正した。AWS は 2026-11-23 に新料金を発表し、2026-11-25 の公式記事で切り替え日を明確化した。2027-01-31 までの利用は現行料金、2027-02-01 以降は新料金となる。発表日を新規顧客だけの課金開始日とは扱わない。これは教材の訂正であり、当サイトの請求額の変更を示すものではない。根拠は以下の AWS 料金ページと公式説明を参照。"
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://aws.amazon.com/waf/pricing/",
              "children": [
                {
                  "type": "text",
                  "value": "AWS WAF の料金と適用日"
                }
              ]
            },
            {
              "type": "text",
              "value": " / "
            },
            {
              "type": "link",
              "href": "https://aws.amazon.com/about-aws/whats-new/2026/11/aws-waf-introduces-simplified-pricing/",
              "children": [
                {
                  "type": "text",
                  "value": "AWS WAF 簡素化料金の発表"
                }
              ]
            },
            {
              "type": "text",
              "value": " / "
            },
            {
              "type": "link",
              "href": "https://aws.amazon.com/blogs/security/introducing-aws-waf-simplified-pricing/",
              "children": [
                {
                  "type": "text",
                  "value": "AWS WAF 料金切り替え日の説明"
                }
              ]
            }
          ]
        }
      ]
    },
    "en": {
      "title": "WAF pricing correction in the glossary and SAA-031",
      "summary": "Distinguished current pricing from the model applying from 2027-02-01 and clarified how premium fees supplement base fees. SAA-031 retains its question, choices, and correct answer B.",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "Correction (2026-11-28): Added the applicable WAF pricing periods and corrected the blanket claim that all managed rules incur extra charges. AWS announced the model on 2026-11-23 and clarified the billing transition in its official post on 2026-11-25: usage through 2027-01-31 retains current pricing, and usage from 2027-02-01 uses the new model. The announcement date is not a separate billing start for new customers. This corrects teaching material, not this site's bill. See the AWS pricing page and official explanation below."
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://aws.amazon.com/waf/pricing/",
              "children": [
                {
                  "type": "text",
                  "value": "AWS WAF pricing and effective date"
                }
              ]
            },
            {
              "type": "text",
              "value": " / "
            },
            {
              "type": "link",
              "href": "https://aws.amazon.com/about-aws/whats-new/2026/11/aws-waf-introduces-simplified-pricing/",
              "children": [
                {
                  "type": "text",
                  "value": "AWS WAF simplified pricing announcement"
                }
              ]
            },
            {
              "type": "text",
              "value": " / "
            },
            {
              "type": "link",
              "href": "https://aws.amazon.com/blogs/security/introducing-aws-waf-simplified-pricing/",
              "children": [
                {
                  "type": "text",
                  "value": "AWS WAF billing transition clarification"
                }
              ]
            }
          ]
        }
      ]
    }
  },
  "links": [
    {
      "path": "/questions/saa",
      "labels": {
        "zh": "查看 SAA-C03 題庫",
        "ja": "SAA-C03の問題を見る",
        "en": "View SAA-C03 questions"
      }
    },
    {
      "path": "/terms",
      "labels": {
        "zh": "查看 AWS 用語集",
        "ja": "AWS用語集を見る",
        "en": "View the AWS glossary"
      }
    }
  ]
}, {
  "id": "aws-certification-overview",
  "eventKind": "new",
  "category": "feature",
  "date": "2026-12-03",
  "published": true,
  "translations": {
    "zh": {
      "title": "新增 AWS 認證總覽與選擇指南",
      "summary": "透過 13 項 AWS 認證短指南，比較適合對象、建議基礎、考試範圍與狀態，並查看 AWS 官方資料及本站既有的 CLF、SAA、AIF 練習題。提供繁體中文、日文與英文版本；MLA 官方資訊仍有差異，頁面保留待釐清提示。"
    },
    "ja": {
      "title": "AWS認定一覧・選び方ガイドを追加",
      "summary": "13のAWS認定ミニガイドで、対象者、推奨される基礎知識、試験範囲と提供状況を比較できます。AWS公式資料と当サイトの既存のCLF・SAA・AIF練習問題へのリンクも掲載しています。日本語・英語・繁体字中国語に対応しています。MLAの公式情報には未解決の差異があるため、確認が必要な点を明記しています。"
    },
    "en": {
      "title": "New AWS certification overview and selection guide",
      "summary": "Compare intended audiences, recommended foundations, exam scope, and availability across 13 AWS certification short guides. Find official AWS sources and the site's existing CLF, SAA, and AIF practice questions. Available in Traditional Chinese, Japanese, and English. Unresolved discrepancies in official MLA information remain clearly flagged."
    }
  },
  "links": [
    {
      "path": "/certifications",
      "labels": {
        "zh": "查看 AWS 認證總覽與選擇指南",
        "ja": "AWS認定一覧・選び方ガイドを見る",
        "en": "Explore the AWS certification overview and selection guide"
      }
    }
  ]
}, {
  id: "glossary-comparison-destinations-397", eventKind: "new", category: "glossary", date: "2026-12-07", published: true,
  translations: {
    zh: {
      title: "新增五個網路與 AI 詞條，補齊比較頁連結",
      summary: "新增 NAT Gateway、NAT Instance、VPC Endpoint、Amazon Bedrock 與 Amazon SageMaker AI 的繁體中文、日文及英文詞條，附 AWS 官方參考資料。相關比較頁可連至這五個詞條及既有的 AWS Config 詞條。",
    },
    ja: {
      title: "ネットワークと AI の用語を5件追加し、比較ページからのリンクを整備",
      summary: "NAT Gateway、NAT Instance、VPC Endpoint、Amazon Bedrock、Amazon SageMaker AI の用語を日本語・英語・繁体字中国語で追加しました。AWS 公式資料を参照でき、関連する比較ページからこれら5件と既存の AWS Config の用語ページへ移動できます。",
    },
    en: {
      title: "Five new networking and AI glossary entries with comparison links",
      summary: "Added NAT Gateway, NAT Instance, VPC Endpoint, Amazon Bedrock, and Amazon SageMaker AI glossary entries in Traditional Chinese, Japanese, and English, with official AWS references. Related comparison pages now link to these five entries and the existing AWS Config entry.",
    },
  },
  links: [{ path: "/terms", labels: { zh: "查看詞彙表", ja: "用語集を見る", en: "View the glossary" } }],
}, {
  "id": "saa-045-gp3-performance-correction",
  "eventKind": "update",
  "category": "question-bank",
  "date": "2026-12-11",
  "published": true,
  "translations": {
    "zh": {
      "title": "更正 SAA-045 的 gp3 效能前提",
      "summary": "更正一般 gp3 的 IOPS 上限，並釐清為何該交易資料庫以 io2 Block Express 為最佳選項。四個選項與答案 B 不變。",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "更正說明（2026-12-11）：合適的區域內 gp3 可支援題目的 30,000 IOPS；16,000 IOPS 是 gp2 和 Outposts gp3 的上限，不是一般 gp3 的上限。改以 Nitro 上 16 KiB I/O 的平均與高延遲表現辨識 io2 Block Express，不將設計目標寫成保證。"
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/ebs/latest/userguide/general-purpose.html",
              "children": [
                {
                  "type": "text",
                  "value": "Amazon EBS 通用型 SSD（gp3 與 gp2）"
                }
              ]
            },
            {
              "type": "text",
              "value": " / "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/ebs/latest/userguide/provisioned-iops.html",
              "children": [
                {
                  "type": "text",
                  "value": "Amazon EBS 佈建 IOPS SSD（io2 Block Express）"
                }
              ]
            }
          ]
        }
      ]
    },
    "ja": {
      "title": "SAA-045 の gp3 性能に関する前提を訂正",
      "summary": "通常の gp3 の IOPS 上限を訂正し、このトランザクションデータベースに io2 Block Express を選ぶ理由を明確にしました。選択肢と正解 B に変更はありません。",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "訂正内容（2026-12-11）：通常のリージョンでは適切な構成の gp3 で30,000 IOPSを利用できます。16,000 IOPSは gp2 と Outposts 上の gp3 の上限です。Nitro 上での16 KiB I/O の平均レイテンシーと高レイテンシーの発生頻度を io2 Block Express の判断基準とし、設計目標を保証とはしていません。"
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/ebs/latest/userguide/general-purpose.html",
              "children": [
                {
                  "type": "text",
                  "value": "Amazon EBS 汎用 SSD（gp3 と gp2）"
                }
              ]
            },
            {
              "type": "text",
              "value": " / "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/ebs/latest/userguide/provisioned-iops.html",
              "children": [
                {
                  "type": "text",
                  "value": "Amazon EBS プロビジョンド IOPS SSD（io2 Block Express）"
                }
              ]
            }
          ]
        }
      ]
    },
    "en": {
      "title": "Corrected the gp3 performance premise in SAA-045",
      "summary": "Corrected the standard gp3 IOPS limit and clarified why io2 Block Express is the best fit for this transactional database. The four choices and correct answer B are unchanged.",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "Correction (2026-12-11): Properly provisioned gp3 in an AWS Region can support the question’s 30,000 IOPS. The 16,000 IOPS limit applies to gp2 and gp3 on Outposts, not regional gp3 generally. The revised question distinguishes io2 Block Express by average and outlier latency with 16 KiB I/O on Nitro, as a design target rather than a guarantee."
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/ebs/latest/userguide/general-purpose.html",
              "children": [
                {
                  "type": "text",
                  "value": "Amazon EBS General Purpose SSD (gp3 and gp2)"
                }
              ]
            },
            {
              "type": "text",
              "value": " / "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/ebs/latest/userguide/provisioned-iops.html",
              "children": [
                {
                  "type": "text",
                  "value": "Amazon EBS Provisioned IOPS SSD (io2 Block Express)"
                }
              ]
            }
          ]
        }
      ]
    }
  },
  "links": [
    {
      "path": "/questions/saa",
      "labels": {
        "zh": "查看 SAA-C03 練習題",
        "ja": "SAA-C03 の練習問題を見る",
        "en": "View SAA-C03 practice questions"
      }
    }
  ]
}, {
  "id": "aws-budgets-alerts-not-spending-cap",
  "eventKind": "update",
  "category": "glossary",
  "date": "2026-12-11",
  "published": true,
  "translations": {
    "zh": {
      "title": "釐清 AWS Budgets 通知不是花費上限",
      "summary": "已更正 AWS Budgets 詞條：低額預算可提早提醒，但不會停止計費；Budget Actions 需另外設定。",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "更正說明（2026-12-11）：一般預算通知只是提醒，不是花費上限，不會停止資源或計費。用量入帳與通知可能有時間差，收到通知前後仍可能持續產生費用。Budget Actions 需另外設定，可依門檻自動執行或經人工核准，只作用於設定的動作與目標，不是整個帳戶的支出上限。"
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html",
              "children": [
                {
                  "type": "text",
                  "value": "AWS Budgets 費用管理"
                }
              ]
            },
            {
              "type": "text",
              "value": " / "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-controls.html",
              "children": [
                {
                  "type": "text",
                  "value": "設定 Budget Actions（AWS 官方文件）"
                }
              ]
            }
          ]
        }
      ]
    },
    "ja": {
      "title": "AWS Budgets の通知は支出上限ではないことを明記",
      "summary": "AWS Budgets の用語を訂正しました。少額予算は早めの通知に役立ちますが、課金を停止しません。Budget Actions は別途設定が必要です。",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "訂正内容（2026-12-11）：通常の予算通知は注意喚起であり、支出の上限ではありません。リソースや課金を停止することはありません。利用状況の請求への反映と通知には時間差があり、通知の前後に費用が増え続けることがあります。Budget Actions は別途設定が必要です。しきい値に応じて自動実行するか、手動承認後に実行でき、設定したアクションと対象にのみ作用します。アカウント全体の支出上限にはなりません。"
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html",
              "children": [
                {
                  "type": "text",
                  "value": "AWS Budgets による費用管理"
                }
              ]
            },
            {
              "type": "text",
              "value": " / "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-controls.html",
              "children": [
                {
                  "type": "text",
                  "value": "Budget Actions の設定（AWS 公式資料）"
                }
              ]
            }
          ]
        }
      ]
    },
    "en": {
      "title": "Clarified that AWS Budgets alerts are not spending caps",
      "summary": "Corrected the AWS Budgets glossary entry: a small budget can warn you early but cannot stop billing. Budget Actions require separate configuration.",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "Correction (2026-12-11): Ordinary budget alerts are informational, not spending caps: they do not stop resources or billing. Usage may take time to appear in billing and alerts may be delayed, so charges can continue before and after an alert. Budget Actions require separate configuration. They can run automatically at a configured threshold or after manual approval, and only affect the specified actions and targets, not total account spending."
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html",
              "children": [
                {
                  "type": "text",
                  "value": "Managing costs with AWS Budgets"
                }
              ]
            },
            {
              "type": "text",
              "value": " / "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-controls.html",
              "children": [
                {
                  "type": "text",
                  "value": "Configuring Budget Actions (AWS official documentation)"
                }
              ]
            }
          ]
        }
      ]
    }
  },
  "links": [
    {
      "path": "/terms",
      "labels": {
        "zh": "查看 AWS 術語集",
        "ja": "AWS 用語集を見る",
        "en": "View the AWS glossary"
      }
    }
  ]
}, {
  id: "practice-random-question-436", eventKind: "new", category: "feature", date: "2026-12-12", published: true,
  translations: {
    zh: { title: "練習題新增「隨機出題」", summary: "在練習題詳細頁選擇「隨機出題」，就能從同一考試的題庫跳到另一道已公開的題目，不會抽到目前這題，也不會切換語言。沒有其他可抽的題目時，按鈕不會顯示。" },
    en: { title: "Random question navigation for practice", summary: "Select Random question on a practice question page to jump to a different published question for the same exam, without changing languages. The button is hidden when there is no other eligible question." },
    ja: { title: "練習問題に「ランダムに出題」を追加", summary: "練習問題の詳細ページで「ランダムに出題」を選ぶと、同じ試験の別の公開済み問題に移動します。現在の問題は抽選対象外で、表示言語は変わりません。ほかに出題できる問題がない場合は、ボタンは表示されません。" },
  },
  links: [{ path: "/questions", labels: { zh: "前往練習題庫", en: "Browse practice questions", ja: "練習問題一覧を見る" } }],
},
{
  "id": "ebs-az-guidance-correction-415",
  "eventKind": "update",
  "category": "glossary",
  "date": "2026-12-11",
  "published": true,
  "translations": {
    "en": {
      "title": "Correction: EBS volume and Availability Zone guidance",
      "summary": "Clarifies ordinary single-AZ EBS attachment, the optional Multi-AZ active/standby configuration, and when to choose Regional EFS for shared files.",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "2026-12-11 correction: The EBS glossary now distinguishes ordinary same-AZ attachment, the supported Multi-AZ option AWS announced on November 30, 2026, and same-AZ Multi-Attach. An optional pre-attached standby does not serve data I/O until promotion. No answers to this site's practice questions changed."
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/ebs/latest/userguide/ebs-multi-az-volumes.html",
              "children": [
                {
                  "type": "text",
                  "value": "EBS Multi-AZ volumes and limitations"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://aws.amazon.com/about-aws/whats-new/2026/11/ebs-multi-az-volumes/",
              "children": [
                {
                  "type": "text",
                  "value": "AWS launch announcement"
                }
              ]
            }
          ]
        }
      ]
    },
    "ja": {
      "title": "EBS ボリュームと AZ の説明を訂正",
      "summary": "通常の単一 AZ のアタッチ、任意の Multi-AZ 構成、Regional EFS によるファイル共有の違いを明確にしました。",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "2026-12-11 訂正：EBS の用語集で、通常の同じ AZ 内のアタッチ、AWS が2026年11月30日に発表した対応環境での Multi-AZ 構成、同じ AZ 内の Multi-Attach を区別しました。スタンバイ側を事前にアタッチしても、昇格まではデータ I/O ができません。当サイトの練習問題の正解に変更はありません。"
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/ebs/latest/userguide/ebs-multi-az-volumes.html",
              "children": [
                {
                  "type": "text",
                  "value": "EBS Multi-AZ ボリュームと制約"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://aws.amazon.com/about-aws/whats-new/2026/11/ebs-multi-az-volumes/",
              "children": [
                {
                  "type": "text",
                  "value": "AWS の発表"
                }
              ]
            }
          ]
        }
      ]
    },
    "zh": {
      "title": "更正 EBS 磁碟區與可用區說明",
      "summary": "說明一般單一 AZ 的掛接規則、選用的 Multi-AZ 主備架構，以及 Regional EFS 的檔案共用用途。",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "2026-12-11 更正：EBS 用語集已區分一般的同一 AZ 掛接、AWS 於 2026 年 11 月 30 日發布且僅適用於符合條件環境的 Multi-AZ 架構，以及同一 AZ 的 Multi-Attach。備用端即使預先掛接，也要等升為作用中複本才可處理資料 I/O。本站練習題的答案沒有變更。"
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/ebs/latest/userguide/ebs-multi-az-volumes.html",
              "children": [
                {
                  "type": "text",
                  "value": "EBS Multi-AZ 磁碟區及限制"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://aws.amazon.com/about-aws/whats-new/2026/11/ebs-multi-az-volumes/",
              "children": [
                {
                  "type": "text",
                  "value": "AWS 發布公告"
                }
              ]
            }
          ]
        }
      ]
    }
  },
  "links": [
    {
      "path": "/terms",
      "labels": {
        "en": "View the AWS glossary",
        "ja": "AWS用語集を見る",
        "zh": "查看 AWS 用語集"
      }
    }
  ]
},
{
  id: "saa-c03-069-078", eventKind: "new", category: "question-bank", date: "2026-12-11", published: true,
  translations: {
    zh: { title: "新增 10 道 SAA-C03 原創情境題", summary: "新增安全、彈性、效能與成本最佳化架構的 SAA-C03 練習題。三語版本均有四個選項、逐項解析及 AWS 官方參考資料。" },
    ja: { title: "SAA-C03 のオリジナルシナリオ問題を 10 問追加", summary: "セキュリティ、耐障害性、性能、コスト最適化の設計を扱う SAA-C03 の練習問題を追加しました。3 言語とも 4 つの選択肢、各選択肢の解説、AWS 公式資料を掲載しています。" },
    en: { title: "Ten new original SAA-C03 scenario questions", summary: "Added SAA-C03 practice questions on secure, resilient, high-performing, and cost-optimized architectures. All three languages include four choices, explanations for every choice, and official AWS references." },
  },
  links: [{ path: "/questions/saa", labels: { zh: "查看 SAA-C03 題庫", ja: "SAA-C03 の問題を見る", en: "View SAA-C03 questions" } }],
},
{
  "id": "app-runner-saa-050-correction-2026-12-12",
  "eventKind": "update",
  "category": "question-bank",
  "date": "2026-12-12",
  "published": true,
  "translations": {
    "en": {
      "title": "Correct App Runner availability and SAA-050 EC2 guidance",
      "summary": "Clarifies that App Runner is closed to new customers and explains which EC2 recommendations Trusted Advisor and Compute Optimizer show.",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "2026-12-12 correction: The App Runner glossary now distinguishes the 2026-04-30 cutoff for new customers from continued use and resource creation for existing customers. It also points to Amazon ECS Express Mode for suitable workloads."
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "SAA-050 now distinguishes Trusted Advisor’s low-utilization check and its top EC2 action from the multiple candidate configurations and performance risks available in Compute Optimizer. The question, choices, and correct answer are unchanged."
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/apprunner/latest/dg/apprunner-availability-change.html",
              "children": [
                {
                  "type": "text",
                  "value": "App Runner availability and migration"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/decision-guides/latest/decision-guides/modern-apps-strategy-on-aws-how-to-choose.html",
              "children": [
                {
                  "type": "text",
                  "value": "AWS modern applications decision guide"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awssupport/latest/user/trusted-advisor.html",
              "children": [
                {
                  "type": "text",
                  "value": "Trusted Advisor access by support plan"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awssupport/latest/user/cost-optimization-checks.html#amazon-ec2-cost-optimization-recommendations-for-instances",
              "children": [
                {
                  "type": "text",
                  "value": "Trusted Advisor EC2 cost optimization recommendations"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/compute-optimizer/latest/ug/view-ec2-recommendations.html",
              "children": [
                {
                  "type": "text",
                  "value": "Compute Optimizer EC2 details"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awssupport/latest/user/cost-optimization-checks.html#low-utilization-amazon-ec2-instances",
              "children": [
                {
                  "type": "text",
                  "value": "Trusted Advisor low-utilization check"
                }
              ]
            }
          ]
        }
      ]
    },
    "zh": {
      "title": "更正 App Runner 可用性與 SAA-050 的 EC2 建議說明",
      "summary": "說明 App Runner 不再接受新客戶，並區分 Trusted Advisor 與 Compute Optimizer 顯示的 EC2 建議。",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "2026-12-12 更正：App Runner 詞彙條目區分 2026-04-30 起不接受新客戶，以及既有客戶仍可使用服務與建立資源。適合的工作負載也可考慮 Amazon ECS Express Mode。"
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "SAA-050 說明 Trusted Advisor 的低使用率檢查及 EC2 首選建議，並區分 Compute Optimizer 可比較的多種候選組態與效能風險。題幹、選項及正解均未變更。"
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/apprunner/latest/dg/apprunner-availability-change.html",
              "children": [
                {
                  "type": "text",
                  "value": "App Runner 可用性與遷移"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/decision-guides/latest/decision-guides/modern-apps-strategy-on-aws-how-to-choose.html",
              "children": [
                {
                  "type": "text",
                  "value": "AWS 現代化應用程式決策指南"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awssupport/latest/user/trusted-advisor.html",
              "children": [
                {
                  "type": "text",
                  "value": "Trusted Advisor 檢查與支援方案"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awssupport/latest/user/cost-optimization-checks.html#amazon-ec2-cost-optimization-recommendations-for-instances",
              "children": [
                {
                  "type": "text",
                  "value": "Trusted Advisor EC2 成本最佳化建議"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/compute-optimizer/latest/ug/view-ec2-recommendations.html",
              "children": [
                {
                  "type": "text",
                  "value": "Compute Optimizer 的 EC2 詳細頁"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awssupport/latest/user/cost-optimization-checks.html#low-utilization-amazon-ec2-instances",
              "children": [
                {
                  "type": "text",
                  "value": "Trusted Advisor 低使用率檢查"
                }
              ]
            }
          ]
        }
      ]
    },
    "ja": {
      "title": "App Runner の利用条件と SAA-050 の EC2 推奨を訂正",
      "summary": "App Runner の新規受け付け停止と、Trusted Advisor と Compute Optimizer が表示する EC2 推奨の違いを説明します。",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "2026-12-12 訂正：App Runner 用語集で 2026-04-30 からの新規受け付け停止と、既存のお客様による利用・リソース作成の継続を区別しました。適したワークロードには Amazon ECS Express Mode も案内しています。"
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "SAA-050 で、Trusted Advisor の低使用率チェックおよび EC2 の上位推奨と、Compute Optimizer が表示する複数の構成候補・パフォーマンスリスクの違いを説明しました。問題文、選択肢、正解は変更していません。"
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/apprunner/latest/dg/apprunner-availability-change.html",
              "children": [
                {
                  "type": "text",
                  "value": "App Runner の利用条件と移行"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/decision-guides/latest/decision-guides/modern-apps-strategy-on-aws-how-to-choose.html",
              "children": [
                {
                  "type": "text",
                  "value": "AWS モダンアプリケーション意思決定ガイド"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awssupport/latest/user/trusted-advisor.html",
              "children": [
                {
                  "type": "text",
                  "value": "Trusted Advisor のチェックとサポートプラン"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awssupport/latest/user/cost-optimization-checks.html#amazon-ec2-cost-optimization-recommendations-for-instances",
              "children": [
                {
                  "type": "text",
                  "value": "Trusted Advisor の EC2 コスト最適化推奨"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/compute-optimizer/latest/ug/view-ec2-recommendations.html",
              "children": [
                {
                  "type": "text",
                  "value": "Compute Optimizer の EC2 詳細"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awssupport/latest/user/cost-optimization-checks.html#low-utilization-amazon-ec2-instances",
              "children": [
                {
                  "type": "text",
                  "value": "Trusted Advisor の低使用率チェック"
                }
              ]
            }
          ]
        }
      ]
    }
  },
  "links": [
    {
      "path": "/terms",
      "labels": {
        "en": "View the AWS glossary",
        "zh": "查看 AWS 用語集",
        "ja": "AWS 用語集を見る"
      }
    },
    {
      "path": "/questions/saa",
      "labels": {
        "en": "View SAA-C03 questions",
        "zh": "查看 SAA-C03 題庫",
        "ja": "SAA-C03 の問題を見る"
      }
    }
  ]
},
{
  "id": "cloudtrail-glossary-coverage-404",
  "eventKind": "update",
  "category": "glossary",
  "date": "2026-12-14",
  "published": true,
  "translations": {
    "zh": {
      "title": "CloudTrail 詞彙更正：事件記錄範圍",
      "summary": "釐清 CloudTrail 並不記錄所有 API 呼叫，並補充 S3 資料事件的適用條件。",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "更正：事件歷史記錄只顯示各 AWS 區域最近 90 天的管理事件，不包含資料事件。資料事件預設不記錄。自 2026-12-21 起，已記錄適用 S3 資料事件的追蹤，才會依篩選條件收到一般用途儲存貯體的 S3 生命週期與身分驗證失敗事件，並依標準資料事件費率計費。"
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events.html",
              "children": [
                {
                  "type": "text",
                  "value": "CloudTrail 事件歷史記錄"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awscloudtrail/latest/userguide/logging-s3-data-events-governance.html",
              "children": [
                {
                  "type": "text",
                  "value": "S3 資料事件的適用範圍與費率"
                }
              ]
            }
          ]
        }
      ]
    },
    "en": {
      "title": "Correction: CloudTrail event coverage",
      "summary": "Clarifies that CloudTrail does not log every API call and explains when the S3 data events apply.",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "Correction: Event history shows only the last 90 days of management events in each AWS Region, not data events. Data events are not logged by default. Starting 2026-12-21, trails already logging applicable S3 data events can receive S3 Lifecycle and authentication failure events for general purpose buckets when their selectors match. Standard data event rates apply."
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events.html",
              "children": [
                {
                  "type": "text",
                  "value": "CloudTrail Event history"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awscloudtrail/latest/userguide/logging-s3-data-events-governance.html",
              "children": [
                {
                  "type": "text",
                  "value": "S3 data event scope and charges"
                }
              ]
            }
          ]
        }
      ]
    },
    "ja": {
      "title": "CloudTrail 用語集の訂正：イベントの記録範囲",
      "summary": "CloudTrail がすべての API 呼び出しを記録するわけではないことを明確にし、S3 データイベントの適用条件を補足しました。",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "訂正：イベント履歴に表示されるのは AWS リージョンごとの過去 90 日間の管理イベントのみで、データイベントは含まれません。データイベントはデフォルトでは記録されません。2026-12-21 から、対象の S3 データイベントをすでに記録している証跡では、セレクターに一致する汎用バケットの S3 ライフサイクルイベントと認証失敗イベントが配信されます。標準のデータイベント料金が適用されます。"
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events.html",
              "children": [
                {
                  "type": "text",
                  "value": "CloudTrail のイベント履歴"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awscloudtrail/latest/userguide/logging-s3-data-events-governance.html",
              "children": [
                {
                  "type": "text",
                  "value": "S3 データイベントの対象範囲と料金"
                }
              ]
            }
          ]
        }
      ]
    }
  },
  "links": [
    {
      "path": "/terms",
      "labels": {
        "zh": "查看 AWS 詞彙表",
        "en": "View the AWS glossary",
        "ja": "AWS 用語集を見る"
      }
    }
  ]
},
{
  "id": "clf-013-cloudtrail-coverage-450",
  "eventKind": "update",
  "category": "question-bank",
  "date": "2026-12-14",
  "published": true,
  "translations": {
    "zh": {
      "title": "更正 CLF-013：CloudTrail 的事件記錄範圍",
      "summary": "釐清事件歷史記錄的範圍和 S3 資料事件的預設設定，正解 C 不變。",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "更正：CloudTrail 記錄哪些活動，取決於 AWS 支援的事件類型及記錄設定。事件歷史記錄只顯示目前 AWS 區域最近 90 天的管理事件，不含資料事件。Amazon S3 物件層級的資料事件預設不會記錄。"
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events-console.html",
              "children": [
                {
                  "type": "text",
                  "value": "CloudTrail 事件歷史記錄"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/AmazonS3/latest/userguide/enable-cloudtrail-logging-for-s3.html",
              "children": [
                {
                  "type": "text",
                  "value": "為 Amazon S3 啟用 CloudTrail 事件記錄"
                }
              ]
            }
          ]
        }
      ]
    },
    "en": {
      "title": "CLF-013 correction: CloudTrail event coverage",
      "summary": "Clarifies the scope of Event history and the default for S3 data events. The correct answer remains C.",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "Correction: The activity CloudTrail records depends on the event types AWS supports and the logging configuration. Event history shows only the last 90 days of management events for the current AWS Region; it does not show data events. Amazon S3 object-level data events are not logged by default."
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events-console.html",
              "children": [
                {
                  "type": "text",
                  "value": "CloudTrail Event history"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/AmazonS3/latest/userguide/enable-cloudtrail-logging-for-s3.html",
              "children": [
                {
                  "type": "text",
                  "value": "Enabling CloudTrail event logging for Amazon S3"
                }
              ]
            }
          ]
        }
      ]
    },
    "ja": {
      "title": "CLF-013 の訂正：CloudTrail のイベント記録範囲",
      "summary": "イベント履歴の範囲と S3 データイベントのデフォルト設定を明確にしました。正解 C は変更していません。",
      "updateNotes": [
        {
          "type": "paragraph",
          "children": [
            {
              "type": "text",
              "value": "訂正：CloudTrail が記録するアクティビティは、AWS がサポートするイベントの種類と記録設定によって異なります。イベント履歴に表示されるのは、現在の AWS リージョンにおける過去 90 日間の管理イベントのみで、データイベントは含まれません。Amazon S3 のオブジェクトレベルのデータイベントはデフォルトでは記録されません。"
            }
          ]
        },
        {
          "type": "paragraph",
          "children": [
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events-console.html",
              "children": [
                {
                  "type": "text",
                  "value": "CloudTrail のイベント履歴"
                }
              ]
            },
            {
              "type": "text",
              "value": " · "
            },
            {
              "type": "link",
              "href": "https://docs.aws.amazon.com/AmazonS3/latest/userguide/enable-cloudtrail-logging-for-s3.html",
              "children": [
                {
                  "type": "text",
                  "value": "Amazon S3 の CloudTrail イベントログの有効化"
                }
              ]
            }
          ]
        }
      ]
    }
  },
  "links": [
    {
      "path": "/questions/clf",
      "labels": {
        "zh": "查看 CLF-C02 練習題",
        "en": "View CLF-C02 practice questions",
        "ja": "CLF-C02 の練習問題を見る"
      }
    }
  ]
},
{
  "id": "aif-c01-031-060",
  "eventKind": "new",
  "category": "question-bank",
  "date": "2026-12-14",
  "published": true,
  "translations": {
    "zh": {
      "title": "新增 30 題 AIF-C01 練習題",
      "summary": "新增編號 031–060 共 30 道原創情境題，涵蓋五個考試領域。每題提供繁體中文、日文與英文，附逐項解析、實務重點及 AWS 官方參考資料。"
    },
    "ja": {
      "title": "AIF-C01の練習問題30問を追加",
      "summary": "五つの試験分野を対象とするオリジナルのシナリオ問題を031〜060の計30問追加しました。日本語・英語・繁体字中国語で、選択肢ごとの解説、実務上のポイント、AWS公式資料を確認できます。"
    },
    "en": {
      "title": "30 additional AIF-C01 practice questions",
      "summary": "Adds 30 original scenario questions, numbered 031–060, across the five exam domains. Each is available in Traditional Chinese, Japanese, and English with per-choice explanations, practical notes, and official AWS references."
    }
  },
  "links": [
    {
      "path": "/questions/aif",
      "labels": {
        "zh": "查看 AIF-C01 題庫",
        "ja": "AIF-C01の問題を見る",
        "en": "View AIF-C01 questions"
      }
    }
  ]
},
  {
    "id": "clf-c02-053-082",
    "eventKind": "new",
    "category": "question-bank",
    "date": "2026-12-15",
    "published": true,
    "translations": {
      "zh": {
        "title": "新增 30 題 CLF-C02 練習題",
        "summary": "收錄第 053 至 082 題共 30 道原創情境題，涵蓋四個考試領域。每題提供繁體中文、日文與英文，以及逐項解析、實務重點和 AWS 官方參考資料。"
      },
      "ja": {
        "title": "CLF-C02 の練習問題 30 問を追加",
        "summary": "四つの試験分野を対象とするオリジナルのシナリオ問題 053〜082 を追加します。日本語・英語・繁体字中国語で、選択肢ごとの解説、実務上のポイント、AWS 公式資料を確認できます。"
      },
      "en": {
        "title": "30 additional CLF-C02 practice questions",
        "summary": "Adds 30 original scenarios, numbered 053 through 082, across all four exam domains. Each is available in Traditional Chinese, Japanese, and English, with per-choice explanations, practical notes, and official AWS references."
      }
    },
    "links": [
      {
        "path": "/questions/clf",
        "labels": {
          "zh": "查看 CLF-C02 題庫",
          "ja": "CLF-C02 の問題を見る",
          "en": "View CLF-C02 questions"
        }
      }
    ]
  },
  {
    "id": "saa-040-ebs-scope-correction-484",
    "eventKind": "update",
    "category": "question-bank",
    "date": "2026-12-17",
    "published": true,
    "translations": {
      "zh": {
        "title": "更正 SAA-040：EBS 儲存範圍與 DynamoDB TTL",
        "summary": "釐清 EBS 磁碟區不是跨執行個體的工作階段共用儲存，以及哪些 DynamoDB 資料表支援 TTL。正解 C 不變。",
        "updateNotes": [
          {
            "type": "paragraph",
            "children": [
              {
                "type": "text",
                "value": "原解析將 EBS 磁碟區一概描述為單一可用區域。專用的 EBS 區塊儲存不是用於跨執行個體共用工作階段的資料存放區。EBS Multi-AZ 磁碟區在同一區域內採主備複寫，由使用者發起容錯移轉，不等同於共用儲存。"
              }
            ]
          },
          {
            "type": "paragraph",
            "children": [
              {
                "type": "text",
                "value": "原實務備註未區分 DynamoDB 全域資料表的一致性模式。單一區域資料表與 MREC 全域資料表支援 TTL，MRSC 全域資料表則不支援。TTL 刪除是非同步的，工作階段需要準時失效時，應用程式必須自行檢查到期時間戳記。題幹、選項和正解 C 不變。"
              }
            ]
          },
          {
            "type": "paragraph",
            "children": [
              {
                "type": "link",
                "href": "https://docs.aws.amazon.com/ebs/latest/userguide/ebs-multi-az-volumes.html",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS EBS Multi-AZ 磁碟區"
                  }
                ]
              },
              {
                "type": "text",
                "value": " · "
              },
              {
                "type": "link",
                "href": "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/TTL.html",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS DynamoDB TTL 說明"
                  }
                ]
              },
              {
                "type": "text",
                "value": " · "
              },
              {
                "type": "link",
                "href": "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/global-tables-mrec.html",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS MREC 全域資料表"
                  }
                ]
              },
              {
                "type": "text",
                "value": " · "
              },
              {
                "type": "link",
                "href": "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/global-tables-mrsc.html",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS MRSC 全域資料表"
                  }
                ]
              },
              {
                "type": "text",
                "value": " · "
              },
              {
                "type": "link",
                "href": "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ttl-expired-items.html",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS 已到期資料項目處理指南"
                  }
                ]
              }
            ]
          }
        ]
      },
      "ja": {
        "title": "SAA-040 の訂正：EBS の保存範囲と DynamoDB TTL",
        "summary": "EBS ボリュームがインスタンス間のセッション共有ストレージではないことと、DynamoDB で TTL を使える条件を明記しました。正解 C は変わりません。",
        "updateNotes": [
          {
            "type": "paragraph",
            "children": [
              {
                "type": "text",
                "value": "従来の解説は、すべての EBS ボリュームが単一 AZ に限られると説明していました。専用の EBS ブロックストレージは、インスタンス間でセッションを共有するためのデータストアではありません。EBS Multi-AZ ボリュームは同一リージョン内でアクティブ／スタンバイのレプリカを持ち、利用者がフェイルオーバーを開始します。共有ストレージとは異なります。"
              }
            ]
          },
          {
            "type": "paragraph",
            "children": [
              {
                "type": "text",
                "value": "従来の実務メモは DynamoDB グローバルテーブルの整合性モードを区別していませんでした。TTL は単一リージョンのテーブルと MREC グローバルテーブルで利用できますが、MRSC グローバルテーブルでは利用できません。TTL による削除は非同期のため、厳密なセッション期限はアプリケーションでタイムスタンプを確認します。問題文、選択肢、正解 C は変更していません。"
              }
            ]
          },
          {
            "type": "paragraph",
            "children": [
              {
                "type": "link",
                "href": "https://docs.aws.amazon.com/ebs/latest/userguide/ebs-multi-az-volumes.html",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS EBS Multi-AZ ボリューム"
                  }
                ]
              },
              {
                "type": "text",
                "value": " · "
              },
              {
                "type": "link",
                "href": "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/TTL.html",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS DynamoDB TTL"
                  }
                ]
              },
              {
                "type": "text",
                "value": " · "
              },
              {
                "type": "link",
                "href": "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/global-tables-mrec.html",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS MREC グローバルテーブル"
                  }
                ]
              },
              {
                "type": "text",
                "value": " · "
              },
              {
                "type": "link",
                "href": "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/global-tables-mrsc.html",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS MRSC グローバルテーブル"
                  }
                ]
              },
              {
                "type": "text",
                "value": " · "
              },
              {
                "type": "link",
                "href": "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ttl-expired-items.html",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS 期限切れ項目の取り扱い"
                  }
                ]
              }
            ]
          }
        ]
      },
      "en": {
        "title": "SAA-040 correction: EBS storage scope and DynamoDB TTL",
        "summary": "Clarifies why EBS volumes are not shared session storage and which DynamoDB table modes support TTL. The correct answer remains C.",
        "updateNotes": [
          {
            "type": "paragraph",
            "children": [
              {
                "type": "text",
                "value": "The earlier explanation treated all EBS volumes as single-AZ. Dedicated EBS block storage is not a data store for sharing sessions across instances. EBS Multi-AZ volumes use active and standby replicas within one Region and require user-initiated failover; this is not shared storage."
              }
            ]
          },
          {
            "type": "paragraph",
            "children": [
              {
                "type": "text",
                "value": "The earlier practical note did not distinguish DynamoDB global table consistency modes. Single-Region tables and MREC global tables support TTL; MRSC global tables do not. TTL deletes items asynchronously, so the application must check expiry timestamps if sessions must expire on time. The question, answer choices, and correct answer C are unchanged."
              }
            ]
          },
          {
            "type": "paragraph",
            "children": [
              {
                "type": "link",
                "href": "https://docs.aws.amazon.com/ebs/latest/userguide/ebs-multi-az-volumes.html",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS EBS Multi-AZ volumes"
                  }
                ]
              },
              {
                "type": "text",
                "value": " · "
              },
              {
                "type": "link",
                "href": "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/TTL.html",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS DynamoDB TTL"
                  }
                ]
              },
              {
                "type": "text",
                "value": " · "
              },
              {
                "type": "link",
                "href": "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/global-tables-mrec.html",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS MREC global tables"
                  }
                ]
              },
              {
                "type": "text",
                "value": " · "
              },
              {
                "type": "link",
                "href": "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/global-tables-mrsc.html",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS MRSC global tables"
                  }
                ]
              },
              {
                "type": "text",
                "value": " · "
              },
              {
                "type": "link",
                "href": "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ttl-expired-items.html",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS guidance on expired items"
                  }
                ]
              }
            ]
          }
        ]
      }
    },
    "links": [
      {
        "path": "/questions/saa",
        "labels": {
          "zh": "查看 SAA-040",
          "ja": "SAA-040 を見る",
          "en": "View SAA-040"
        }
      }
    ]
  },
  {
    "id": "elb-glossary-correction-481",
    "eventKind": "update",
    "category": "glossary",
    "date": "2026-12-16",
    "published": true,
    "translations": {
      "zh": {
        "title": "更正 ELB：新增 ELB for Envoy 說明",
        "summary": "ELB for Envoy 是 AWS 託管的開源 Envoy 代理，適合需要自訂驗證、請求轉換或遷移自管 Envoy 的工作負載。目前只在部分 AWS 區域提供。",
        "updateNotes": [
          {
            "type": "paragraph",
            "children": [
              {
                "type": "text",
                "value": "詞條原先寫成 ELB 只有四種類型。ALB、NLB、GWLB、CLB 是常見類型，不是完整清單。ELB for Envoy 是 AWS 託管的開源 Envoy 代理，適用於自訂驗證、請求轉換與自管 Envoy 遷移，目前只在部分 AWS 區域提供。既有 ALB／NLB 的選擇說明不變，也不代表考試範圍新增。"
              }
            ]
          },
          {
            "type": "paragraph",
            "children": [
              {
                "type": "link",
                "href": "https://aws.amazon.com/about-aws/whats-new/2026/11/elastic-load-balancing-for-envoy-generally-available/",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS 正式推出公告"
                  }
                ]
              },
              {
                "type": "text",
                "value": " · "
              },
              {
                "type": "link",
                "href": "https://aws.amazon.com/elasticloadbalancing/elbproxy/",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS ELB for Envoy 產品說明"
                  }
                ]
              }
            ]
          }
        ]
      },
      "ja": {
        "title": "ELB 用語解説の修正：ELB for Envoy",
        "summary": "ELB for Envoy は AWS が管理するオープンソースの Envoy プロキシで、カスタム認証やリクエスト変換、自己管理の Envoy からの移行に適している。一部の AWS リージョンで利用できる。",
        "updateNotes": [
          {
            "type": "paragraph",
            "children": [
              {
                "type": "text",
                "value": "従来の用語解説では、ELB は四種類に限られると記載していた。ALB、NLB、GWLB、CLB は代表例であり、すべての種類を網羅するものではない。ELB for Envoy は AWS が管理するオープンソースの Envoy プロキシで、カスタム認証、リクエスト変換、自己管理の Envoy からの移行に適している。一部の AWS リージョンで利用できる。従来の ALB／NLB の選定ガイドや試験範囲は変更しない。"
              }
            ]
          },
          {
            "type": "paragraph",
            "children": [
              {
                "type": "link",
                "href": "https://aws.amazon.com/about-aws/whats-new/2026/11/elastic-load-balancing-for-envoy-generally-available/",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS の一般提供開始のお知らせ"
                  }
                ]
              },
              {
                "type": "text",
                "value": " · "
              },
              {
                "type": "link",
                "href": "https://aws.amazon.com/elasticloadbalancing/elbproxy/",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS ELB for Envoy の製品情報"
                  }
                ]
              }
            ]
          }
        ]
      },
      "en": {
        "title": "ELB glossary correction: ELB for Envoy",
        "summary": "ELB for Envoy is an AWS-managed open-source Envoy proxy suited to custom authentication, request transformation, and migrations from self-managed Envoy. It is available in selected AWS Regions.",
        "updateNotes": [
          {
            "type": "paragraph",
            "children": [
              {
                "type": "text",
                "value": "The glossary previously stated that ELB had only four types. ALB, NLB, GWLB, and CLB are common types, not an exhaustive list. ELB for Envoy provides AWS-managed open-source Envoy proxies for custom authentication, request transformation, and migrations from self-managed Envoy. It is available in selected AWS Regions. Existing ALB/NLB selection guidance is unchanged; this is not an expansion of exam scope."
              }
            ]
          },
          {
            "type": "paragraph",
            "children": [
              {
                "type": "link",
                "href": "https://aws.amazon.com/about-aws/whats-new/2026/11/elastic-load-balancing-for-envoy-generally-available/",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS general availability announcement"
                  }
                ]
              },
              {
                "type": "text",
                "value": " · "
              },
              {
                "type": "link",
                "href": "https://aws.amazon.com/elasticloadbalancing/elbproxy/",
                "children": [
                  {
                    "type": "text",
                    "value": "AWS ELB for Envoy product documentation"
                  }
                ]
              }
            ]
          }
        ]
      }
    },
    "links": [
      {
        "path": "/terms",
        "labels": {
          "zh": "查看詞條",
          "ja": "用語を見る",
          "en": "View glossary entry"
        }
      }
    ]
  },
  {
    "id": "acm-glossary-correction-482",
    "eventKind": "update",
    "category": "glossary",
    "date": "2026-12-16",
    "published": true,
    "translations": {
      "zh": {
        "title": "更正 ACM：電子郵件驗證停用時程",
        "summary": "ACM 分階段停用公開憑證的電子郵件驗證：2027-01-01 起，新 AWS 區域不再提供；2027-03-31 起，所有區域不再接受新申請；2027-09-30 起，不再以電子郵件驗證續期，但既有憑證不會立即失效。符合資格的已簽發憑證可原地改用 DNS 驗證，ACM 驗證所有網域的 CNAME 後，憑證 ARN 不變。HTTP 驗證僅透過 CloudFront 的 Distribution Tenants 功能提供，不支援萬用字元網域；一般仍建議使用 DNS 驗證。",
        "updateNotes": [
          {
            "type": "paragraph",
            "children": [
              {
                "type": "text",
                "value": "ACM 分階段停用公開憑證的電子郵件驗證：2027-01-01 起，新 AWS 區域不再提供；2027-03-31 起，所有區域不再接受新申請；2027-09-30 起，不再以電子郵件驗證續期，但既有憑證不會立即失效。符合資格的已簽發憑證可原地改用 DNS 驗證，ACM 驗證所有網域的 CNAME 後，憑證 ARN 不變。HTTP 驗證僅透過 CloudFront 的 Distribution Tenants 功能提供，不支援萬用字元網域；一般仍建議使用 DNS 驗證。"
              }
            ]
          }
        ]
      },
      "ja": {
        "title": "ACM 用語解説の修正：メール検証の廃止日程",
        "summary": "ACM はパブリック証明書のメール検証を段階的に廃止する。2027-01-01 以降は新しい AWS リージョンで提供せず、2027-03-31 以降は全リージョンで新規申請を受け付けず、2027-09-30 以降は更新できなくなる。既存の証明書が即時に失効するわけではない。対象の発行済み証明書は、ACM が全ドメインの CNAME を検証すると、同じ ARN のまま DNS 検証に移行できる。HTTP 検証は CloudFront の Distribution Tenants 機能でのみ利用でき、ワイルドカードドメインに対応しない。通常は DNS 検証を推奨する。",
        "updateNotes": [
          {
            "type": "paragraph",
            "children": [
              {
                "type": "text",
                "value": "ACM はパブリック証明書のメール検証を段階的に廃止する。2027-01-01 以降は新しい AWS リージョンで提供せず、2027-03-31 以降は全リージョンで新規申請を受け付けず、2027-09-30 以降は更新できなくなる。既存の証明書が即時に失効するわけではない。対象の発行済み証明書は、ACM が全ドメインの CNAME を検証すると、同じ ARN のまま DNS 検証に移行できる。HTTP 検証は CloudFront の Distribution Tenants 機能でのみ利用でき、ワイルドカードドメインに対応しない。通常は DNS 検証を推奨する。"
              }
            ]
          }
        ]
      },
      "en": {
        "title": "ACM glossary correction: email validation retirement",
        "summary": "ACM will phase out email validation for public certificates: January 1, 2027, in new AWS Regions; March 31, 2027, for new requests in all Regions; and September 30, 2027, for renewals. Existing certificates do not expire immediately. Eligible issued certificates can migrate in place to DNS validation and keep the same ARN after ACM verifies the CNAME for every domain. HTTP validation is available only through CloudFront Distribution Tenants and does not support wildcard domains. DNS validation remains the recommended default.",
        "updateNotes": [
          {
            "type": "paragraph",
            "children": [
              {
                "type": "text",
                "value": "ACM will phase out email validation for public certificates: January 1, 2027, in new AWS Regions; March 31, 2027, for new requests in all Regions; and September 30, 2027, for renewals. Existing certificates do not expire immediately. Eligible issued certificates can migrate in place to DNS validation and keep the same ARN after ACM verifies the CNAME for every domain. HTTP validation is available only through CloudFront Distribution Tenants and does not support wildcard domains. DNS validation remains the recommended default."
              }
            ]
          }
        ]
      }
    },
    "links": [
      {
        "path": "/terms",
        "labels": {
          "zh": "查看詞條",
          "ja": "用語を見る",
          "en": "View glossary entry"
        }
      }
    ]
  },
  {
    "id": "aif-c01-061-090",
    "eventKind": "new",
    "category": "question-bank",
    "date": "2026-12-17",
    "published": true,
    "translations": {
      "zh": {
        "title": "新增 30 題 AIF-C01 練習題",
        "summary": "新增第 061 至 090 題，涵蓋五個考試領域，包括 25 題單選和 5 題五選二複選。每題提供繁中、日文及英文，附逐項解析、實務備註及 AWS 官方參考資料。"
      },
      "ja": {
        "title": "AIF-C01 の練習問題を 30 問追加",
        "summary": "五つの試験分野を対象に 061〜090 の 30 問を追加しました。単一選択が 25 問、五つから二つを選ぶ複数選択が 5 問です。繁体字中国語、日本語、英語で、各選択肢の解説、実務上のポイント、AWS 公式資料を確認できます。"
      },
      "en": {
        "title": "30 additional AIF-C01 practice questions",
        "summary": "Adds questions 061–090 across all five exam domains: 25 single-answer questions and five Choose two questions. All are available in Traditional Chinese, Japanese and English, with per-option explanations, practical notes and official AWS references."
      }
    },
    "links": [
      {
        "path": "/questions/aif",
        "labels": {
          "zh": "查看 AIF-C01 題庫",
          "ja": "AIF-C01 の問題を見る",
          "en": "View AIF-C01 questions"
        }
      }
    ]
  },
  {
    "id": "clf-c02-083-132",
    "eventKind": "new",
    "category": "question-bank",
    "date": "2026-12-18",
    "published": true,
    "translations": {
      "zh": {
        "title": "新增 50 題 CLF-C02 練習題",
        "summary": "新增第 083 至 132 題，涵蓋四個考試領域，包括 42 題單選和 8 題五選二複選。每題提供繁中、日文及英文，附逐項解析、實務備註及 AWS 官方參考資料。"
      },
      "ja": {
        "title": "CLF-C02 の練習問題を 50 問追加",
        "summary": "四つの試験分野を対象に 083〜132 の 50 問を追加しました。単一選択が 42 問、五つから二つを選ぶ複数選択が 8 問です。繁体字中国語、日本語、英語で、各選択肢の解説、実務上のポイント、AWS 公式資料を確認できます。"
      },
      "en": {
        "title": "50 additional CLF-C02 practice questions",
        "summary": "Adds questions 083–132 across all four exam domains: 42 single-answer questions and eight Choose two questions. All are available in Traditional Chinese, Japanese and English, with per-option explanations, practical notes and official AWS references."
      }
    },
    "links": [
      {
        "path": "/questions/clf",
        "labels": {
          "zh": "查看 CLF-C02 題庫",
          "ja": "CLF-C02 の問題を見る",
          "en": "View CLF-C02 questions"
        }
      }
    ]
  },
  {
    "id": "clf-c02-133-142",
    "eventKind": "new",
    "category": "question-bank",
    "date": "2026-12-18",
    "published": true,
    "translations": {
      "zh": {
        "title": "新增 10 題 CLF-C02 練習題",
        "summary": "新增第 133 至 142 題，涵蓋四個考試領域，包括 8 題單選和 2 題五選二複選。每題提供繁中、日文及英文，附逐項解析、實務備註及 AWS 官方參考資料。"
      },
      "ja": {
        "title": "CLF-C02 の練習問題を 10 問追加",
        "summary": "四つの試験分野を対象に 133〜142 の 10 問を追加しました。単一選択が 8 問、五つから二つを選ぶ複数選択が 2 問です。繁体字中国語、日本語、英語で、各選択肢の解説、実務上のポイント、AWS 公式資料を確認できます。"
      },
      "en": {
        "title": "10 additional CLF-C02 practice questions",
        "summary": "Adds questions 133–142 across all four exam domains: eight single-answer questions and two Choose two questions. All are available in Traditional Chinese, Japanese and English, with per-option explanations, practical notes and official AWS references."
      }
    },
    "links": [
      {
        "path": "/questions/clf",
        "labels": {
          "zh": "查看 CLF-C02 題庫",
          "ja": "CLF-C02 の問題を見る",
          "en": "View CLF-C02 questions"
        }
      }
    ]
  },
{
  "id": "saa-c03-079-108-and-amplify",
  "eventKind": "new",
  "category": "question-bank",
  "date": "2026-12-18",
  "published": true,
  "translations": {
    "zh": {
      "title": "新增 30 題 SAA-C03 練習題與 AWS Amplify 用語",
      "summary": "SAA-C03 題庫新增第 079 至 108 題，用語集也新增 AWS Amplify 條目，說明 Amplify Hosting 與自管 S3 搭配 CloudFront 的差異。兩項內容都提供繁體中文、日文和英文。"
    },
    "ja": {
      "title": "SAA-C03の練習問題30問とAWS Amplifyの用語解説を追加",
      "summary": "SAA-C03の問題集に079〜108の30問を追加しました。用語集にはAWS Amplifyを追加し、Amplify Hostingと、S3とCloudFrontを自分で構成する場合の違いを解説します。どちらも日本語・繁体字中国語・英語で読めます。"
    },
    "en": {
      "title": "30 new SAA-C03 practice questions and an AWS Amplify glossary entry",
      "summary": "The SAA-C03 practice bank adds questions 079–108. A new AWS Amplify glossary entry explains how Amplify Hosting differs from setting up S3 with CloudFront yourself. Both additions are available in Traditional Chinese, Japanese, and English."
    }
  },
  "links": [
    {
      "path": "/questions/saa",
      "labels": {
        "zh": "查看 SAA-C03 題庫",
        "ja": "SAA-C03の問題を見る",
        "en": "View SAA-C03 questions"
      }
    },
    {
      "path": "/terms",
      "labels": {
        "zh": "查看 AWS 用語集",
        "ja": "AWS用語集を見る",
        "en": "View the AWS glossary"
      }
    }
  ]
}
];
