/** Disabled-by-default post-success controller. All mutations are behind the CLI gate. */
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdtemp, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { promisify } from 'node:util';
import { audit, capacityWarnings, capacityWarningLine, CHECKPOINT, REPO, WORKFLOW } from './first-publication-audit.mjs';

const SHA = /^[a-f0-9]{40}$/;
const DIGEST = /^[a-f0-9]{64}$/;
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_OBJECT = 256 * 1024 * 1024;
const MAX_JSON = 4 * 1024 * 1024;
const MAX_RECEIPTS = 1000;
const STATE_KEY = 'controller/v1/checkpoint.json';
const evidenceKey = key => `evidence/v1/${key}`;
const numeric = n => Number.isSafeInteger(n) && n > 0;
const validTime = s => typeof s === 'string' && TIME.test(s)
  && Number.isFinite(Date.parse(s)) && new Date(s).toISOString() === s.replace(/Z$/, '.000Z');
const validId = s => typeof s === 'string' && s.length > 0 && s.length <= 120 && ID.test(s);
const canonical = value => {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(k =>
    `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
  return JSON.stringify(value);
};
const equal = (a, b) => canonical(a) === canonical(b);
class Stop extends Error {}
function requireThat(ok, reason) { if (!ok) throw new Stop(reason); }
const runNumber = value => /^\d{1,16}$/.test(String(value)) && numeric(Number(value));
const releasePointer = (id, createdAt) => ({ id, createdAt });
const sorted = xs => [...xs].sort();
const exactKeys = (v, keys) => v && !Array.isArray(v) && equal(sorted(Object.keys(v)), sorted(keys));
export const CP_SEED = Object.freeze({
  version: 1,
  last: Object.freeze(releasePointer(CHECKPOINT.id, CHECKPOINT.createdAt)),
  known: CHECKPOINT.recordedIds,
  pending: null,
});

export function permittedInvocation({ flag, repository, ref, sha, event, ownAttempt, payload }) {
  requireThat(flag === 'true' && repository === REPO && ref === 'refs/heads/master'
    && typeof sha === 'string' && SHA.test(sha) && ownAttempt === '1', 'Receipt writer is disabled or outside the trusted runner');
  let id;
  if (event === 'workflow_run') {
    const run = payload?.workflow_run;
    requireThat(payload?.action === 'completed' && run?.path === WORKFLOW && run.event === 'workflow_dispatch'
      && run.run_attempt === 1 && run.head_branch === 'master', 'Untrusted completion event');
    id = run.id;
  } else if (event === 'workflow_dispatch') {
    id = payload?.inputs?.source_run_id;
  } else {
    throw new Stop('Unsupported receipt writer trigger');
  }
  requireThat(runNumber(id) && Number(id) > CHECKPOINT.id, 'Invalid or pre-activation source run');
  return Number(id);
}

function validPointer(value) {
  return exactKeys(value, ['id', 'createdAt']) && numeric(value.id) && value.id >= CHECKPOINT.id && validTime(value.createdAt)
    && value.createdAt >= CHECKPOINT.createdAt;
}

function checkState(state) {
  requireThat(exactKeys(state, ['version','last','known','pending']) && state.version === 1
    && validPointer(state.last) && Array.isArray(state.known) && state.known.length <= MAX_RECEIPTS
    && state.known.every(validId) && new Set(state.known).size === state.known.length
    && CHECKPOINT.recordedIds.every(id => state.known.includes(id)), 'Invalid private checkpoint state');
  if (state.last.id === CHECKPOINT.id) {
    requireThat(equal(state.last, CP_SEED.last) && equal(sorted(state.known), sorted(CP_SEED.known)), 'Activation seed does not match');
  }
  const pending = state.pending;
  requireThat(pending === null || (exactKeys(pending, ['runId','createdAt','manifest'])
    && numeric(pending.runId) && pending.runId > state.last.id && validTime(pending.createdAt)
    && pending.createdAt > state.last.createdAt && typeof pending.manifest === 'string' && DIGEST.test(pending.manifest)),
  'Invalid pending checkpoint state');
}

function validReceipt(row) {
  if (!exactKeys(row, ['version','id','date','completedAt','runId','jobId','merge','tree']) || row.version !== 1
    || !validId(row.id) || !DATE.test(row.date) || !validTime(row.completedAt)
    || !numeric(row.runId) || row.runId <= CHECKPOINT.id || !numeric(row.jobId)
    || !SHA.test(row.merge) || !SHA.test(row.tree)) return false;
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(row.completedAt)).map(p => [p.type, p.value]));
  return row.date === `${parts.year}-${parts.month}-${parts.day}`;
}

function checkPlan(plan, base, target) {
  requireThat(exactKeys(plan, ['version','base','target','evidence','receipts']) && plan.version === 1
    && equal(plan.base, base) && equal(plan.target, target)
    && plan.evidence?.version === 1 && Array.isArray(plan.evidence.releases) && plan.evidence.releases.length > 0
    && Array.isArray(plan.receipts) && plan.receipts.length <= MAX_RECEIPTS
    && plan.receipts.every(validReceipt) && new Set(plan.receipts.map(row => row.id)).size === plan.receipts.length,
  'Invalid private evidence manifest');
  const runs = plan.evidence.releases.map(row => row.run);
  requireThat(new Set(runs.map(r => r?.id)).size === runs.length && runs.every(r => numeric(r?.id)
    && r.id > base.id && validTime(r.created_at) && r.created_at > base.createdAt && r.created_at <= target.createdAt)
    && runs.at(-1)?.id === target.id && runs.at(-1)?.created_at === target.createdAt
    && plan.receipts.every(row => runs.some(r => r.id === row.runId)), 'Evidence does not join the pending checkpoint');
}

export async function applyBatch({ trigger, state, collect, verify, verifyBeforeWrite = async () => {}, put, getReceipt }) {
  requireThat(validPointer(trigger), 'Invalid verified trigger');
  const { value: checkpoint, tag: sourceTag } = await state.readCheckpoint();
  requireThat(typeof sourceTag === 'string' && sourceTag.length > 0, 'Missing checkpoint version');
  checkState(checkpoint);
  if (trigger.id <= checkpoint.last.id) return { outcome: 'already-verified', created: 0, existing: 0 };
  requireThat(trigger.createdAt > checkpoint.last.createdAt, 'Out-of-order run timestamp');
  let plan, tag = sourceTag;
  const pending = checkpoint.pending;
  if (pending) {
    requireThat(trigger.id >= pending.runId && trigger.createdAt >= pending.createdAt, 'Earlier trigger cannot replace pending evidence');
    const target = releasePointer(pending.runId, pending.createdAt);
    plan = await state.load(pending.manifest);
    checkPlan(plan, checkpoint.last, target);
    await verify(plan);
  } else {
    const collected = await collect(checkpoint, trigger);
    if (collected === null) return { outcome: 'no-deployment', created: 0, existing: 0 };
    plan = { version: 1, base: checkpoint.last, target: trigger, evidence: collected.evidence, receipts: collected.receipts };
    checkPlan(plan, checkpoint.last, trigger);
    await verify(plan);
    const manifest = await state.persist(plan);
    requireThat(typeof manifest === 'string' && DIGEST.test(manifest), 'Unverified private evidence write');
    tag = await state.compareSet(sourceTag, { ...checkpoint, pending: { runId: trigger.id, createdAt: trigger.createdAt, manifest } });
    requireThat(typeof tag === 'string' && tag.length > 0 && tag !== sourceTag, 'Unconfirmed pending checkpoint version');
  }
  const known = new Set(checkpoint.known);
  const pendingReceipts = plan.receipts.filter(row => !known.has(row.id));
  requireThat(known.size + pendingReceipts.length <= MAX_RECEIPTS, 'Receipt checkpoint limit exceeded');
  await verifyBeforeWrite(plan);
  let created = 0, existing = 0;
  for (const value of pendingReceipts) {
    const request = { key: `v1/${value.id}.json`, value, ifNoneMatch: '*' };
    let code = await put(request);
    if (code === 409) code = await put(request);
    requireThat(code === 200 || code === 412, 'S3 conditional put not confirmed; preserve pending evidence');
    const observed = await getReceipt(value.id);
    requireThat(equal(observed, value), 'Public receipt differs from frozen evidence; preserve pending evidence');
    if (code === 200) created++; else existing++;
    known.add(value.id);
  }
  const next = { version: 1, last: plan.target, known: sorted(known), pending: null };
  checkState(next);
  const completed = await state.compareSet(tag, next);
  requireThat(typeof completed === 'string' && completed.length > 0 && completed !== tag, 'Final checkpoint not confirmed');
  return { outcome: plan.target.id === trigger.id ? 'applied' : 'reconciled-earlier', created, existing };
}

const awsExec = promisify(execFile);
export function sourceReadOnly(token, fetcher = fetch) {
  requireThat(secret(token), 'GitHub read token missing');
  const query = suffix => fetcher(`https://api.github.com/repos/${REPO}${suffix ? '/' + suffix : ''}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28' },
    redirect: 'manual', signal: AbortSignal.timeout(20_000),
  });
  return {
    async api(suffix) {
      const response = await query(suffix);
      requireThat(response.ok, `GitHub evidence unavailable (HTTP ${response.status})`);
      return response.json();
    },
    async download(id, filename, size) {
      requireThat(numeric(id) && numeric(size) && size <= MAX_OBJECT, 'Invalid archive download limit');
      const answer = await query(`actions/artifacts/${id}/zip`);
      requireThat(answer.status === 302 && answer.headers.has('location'), 'GitHub did not return a sealed artifact URL');
      const url = new URL(answer.headers.get('location'));
      requireThat(url.protocol === 'https:' && url.hostname.endsWith('.blob.core.windows.net')
        && !url.username && !url.password && !url.port, 'Unexpected artifact storage origin');
      // Do not forward the GitHub token to the signed storage origin or follow a second redirect.
      const response = await fetcher(url, { redirect: 'error', signal: AbortSignal.timeout(90_000) });
      requireThat(response.status === 200 && response.body, 'Artifact download not confirmed');
      let length = 0;
      const limit = new Transform({ transform(chunk, _, done) {
        length += chunk.length;
        done(length > size ? new Stop('Artifact exceeds verified size') : null, chunk);
      } });
      await pipeline(Readable.fromWeb(response.body), limit, createWriteStream(filename, { flags:'wx', mode:0o600 }));
      requireThat(length === size, 'Artifact download size mismatch');
    },
  };
}

