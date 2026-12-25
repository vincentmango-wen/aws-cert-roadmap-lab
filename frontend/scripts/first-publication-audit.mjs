/** GitHub-only audit for #437. This entry point cannot apply receipts. */
import { spawnSync } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

export const REPO = "vincentmango-wen/aws-cert-roadmap-lab";
export const WORKFLOW = ".github/workflows/deploy-frontend.yml";
export const CHECKPOINT = Object.freeze({
  id: 50450753070,
  createdAt: "2026-12-19T05:47:42Z",
  recordedIds: Object.freeze(["issue-496-amplify", "saa-c03-079-108"]),
});
const HASH = /^[a-f0-9]{40}$/;
const STAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const MAX_ZIP = 256 * 1024 * 1024;
const MAX_CHAIN = 100;
const MAX_HISTORY = 30;
const numeric = value => Number.isSafeInteger(value) && value > 0;
const sha = value => typeof value === "string" && HASH.test(value);
const timestamp = value => typeof value === "string" && STAMP.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value.replace(/Z$/, ".000Z");

class EvidenceError extends Error {
  name = "EvidenceError";
}
function requireThat(condition, message) {
  if (!condition) throw new EvidenceError(message);
}
function completeRows(payload, key, limit = 100) {
  const rows = payload?.[key];
  requireThat(Array.isArray(rows) && rows.length === payload.total_count && rows.length <= limit,
    `Incomplete or excessive ${key} evidence`);
  requireThat(rows.every(row => numeric(row?.id)) && new Set(rows.map(row => row.id)).size === rows.length,
    `Duplicate or invalid ${key} evidence`);
  return rows;
}

function trustedRun(run, workflow, repository) {
  return numeric(run?.id) && run.workflow_id === workflow.id && run.path === WORKFLOW
    && run.event === "workflow_dispatch" && run.head_branch === "master" && run.run_attempt === 1
    && run.repository?.id === repository.id && run.repository.full_name === REPO
    && run.head_repository?.id === repository.id && run.head_repository.full_name === REPO
    && sha(run.head_sha) && timestamp(run.created_at) && run.status === "completed";
}

function exactJob(rows, name, run) {
  const matches = rows.filter(job => job.name === name);
  const job = matches[0];
  requireThat(matches.length === 1 && job.run_id === run.id && job.head_sha === run.head_sha
    && job.status === "completed" && timestamp(job.completed_at), `Unverified ${name} job for run ${run.id}`);
  return job;
}

async function provenMerge(api, master, base, tree) {
  let current = master;
  for (let i = 0; i < MAX_CHAIN; i++) {
    const commit = await api(`git/commits/${current}`);
    const parents = commit?.parents;
    requireThat(commit?.sha === current && sha(commit?.tree?.sha) && Array.isArray(parents)
      && parents.length <= 2 && parents.every(parent => sha(parent?.sha)), "Unverified master ancestry");
    if (parents[0]?.sha === base) {
      requireThat(parents.length === 2 && commit.tree.sha === tree,
        "Master successor does not match the intact two-parent release");
      return commit;
    }
    requireThat(current !== base && parents.length > 0, "Run base is not immediately followed by its release on master");
    current = parents[0].sha;
  }
  throw new EvidenceError("Master ancestry exceeds the audited window");
}

async function archiveEvidence(api, download, directory, run, master) {
  const rows = completeRows(await api(`actions/runs/${run.id}/artifacts?per_page=100`), "artifacts");
  const prefix = `weekly-frontend-${run.id}-`;
  const candidates = rows.filter(row => typeof row.name === "string" && row.name.startsWith(prefix));
  const metadata = candidates[0];
  requireThat(candidates.length === 1 && sha(metadata.name.slice(prefix.length))
    && metadata.expired === false && timestamp(metadata.expires_at) && Date.parse(metadata.expires_at) > Date.now()
    && metadata.workflow_run?.id === run.id && metadata.workflow_run.head_sha === run.head_sha
    && metadata.workflow_run.repository_id === run.repository.id && numeric(metadata.size_in_bytes)
    && metadata.size_in_bytes <= MAX_ZIP && /^sha256:[a-f0-9]{64}$/.test(metadata.digest ?? ""),
  `Missing, expired or unverified production artifact for run ${run.id}`);
  const tree = metadata.name.slice(prefix.length);
  const commit = await provenMerge(api, master, run.head_sha, tree);
  const head = commit.parents[1].sha;
  const claimPath = `tags/aws-weekly-release/manual-${head}`;
  const completionPath = `tags/aws-weekly-deployed/manual-${head}`;
  const claim = await api(`git/ref/${claimPath}`);
  const completion = await api(`git/ref/${completionPath}`);
  requireThat(claim?.ref === `refs/${claimPath}` && claim.object?.type === "commit" && claim.object.sha === head
    && completion?.ref === `refs/${completionPath}` && completion.object?.type === "commit"
    && completion.object.sha === commit.sha, `Missing or inconsistent protected tags for run ${run.id}`);
  const file = `release-${run.id}.zip`;
  await download(metadata.id, join(directory, file), metadata.size_in_bytes);
  return { recorded: { merge: commit.sha, tree, commit, claim, completion }, archive: { file, metadata } };
}

