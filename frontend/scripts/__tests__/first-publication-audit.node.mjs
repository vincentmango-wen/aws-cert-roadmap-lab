import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { audit, formatAuditSummary, capacityWarnings, REPO, WORKFLOW, CHECKPOINT } from "../first-publication-audit.mjs";

const source = { id: 5, path: WORKFLOW };
const repository = { id: 6, full_name: REPO };
const base = "a".repeat(40);
const head = "b".repeat(40);
const tree = "c".repeat(40);
const merge = "d".repeat(40);
const config = "e".repeat(40);
const otherTree = "f".repeat(40);
const targetId = CHECKPOINT.id + 25;
const release = {
  id: targetId, workflow_id: source.id, repository, head_repository: repository, path: WORKFLOW,
  head_sha: base, head_branch: "master", event: "workflow_dispatch", run_attempt: 1,
  status: "completed", conclusion: "success", created_at: "2026-12-22T01:00:00Z",
};
const prior = { ...release, id: targetId - 1, created_at: "2026-12-21T01:00:00Z" };
const jobs = (runId, deploy = "success", record = "success") => ({
  total_count: 2,
  jobs: ["deploy-frontend", "record"].map((name, index) => ({
    name, id: runId * 2 + index, run_id: runId, head_sha: base, status: "completed",
    conclusion: index ? record : deploy, completed_at: "2026-12-22T16:00:03Z",
  })),
});
const artifact = { id: 2, name: `weekly-frontend-${targetId}-${tree}`, expired: false,
  size_in_bytes: 20, workflow_run: { id: targetId, head_sha: base, repository_id: repository.id },
  digest: "sha256:" + "1".repeat(64), expires_at: "2099-01-01T00:00:00Z" };

function fixtures({ run = release, previous = [prior], deploy = "success", record = "success",
                    earlier = "skipped", partial = false, wrongMergeParent = false, wrongRef = false,
                    archive = artifact, mutateHistory = false } = {}) {
  const calls = [];
  let swept = 0;
  const api = async (url) => {
    calls.push(url);
    if (url === `actions/workflows/${WORKFLOW.split("/").at(-1)}`) return source;
    if (url === "") return repository;
    if (url === `actions/runs/${targetId}`) return run;
    if (url.startsWith("actions/workflows/5/runs?")) {
      const rows = [...previous, run];
      if (mutateHistory && ++swept === 2) rows.shift();
      return { workflow_runs: rows, total_count: partial ? rows.length + 1 : rows.length };
    }
    if (url === `actions/runs/${prior.id}/attempts/1/jobs?per_page=100`) return jobs(prior.id, earlier, "skipped");
    if (url === `actions/runs/${targetId}/attempts/1/jobs?per_page=100`) return jobs(targetId, deploy, record);
    if (url === `actions/runs/${targetId}/artifacts?per_page=100`) return { total_count: 1, artifacts: [archive] };
    if (url === "git/ref/heads/master") return { ref: "refs/heads/master", object: { type: "commit", sha: config } };
    if (url === `git/commits/${otherTree}`) return { sha: otherTree, tree: { sha: tree }, parents: [] };
    if (url === `git/commits/${config}`) return { sha: config, tree: { sha: otherTree }, parents: [{ sha: merge }] };
    if (url === `git/commits/${merge}`) return { sha: merge, tree: { sha: tree },
      parents: [{ sha: wrongMergeParent ? otherTree : base }, { sha: head }] };
    if (url.startsWith("git/ref/tags/")) return { ref: `refs/${url.slice("git/ref/".length)}`,
      object: { type: "commit", sha: wrongRef ? otherTree : url.includes("deployed") ? merge : head } };
    throw new Error("unexpected API request: " + url);
  };
  const downloaded = [];
  const download = async (id) => { downloaded.push(id); };
  return { api, download, calls, downloaded };
}