async function recorderDryRun(directory, evidence) {
  const file = join(directory, 'evidence.json');
  await createJson(file, evidence);
  const script = fileURLToPath(new URL('./record-first-publication.mjs', import.meta.url));
  try {
    // The existing recorder is the independent ZIP parser/date authority. Never pass --apply or credentials.
    const stdout = await awsExec(process.execPath, [script, '--evidence', file], {
      encoding:'utf8', timeout:180_000, maxBuffer:1024*1024, env:{ PATH:process.env.PATH },
    });
    const result = JSON.parse(stdout.stdout);
    requireThat(result?.dryRun === true && Array.isArray(result.receipts), 'Invalid original dry-run result');
    return { ...result, capacityWarnings: capacityWarnings(stdout.stderr) };
  } catch {
    throw new Stop('Original dry-run recorder rejected the sealed evidence');
  }
}

async function stillOnMaster(api, master, row) {
  let current = master;
  for (let index = 0; index < 100; index++) {
    const commit = await api(`git/commits/${current}`);
    requireThat(commit?.sha === current && SHA.test(commit?.tree?.sha) && Array.isArray(commit.parents)
      && commit.parents.length >= 1 && commit.parents.length <= 2 && commit.parents.every(p => SHA.test(p?.sha)),
    'Current protected master ancestry cannot be verified');
    if (commit.parents[0].sha === row.run.head_sha) {
      requireThat(commit.sha === row.recorded.merge && commit.tree.sha === row.recorded.tree
        && commit.parents.length === 2 && equal(commit.parents.map(p => p.sha), row.recorded.commit.parents.map(p => p.sha)),
      'Protected master first-parent proof changed');
      return;
    }
    requireThat(current !== row.run.head_sha, 'Published merge is not the immediate master successor');
    current = commit.parents[0].sha;
  }
  throw new Stop('Protected master ancestry exceeds the verified window');
}

