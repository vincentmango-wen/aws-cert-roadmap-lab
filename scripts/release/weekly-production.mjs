import { readFileSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { manualIntent, isManual, sameManual, validManual, namespaces, slot, releaseLedgerClear, loadLedgerRefs, claimMatches,
  checkLiveBytes, isRecovery, NO_WRITE_ABORT, abortedManualClaim, hasAbortedManualClaim,
  confirmsNoWriteAbort } from './manual-release-policy.mjs';

const REPO = 'vincentmango-wen/aws-cert-roadmap-lab';
const SHA = /^[a-f0-9]{40}$/u;
const WINDOW = /^\d{4}-\d{2}-\d{2}$/u;
const format = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit',
  weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function releaseWindow(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/u.test(value)) return null;
  const instant = new Date(value);
  if (!Number.isFinite(+instant) || instant.toISOString() !== value.replace(/(\d{2}:\d{2}:\d{2})Z$/u, '$1.000Z')) return null;
  const p = Object.fromEntries(format.formatToParts(instant).map(x => [x.type, x.value]));
  return p.weekday === 'Mon' && p.hour === '06' && Number(p.minute) < 30 ? [p.year, p.month, p.day].join('-') : null;
}

function identity({ event, repository, ref, sha, now, attempt }) {
  const p = event?.pull_request;
  const window = releaseWindow(p?.merged_at);
  if (repository !== REPO || ref !== 'refs/heads/master' || event?.action !== 'closed' ||
      p?.merged !== true || p?.base?.ref !== 'master' || p?.head?.ref !== 'dev' ||
      p?.head?.repo?.full_name !== REPO || p?.base?.repo?.full_name !== REPO ||
      !Number.isSafeInteger(event.number) || event.number < 1 || !SHA.test(p?.head?.sha) ||
      !SHA.test(sha) || sha !== p.merge_commit_sha || attempt !== '1' ||
      !window || window !== releaseWindow(now)) return null;
  return { sha, window, number: event.number, head: p.head.sha };
}

export function qualify(input) {
  const candidate = identity(input);
  if (!candidate || input.master !== candidate.sha || input.parents?.length !== 2 ||
      !SHA.test(input.parents[0]) || input.parents[1] !== candidate.head ||
      !input.paths?.some(path => path.startsWith('frontend/')) ||
      input.approval !== true || input.checks !== true) return null;
  return candidate;
}

export function newestSuccess(runs, number, sha, openedAt, mergedAt) {
  const opened = Date.parse(openedAt), merged = Date.parse(mergedAt);
  const run = runs.filter(r => r.event === 'pull_request' && r.head_sha === sha &&
    r.head_branch === 'dev' && r.head_repository?.full_name === REPO &&
    Date.parse(r.created_at) >= opened && Date.parse(r.created_at) <= merged &&
    Array.isArray(r.pull_requests) &&
    (!r.pull_requests.length || r.pull_requests.some(p => p.number === number)))
    .sort((a, b) => b.id - a.id)[0];
  return run?.status === 'completed' && run?.conclusion === 'success' && Date.parse(run.updated_at) <= merged;
}

