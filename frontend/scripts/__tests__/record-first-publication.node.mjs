import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { planFirstPublications, storeFirstPublications } from "../record-first-publication.mjs";

const tree = "a".repeat(40), merge = "b".repeat(40), base = "c".repeat(40);
const repo = "vincentmango-wen/aws-cert-roadmap-lab";
const release = (id, time, overrides = {}) => ({
  run: { id, path: ".github/workflows/deploy-frontend.yml", repository: { full_name: repo },
    event: "workflow_dispatch", head_branch: "master", head_sha: base, run_attempt: 1 },
  job: { id: id+100, name: "deploy-frontend", run_id: id, head_sha: base, status: "completed",
    conclusion: "success", completed_at: time },
  recorded: { merge, tree }, artifact: { tree, idsByLocale: { ja: ["same"], en: ["same"], zh: ["same"] } }, ...overrides,
});

test("uses the first successful deployment and the Taipei calendar across midnight", () => {
  const first = release(1, "2026-12-14T15:59:59Z");
  const failed = release(2, "2026-12-14T15:59:00Z");
  failed.job.conclusion = "failure";
  const retry = release(3, "2026-12-14T16:00:01Z");
  const result = planFirstPublications([retry, failed, first]);
  assert.deepEqual(result, [{ version: 1, id: "same", date: "2026-12-14", completedAt: "2026-12-14T15:59:59Z", runId: 1, jobId: 101, merge, tree }]);
  assert.equal(planFirstPublications([retry])[0].date, "2026-12-15");
});

test("fails closed on an unresolved earlier successful deployment, mismatched artifact or cross-run job", () => {
  const later = release(2, "2026-12-14T16:00:01Z");
  for (const early of [
    release(1, "2026-12-14T15:59:59Z", { recorded: null }),
    release(1, "2026-12-14T15:59:59Z", { artifact: { tree: base, idsByLocale: later.artifact.idsByLocale } }),
    release(1, "2026-12-14T15:59:59Z", { artifact: { tree, idsByLocale: { ja: ["same"], en: [], zh: ["same"] } } }),
    release(1, "2026-12-14T15:59:59Z", { job: { ...later.job } }),
    release(1, "2026-12-14T15:59:59Z", { artifact: { tree, idsByLocale: { ja: ["../bad"], en: ["../bad"], zh: ["../bad"] } } }),
  ]) assert.throws(() => planFirstPublications([later, early]));
});

test("never overwrites an existing entry and retries a write race using the same receipt", async () => {
  const first = planFirstPublications([release(1, "2026-12-14T15:59:59Z")]);
  const stored = new Map();
  let n = 0;
  const put = async ({ key, value, ifNoneMatch }) => {
    assert.equal(ifNoneMatch, "*");
    if (++n === 1) return 409;
    if (stored.has(key)) return 412;
    stored.set(key, value);
    return 200;
  };
  assert.deepEqual(await storeFirstPublications(first, put), { created: 1, existing: 0 });
  const later = planFirstPublications([release(2, "2026-12-14T16:00:01Z")]);
  assert.deepEqual(await storeFirstPublications(later, put), { created: 0, existing: 1 });
  assert.equal(stored.get("v1/same.json").date, "2026-12-14");
  await assert.rejects(storeFirstPublications(first, async () => 403), /403/);
});

test("rejects new schedules or unverified rerun attempts under the current manual-only policy", () => {
  const first = release(1, "2026-12-14T15:59:59Z");
  assert.throws(() => planFirstPublications([{ ...first, run: { ...first.run, event: "schedule" } }]));
  assert.throws(() => planFirstPublications([{ ...first, run: { ...first.run, run_attempt: 2 } }]));
});


test("trusted Python inspector rejects malformed or over-budget artifacts", () => {
  execFileSync("python3", ["-B", fileURLToPath(new URL(
    "./inspect-first-publication-artifact_test.py", import.meta.url))], {
    encoding: "utf8", timeout: 120_000, maxBuffer: 1024 * 1024, stdio: ["ignore", "pipe", "pipe"],
  });
});