function secret(value) { return typeof value === 'string' && value.length > 0; }
function location(env, purpose) {
  const bucket = env[`AWS437_${purpose}_BUCKET`];
  const owner = env[`AWS437_${purpose}_OWNER`];
  const region = env[`AWS437_${purpose}_REGION`];
  requireThat(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket ?? '') && /^\d{12}$/.test(owner ?? '')
    && /^[a-z]{2}(?:-[a-z]+)+-\d+$/.test(region ?? ''), 'Dedicated S3 location is not configured');
  return { bucket, owner, region };
}
function credentialEnv(env, purpose) {
  const key = env[`AWS437_${purpose}_ACCESS_KEY`], secretKey = env[`AWS437_${purpose}_SECRET_KEY`];
  const token = env[`AWS437_${purpose}_SESSION_TOKEN`];
  requireThat([key, secretKey, token].every(secret), 'Dedicated temporary S3 session is not configured');
  return { PATH: env.PATH, LANG: 'C.UTF-8', AWS_ACCESS_KEY_ID: key, AWS_SECRET_ACCESS_KEY: secretKey,
    AWS_SESSION_TOKEN: token, AWS_MAX_ATTEMPTS: '1', AWS_RETRY_MODE: 'standard', AWS_EC2_METADATA_DISABLED: 'true',
    AWS_CONFIG_FILE: '/dev/null', AWS_SHARED_CREDENTIALS_FILE: '/dev/null', AWS_PAGER: '', AWS_CLI_AUTO_PROMPT: 'off' };
}
function awsStore(env, purpose) {
  const { bucket, region, owner } = location(env, purpose), session = credentialEnv(env, purpose);
  return async (operation, key, args = []) => {
    try {
      const { stdout } = await awsExec('aws', ['s3api', operation, '--bucket', bucket, '--key', key, '--region', region,
        '--expected-bucket-owner', owner, '--no-cli-pager', '--output', 'json', ...args],
      { env: session, timeout: 110_000, maxBuffer: 256 * 1024, encoding: 'utf8' });
      return { status: 200, details: JSON.parse(stdout) };
    } catch (error) {
      if (/\(PreconditionFailed\)/.test(error.stderr ?? '')) return { status: 412 };
      if (/\(ConditionalRequestConflict\)/.test(error.stderr ?? '')) return { status: 409 };
      throw new Stop('Dedicated S3 operation failed or is unconfirmed');
    }
  };
}
function etag(result) {
  const tag = result?.details?.ETag;
  requireThat(result?.status === 200 && typeof tag === 'string' && /^"[a-f0-9-]{1,250}"$/i.test(tag), 'Unverified S3 state ETag');
  return tag;
}
async function hashFile(file, max = MAX_OBJECT) {
  const info = await stat(file);
  requireThat(info.isFile() && info.size > 0 && info.size <= max, 'Private evidence exceeds file bounds');
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}
async function readJson(file, maximum = MAX_JSON) {
  await hashFile(file, maximum);
  return JSON.parse(await readFile(file, 'utf8'));
}
const jsonBytes = value => `${canonical(value)}\n`;
async function createJson(file, value) {
  const data = jsonBytes(value);
  requireThat(Buffer.byteLength(data) <= MAX_JSON, 'Private JSON exceeds byte bounds');
  await writeFile(file, data, { flag: 'wx', mode: 0o600 });
}