export function isApproved(reviews, head, author, merger, mergedAt) {
  const latest = new Map();
  for (const r of [...reviews].sort((a, b) => a.id - b.id)) {
    const user = r.user?.login;
    if (user && user !== author && Date.parse(r.submitted_at) <= Date.parse(mergedAt) &&
        ['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(r.state)) latest.set(user, r);
  }
  return latest.get(merger)?.state === 'APPROVED' &&
    latest.get(merger)?.commit_id === head &&
    ['OWNER', 'MEMBER', 'COLLABORATOR'].includes(latest.get(merger)?.author_association) &&
    ![...latest.values()].some(r => r.state === 'CHANGES_REQUESTED' && r.commit_id === head);
}

export async function claimWindow(create, window, sha) {
  if (!WINDOW.test(window) || !SHA.test(sha)) return false;
  return await create('refs/tags/aws-weekly-release/' + window, sha) === 201;
}

const COMPARE_FIRST_PAGE = '/compare/master...dev?page=1&per_page=1';

async function api(path, json, request = fetch) {
  const r = await request('https://api.github.com/repos/' + REPO + path, {
    method: json ? 'POST' : 'GET',
    headers: { authorization: 'Bearer ' + process.env.GH_TOKEN,
      accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
    body: json ? JSON.stringify(json) : undefined, redirect: 'error',
    signal: AbortSignal.timeout(15_000),
  });
  if (json) return r.status;
  // GitHub's compare file inventory is on page one (max 300); Link paginates commits only.
  // Other evidence (reviews/checks) still stops on incomplete pagination.
  if (!r.ok || (path !== COMPARE_FIRST_PAGE && r.headers.get('link')?.includes('rel="next"')))
    throw new Error('GitHub evidence incomplete: HTTP ' + r.status);
  return r.json();
}

export async function inspectCandidate(request = fetch) {
  const { files } = await api(COMPARE_FIRST_PAGE, undefined, request);
  if (!Array.isArray(files) || files.some(file => typeof file?.filename !== 'string')) return 'inconclusive';
  if (files.some(file => file.filename.startsWith('frontend/'))) return 'pending';
  return files.length >= 300 ? 'inconclusive' : 'none-observed';
}

const report = line => appendFileSync(process.env.GITHUB_STEP_SUMMARY, line + '\n');
const output = line => appendFileSync(process.env.GITHUB_OUTPUT, line + '\n');

export function syncWithinWindow(claimed, now, launch) {
  if (!claimed || releaseWindow(now()) !== claimed) throw new Error('Claimed release window closed or missing; no S3 sync');
  return launch();
}


const DIGEST = /^[a-f0-9]{64}$/u;
const FIELDS = ['number','head','base','synthetic','tree','window','runId','permitDigest'];
const within = (c,now,intent) => isManual(c) ? sameManual(c,intent) : releaseWindow(now) === c.window;
const inSchedule = ({repository, event, ref, attempt, now}) =>
  repository === REPO && event === 'schedule' && ref === 'refs/heads/master' && attempt === '1' && releaseWindow(now);
const validCandidate = c => c && Number.isSafeInteger(c.number) && c.number > 0 &&
  ['head','base','synthetic','tree'].every(k => SHA.test(c[k])) &&
  (isManual(c) ? validManual(c) : WINDOW.test(c.window) && c.runId === undefined && c.permitDigest === undefined);
const sameTree = (c, commit, sha) => SHA.test(sha) && commit?.sha === sha &&
  commit?.tree?.sha === c.tree && commit?.parents?.length === 2 &&
  commit.parents[0]?.sha === c.base && commit.parents[1]?.sha === c.head;
const releasePull = p => p?.state === 'open' && p?.draft === false && p?.mergeable === true &&
  p?.head?.ref === 'dev' && p?.base?.ref === 'master' &&
  p.head.repo?.full_name === REPO && p.base.repo?.full_name === REPO;
const frontendPath = f => f.filename.startsWith('frontend/') || f.previous_filename?.startsWith('frontend/');
const controlPath = p => typeof p === 'string' && (p.startsWith('.github/workflows/') || p.startsWith('scripts/release/'));
const gitOptions = {
  env: { ...process.env, GIT_NO_REPLACE_OBJECTS: '1', GIT_TERMINAL_PROMPT: '0' },
  timeout: 30_000, maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
};

function fetchCandidate(synthetic) {
  if (!SHA.test(synthetic)) throw new Error('Invalid synthetic revision');
  try {
    execFileSync('git', ['cat-file', '-e', synthetic + '^{commit}'], gitOptions);
  } catch {
    // The production checkout is shallow and does not have the PR merge object.
    // Fetch the exact object from the fixed repository without checking it out.
    execFileSync('git', ['-c', 'http.followRedirects=false', 'fetch', '--no-tags',
      '--no-write-fetch-head', '--no-recurse-submodules', '--depth=1',
      'https://github.com/' + REPO + '.git', synthetic], gitOptions);
  }
}

export function changedFiles(base, synthetic, tree, cwd) {
  if (![base, synthetic, tree].every(sha => SHA.test(sha))) throw new Error('Invalid file inventory revisions');
  const options = { ...gitOptions, cwd };
  const runGit = args => execFileSync('git', args, options);
  // Both endpoints must resolve to present commits, and the local candidate
  // must match the tree independently pinned from the GitHub commit record.
  if (runGit(['rev-parse', '--verify', base + '^{commit}']).toString().trim() !== base ||
      runGit(['rev-parse', '--verify', synthetic + '^{tree}']).toString().trim() !== tree)
    throw new Error('File inventory revisions do not match');
  const raw = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(runGit([
    'diff', '--name-status', '-z', '--no-relative', '--no-renames', '--no-ext-diff',
    '--no-textconv', '--ignore-submodules=none', base, synthetic, '--',
  ]));
  if (!raw) return [];
  const entries = raw.split('\0');
  if (entries.pop() !== '' || entries.length % 2 !== 0) throw new Error('Incomplete file inventory');
  const seen = new Set();
  const files = [];
  for (let i = 0; i < entries.length; i += 2) {
    const [status, filename] = [entries[i], entries[i + 1]];
    if (!/^[ADMT]$/u.test(status) || !filename || seen.has(filename))
      throw new Error('Invalid file inventory entry');
    seen.add(filename);
    files.push({ filename });
  }
  return files;
}

const aiddPath = p => p && (p.startsWith('tools/aidd/') || p === 'docs/aidd/task.json' || p === '.github/workflows/aidd-ci.yml');

export function selectCandidate(s) {
  const intent=manualIntent(s.context,s.context.permit);
  const window = intent?.window || inSchedule(s.context);
  if (!window || s.context.triggerSha !== s.base || s.candidates?.length !== 1) return null;
  const p = s.candidates[0];
  if (!releasePull(p) || p.base.sha !== s.base || p.head.sha !== s.head ||
      s.approval !== true || s.checks !== true || !Array.isArray(s.files) ||
      s.files.some(f => typeof f?.filename !== 'string' || controlPath(f.filename) || controlPath(f.previous_filename)) ||
      !s.files.some(frontendPath)) return null;
  if (intent && (intent.number !== p.number || intent.head !== s.head)) return null;
  const c = {number:p.number, head:s.head, base:s.base, synthetic:p.merge_commit_sha, tree:s.gitCommit?.tree?.sha, window,
    ...(intent ? {runId:intent.runId,permitDigest:intent.permitDigest} : {})};
  return validCandidate(c) && sameTree(c,s.gitCommit,c.synthetic) ? c : null;
}

export const sameCandidate = (a,b) => validCandidate(a) && validCandidate(b) && FIELDS.every(k => a[k] === b[k]);

export function trustsReview(reviews, pull, now) {
  if (!Array.isArray(reviews) || !pull.user?.login) return false;
  const latest = new Map();
  for (const r of [...reviews].sort((a,b) => a.id-b.id)) {
    if (r.user?.login && r.user.type === 'User' && r.user.login !== pull.user.login &&
        ['OWNER','MEMBER','COLLABORATOR'].includes(r.author_association) &&
        ['APPROVED','CHANGES_REQUESTED','DISMISSED'].includes(r.state) &&
        Date.parse(r.submitted_at) <= Date.parse(now)) latest.set(r.user.login,r);
  }
  const values = [...latest.values()];
  return !values.some(r => r.state === 'CHANGES_REQUESTED') &&
    values.some(r => r.state === 'APPROVED' && r.commit_id === pull.head.sha);
}

const latestCheck = (runs,c,opened,now) => Array.isArray(runs) ? runs.filter(r =>
  Number.isSafeInteger(r.id) && r.event === 'pull_request' && r.head_sha === c.head &&
  r.head_branch === 'dev' && r.head_repository?.full_name === REPO &&
  Date.parse(r.created_at) >= Date.parse(opened) && Date.parse(r.created_at) <= Date.parse(now))
  .sort((a,b) => b.id-a.id)[0] : undefined;
const prProof = (r,c) => Array.isArray(r?.pull_requests) && r.pull_requests.some(p =>
  p.number === c.number && p.base?.sha === c.base && p.head?.sha === c.head);
const isGreen = (r,now) => r?.status === 'completed' && r?.conclusion === 'success' &&
  Date.parse(r.updated_at) <= Date.parse(now);

export function successfulCheck(runs,c,opened,now,jobs=[]) {
  const r=latestCheck(runs,c,opened,now);
  return isGreen(r,now) && (prProof(r,c) ||
    (Array.isArray(r.pull_requests) && r.pull_requests.length === 0 &&
      jobs.some(j => j.run_id === r.id && j.status === 'completed' && j.conclusion === 'success' &&
        j.steps?.some(step => step.name === 'Reviewed base ' + c.base && step.conclusion === 'success'))));
}

class GitHubHttpError extends Error {
  constructor(response) {
    super('GitHub evidence incomplete: HTTP ' + response.status);
    this.status = response.status;
    this.requestId = response.headers.get('x-github-request-id');
  }
}

class ReleasePhaseError extends Error {
  constructor(phase,reason,cause) {
    super('Release stopped during ' + phase);
    this.phase = phase;
    this.reason = reason;
    this.http = cause instanceof GitHubHttpError ? cause : null;
  }
}

async function inReleasePhase(phase,work) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ReleasePhaseError) throw error;
    throw new ReleasePhaseError(phase,error instanceof GitHubHttpError ? 'http-error' : 'check-failed',error);
  }
}

