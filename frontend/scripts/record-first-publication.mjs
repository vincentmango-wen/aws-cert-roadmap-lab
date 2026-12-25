import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = "vincentmango-wen/aws-cert-roadmap-lab";
const workflow = ".github/workflows/deploy-frontend.yml";
const sha = /^[a-f0-9]{40}$/;
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const validId = (id) => typeof id === "string" && id.length <= 120 && idPattern.test(id);
const integer = (id) => Number.isSafeInteger(id) && id > 0;
const utc = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;
const taipei = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit" });

function validCompletion(value) {
  if (typeof value !== "string" || !utc.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(+date) && date.toISOString() === value.replace(/(\d{2}:\d{2}:\d{2})Z$/, "$1.000Z");
}

function matchingDeployJob(run, job) {
  return run?.repository?.full_name === repo && run.path === workflow
    && run.event === "workflow_dispatch" && run.head_branch === "master" && run.run_attempt === 1
    && integer(run.id) && sha.test(run.head_sha) && job?.name === "deploy-frontend"
    && integer(job.id) && job.run_id === run.id && job.head_sha === run.head_sha && job.status === "completed";
}

function eligible({ run, job }) {
  if (!matchingDeployJob(run, job) || !job.conclusion) throw new Error("Unverified or unresolved deployment evidence");
  if (["failure", "cancelled", "skipped", "timed_out"].includes(job.conclusion)) return false;
  if (job.conclusion !== "success" || !validCompletion(job.completed_at)) throw new Error("Unverified deployment conclusion or timestamp");
  return true;
}

function verifiedIds(recorded, artifact) {
  if (!sha.test(recorded?.merge) || !sha.test(recorded?.tree) || artifact?.tree !== recorded.tree) throw new Error("Release commit and artifact do not match");
  const ids = artifact.idsByLocale?.ja;
  if (!Array.isArray(ids) || ids.some(id => !validId(id)) || new Set(ids).size !== ids.length) throw new Error("Invalid publication IDs");
  const sorted = [...ids].sort();
  for (const locale of ["en", "zh"]) {
    const local = artifact.idsByLocale[locale];
    if (!Array.isArray(local) || local.length !== sorted.length || [...local].sort().some((id, index) => id !== sorted[index])) {
      throw new Error("Exported publication IDs differ across locales");
    }
  }
  return sorted;
}

/** Receives complete, reconciled manual-deploy evidence from the trusted release manager, not PR data. */
export function planFirstPublications(releases) {
  const seen = new Set();
  const successful = releases.filter(release => {
    const ok = eligible(release);
    if (seen.has(release.run.id)) throw new Error("Duplicate workflow run");
    seen.add(release.run.id);
    return ok;
  }).sort((a, b) => Date.parse(a.job.completed_at) - Date.parse(b.job.completed_at) || a.run.id - b.run.id);

  const first = new Map();
  for (const { run, job, recorded, artifact } of successful) {
    for (const id of verifiedIds(recorded, artifact)) {
      if (!first.has(id)) {
        const parts = Object.fromEntries(taipei.formatToParts(new Date(job.completed_at)).map(x => [x.type, x.value]));
        first.set(id, { version: 1, id, date: [parts.year, parts.month, parts.day].join("-"),
          completedAt: job.completed_at, runId: run.id, jobId: job.id, merge: recorded.merge, tree: recorded.tree });
      }
    }
  }
  return [...first.values()];
}

export async function storeFirstPublications(receipts, put) {
  const result = { created: 0, existing: 0 };
  for (const value of receipts) {
    if (!validId(value.id)) throw new Error("Invalid receipt path");
    const request = { key: `v1/${value.id}.json`, value, ifNoneMatch: "*" };
    let status = await put(request);
    if (status === 409) status = await put(request);
    if (status === 412) result.existing++;
    else if (status === 200) result.created++;
    else throw new Error(`First-publication S3 write not confirmed (status ${status}); reconcile and retry the original evidence`);
  }
  return result;
}

function awsPut({ bucket, region, owner }) {
  if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket ?? "") || !/^[a-z]{2}(?:-[a-z]+)+-\d+$/.test(region ?? "")
    || !/^\d{12}$/.test(owner ?? "")) throw new Error("Dedicated receipt bucket, region and expected owner are required");
  return ({ key, value, ifNoneMatch }) => {
    const tmp = mkdtempSync(path.join(tmpdir(), "first-publication-"));
    try {
      const file = path.join(tmp, "receipt.json");
      writeFileSync(file, JSON.stringify(value) + "\n", { mode: 0o600 });
      const result = spawnSync("aws", ["s3api", "put-object", "--bucket", bucket, "--region", region, "--expected-bucket-owner", owner,
        "--key", key, "--if-none-match", ifNoneMatch, "--body", file, "--content-type", "application/json",
        "--cache-control", "public, max-age=86400, immutable", "--no-cli-pager"], { encoding: "utf8", timeout: 35_000, shell: false });
      if (result.status === 0) return 200;
      if (/\(PreconditionFailed\)/.test(result.stderr ?? "")) return 412;
      if (/\(ConditionalRequestConflict\)/.test(result.stderr ?? "")) return 409;
      throw new Error("S3 conditional put failed or is unconfirmed");
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  };
}