function archives(plan) {
  const seen = new Set();
  return plan.evidence.releases.flatMap(row => {
    if (row.job?.conclusion === 'skipped') {
      requireThat(!row.archive, 'Unexpected archive for skipped release');
      return [];
    }
    const file = row.archive?.file, metadata = row.archive?.metadata;
    requireThat(row.job?.conclusion === 'success' && file === `release-${row.run.id}.zip`
      && !seen.has(file) && numeric(metadata?.size_in_bytes) && metadata.size_in_bytes <= MAX_OBJECT
      && /^sha256:[a-f0-9]{64}$/.test(metadata.digest ?? ''), 'Unverified staged archive');
    seen.add(file);
    return [{ file, size: metadata.size_in_bytes, sha256: metadata.digest.slice(7) }];
  });
}
async function checkedArtifact(file, data) {
  requireThat((await stat(file)).size === data.size && await hashFile(file) === data.sha256,
    'Private archive bytes do not match original sealed GitHub artifact');
}
async function newDir(parent, prefix) { return realpath(await mkdtemp(join(parent, prefix))); }

export function privateState({ command, directory, archivesDirectory }) {
  async function writeFileOnce(key, file, maximum, contentType) {
    const result = await command('put-object', key, ['--body', file, '--content-type', contentType, '--if-none-match', '*']);
    if (result.status === 200) return;
    requireThat(result.status === 412, 'Immutable evidence write is not confirmed');
    const original = await newDir(directory, 'immutable-readback-');
    const previous = join(original, 'file');
    const response = await command('get-object', key, ['--range', `bytes=0-${maximum}`, previous]);
    requireThat(response.status === 200 && await hashFile(previous, maximum) === await hashFile(file, maximum),
      'Private immutable evidence differs from candidate');
  }
  return {
    async readCheckpoint() {
      const holder = await newDir(directory, 'checkpoint-read-');
      const file = join(holder, 'checkpoint.json');
      const result = await command('get-object', STATE_KEY, ['--range', `bytes=0-${MAX_JSON}`, file]);
      return { value: await readJson(file), tag: etag(result) };
    },
    async compareSet(tag, value) {
      checkState(value);
      const holder = await newDir(directory, 'checkpoint-next-');
      const file = join(holder, 'checkpoint.json');
      await createJson(file, value);
      return etag(await command('put-object', STATE_KEY, ['--body', file, '--content-type',
        'application/json', '--if-match', tag]));
    },
    async persist(plan) {
      const holder = await newDir(directory, 'manifest-');
      const file = join(holder, 'manifest.json');
      await createJson(file, plan);
      const manifest = await hashFile(file, MAX_JSON);
      for (const item of archives(plan)) {
        const zip = join(archivesDirectory, item.file);
        await checkedArtifact(zip, item);
        await writeFileOnce(evidenceKey(`${manifest}/${item.file}`), zip, item.size, 'application/zip');
      }
      await writeFileOnce(evidenceKey(`${manifest}/manifest.json`), file, MAX_JSON, 'application/json');
      return manifest;
    },
    async load(manifest) {
      requireThat(typeof manifest === 'string' && DIGEST.test(manifest), 'Invalid private manifest digest');
      const holder = await newDir(directory, 'manifest-read-');
      const path = join(holder, 'manifest.json');
      const result = await command('get-object', evidenceKey(`${manifest}/manifest.json`),
        ['--range', `bytes=0-${MAX_JSON}`, path]);
      requireThat(result.status === 200 && await hashFile(path, MAX_JSON) === manifest, 'Private manifest integrity mismatch');
      const plan = await readJson(path);
      for (const item of archives(plan)) {
        const zip = join(archivesDirectory, item.file);
        const result = await command('get-object', evidenceKey(`${manifest}/${item.file}`), ['--range', `bytes=0-${item.size}`, zip]);
        requireThat(result.status === 200, 'Private archive cannot be recovered');
        await checkedArtifact(zip, item);
      }
      return plan;
    },
  };
}