function logReleasePhase(error) {
  if (!(error instanceof ReleasePhaseError)) return;
  const fields = ['Release diagnostic:', 'phase=' + error.phase, 'reason=' + error.reason];
  // Actions logs can be public. Only log the status and a GitHub-shaped request ID, never a response body.
  const {status,requestId} = error.http ?? {};
  if (Number.isInteger(status) && status >= 400 && status <= 599) fields.push('http=' + status);
  if (typeof requestId === 'string' && requestId.length <= 64 &&
      /^[0-9A-F]{1,12}(?::[0-9A-F]{1,12}){2,5}$/iu.test(requestId)) fields.push('request-id=' + requestId);
  console.error(fields.join(' '));
}

export async function mergeApproved(c,artifact,enabled,ports) {
  const current = () => enabled === true && validCandidate(c) &&
    artifact?.tree === c.tree && DIGEST.test(artifact?.digest) && within(c,ports.now(),ports.intent?.());
  if (!current() || !sameCandidate(c,await ports.inspect())) throw new Error('Candidate or activation did not match; no merge');
  if (!current() || !await inReleasePhase('claim-create',()=>ports.claim(c.window,c.head)))
    throw new ReleasePhaseError('claim-create','claim-unavailable');
  if (!current()) throw new ReleasePhaseError('candidate-recheck','release-window-closed');
  if (!sameCandidate(c,await inReleasePhase('candidate-recheck',()=>ports.inspect(c))))
    throw new ReleasePhaseError('candidate-recheck','candidate-changed');
  if (!current()) throw new ReleasePhaseError('candidate-recheck','release-window-closed');
  const merged = await inReleasePhase('merge-api',()=>ports.merge(c.number,c.head));
  if (merged?.merged !== true || !SHA.test(merged.sha)) throw new ReleasePhaseError('merge-api','merge-unconfirmed');
  const verified = await inReleasePhase('merge-reconcile',()=>ports.reconcile(merged.sha));
  if (!sameTree(c,verified,merged.sha)) throw new ReleasePhaseError('merge-reconcile','tree-unconfirmed');
  return {candidate:c, merged:merged.sha, digest:artifact.digest};
}