function readArchive(row, directory) {
  const proof = row.recorded;
  const head = proof?.commit?.parents?.[1]?.sha;
  if (!sha.test(head) || proof.commit.parents.length !== 2
    || proof.commit.parents[0].sha !== row.run.head_sha || proof.commit.sha !== proof.merge
    || proof.commit.tree?.sha !== proof.tree
    || proof.claim?.ref !== `refs/tags/aws-weekly-release/manual-${head}`
    || proof.claim.object?.type !== "commit" || proof.claim.object.sha !== head
    || proof.completion?.ref !== `refs/tags/aws-weekly-deployed/manual-${head}`
    || proof.completion.object?.type !== "commit" || proof.completion.object.sha !== proof.merge) {
    throw new Error("Missing or inconsistent protected release claim and completion");
  }
  const name = row.archive?.file;
  const metadata = row.archive?.metadata;
  const expectedName = `weekly-frontend-${row.run.id}-${row.recorded?.tree}`;
  if (typeof name !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,120}\.zip$/.test(name)
    || metadata?.name !== expectedName || metadata.workflow_run?.id !== row.run.id
    || metadata.expired !== false || !/^sha256:[a-f0-9]{64}$/.test(metadata.digest ?? "")) throw new Error("GitHub artifact provenance is incomplete");
  const archive = path.join(directory, name);
  if (realpathSync(archive) !== archive) throw new Error("Expected a regular staged artifact");
  const inspect = fileURLToPath(new URL("./inspect-first-publication-artifact.py", import.meta.url));
  const inspected = spawnSync("python3", [inspect, archive, metadata.digest], {
    encoding: "utf8", timeout: 120_000, maxBuffer: 1024 * 1024, shell: false,
  });
  if (inspected.error || inspected.status !== 0) throw new Error("Sealed artifact inspection failed");
  for (const line of inspected.stderr.split("\n")) {
    const warning = /^AWS437_CAPACITY_WARNING (ZIP|TAR|TAR-metadata|TAR-metadata-total|HTML-(?:ja|en|zh)) bytes=(\d+) limit=(\d+)$/.exec(line.trim());
    if (warning) console.error(`AWS437_CAPACITY_WARNING run=${row.run.id} ${warning[1]} bytes=${warning[2]} limit=${warning[3]}`);
  }
  const idsByLocale = JSON.parse(inspected.stdout);
  return { tree: row.recorded.tree, idsByLocale };
}

async function main(args) {
  if (args[0] !== "--evidence" || !args[1] || args.length > 3 || (args[2] && args[2] !== "--apply")) {
    throw new Error("Usage: node scripts/record-first-publication.mjs --evidence evidence.json [--apply]");
  }
  const evidence = realpathSync(args[1]);
  const input = JSON.parse(readFileSync(evidence, "utf8"));
  if (input.version !== 1 || !Array.isArray(input.releases) || input.releases.length === 0) throw new Error("A reconciled evidence batch is required");
  const releases = input.releases.map(row => eligible(row)
    ? { ...row, artifact: readArchive(row, path.dirname(evidence)) }
    : row);
  // Compute and verify the entire batch before making even the first write.
  const receipts = planFirstPublications(releases);
  if (args[2] !== "--apply") return console.log(JSON.stringify({ dryRun: true, receipts }, null, 2));
  const result = await storeFirstPublications(receipts, awsPut({
    bucket: process.env.FIRST_PUBLICATION_BUCKET, region: process.env.FIRST_PUBLICATION_REGION,
    owner: process.env.FIRST_PUBLICATION_BUCKET_OWNER,
  }));
  console.log(JSON.stringify(result));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