export async function attestSource(api, id) {
  const [repository, workflow, run] = await Promise.all([api(''), api(`actions/workflows/${basename(WORKFLOW)}`),
    api(`actions/runs/${id}`)]);
  requireThat(numeric(repository?.id) && repository.full_name === REPO && numeric(workflow?.id) && workflow.path === WORKFLOW
    && run?.id === id && run.workflow_id === workflow.id && run.path === WORKFLOW
    && run.repository?.id === repository.id && run.repository.full_name === REPO
    && run.head_repository?.id === repository.id && run.head_repository.full_name === REPO
    && run.event === 'workflow_dispatch' && run.head_branch === 'master' && run.run_attempt === 1 && run.status === 'completed'
    && typeof run.head_sha === 'string' && SHA.test(run.head_sha) && validTime(run.created_at),
  'Exact first-attempt source run cannot be confirmed');
  const j = await api(`actions/runs/${run.id}/attempts/1/jobs?per_page=100`);
  requireThat(Array.isArray(j?.jobs) && j.jobs.length === j.total_count && j.jobs.length <= 100
    && j.jobs.every(row => numeric(row?.id)) && new Set(j.jobs.map(row => row.id)).size === j.jobs.length,
  'Incomplete or ambiguous first-attempt jobs');
  function job(name) {
    const rows = j.jobs.filter(row => row?.name === name), selected = rows[0];
    requireThat(rows.length === 1 && selected.run_id === run.id && selected.head_sha === run.head_sha
      && selected.status === 'completed' && validTime(selected.completed_at), 'Exact deploy/completion job pair cannot be confirmed');
    return selected;
  }
  const deploy = job('deploy-frontend'), record = job('record');
  if (deploy.conclusion === 'skipped' && record.conclusion === 'skipped') return { run, deploy, record, skipped: true, servedStep: null };
  requireThat(run.conclusion === 'success' && deploy.conclusion === 'success' && record.conclusion === 'success'
    && validTime(deploy.started_at) && deploy.started_at >= run.created_at && record.completed_at >= deploy.completed_at,
  'Deployment or protected recording is unresolved');
  const steps = deploy.steps;
  requireThat(Array.isArray(steps) && steps.length > 0 && steps.every(step => numeric(step?.number))
    && new Set(steps.map(step => step.number)).size === steps.length, 'Incomplete or ambiguous deployed job steps');
  const served = steps.filter(step => step.name === 'Verify served frontend against the release artifact');
  const servedStep = served[0];
  requireThat(served.length === 1 && servedStep.status === 'completed' && servedStep.conclusion === 'success'
    && validTime(servedStep.started_at) && validTime(servedStep.completed_at)
    && deploy.started_at <= servedStep.started_at && servedStep.started_at <= servedStep.completed_at
    && servedStep.completed_at <= deploy.completed_at, 'Exact live-site verification step did not succeed for this deployment');
  return { run, deploy, record, skipped: false, servedStep };
}