export function capacityWarnings(stderr) {
  return typeof stderr === "string" ? stderr.split("\n").flatMap(line => {
    const m = /^AWS437_CAPACITY_WARNING run=(\d+) (ZIP|TAR|TAR-metadata|TAR-metadata-total|HTML-(?:ja|en|zh)) bytes=(\d+) limit=(\d+)$/.exec(line.trim());
    if (!m) return [];
    const [runId, bytes, limit] = [m[1], m[3], m[4]].map(Number);
    return numeric(runId) && numeric(bytes) && numeric(limit) && bytes <= limit && bytes * 5 >= limit * 4
      ? [{ runId, label: m[2], bytes, limit }] : [];
  }) : [];
}

export const capacityWarningLine = ({ runId, label, bytes, limit }) =>
  `Capacity warning (80%+): run ${runId} ${label} ${bytes}/${limit} bytes`;

async function recordOnly(directory, batch) {
  const evidence = join(directory, "evidence.json");
  await writeFile(evidence, JSON.stringify(batch), { flag: "wx", mode: 0o600 });
  const recorder = fileURLToPath(new URL("./record-first-publication.mjs", import.meta.url));
  try {
    const child = spawnSync(process.execPath, [recorder, "--evidence", evidence], {
      encoding: "utf8", timeout: 180_000, env: { PATH: process.env.PATH }, stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 1024 * 1024,
    });
    if (child.error || child.status !== 0) throw new EvidenceError("Recorder failed");
    return { ...JSON.parse(child.stdout), capacityWarnings: capacityWarnings(child.stderr) };
  } catch {
    throw new EvidenceError("Original recorder rejected the sealed archive or receipt evidence");
  }
}

export async function audit({ api, download, runId, directory, recorder = batch => recordOnly(directory, batch),
                              checkpoint = CHECKPOINT }) {
  requireThat(numeric(runId), "Invalid workflow run ID");
  if (runId <= checkpoint.id) return { outcome: "before-activation", runId };
  const [workflow, repository, target] = await Promise.all([
    api(`actions/workflows/${basename(WORKFLOW)}`), api(""), api(`actions/runs/${runId}`),
  ]);
  requireThat(numeric(workflow?.id) && workflow.path === WORKFLOW
    && numeric(repository?.id) && repository.full_name === REPO && trustedRun(target, workflow, repository)
    && target.id === runId && target.created_at > checkpoint.createdAt, "Untrusted, rerun or unresolved source workflow run");

  const readJobs = async run => completeRows(await api(`actions/runs/${run.id}/attempts/1/jobs?per_page=100`), "jobs");
  const targetJobs = await readJobs(target);
  const deploy = exactJob(targetJobs, "deploy-frontend", target);
  const record = exactJob(targetJobs, "record", target);
  if (deploy.conclusion === "skipped" && record.conclusion === "skipped") return { outcome: "no-deployment", runId };
  requireThat(target.conclusion === "success" && deploy.conclusion === "success" && record.conclusion === "success"
    && record.completed_at >= deploy.completed_at, "Deployment or completion is unresolved; reconcile before continuing");

  const query = new URLSearchParams({
    branch: "master", event: "workflow_dispatch", per_page: "100",
    created: `${checkpoint.createdAt}..${target.created_at}`,
  });
  const history = async () => {
    const rows = completeRows(await api(`actions/workflows/${workflow.id}/runs?${query}`), "workflow_runs")
      .filter(row => row.id !== checkpoint.id);
    requireThat(rows.length > 0 && rows.length <= MAX_HISTORY && rows.every(row =>
      trustedRun(row, workflow, repository) && row.created_at > checkpoint.createdAt && row.created_at <= target.created_at),
    "Incomplete or untrusted release history since checkpoint");
    rows.sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id - b.id);
    requireThat(rows.at(-1).id === runId && rows.at(-1).head_sha === target.head_sha
      && rows.at(-1).created_at === target.created_at && rows.at(-1).conclusion === target.conclusion,
    "Target missing or inconsistent in release history");
    return rows;
  };
  const snapshot = await history();
  const masterRef = await api("git/ref/heads/master");
  requireThat(masterRef?.ref === "refs/heads/master" && masterRef.object?.type === "commit"
    && sha(masterRef.object.sha), "Master ref could not be verified");
  const releases = [];
  for (const run of snapshot) {
    const rows = run.id === runId ? targetJobs : await readJobs(run);
    const job = exactJob(rows, "deploy-frontend", run);
    const completion = exactJob(rows, "record", run);
    if (job.conclusion === "skipped" && completion.conclusion === "skipped") {
      releases.push({ run, job });
      continue;
    }
    requireThat(run.conclusion === "success" && job.conclusion === "success" && completion.conclusion === "success"
      && completion.completed_at >= job.completed_at, `Unresolved deployment in earlier run ${run.id}`);
    releases.push({ run, job, ...await archiveEvidence(api, download, directory, run, masterRef.object.sha) });
  }
  const key = rows => JSON.stringify(rows.map(row => [row.id, row.run_attempt, row.head_sha, row.created_at, row.conclusion]));
  requireThat(key(snapshot) === key(await history()), "Release history changed during verification");
  const result = await recorder({ version: 1, releases });
  requireThat(result?.dryRun === true && Array.isArray(result.receipts) && result.receipts.every(receipt =>
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(receipt.id) && /^\d{4}-\d{2}-\d{2}$/.test(receipt.date)), "Invalid dry-run result");
  const candidateDates = result.receipts.filter(row => !checkpoint.recordedIds.includes(row.id))
    .map(({ id, date }) => ({ id, date }));
  const warnings = result.capacityWarnings ?? [];
  return { outcome: "verified", runId, candidateDates,
    ...(warnings.length ? { capacityWarnings: warnings } : {}) };
}