export function authorizeDeploy(receipt,commit,master,artifact,now,enabled,intent) {
  const c = receipt?.candidate;
  return enabled === true && validCandidate(c) && within(c,now,intent) &&
    SHA.test(receipt.merged) && receipt.merged === master && sameTree(c,commit,master) &&
    artifact?.tree === c.tree && DIGEST.test(artifact?.digest) && artifact.digest === receipt.digest;
}

async function requestGitHub(path,method='GET',body) {
  const r = await fetch('https://api.github.com/repos/' + REPO + path, {
    method, headers: {authorization:'Bearer ' + process.env.GH_TOKEN,
      accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',
      'content-type':'application/json'},
    body:body && JSON.stringify(body), redirect:'error', signal:AbortSignal.timeout(15_000),
  });
  if (!r.ok) throw new GitHubHttpError(r);
  if (r.headers.get('link')?.includes('rel="next"'))
    throw new Error('GitHub evidence incomplete: HTTP ' + r.status);
  return {status:r.status,data:await r.json()};
}
const read = async path => (await requestGitHub(path)).data;
const ref = async branch => (await read('/git/ref/heads/' + branch)).object?.sha;
const commit = sha => {
  if (!SHA.test(sha)) throw new Error('Invalid revision');
  return read('/git/commits/' + sha);
};
const minuteNow = () => new Date().toISOString();
const config = () => ({
  actorId:process.env.GITHUB_ACTOR_ID, ownerId:process.env.RELEASE_OWNER_ID, runId:process.env.GITHUB_RUN_ID,
  number:process.env.RELEASE_PR_NUMBER, head:process.env.RELEASE_DEV_SHA,
  recoveryRunId:process.env.RELEASE_RECOVERY_RUN_ID,
  repository:process.env.GITHUB_REPOSITORY, event:process.env.GITHUB_EVENT_NAME,
  ref:process.env.GITHUB_REF, attempt:process.env.GITHUB_RUN_ATTEMPT,
  triggerSha:process.env.GITHUB_SHA, now:minuteNow(),
});