function proofStable(before, actual) {
  const runFields = ['id','workflow_id','path','head_branch','head_sha','created_at','status','event','conclusion','run_attempt'];
  const jobFields = ['id','name','run_id','head_sha','status','conclusion','completed_at'];
  const stepFields = ['name', 'number', 'status', 'conclusion', 'started_at', 'completed_at'];
  const sameServed = actual.skipped ? before.servedStep === null
    : stepFields.every(k => before.servedStep?.[k] === actual.servedStep[k]);
  return runFields.every(k => before.run[k] === actual.run[k]) && sameServed
    && jobFields.every(k => before.job[k] === actual.deploy[k] && before.completionJob?.[k] === actual.record[k]);
}
async function liveProofs(api, plan) {
  const master = await api('git/ref/heads/master');
  requireThat(master?.ref === 'refs/heads/master' && master.object?.type === 'commit'
    && SHA.test(master.object.sha), 'Protected master ref cannot be confirmed');
  const commits = new Map();
  const cached = path => {
    if (!commits.has(path)) commits.set(path, api(path));
    return commits.get(path);
  };
  for (const row of plan.evidence.releases) {
    const live = await attestSource(api, row.run.id);
    requireThat(proofStable(row, live) && (row.job.conclusion === 'skipped') === live.skipped,
      'Saved source proof has changed; preserve evidence without applying');
    if (live.skipped) continue;
    const claim = row.recorded?.claim, finish = row.recorded?.completion;
    const allowTag = /^refs\/tags\/aws-weekly-(?:release|deployed)\/manual-[a-f0-9]{40}$/;
    requireThat(allowTag.test(claim?.ref) && allowTag.test(finish?.ref), 'Saved evidence uses nonstandard release markers');
    const [a,b] = await Promise.all([api(`git/ref/${claim.ref.slice(5)}`), api(`git/ref/${finish.ref.slice(5)}`)]);
    const sameProtectedRef = (x,y) => x?.ref === y.ref && x?.object?.type === 'commit'
      && SHA.test(x.object.sha) && x.object.sha === y.object?.sha;
    requireThat(sameProtectedRef(a, claim) && sameProtectedRef(b, finish), 'Protected release refs drifted');
    await stillOnMaster(cached, master.object.sha, row);
  }
}

