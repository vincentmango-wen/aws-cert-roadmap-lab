# Blog comments staging (#451)

The replacement is article-only. Do not merge the superseded practice-comment change or attach its
contact-form links. Production remains disabled and this PR provisions nothing.

## Package and scope

Use the same reviewed checkout for the static preview, frontend-generated catalog and Lambda package:

```sh
(cd frontend && node scripts/export-blog-comments-catalog.mjs > /tmp/451-blog-catalog.json)
python3 backend/blog-comments/package.py /tmp/451-blog-staging.zip --catalog /tmp/451-blog-catalog.json
```

The ID-only catalog uses the same frontend publication check as the panel: stable registry ID, published
locale and entry, the actual localized MDX with explicit publication and matching ID/slug, nonempty body,
and no noindex. A missing translation or public-looking scaffold fallback cannot accept comments. Update
the backend catalog with a freshly checked preview revision when article eligibility changes; do not keep
serving a stale catalog across an eligibility change.

## Isolated operation only

- Run backend unit/contract tests without AWS. A later AWS staging exercise needs separate authorization.
  The independent CloudFormation template `infra/blog-comments/staging.template.json` does not provision
  resources with its default flag. Never point it at a production hostname, contact API, or existing
  tables. The stack needs a separately approved versioned S3 bundle, exact HTTPS preview origin, exact MFA
  operator principal and high-entropy rate salt from a secure operator control. No repo keys or salt.
- Only an isolated test preview can set `NEXT_PUBLIC_BLOG_COMMENTS_ENABLED=true` and
  `NEXT_PUBLIC_BLOG_COMMENTS_API_BASE_URL` to the exact staging API stage base. Keep both unset in production.
  With the feature disabled or no actual published translation, the panel renders nothing and calls no API.
- Public POST queues text after consent, rate and deduplication checks. The short-lived HMAC-based rate
  record is not a raw IP log. Pending raw text is never returned by the public path; the queue's one-way
  approval transaction deletes the original and publishes only explicitly reviewed text; rejection also
  removes the original. Expired raw entries cannot be listed or approved; DynamoDB TTL is asynchronous.
  A public reader has no private table permissions. Published replies are one level only.
- Vincent uses a short-lived MFA staging profile to call the existing-style signed operator command.
  The moderator role grants only the two moderation API routes, not DynamoDB. If the current sign-in
  method does not supply the approved staging trust's MFA context, stop rather than loosening that trust.

```sh
python3 backend/blog-comments/moderate_cli.py --profile <short-lived-staging-profile> --api-id <exact-id> --region ap-northeast-1 --role-arn <staging-role-arn> queue
```

Use the operator subcommands `approve <pending-id> --text-file <reviewed-text>`, `reject <pending-id>`,
`reply <public-id> <locale> <post-id> --text-file <reply>`, or `unpublish <public-id> <locale> <post-id>`.
Use a private local editor for moderated text. Never put raw pending text in chat, docs, or test fixtures.
Do not enable a public admin page or add a direct table editor for this feature.

Review two distinct published posts with three locales, a denied ID and a missing translation; verify the
empty state, pending invisibility, moderator publication, per-locale/per-post isolation, reply, rejection,
30-day logical expiry, unpublish, and readable content/comment retry on network failure. Verify keyboard and
narrow viewport. No production IAM, API Gateway, tables, flags, or workflows are part of this change.
