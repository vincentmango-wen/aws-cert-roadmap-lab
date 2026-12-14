# Production blog comments: owner setup and recovery (#451)

**Status: blocked for activation. This is a documentation-only runbook, not an activation or
release procedure.** PR #470 adds a dark-by-default static article panel and code for an isolated
API. Its staging template refuses production origins, and its staging CLI signs the `/staging`
path. Do not deploy either unchanged to production. Use the dedicated production steps here.
The existing contact API, website bucket, distribution, deployment role, protected branches and
workflows are not setup targets.

## 1. Gates, resources and expected cost

- **Before merging #470 to dev:** review the exact PR and its isolated tests; verify public
  article IDs, moderation/privacy copy, the owner MFA path, and these independent policies. No
  AWS resource or deployment is required for the merge. Keep both browser build inputs unset.
- **After the merge, only if Vincent separately approves production provisioning:** create the
  dedicated resources with `COMMENTS_ENABLED=false` in all three functions. Use the Lambda
  package produced from the same reviewed release revision as the site. Rebuild it when public
  article eligibility changes; do not use a catalog made from a different branch.
- **Before going live:** the current [master build](https://github.com/vincentmango-wen/aws-cert-roadmap-lab/blob/1eea0426d73b8169d003e8f12cdb969f88785d4f/.github/workflows/deploy-frontend.yml#L161-L166)
  maps neither comments variable into `npm run build`. Creating GitHub Variables, enabling a
  Lambda, or changing values in the Vercel preview will not alter already exported AWS HTML.
  The owner must separately review the actual build-input integration, the approved release
  artifact, the privacy notice, and live rollout. No ad-hoc upload is a substitute. Until then,
  leave the API flags false and the website off.

Use **Asia Pacific (Tokyo), `ap-northeast-1`**, in the production account confirmed by the
AWS Console. All names below are literal; AWS assigns API IDs, and the owner IAM principal
must come from the signed-in account. Copy the exact values locally, not into Slack or the repo.

| Resource | Name | Purpose |
| --- | --- | --- |
| HTTP API and stage | `aws451-blog-prod-http`, stage `prod` | Four exact blog and operator routes; no catch-all |
| Lambda functions | `aws451-blog-prod-submit`, `aws451-blog-prod-read`, `aws451-blog-prod-moderate` | Private intake, public projection, and IAM-only actions |
| DynamoDB Standard / On-demand | `aws451-blog-prod-pending`, `aws451-blog-prod-public` | Private pending/rate/idempotency/audit rows vs reviewed public comments/replies |
| Lambda execution roles | Function name plus `-role` | Table-key-scoped access and only each function's log group |
| Human role | `aws451-blog-prod-moderator` | Vincent only; IAM-signed queue/actions, no direct DynamoDB or Lambda access |

For orientation, budget roughly **US$0.05–0.30/month** for a quiet personal site (about 20,000
public reads, 200 submissions, a few hundred moderation/preflight requests, 128 MB with about
100 ms average per function call, small tables and short log retention). This illustrates
metered API requests, Lambda requests/duration, DynamoDB reads/transactional write units and
storage, and modest log ingestion. It is not a quote, free-tier promise or spend cap. IAM roles
have no recurring resource charge; direct ZIP upload needs no new S3 bucket. More traffic,
longer responses/logs and data transfer can raise the amount. Do not add paid extras as part
of setup. See [HTTP API pricing](https://aws.amazon.com/api-gateway/pricing/),
[Lambda pricing](https://aws.amazon.com/lambda/pricing/),
[DynamoDB on-demand pricing](https://aws.amazon.com/dynamodb/pricing/on-demand/),
and [CloudWatch pricing](https://aws.amazon.com/cloudwatch/pricing/); check Tokyo usage in Billing.

## 2. Console setup, disabled throughout

1. Open **DynamoDB → Tables → Create table** twice. Enter the exact names above, **Partition
   key `pk` (String)**, **Sort key `sk` (String)**. Choose **Customize settings → Standard
   table class → On-demand**, AWS-owned default encryption, no GSI, Streams off, deletion
   protection on. Keep backups/PITR/export off for pending raw text, unless a separately
   approved retention design covers backups. No PITR is required for this setup. Wait for
   **Active**. On the **pending** table only, open **Additional settings → Time to Live (TTL) →
   Turn on**, attribute `expiresAt`. The handler writes a Unix epoch number at submission
   plus 30 days, not a console duration. The public table has no TTL. Expired pending records
   are not visible or actionable immediately; physical TTL deletion is asynchronous.
2. **CloudWatch → Logs → Log groups → Create log group**: create `/aws/lambda/<function-name>`
   for the three literal Lambda names. Class **Standard**, retention **7 days**, no customer
   KMS key; use default encryption. Create them before the function roles so the functions
   need no `logs:CreateLogGroup`. Do not log bodies, raw IP, request headers, or moderation
   text. Leave API access logs and Lambda X-Ray off for the first version.
3. Open **CloudShell** as the existing approved MFA-authenticated administrative identity.
   Download [the plain-text examples](blog-comments-production-examples.txt) and copy **A**
   and **B** separately. A creates an exact-revision ZIP locally; from CloudShell **Actions →
   Download file** download the ZIP from the printed path. B only writes local JSON. Create
   each role in **IAM → Roles → Create role → Custom trust policy** by pasting
   `lambda-trust.json`; no managed policies; **Next → role name → Create role**. For each,
   **Permissions → Add permissions → Create inline policy → JSON**, paste the corresponding
   `submit-permissions.json`, `read-permissions.json`, `moderate-permissions.json`.
   Name the policy `Aws451ExactFunctionAccess` on each. These JSON policies use the underlying
   DynamoDB item permissions for transactions, restricted by partition key. Do not add
   `AmazonDynamoDBFullAccess`, `Scan` or direct data access to the read or human role.
4. **Lambda → Functions → Create function → Author from scratch** three times. Use the names
   above, **Python 3.12**, **x86_64**, **Use an existing role** with the matching new role.
   No VPC, Function URL, public triggers, or other integration. **Code → Upload from → .zip
   file**, select the same reviewed ZIP, then save. **Code → Runtime settings → Edit → Handler**:
   submit `comments.submit`, read `comments.read`, moderate `comments.moderate`.
   **Configuration → General configuration → Edit**: memory **128 MB**, timeout **5 seconds**,
   ephemeral storage default **512 MB**. If a separately approved limit is appropriate,
   reserve concurrency **3 per function** only if the account's spare capacity allows; never
   change unrelated concurrency. **Configuration → Environment variables → Edit**:

   | Function | Keys and values |
   | --- | --- |
   | All three | `COMMENTS_ENABLED=false` |
   | submit | `PENDING_TABLE=aws451-blog-prod-pending`; `COMMENT_ORIGIN=https://www.aws-cert-roadmap-lab.com`; `RATE_SALT` = private 64-character result of `openssl rand -hex 32` |
   | read | `PUBLIC_TABLE=aws451-blog-prod-public` |
   | moderate | both `PENDING_TABLE` and `PUBLIC_TABLE` as above; `MODERATOR_PREFIX` = the exact generated `arn:aws:sts::<account>:assumed-role/aws451-blog-prod-moderator/` including the trailing slash |

   Do not set the salt in two other functions, GitHub, Vercel, or browser variables. The salt
   is not an AWS access key; keep it in the protected Lambda setting, do not include it in
   screenshots or paste it into a shared terminal, and do not casually rotate it mid-window.
   Do not create new long-lived IAM credentials. Confirm `LastUpdateStatus=Successful`.
5. **API Gateway → APIs → Create API → HTTP API → Build**. Name `aws451-blog-prod-http`;
   retain the generated `execute-api` endpoint and use **Regional** in Tokyo. Add the three
   Lambda integrations in Tokyo, proxy **Payload format version 2.0**. Remove any wizard
   default routes and unused stage; use **Stages → Create `prod`**, automatic deployment on
   for this dedicated API. **Routes → Create**, attach exactly:

   | Method and path | Integration | Authorization |
   | --- | --- | --- |
   | `GET /v1/blog/{locale}/{postId}/comments` | `aws451-blog-prod-read` | NONE |
   | `POST /v1/blog/{locale}/{postId}/comments` | `aws451-blog-prod-submit` | NONE |
   | `GET /v1/moderation/blog-comments` | `aws451-blog-prod-moderate` | AWS_IAM |
   | `POST /v1/moderation/blog-comments/actions` | `aws451-blog-prod-moderate` | AWS_IAM |

   **Authorization → Manage authorization → Attach authorizers** (or select the route and
   edit Authorization): IAM for the last two, never None. **CORS → Configure**:
   Allow origins only `https://www.aws-cert-roadmap-lab.com`, methods GET/POST/OPTIONS,
   allowed headers `content-type`, exposed headers none, credentials **off**, max age **300**.
   API Gateway answers browser preflight; no public moderation or extra catch-all route.
   **Stages → prod → Default route settings**: throttling rate **5/s**, burst **10**.
   For POST submit and both moderation routes set rate **1/s**, burst **2** using the route
   settings on that stage. If the console omits per-route settings, use the exact example **C2**
   (`aws apigatewayv2 update-stage --route-settings`) only after separate authorization, not a
   shared API setting. The handler also limits anonymous submissions per address/time window
   and globally. CORS is not authentication and throttling is not a monthly budget cap.
   Check **Lambda → Configuration → Permissions → Resource-based policy** for each function.
   Block **C** uses exact API/account/stage/verb/path invocation grants (blog paths alone
   have parameters). If the wizard inserted a broader statement, replace only the one
   for the new dedicated API after verifying the narrow statements. Do not change IAM
   on any existing integration.
6. Re-run block **B** locally with the **API ID** generated in step 5. **IAM → Roles → Create
   role → Custom trust policy →** `moderator-trust.json`, no managed policies, name
   `aws451-blog-prod-moderator`. **Permissions → Create inline policy → JSON** paste
   `moderator-invoke.json`, name `Aws451ModerateBlogComments`. If required, the existing
   approved operator identity needs only `operator-assume.json` to assume this exact role;
   never attach it to the deploy role. The trust uses an exact existing owner principal +
   `aws:MultiFactorAuthPresent=true`. If Identity Center/federated sign-in does not expose
   AWS MFA context, stop: design a separately verified MFA-enforced trust, not a relaxation.
   Do not create a user, access key, change SSO settings or assume shared administration.
   Launch CloudShell before assuming the moderator role, because the moderator itself has
   no CloudShell permission. Confirm unsigned moderation requests are denied; with the
   right signed role and functions still disabled they must be 404, not return a queue.

## 3. Owner moderation and acceptance

Open CloudShell as the existing MFA-authenticated identity above. Copy **D**; enter only
the locally verified account ID and production API ID. Every command assumes the moderator
role for 15 minutes, verifies its caller ARN, signs only the exact `/prod` routes, never follows
redirects, and keeps temporary credentials in its subprocess. It does not use the existing
staging CLI. Run `aws451_moderate queue`, optionally pass the returned cursor. Queue output
can contain raw submissions: keep it private. Read only the text needed for the decision.
Use **E** with a private temporary file, then remove that file. Reject unsolicited personal
details/spam. Approve only reviewed plain text. Approval/rejection use the private pending
ID. To reply or take down later, copy the **different public ID** from the article's public GET,
plus exact locale and `postId`. One site reply is allowed. Delete the local reviewed-text file
after use; never paste pending text into Slack.

**Before activation:** both public and correctly signed moderation endpoints should fail
closed while disabled; the direct unsigned moderation endpoint must not expose anything.
Confirm API console restricts the right routes, and DynamoDB pending TTL is enabled with
`expiresAt`. No feature traffic appears in normal site pages when both build values are unset.

**When activation is separately approved:** enable the backend functions in this order
read → moderate → submit, waiting after each. Check an empty article, then send one synthetic
comment in its own article after consent. A successful POST is 202 and its text must not
appear in public GET or page. Look up just that test pending ID; approve and verify the
page shows anonymous text and date after refresh. Add one operator reply via its public ID;
refresh and verify. Check a second article and other locale do not show it (see **F**).
Unpublish the test comment and verify it disappears. Use another test submission to
verify reject, without posting personal information. Check known unpublished/unsupported
IDs return 404 and no data. In the browser verify canonical origin and the API's CORS/CSP
path; do not relax sitewide policy if it blocks the request.

**30-day check:** use the repository's expiry test in block A or isolated staging with a
synthetic expired row. The queue must exclude it and an approval attempt must fail, while
raw storage may still contain it pending DynamoDB TTL. In production recheck the TTL setting
and application behavior; do not backdate or fabricate production rows, change the clock,
or wait for physical deletion as the sole test. Keep raw intake inaccessible at expiration.

## 4. Switches and recovery

- **Website (build-time only):** the separately approved build must inject
  `NEXT_PUBLIC_BLOG_COMMENTS_ENABLED=true` and
  `NEXT_PUBLIC_BLOG_COMMENTS_API_BASE_URL=https://<approved-api-id>.execute-api.ap-northeast-1.amazonaws.com/prod`.
  These values are not secrets; use the approved build input wiring, not query-string
  overrides. A static site only changes with a newly verified artifact. To keep or restore
  it off, omit the base and unset the enable value (or use `false`) in a reviewed build
  and release through the existing approved process. No GitHub workflow edit, manual
  dispatch, alternate upload, or AWS site change is part of this runbook delivery.
- **Emergency stop (runtime):** in Lambda **Configuration → Environment variables** set
  submit `COMMENTS_ENABLED=false` first, then read and moderate. Wait for update success;
  the dedicated public POST must stop accepting submissions. If the function change fails,
  owner can detach only the dedicated API's POST integration or remove that route and
  verify 404/403. A hidden form or CORS edit is not a shutdown. Keep pending and public
  tables, permissions evidence, and TTL; do not delete comments en masse.
- **Recovery:** restore the last reviewed API config/ZIP with flags off; check exact routes,
  no contact changes and no old catalog, then re-run smoke checks under separate activation
  approval. Static rollback uses the approved site recovery runbook, not direct S3 actions
  here. During investigation preserve only required evidence and avoid copying raw messages.
  If AWS permissions are broken, replace only the affected new policy and keep names/prefixes
  intact. Never widen existing deployment access to get past a failure.

AWS: [HTTP API integrations](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-develop-integrations-lambda.html),
[Authorization](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-access-control-iam.html),
[CORS](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-cors.html),
[throttling](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-throttling.html),
[Lambda invoke permissions](https://docs.aws.amazon.com/lambda/latest/dg/services-apigateway.html),
[DynamoDB transaction IAM](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis-iam.html),
[TTL](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/TTL.html),
[CloudShell](https://docs.aws.amazon.com/IAM/latest/UserGuide/using-aws-with-cloudshell.html),
[IAM MFA context](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_condition-keys.html#condition-keys-multifactorauthpresent).