const CLAIM_PREFIX = 'refs/tags/aws-weekly-release/';
const DEPLOYED_PREFIX = 'refs/tags/aws-weekly-deployed/';
const namedSlots = (refs,prefix) => {
  if (!Array.isArray(refs) || refs.some(v => !v.ref?.startsWith(prefix) ||
      !WINDOW.test(v.ref.slice(prefix.length)) || !SHA.test(v.object?.sha))) return null;
  return new Set(refs.map(v => v.ref.slice(prefix.length)));
};
export function priorClaimsComplete(claims,done,current) {
  const c=namedSlots(claims,CLAIM_PREFIX), d=namedSlots(done,DEPLOYED_PREFIX);
  return WINDOW.test(current) && c !== null && d !== null &&
    [...c].every(day => day <= current && (day === current || d.has(day)));
}

const loadLedger = () => loadLedgerRefs(read);

async function entryContext() {
  const c=config();
  if (c.event !== 'workflow_dispatch') return c;
  if (!/^[1-9]\d*$/u.test(c.runId) || c.actorId !== c.ownerId || c.ref !== 'refs/heads/master' || c.attempt !== '1') return c;
  const run=await read('/actions/runs/'+c.runId);
  if (String(run.id)!==c.runId || run.event!==c.event || run.head_sha!==c.triggerSha ||
      String(run.actor?.id)!==c.ownerId || run.path!=='.github/workflows/deploy-frontend.yml') return c;
  let permit;
  try { permit=JSON.parse(process.env.MANUAL_RECOVERY_ATTESTATION ?? ''); } catch { return c; }
  return {...c,startedAt:run.created_at,permit};
}

function checkLedger(ledger,c,phase) {
  if (!releaseLedgerClear(ledger,c && {...slot(c),head:c.head}) || (c && !claimMatches(ledger,c))) {
    if (phase) throw new ReleasePhaseError(phase,'claim-not-confirmed');
    throw new Error('A release claim needs reconciliation; no further changes');
  }
}

