# Locale-aware HTML 404 origin contract (#413)

This is an offline model and set of fixtures, not a connected production origin,
CloudFront association, deployment workflow, or permission change. The existing
viewer Function and all Japanese, English, and Traditional Chinese HTML are
unchanged. Do not run the following rollout gates until separately approved.

## Request boundaries

1. The existing viewer Function runs first: apex redirects to www, and an
   existing #400 canonical slash redirect remains the first hop, including an
   otherwise missing slug in a recognized page family. Query-name order may
   differ in the service, but raw encoding and same-name value order must match.
   A 301 is never a localized 404. Assets, API, receipt behavior and unsupported
   methods retain their existing routing; the origin model bypasses them.
2. A future adapter must identify the intended public HTML behavior and
   provide the trusted canonical public path, not blindly strip ".html" from
   the rewritten origin URI. Those mappings are not reversible for all paths
   (a direct request for an HTML filename may share a rewritten key). Do not
   infer that a request is public from a pathname or a viewer-supplied header.
   Establish and validate the behavior/path boundary in isolation before
   connecting it. If a new Function handoff is necessary, review it separately.
3. The trusted origin authority yields public, deny, bypass, or unknown before
   any absence determination. For public GET/HEAD, only a complete manifest
   for the pinned active release defines which routes exist. Missing entries
   return the same release's existing localized HTML with status 404 (HEAD
   has no body), no redirect; an explicitly denied request stays 403.
   An unavailable authority, release, or source object returns 503/no-store,
   not a fabricated localized 404. In particular, a backing object error
   for a manifest hit or for the error document is not proof of absence.
4. The existing distribution-wide custom 403/404 mappings would replace or
   change status/content; this change does not alter them. Isolated integration
   must prove the localized response survives CloudFront and genuine deny stays
   403 while API, receipt, asset and other error handling remain unchanged.
   Stop if the current error mappings cannot be isolated without regressions.
   AWS notes that S3 GetObject for missing keys can itself return 403 without
   ListBucket. Do not broaden allow/list permissions to distinguish the cases.

## Whole-release selection and rollback

Stage immutable A and B bundles with canonical routes, their HTML objects,
the three error pages, and all dependencies; validate completeness against
the build and verify hashes before marking a bundle ready. Use a strongly
consistent authoritative pointer with a monotonic generation. An origin
request reads it once, pins that ID, and reads all required data from that
bundle. Edge-local stale manifests are not authoritative negative evidence.
Keep generated assets bound to the chosen release as versioned URLs or
immutable content hashes. Keep both bundles until rollback is no longer needed.

Switch with expected ID and generation; rollback with the new expected ID and
generation back to the retained A. Never re-upload or overwrite A. The
in-memory store in this PR demonstrates that a prior A receipt cannot write
again after A→B→A; it does not model distributed consensus or prove live
propagation. Before enabling, demonstrate read consistency, HTML/error cache
bypass (including applicable CloudFront TTL/custom-error settings), and that
existing redirect recaching is unchanged. If caching is later enabled, prove
the HTML and negative cache keys are release-bound; a generic URL-only cache
is insufficient. A request already pinned to A may legitimately finish on A;
after a confirmed cutover a newly pinned B request must not get an old A 404.

## Evidence and approval gates

Run locally without AWS:
```sh
node --test infra/cloudfront/url-rewrite.test.mjs \
  infra/cloudfront/localized-404-origin.test.mjs \
  infra/cloudfront/localized-404-viewer-fixtures.test.mjs
python3 infra/cloudfront/check-drift.test.py
```

The standalone JSON files in
[the #413 test-events directory](../../infra/cloudfront/test-events/issue-413/)
are DEVELOPMENT TestFunction candidate inputs with synthetic metadata;
`expected.json` is the oracle, not an input event. The local VM exercises the
actual unchanged viewer source. The fixture matrix is supplementary to the
existing #401 fixtures and compares the first-hop redirect or resulting URI,
not a CloudFront-origin response. Retain all #401 baseline fixtures and compare
duplicate/encoded values using its existing HEAD rules. Do not change the fixed
lifecycle procedures for this offline PR.

Before any live change, separately approve a non-production fixture environment:
A→B→A (including A-only and B-only routes with warm paths), a wrong-version
or missing manifest, a started-before-switch request, uncached and cached
negative probes, direct localized error assets, and an intentional deny. Check
that HTML links and assets still resolve from the selected release and that the
existing receipt and API behavior are unaffected. Report unknowns, not pass.
Only after authorized production work, probe from two networks: JA/EN/ZH
missing canonical GET (true 404, correct document language/recovery links and
no redirect), equivalent HEAD, three known pages, slash first hop with
repeated/encoded query, static asset and first-publication receipt. Test the
actual 403 with the isolated deny fixture, not private production paths.

No Function publication is expected based on this PR alone. If a reviewed
Function change is later necessary, use the [#401 lifecycle](cloudfront-function-release.md):
separate approval for preflight, DEVELOPMENT/TestFunction, LIVE, and rollback;
retain exact candidate and baseline hashes, ETags, single-publish guard and
readbacks. Distribution changes, the real pointer and rollout/rollback are
also separately authorized. Never treat a local pass as AWS acceptance.

References: [CloudFront custom errors](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/DownloadDistValuesErrorPages.html),
[edge restrictions](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/edge-function-restrictions-all.html),
[S3 GetObject](https://docs.aws.amazon.com/AmazonS3/latest/API/API_GetObject.html).