export async function publicReceipt(id, fetcher = fetch) {
  requireThat(validId(id), 'Invalid publication receipt identifier');
  // Existing immutable public endpoint, not user configuration or an S3 read permission.
  const url = `https://www.aws-cert-roadmap-lab.com/.well-known/first-publication/v1/${id}.json`;
  for (let i = 0; i < 4; i++) {
    const response = await fetcher(url, { redirect: 'error', signal: AbortSignal.timeout(15_000),
      headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' } });
    if (response.status === 404 && i < 3) {
      await response.body?.cancel();
      await new Promise(resolve => setTimeout(resolve, 1000 * (2 ** i)));
      continue;
    }
    requireThat(response.status === 200 && /^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') ?? ''),
      'Public receipt read-back not confirmed; preserve pending evidence');
    requireThat(response.body, 'Empty public receipt');
    const reader = response.body.getReader();
    const chunks = []; let length = 0;
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        length += value.byteLength;
        requireThat(length <= 4096, 'Public receipt response exceeds size bound');
        chunks.push(value);
      }
    } finally { await reader.cancel(); }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  }
  throw new Stop('Public receipt not readable');
}

export async function runWrite({ api, download, source, directory, stateCommand, receiptCommand, getReceipt, report = () => {} }) {
  const baseTrigger = releasePointer(source.run.id, source.run.created_at);
  let result;
  const reported = new Set();
  const reportCapacity = warnings => {
    for (const warning of warnings ?? []) {
      const line = capacityWarningLine(warning);
      if (!reported.has(line)) { reported.add(line); report(line); }
    }
  };
  for (let attempts = 0; attempts < 2; attempts++) {
    const work = await newDir(directory, 'apply-');
    const archivesDirectory = await newDir(work, 'source-');
    result = await applyBatch({
      trigger: baseTrigger,
      state: privateState({ command: stateCommand, directory: work, archivesDirectory }),
      async collect(checkpoint) {
        let evidence, receipts;
        const observed = await audit({ api, download, directory: archivesDirectory, runId: source.run.id,
          checkpoint: { id: checkpoint.last.id, createdAt: checkpoint.last.createdAt, recordedIds: checkpoint.known },
          recorder: async batch => {
            const out = await recorderDryRun(archivesDirectory, batch);
            for (const row of batch.releases) {
              const source = await attestSource(api, row.run.id);
              row.completionJob = source.record;
              row.servedStep = source.servedStep;
              requireThat(proofStable(row, source), 'Source proof changed during archive collection');
            }
            evidence = batch;
            receipts = out.receipts;
            return out;
          },
        });
        if (observed.outcome === 'no-deployment') return null;
        reportCapacity(observed.capacityWarnings);
        requireThat(observed.outcome === 'verified' && evidence && receipts, 'Original audit did not seal first-publication evidence');
        return { evidence, receipts };
      },
      async verify(plan) {
        const rebuilt = await newDir(work, 'verify-');
        // Copy only hash-checked ZIP bytes under fixed generated names; never extract/execute.
        const { link } = await import('node:fs/promises');
        for (const item of archives(plan)) {
          const sourceFile = join(archivesDirectory, item.file);
          await checkedArtifact(sourceFile, item);
          await link(sourceFile, join(rebuilt, item.file));
        }
        const repeated = await recorderDryRun(rebuilt, plan.evidence);
        requireThat(repeated.dryRun === true && equal(repeated.receipts, plan.receipts), 'Private plan does not match original recorder dry run');
        reportCapacity(repeated.capacityWarnings);
        await liveProofs(api, plan);
      },
      verifyBeforeWrite: plan => liveProofs(api, plan),
      async put({ key, value, ifNoneMatch }) {
        requireThat(validReceipt(value) && key === `v1/${value.id}.json` && ifNoneMatch === '*', 'Invalid receipt write target');
        const dir = await newDir(work, 'receipt-');
        const file = join(dir, 'receipt.json');
        await createJson(file, value);
        const outcome = await receiptCommand('put-object', key, ['--body', file, '--if-none-match', '*', '--content-type',
          'application/json', '--cache-control', 'public, max-age=86400, immutable']);
        return outcome.status;
      },
      getReceipt,
    });
    report(`Receipt reconciliation: ${result.outcome}; created ${result.created}; existing ${result.existing}`);
    if (result.outcome !== 'reconciled-earlier') return result;
  }
  throw new Stop('Additional pending batch requires operator review');
}