async function inspect(context,own) {
  context={...context,now:minuteNow()};
  const intent=manualIntent(context,context.permit);
  const window=intent?.window || inSchedule(context);
  if (!window || !SHA.test(context.triggerSha)) return null;
  const ledger=own ? await inReleasePhase('claim-readback',loadLedger) : await loadLedger();
  checkLedger(ledger,own,own ? 'claim-readback' : undefined);
  const recovery=isRecovery(intent);
  if (recovery) {
    if (!hasAbortedManualClaim(ledger)) return null;
    // Evidence is read before claiming. The historic run is never rerun or edited.
    if (!own) {
      const path='/actions/runs/'+NO_WRITE_ABORT.runId;
      const [run,jobs]=await Promise.all([read(path),read(path+'/jobs?per_page=100')]);
      if (!confirmsNoWriteAbort(run,jobs.jobs,context.ownerId)) return null;
    }
  }
  if (!intent && !priorClaimsComplete(ledger.weeklyClaims,ledger.weeklyDone,window)) throw new Error('Unexpected weekly claim');
  if (intent) await checkLiveBytes('/',context.permit.liveIndexSha256);
  if (!own && !intent && ledger.weeklyClaims.some(x=>x.ref===CLAIM_PREFIX+window)) return null;
  const matches = await read('/pulls?state=open&base=master&head=vincentmango-wen%3Adev&per_page=100');
  if (!Array.isArray(matches) || matches.length !== 1 ||
      !Number.isSafeInteger(matches[0]?.number) || matches[0].number <= 0) return null;
  const p = await read('/pulls/' + matches[0].number);
  const [base,head] = await Promise.all([ref('master'),ref('dev')]);
  if (!releasePull(p) || !SHA.test(base) || base !== config().triggerSha || !SHA.test(head) ||
      p.base.sha !== base || p.head.sha !== head || !SHA.test(p.merge_commit_sha) ||
      (intent && (intent.number !== p.number || intent.head !== head)) ||
      (head===NO_WRITE_ABORT.head && !recovery) ||
      (!own && (ledger.manualClaims.some(x=>x.object.sha===head && (!recovery || x.ref!==abortedManualClaim)) ||
        (intent && ledger.weeklyClaims.some(x=>x.object.sha===head))))) return null;
  const [gitCommit,reviews] = await Promise.all([
    commit(p.merge_commit_sha),read('/pulls/' + p.number + '/reviews?per_page=100'),
  ]);
  const tree = gitCommit?.tree?.sha;
  if (!SHA.test(tree) || !sameTree({ base, head, tree },gitCommit,p.merge_commit_sha)) return null;
  let files;
  try {
    fetchCandidate(p.merge_commit_sha);
    files = changedFiles(base,p.merge_commit_sha,tree);
  } catch {
    return null;
  }
  if (!files.some(frontendPath)) return null;
  const check = name => read('/actions/workflows/' + name + '/runs?event=pull_request&head_sha=' + head + '&per_page=100');
  const [frontend,aidd] = await Promise.all([check('ci.yml'),
    files.some(f => aiddPath(f.filename) || aiddPath(f.previous_filename)) ? check('aidd-ci.yml') : null]);
  const now = minuteNow();
  const bearing = {number:p.number,head,base};
  async function verifyChecks(runs) {
    const latest = latestCheck(runs,bearing,p.created_at,now);
    if (!isGreen(latest,now)) return false;
    // Some GitHub workflow runs omit pull_requests even for same-repo PRs.
    // In that case require the successful workflow step that checked both git parents.
    const jobs = latest.pull_requests?.length === 0
      ? (await read('/actions/runs/' + latest.id + '/jobs?per_page=100')).jobs : [];
    return successfulCheck(runs,bearing,p.created_at,now,jobs);
  }
  const [frontOk,aiddOk] = await Promise.all([verifyChecks(frontend.workflow_runs),
    aidd ? verifyChecks(aidd.workflow_runs) : true]);
  return selectCandidate({context:{...context,now:minuteNow()},candidates:[p],base,head,gitCommit,files,
    approval:trustsReview(reviews,p,now), checks:frontOk && aiddOk});
}

const emit = (key,value) => output(key + '=' + (typeof value === 'string' ? value : JSON.stringify(value)));
const digestFile = () => createHash('sha256').update(readFileSync(process.env.RUNNER_TEMP + '/weekly-frontend/frontend.tar')).digest('hex');

