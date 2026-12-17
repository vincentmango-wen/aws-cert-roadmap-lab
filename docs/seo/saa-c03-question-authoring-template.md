# SAA-C03 question authoring template

Before writing or reviewing new items, read the [question-bank rulebook](../question-bank/rulebook.md) for current requirements and batch targets.

Use this template for new, independently authored SAA-C03 questions after maintainer approval. It does not require rewriting published questions. See the [content policy](content-policy.md) and [translation quality checklist](../checklist/P5-062-translation-quality-checklist.md).

## Write the question

1. **Open with the situation.** Identify the organization and the current workload or architecture. Include scale, an incident, or a constraint only if it affects the decision. Aim for 3–5 sentences, with the decision last. Soft Japanese scenario-writing targets are approximately 150–205 characters for the stem and 45–75 characters per option. For Traditional Chinese and English, keep comparable detail and sentence structure without padding to match Japanese character counts.
2. **State two or three requirements that shape the decision.** Combine the functional goal with limits on security, availability, cost, performance, or operating effort. Quantify a limit when it helps decide the answer; avoid decorative numbers or constraints that only appear in the explanation.
3. **Ask for one decision.** End with a neutral question such as “Which solution meets these requirements?” Use “lowest cost” or “least operational effort” only when the stem supplies enough facts to make that comparison.
4. **Write four complete designs (A–D).** Each option should say what the team would build or configure and how it would work. Use similarly specific, credible options: a neighboring feature, an operational workaround, or a solution that meets some requirements but not all. Do not make the correct answer stand out by length or wording.
5. **Tie each distractor to a named condition.** Check every option against every stated requirement. Exactly one option must meet them all. For each wrong choice, quote or closely restate the requirement it breaks. If two choices work under the stated assumptions, clarify the stem or rewrite an option.
6. **Keep mixed-workload single-answer items complete.** A stem can combine workloads, such as production and development, if every option gives a complete design for both. Select exactly one option with the existing `correctChoiceId` field. For Choose two items, use the [shared authoring template](./multiple-response-question-authoring-template.md) with the question type and batch target specified by the rulebook. Choose two has no partial credit.
7. **Explain the decision.** Start with the correct choice; explain how it satisfies the requirements; show why each other choice fails; then give a one-line distinction between the easily confused designs. Use the existing `explanation`, `choiceExplanations`, `practicalNote`, and `officialDocs` fields required by the rulebook. Prefer primary AWS documentation and state relevant limits and assumptions.

### Review before submission

- Copy the facts, constraints, and choice IDs consistently across zh, ja, and en. The right answer and the reasons each distractor fails must be equivalent, not merely similar.
- Ask a reviewer to solve the question from the stem and choices alone. Check that the answers do not depend on unstated regional, pricing, or service behavior.
- Verify the cited AWS behavior, natural language, and schema compatibility. Do not copy, translate, or reconstruct reference questions.

## Original worked example: private report downloads

This is one documentation-only sample shown in three locales. Do not add it to the published question bank.

### 繁體中文（台灣）

一家地質調查公司把每份約 100 MB 的報告存放在私有 Amazon S3 儲存貯體。合作廠商已登入入口網站，網站只能為該廠商有權下載的個別報告發放下載連結。檔案必須由瀏覽器直接向 S3 下載，不得經入口網站轉送，也不得把 AWS 憑證交給瀏覽器；每個連結發放 10 分鐘後，必須拒絕透過該連結發起的新下載請求。哪一種方案符合這些條件？

- **A.** 入口網站發放 10 分鐘後失效的網站下載網址，再由網站向 S3 讀取報告並串流給瀏覽器。
- **B.** 入口網站確認該報告的存取權後，以自己的 IAM 角色簽發僅限該物件、10 分鐘後失效的 S3 GET URL。
- **C.** 將範圍限於該物件的暫時 AWS 憑證交給瀏覽器，以工作階段政策設定 10 分鐘的讀取期限，讓瀏覽器直接向 S3 發出簽署請求。
- **D.** 入口網站發放 60 分鐘後失效的 S3 預先簽署 GET URL，並讓前端在 10 分鐘後隱藏連結。

**正解：B。** 入口網站先確認物件權限，不轉送檔案或交付憑證；S3 會在新請求到達時檢查 URL 是否有效。A 經由入口網站轉送檔案。C 把 AWS 憑證交給瀏覽器。D 只把連結藏起來，S3 仍可能受理請求。**重點：前端隱藏連結不等於 S3 拒絕請求。**

### 日本語

地質調査会社は、1件約100 MBの報告書を非公開のAmazon S3バケットに保存しています。ログイン済みの取引先には、閲覧権限のある報告書に限ってポータルからリンクを発行します。ブラウザはS3から直接取得し、ポータルを経由せず、AWS認証情報も受け取りません。リンク発行から10分経過後は、新規のダウンロード要求を拒否する必要があります。どの方式が要件を満たしますか？

- **A.** ポータルが10分間だけ有効なダウンロード用URLを発行し、S3から取得した報告書をブラウザへ中継する。
- **B.** ポータルが対象の報告書への権限を確認し、自身のIAMロールでそのオブジェクトに限定した10分間有効なS3署名付きGET URLを発行する。
- **C.** ブラウザに対象オブジェクト用の一時AWS認証情報を渡す。セッションポリシーで読み取り期限を10分にし、ブラウザがS3に直接署名付きリクエストを送る。
- **D.** ポータルが60分間有効なS3署名付きGET URLを発行し、発行から10分経過後にブラウザ画面上でリンクを非表示にする。

**正解：B。** 発行時に権限を確認し、データの中継や認証情報の引き渡しは不要です。S3が新規要求時に期限を確認します。Aはデータを中継し、Cは認証情報を渡します。Dは画面の表示を変えるだけです。**要点：リンクの非表示とS3側の期限切れは別です。**

### English

A geology firm stores individual reports of approximately 100 MB in a private Amazon S3 bucket. Each contractor already signs in to the company's portal, which must issue a download link only for a report that the contractor is authorized to access. The browser must download directly from S3 without the portal relaying the report or passing AWS credentials to the browser. Any download request initiated with a link 10 minutes or more after issuance must be rejected. Which solution meets these requirements?

- **A.** Issue a 10-minute portal download URL. Have the portal fetch the authorized report from S3 and stream the bytes to the browser.
- **B.** Verify authorization for the report. Use the portal's IAM role to issue a 10-minute S3 presigned GET URL for that exact object.
- **C.** Give the browser temporary AWS credentials scoped to the exact object, with a session policy that limits reads to 10 minutes. Let the browser sign its S3 requests directly.
- **D.** Issue a 60-minute S3 presigned GET URL for the authorized report. Hide the link in the browser after 10 minutes.

**Correct: B.** The portal checks access at issuance; the browser receives the URL, not the role credentials, and talks directly to S3. S3 checks expiration when a new request arrives. A relays the report through the portal. C passes AWS credentials to the browser. D changes the interface but not whether S3 accepts the URL. **Key point: hiding a link is not server-enforced expiration.**

Treat a presigned URL as a bearer link: anyone who obtains it can use it while it is valid. The stated deadline applies to a *new* request, not to a download that already started. Credentials used to sign a URL can expire before its configured deadline. See [Amazon S3: Download and upload objects with presigned URLs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html), [AWS IAM: Access based on date and time](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_examples_aws-dates.html), and the [SAA-C03 exam guide](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03.html).