async function runAudit(t, options, recorder) {
  const directory = mkdtempSync(path.join(os.tmpdir(), "audit-fixture-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const dependencies = fixtures(options);
  return { ...dependencies, result: await audit({ ...dependencies, runId: targetId, directory, recorder }) };
}

test("stages verified history, accepts exact first-parent merge, and only reports post-checkpoint first dates", async t => {
  const report = await runAudit(t, {}, batch => {
    assert.equal(batch.version, 1);
    assert.deepEqual(batch.releases.map(row => row.job.conclusion), ["skipped", "success"]);
    const exact = batch.releases[1];
    assert.equal(exact.recorded.merge, merge);
    assert.equal(exact.archive.metadata.digest, artifact.digest);
    return { dryRun: true, receipts: [
      { id: "issue-496-amplify", date: "2026-12-23" },
      { id: "saa-new", date: "2026-12-23" },
    ] };
  });
  assert.deepEqual(report.downloaded, [artifact.id]);
  assert.deepEqual(report.result, { outcome: "verified", runId: targetId, candidateDates: [{ id: "saa-new", date: "2026-12-23" }] });
});

test("a proved skipped deployment does not download or invoke the recorder", async t => {
  const r = await runAudit(t, { deploy: "skipped", record: "skipped" }, () => assert.fail("recorder called"));
  assert.equal(r.result.outcome, "no-deployment");
  assert.deepEqual(r.downloaded, []);
});

for (const [name, opts] of [
  ["rerun", { run: { ...release, run_attempt: 2 } }],
  ["preview or wrong branch", { run: { ...release, head_branch: "dev" } }],
  ["earlier deploy failed after starting", { earlier: "failure" }],
  ["earlier deploy succeeded without a completion", { earlier: "success" }],
  ["failed current record", { record: "failure" }],
  ["incomplete history", { partial: true }],
  ["history changed while assembling evidence", { mutateHistory: true }],
  ["wrong merge parent", { wrongMergeParent: true }],
  ["wrong completion tag", { wrongRef: true }],
  ["wrong artifact name", { archive: { ...artifact, name: "preview" } }],
  ["expired artifact", { archive: { ...artifact, expired: true } }],
]) {
  test(`rejects ${name} without passing partial evidence to recorder`, async t => {
    await assert.rejects(runAudit(t, opts, () => assert.fail("recorder called")),
      { name: "EvidenceError" });
  });
}

test("only B wakes across Taipei midnight: hold unrecorded A, then date once from A or a proven skip", async t => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "audit-midnight-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const fixture = path.join(dir, "fixture.zip");
  execFileSync("python3", ["-c", `
import io, sys, tarfile, zipfile
data = b'<article id="announcement:midnight-fixture" data-first-publication-id="midnight-fixture"></article>'
payload = io.BytesIO()
with tarfile.open(fileobj=payload, mode="w") as tar:
    for name in ("updates.html", "en/updates.html", "zh/updates.html"):
        entry = tarfile.TarInfo(name)
        page = data + b" " * (13 * 1024 * 1024) if name == "updates.html" else data
        entry.size = len(page)
        tar.addfile(entry, io.BytesIO(page))
with zipfile.ZipFile(sys.argv[1], "w") as archive:
    archive.writestr("frontend.tar", payload.getvalue())
`, fixture]);
  const bytes = readFileSync(fixture);
  const digest = "sha256:" + createHash("sha256").update(bytes).digest("hex");
  const mergeA = "1".repeat(40), treeA = "2".repeat(40), headA = "3".repeat(40);
  const runA = { ...prior, created_at: "2026-12-22T15:00:00Z" };
  const runB = { ...release, head_sha: mergeA, created_at: "2026-12-22T16:00:00Z" };
  let condition = "unrecorded";
  const downloads = [];
  const api = async key => {
    if (key === "") return repository;
    if (key === "actions/workflows/deploy-frontend.yml") return source;
    if (key === `actions/runs/${runB.id}`) return condition === "skipped" ? { ...runB, head_sha: base } : runB;
    const b = condition === "skipped" ? { ...runB, head_sha: base } : runB;
    if (key.startsWith("actions/workflows/5/runs?")) return { total_count: 2, workflow_runs: [runA, b] };
    for (const current of [runA, b]) {
      const isA = current.id === runA.id;
      if (key === `actions/runs/${current.id}/attempts/1/jobs?per_page=100`) {
        const state = isA && condition === "skipped" ? "skipped" : "success";
        const pair = jobs(current.id, state, isA && condition !== "reconciled" ? "skipped" : "success");
        pair.jobs = pair.jobs.map(job => ({ ...job, head_sha: current.head_sha, completed_at:
          isA ? "2026-12-22T15:59:03Z" : "2026-12-22T16:01:03Z" }));
        return pair;
      }
      if (key === `actions/runs/${current.id}/artifacts?per_page=100`) {
        return { total_count: 1, artifacts: [{ ...artifact, id: current.id + 7, size_in_bytes: bytes.length, digest,
          name: `weekly-frontend-${current.id}-${isA ? treeA : tree}`,
          workflow_run: { ...artifact.workflow_run, id: current.id, head_sha: current.head_sha } }] };
      }
    }
    if (key === "git/ref/heads/master") return { ref: "refs/heads/master", object: { type: "commit", sha: merge } };
    if (key === `git/commits/${merge}`) return { sha: merge, tree: { sha: tree }, parents: [{ sha: b.head_sha }, { sha: head }] };
    if (key === `git/commits/${mergeA}`) return { sha: mergeA, tree: { sha: treeA }, parents: [{ sha: base }, { sha: headA }] };
    if (key.startsWith("git/ref/tags/")) {
      const refName = key.split("git/ref/")[1];
      const exact = refName.endsWith(headA);
      return { ref: `refs/${refName}`, object: { type: "commit",
        sha: refName.includes("deployed") ? exact ? mergeA : merge : exact ? headA : head } };
    }
    assert.fail(`Unexpected fixture request: ${key}`);
  };
  const download = async (id, dest) => { downloads.push(id); copyFileSync(fixture, dest); };
  const run = name => {
    const directory = mkdtempSync(path.join(dir, name));
    return audit({ api, download, runId: runB.id, directory });
  };
  await assert.rejects(run("held-"), /Unresolved deployment in earlier run/);
  assert.deepEqual(downloads, []);
  condition = "reconciled";
  const verified = await run("good-");
  assert.deepEqual(verified.candidateDates, [{ id: "midnight-fixture", date: "2026-12-22" }]);
  const expectedWarnings = [runA.id, runB.id].map(runId => ({
    runId, label: "HTML-ja",
    bytes: 13 * 1024 * 1024 + Buffer.byteLength('<article id="announcement:midnight-fixture" data-first-publication-id="midnight-fixture"></article>'),
    limit: 16 * 1024 * 1024,
  }));
  assert.deepEqual(verified.capacityWarnings, expectedWarnings);
  for (const warning of expectedWarnings) {
    assert.ok(formatAuditSummary(verified).includes(`Capacity warning (80%+): run ${warning.runId} HTML-ja ${warning.bytes}/${warning.limit} bytes`));
  }
  assert.deepEqual(downloads, [runA.id + 7, runB.id + 7]);
  condition = "skipped";
  assert.deepEqual((await run("skip-")).candidateDates, [{ id: "midnight-fixture", date: "2026-12-23" }]);
});


test("capacity diagnostics cannot inject text or fabricate a below-threshold warning", () => {
  assert.deepEqual(capacityWarnings([
    "AWS437_CAPACITY_WARNING run=10 TAR bytes=79 limit=100",
    "AWS437_CAPACITY_WARNING run=10 TAR bytes=80 limit=100",
    "AWS437_CAPACITY_WARNING run=10 TAR bytes=101 limit=100",
    "AWS437_CAPACITY_WARNING run=10 ::warning:: bytes=80 limit=100",
  ].join("\n")), [{ runId: 10, label: "TAR", bytes: 80, limit: 100 }]);
});