async function run(mode) {
  if (!process.env.GH_TOKEN) throw new Error('Unavailable GitHub token');
  const context=await entryContext();
  const getIntent=()=>manualIntent({...context,now:minuteNow()},context.permit);
  if (mode === 'record') {
    const c=context;
    if (c.repository !== REPO || !['schedule','workflow_dispatch'].includes(c.event) || c.ref !== 'refs/heads/master' ||
        c.attempt !== '1') throw new Error('Untrusted release receipt origin');
    const receipt=JSON.parse(process.env.RELEASE_RECEIPT);
    if (!validCandidate(receipt?.candidate) || receipt.candidate.base !== c.triggerSha ||
        (c.event==='workflow_dispatch' ? !sameManual(receipt.candidate,manualIntent({...c,now:c.startedAt},c.permit)) : isManual(receipt.candidate)) ||
        !DIGEST.test(receipt.digest) || !SHA.test(receipt.merged) ||
        !sameTree(receipt.candidate,await commit(receipt.merged),receipt.merged) ||
        (await ref('master')) !== receipt.merged) throw new Error('Deployment receipt requires reconciliation');
    checkLedger(await loadLedger(),receipt.candidate);
    const {mode,key}=slot(receipt.candidate);
    await requestGitHub('/git/refs','POST',{ref:namespaces[mode][1]+key,sha:receipt.merged});
    return report('Recorded deployment for ' + receipt.merged);
  }
  if ((!inSchedule(context) && !getIntent()) || process.env.WEEKLY_RELEASE_ENABLED !== 'true') {
    if (mode === 'prepare') return report('Weekly release not enabled or outside the allowed window; no merge or deployment.');
    throw new Error('Release execution unavailable; stop');
  }
  if (mode === 'prepare') {
    const c = await inspect(context);
    if (!c) return report('No eligible approved frontend release. No merge or deployment. Reconcile any previously merged unpublished revision separately.');
    emit('candidate',c);
    emit('synthetic',c.synthetic);
    emit('tree',c.tree);
    return;
  }
  if (mode === 'merge') {
    const c = JSON.parse(process.env.RELEASE_CANDIDATE);
    const receipt = await mergeApproved(c,{tree:process.env.ARTIFACT_TREE,digest:process.env.ARTIFACT_SHA256},true,{
      now:minuteNow,intent:getIntent,inspect:own=>inspect(context,own),
      claim:async (_window,sha) => {
        const {mode,key}=slot(c);
        return (await requestGitHub('/git/refs','POST',{ref:namespaces[mode][0]+key,sha})).status===201;
      },
      merge:async (number,sha) => {
        const {data} = await requestGitHub('/pulls/' + number + '/merge','PUT',{sha,merge_method:'merge'});
        if (data.merged === true && SHA.test(data.sha)) {
          emit('observed_merge',data.sha);
          report('Merged source: ' + data.sha + '. Deployment not yet verified.');
        }
        return data;
      },
      reconcile:async sha => {
        const [p,master,record] = await Promise.all([read('/pulls/' + c.number),ref('master'),commit(sha)]);
        return p.merged === true && p.merge_commit_sha === sha && master === sha ? record : null;
      },
    });
    emit('receipt',receipt);
    return;
  }
  if (mode !== 'check-deploy' && mode !== 'sync') throw new Error('Unknown weekly entry point');
  const receipt = JSON.parse(process.env.RELEASE_RECEIPT);
  if (receipt?.candidate?.base !== config().triggerSha) throw new Error('Control workflow revision changed');
  checkLedger(await loadLedger(),receipt.candidate);
  const [master,record] = await Promise.all([ref('master'),commit(receipt.merged)]);
  if (!authorizeDeploy(receipt,record,master,{tree:process.env.ARTIFACT_TREE,digest:digestFile()},minuteNow(),true,getIntent()))
    throw new Error('Merged revision, artifact, or release window does not match; no S3 write');
  if (mode === 'check-deploy') return report('Artifact and protected merged revision verified for ' + receipt.merged);
  if (!process.env.S3_BUCKET) throw new Error('Missing production target; no S3 sync');
  const args = ['s3','sync',process.env.RUNNER_TEMP + '/weekly-frontend/out/','s3://' + process.env.S3_BUCKET,'--delete'];
  if (!within(receipt.candidate,minuteNow(),getIntent())) throw new Error('Release write window closed');
  return execFileSync('aws',args,{stdio:'inherit'});
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  run(process.argv[2]).catch(error => {
    logReleasePhase(error);
    console.error('Weekly release stopped. Inspect the job and verify the PR and exact deployment receipt before any recovery; do not retry automatically.');
    process.exitCode = 1;
  });
}
