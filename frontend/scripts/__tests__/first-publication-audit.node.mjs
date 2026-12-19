import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { audit, REPO, WORKFLOW, CHECKPOINT } from "../first-publication-audit.mjs";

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