function github(token) {
  requireThat(typeof token === "string" && token.length > 0, "GitHub read token missing");
  const query = suffix => fetch(`https://api.github.com/repos/${REPO}${suffix ? "/" + suffix : ""}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28" }, redirect: "manual", signal: AbortSignal.timeout(20_000),
  });
  return {
    async api(suffix) {
      const answer = await query(suffix);
      requireThat(answer.ok, `GitHub evidence unavailable (HTTP ${answer.status})`);
      return answer.json();
    },
    async download(id, filename, expectedBytes) {
      const location = await query(`actions/artifacts/${id}/zip`);
      requireThat(location.status === 302 && location.headers.has("location"), "GitHub did not return an artifact download");
      const url = new URL(location.headers.get("location"));
      requireThat(url.protocol === "https:" && url.hostname.endsWith(".blob.core.windows.net")
        && !url.username && !url.password && !url.port, "Unexpected artifact storage origin");
      // Do not pass the GitHub token to the signed storage origin or follow another redirect.
      const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(90_000) });
      requireThat(response.status === 200 && response.body, "Artifact download not confirmed");
      let length = 0;
      const limit = new Transform({ transform(chunk, _, done) {
        length += chunk.length;
        done(length > expectedBytes ? new EvidenceError("Artifact exceeds its reported size") : null, chunk);
      } });
      await pipeline(Readable.fromWeb(response.body), limit, createWriteStream(filename, { flags: "wx", mode: 0o600 }));
      requireThat(length === expectedBytes, "Artifact download size mismatch");
    },
  };
}

export function formatAuditSummary(result) {
  const lines = ["### First-publication audit (read only)", "", `Run: ${result.runId}; status: ${result.outcome}`];
  for (const row of result.candidateDates ?? []) lines.push(`- ${row.id}: ${row.date} (Asia/Taipei)`);
  for (const warning of result.capacityWarnings ?? []) lines.push(`- ${capacityWarningLine(warning)}`);
  return lines.join("\n");
}

async function main() {
  requireThat(process.argv.length === 3 && /^\d+$/.test(process.argv[2]), "Usage: first-publication-audit.mjs RUN_ID");
  const working = await mkdtemp(join(tmpdir(), "first-publication-audit-"));
  try {
    const result = await audit({ ...github(process.env.GH_TOKEN), directory: await realpath(working), runId: Number(process.argv[2]) });
    console.log(formatAuditSummary(result));
  } finally {
    await rm(working, { recursive: true, force: true });
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch(error => {
    console.error(error instanceof EvidenceError ? error.message : "Unable to verify GitHub release evidence");
    process.exitCode = 1;
  });
}
