# Issue 386 Publication Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans and preserve the previous #386 review ledger.

**Goal:** Prepare the approved WAF correction announcement and SQS Standard versus FIFO article for the weekly release.

**Architecture:** Use the existing announcement, comparison metadata, and Updates projection. Record the exact master-to-candidate WAF changes with the unchanged publication CLI.

**Tech Stack:** Next.js, TypeScript, JSON, Vitest, GitHub Actions.

**Spec:** Issue #386 and the December 4 owner decision confirming both display dates use the follow-up PR open date in Asia/Taipei, distinct from correction history and verified deployment time.

Predecessor: PR #388 accepted integration only. Its 3/3 ledger and explicit exceptions 4 through 7 remain unchanged. This owner-approved change supplies the release metadata that #388 intentionally excluded; it is not a reopening of the old Preview or content correction work.

## Checklist

- [x] Pin dev and master; record failing tests for unpublished WAF and SQS before changing data.
- [x] Publish the existing WAF announcement and three SQS metadata records using the Taipei follow-up PR date; preserve original correction notes and content. No duplicate SQS announcement.
- [x] Capture the six exact term/question fingerprints from the strict CLI; append one announcement decision. Never alter prior decisions or use a fabricated validation date.
- [ ] Exercise visibility in three locales, SQS static routes, historical Preview fixtures, lint, tests, build and available artifact checks. Review exact diff and commit.
- [ ] Open one ready-for-review PR to dev. No merge, production workflow dispatch, AWS changes, or deployment. Rerun the unchanged strict check on the final weekly candidate after integration.