async function main(env, [mode]) {
  requireThat(mode === '--classify' || mode === '--apply', 'Explicit receipt workflow mode is required');
  const id = permittedInvocation({ flag: env.AWS437_AUTO_APPLY, repository: env.GITHUB_REPOSITORY,
    ref: env.GITHUB_REF, sha: env.GITHUB_SHA, event: env.GITHUB_EVENT_NAME, ownAttempt: env.GITHUB_RUN_ATTEMPT,
    payload: await readJson(env.GITHUB_EVENT_PATH, MAX_JSON) });
  const remote = sourceReadOnly(env.GH_TOKEN);
  const source = await attestSource(remote.api, id);
  if (source.skipped) { console.log('Verified no deployment; no S3 access'); return; }
  if (mode === '--classify') { console.log('eligible'); return; }
  const stateLocation = location(env, 'STATE'), receiptLocation = location(env, 'RECEIPT');
  requireThat(stateLocation.bucket !== receiptLocation.bucket, 'Evidence must use a distinct private bucket');
  const stateCommand = awsStore(env, 'STATE'), receiptCommand = awsStore(env, 'RECEIPT');
  const folder = await newDir(tmpdir(), 'first-publication-apply-');
  try {
    await runWrite({ ...remote, source, directory: folder, stateCommand, receiptCommand,
      getReceipt: publicReceipt, report: message => console.log(message) });
  }
  finally { await rm(folder, { force: true, recursive: true }); }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main(process.env, process.argv.slice(2)).catch(error => {
    console.error(error instanceof Stop ? error.message : 'Receipt evidence or output could not be verified; preserve state');
    process.exitCode = 1;
  });
}
