# Isolated practice comments (#451)

The static website continues using the existing contact form for private feedback. The new link carries only an editable, currently published question ID in the same language. The public panel is off unless both `NEXT_PUBLIC_PRACTICE_COMMENTS_ENABLED=true` and `NEXT_PUBLIC_PRACTICE_COMMENTS_API_BASE_URL` are explicitly supplied at build time. Never set these in production from this issue. When enabled, approved JSON is fetched in the browser, without blocking or sharing state with the quiz.

## Staging boundary

`infra/practice-comments/staging.template.json` provisions nothing with `EnableIsolatedStaging=false`. Do not apply it for this PR. If isolated staging is separately approved, use a different stack, a nonproduction preview origin, an existing approved versioned staging artifact bucket, and an exact bundle version. Regenerate the ID-only archive from the same reviewed revision as the preview. The existing contact stack is managed separately; a standalone staging HTTP API follows its design without changing it. Reusing the production gateway and enabling the feature require Vincent's separate approval and an explicit route/policy review.

- Three Lambda handlers: anonymous public read, anonymous submission, and IAM moderation. The read handler can query only the public table; it has no access to the review queue. The submission handler cannot write the public table. The moderator's role can invoke exactly the two staging IAM routes; it cannot use DynamoDB directly. No new public administrator page.
- Two DynamoDB tables: pending, rate counters and content-free audit actions in the private table; approved text and at most one official reply in the separate public table. Pending text expires after 30 days and cannot be read or approved after expiry, even before DynamoDB background deletion. The 30-day deadline is logical; DynamoDB physical TTL deletion is asynchronous. Approval/rejection clears the raw pending record as part of the reviewed action. Public IDs are independent random UUIDs and do not expose the private timestamped queue key.
- Enter a random staging `RateSalt` through the approved private deployment input, never Git, a chat, shell history or CI logs. The input is `NoEcho` and only the staging submit function receives it. Restrict access to Lambda environment configuration, and rotate when needed; rotation restarts the per-client window but does not reset the global counter. Logs contain route, request ID, and status only, never raw IP, email, request body, or SDK dump.
- API Gateway rate and burst settings and Lambda concurrency bound traffic. In each 10-minute window at most three valid submissions per keyed, time-bucketed client and 40 globally are admitted. IPv6 is grouped at /64; shared networks can share a limit. Only the HMAC and its short expiry are persisted for rate limiting. The public browser-origin check is not authentication. A retry of the same browser submission intent reuses its opaque ID: an atomic receipt and counters prevent double intake for 24 hours. Anonymous traffic may still incur requests that are rejected; review volume and cost alarms separately before adoption.
- The approved low-volume estimate is about US$0.05–0.30/month for HTTP API, Lambda, two on-demand DynamoDB tables and short-lived logs; it is not a hard cost cap. No CAPTCHA, notification service, or dedicated secrets service is provisioned by this template.

## Review as site owner

Use Vincent's existing short-lived MFA-authenticated AWS session to assume the dedicated staged moderator role, with an explicit named AWS profile. Use no long-lived keys in this project. IAM denies role assumption without the expected MFA context; if the existing identity provider does not present that context, stop for a reviewed configuration decision. The Python helper requires local boto3/botocore and verifies temporary credentials and the exact role before signing one fixed staging API request. API Gateway verifies SigV4; the Lambda also checks the server-supplied IAM actor. Never grant direct table access or log request content.

Example (placeholders, not live credentials):

```bash
python3 backend/practice-comments/moderate_cli.py \
  --profile <approved-staging-role-profile> --api-id <staging-api-id> \
  --region ap-northeast-1 --role-arn <staging-role-arn> queue
```

Queue output is private and may contain sensitive data. Do not paste or record it in chat, PRs or logs. Review in the private terminal. Reject spam or sensitive personal details, and never publish private contact submissions. For a safe comment, create a local private UTF-8 file with the explicitly reviewed plain text and use `approve <id> --text-file <path>`. No raw text is copied automatically. Use `reject <id>` for an inadmissible queue item. The public list exposes IDs separately from queue IDs. Use `reply <public-id> <locale> <questionId> --text-file <path>` once, or `unpublish <public-id> <locale> <questionId>` to remove the public row and reply. Follow `next` via `queue --after <cursor>` until it is null, even when a batch is empty after expiry filtering. Clean up local reviewed-text files. Text is not auto-translated; each locale only receives its own public comments.

## Local verification only

- Domain tests: `PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s backend/practice-comments -v`.
- Construct the staging ZIP without credentials: `python3 backend/practice-comments/package.py /tmp/practice-comments-local.zip` (choose a new path). This does not upload it.
- From `frontend/`, run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run check:html-lang`, and `npm run check:locale-seal`. Review the exported question and contact routes in ja/en/zh with public comments disabled.
- Runtime assumptions: [HTTP API IAM authorization](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-access-control-iam.html), [HTTP API Lambda payloads](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-develop-integrations-lambda.html), [DynamoDB TTL and expired items](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ttl-expired-items.html), and [DynamoDB transaction permissions](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis-iam.html).

These checks do not prove access in AWS. In particular, actual API Gateway SigV4 and role/MFA context, DynamoDB IAM evaluation, and AWS TTL behavior still need a separately approved isolated staging rehearsal. No live contact messages are needed.
