import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { checkLiveBytes, verifyLiveRelease, releaseLedgerClear, loadLedgerRefs,
  publishKey, publishRefs } from './manual-release-policy.mjs';

const seal = JSON.parse(readFileSync(new URL('./publish-existing-396.seal.json', import.meta.url)));
const workflow = '.github/workflows/publish-existing-396.yml';
const SHA = /^[a-f0-9]{40}$/u, DIGEST = /^[a-f0-9]{64}$/u, ID = /^[1-9]\d*$/u;
const paths = new Set([
  workflow, '.github/workflows/weekly-release-ci.yml', 'scripts/release/weekly-production.mjs',
  'scripts/release/manual-release-policy.mjs', 'scripts/release/publish-existing-396.mjs',
  'scripts/release/publish-existing-396.seal.json', 'scripts/release/publish_existing_396.py',
  'scripts/release/publish-396-requirements.txt', 'scripts/release/__tests__/publish-existing-396.test.mjs',
  'scripts/release/__tests__/publish_existing_396_test.py', 'docs/operations/weekly-production-release.md',
  'docs/superpowers/plans/2026-12-10-396-upload-only.md',
]);
const time = v => typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/u.test(v)
  ? Date.parse(v) : NaN;
const require = (ok, reason) => { if (!ok) throw new Error(reason); };

export function establishIntent(c, run, permit) {
  require(c.repository === seal.repo && c.ref === 'refs/heads/master' && c.event === 'workflow_dispatch' &&
    c.attempt === '1' && c.weekly !== 'true' && ID.test(c.ownerId) && c.actorId === c.ownerId &&
    ID.test(c.runId) && SHA.test(c.sha), 'Not the first owner dispatch on protected master');
  require(String(run?.id) === c.runId && run.run_attempt === 1 && run.head_sha === c.sha &&
    run.event === c.event && run.path === workflow && run.head_branch === 'master' &&
    String(run.actor?.id) === c.ownerId, 'Untrusted recovery run');
  require(permit?.control === c.sha && permit.source === seal.merged && permit.originalRunId === seal.run &&
    permit.artifactId === seal.artifact && DIGEST.test(permit.baselineInventorySha256) &&
    DIGEST.test(permit.policyEvidenceSha256) && permit.liveIndexSha256 === seal.oldLiveIndexSha256,
    'Missing or mismatched operator attestation');
  const now=time(c.now), start=time(run.created_at), checked=time(permit.verifiedAt), expires=time(permit.expiresAt);
  require(checked <= start && start <= now && now < expires && expires - checked <= 45*60_000 &&
    expires <= time(seal.artifactExpiresAt), 'Release window is not active');
  return {...permit, runId:c.runId};
}
export function validateUpstream({pull,commit,run,artifact},c) {
  require(pull?.number === seal.pr && pull.merged === true && pull.merge_commit_sha === seal.merged &&
    pull.head?.sha === seal.head && pull.head?.ref === 'dev' && pull.base?.ref === 'master' &&
    pull.head?.repo?.full_name === seal.repo && pull.base?.repo?.full_name === seal.repo, 'Release PR mismatch');
  require(commit?.sha === seal.merged && commit.tree?.sha === seal.tree && commit.parents?.length === 2 &&
    commit.parents[0]?.sha === seal.base && commit.parents[1]?.sha === seal.head, 'Merged site tree mismatch');
  require(String(run?.id) === seal.run && run.run_attempt === 1 && run.status === 'completed' &&
    run.conclusion === 'failure' && run.event === 'workflow_dispatch' && run.head_branch === 'master' &&
    run.head_sha === seal.base && run.path === '.github/workflows/deploy-frontend.yml' &&
    String(run.actor?.id) === c.ownerId, 'Historical run identity mismatch');
  require(String(artifact?.id) === seal.artifact && artifact.expired === false &&
    artifact.name === 'weekly-frontend-'+seal.run+'-'+seal.tree && artifact.size_in_bytes === seal.zipSize &&
    artifact.digest === 'sha256:'+seal.zipSha256 && artifact.workflow_run?.head_sha === seal.base &&
    String(artifact.workflow_run?.id) === seal.run && artifact.workflow_run?.repository_id === seal.repositoryId &&
    artifact.workflow_run?.head_repository_id === seal.repositoryId &&
    time(artifact.expires_at) === time(seal.artifactExpiresAt) &&
    time(artifact.expires_at) > time(c.now), 'Incorrect or expired build artifact');
}
export function assertControlPaths(files) {
  require(Array.isArray(files) && files.includes(workflow) && files.every(f=>paths.has(f)),
    'Master contains changes outside the isolated recovery control PR');
}

function context() {
  const e=process.env;
  return {ownerId:e.RELEASE_OWNER_ID,actorId:e.GITHUB_ACTOR_ID,repository:e.GITHUB_REPOSITORY,
    ref:e.GITHUB_REF,event:e.GITHUB_EVENT_NAME,attempt:e.GITHUB_RUN_ATTEMPT,sha:e.GITHUB_SHA,
    runId:e.GITHUB_RUN_ID,weekly:e.WEEKLY_RELEASE_ENABLED,now:new Date().toISOString()};
}
async function api(path,body) {
  const response=await fetch('https://api.github.com/repos/'+seal.repo+path,{
    method:body ? 'POST' : 'GET', redirect:'error', signal:AbortSignal.timeout(20_000),
    headers:{authorization:'Bearer '+process.env.GH_TOKEN,accept:'application/vnd.github+json',
      'content-type':'application/json','x-github-api-version':'2022-11-28'},body:body && JSON.stringify(body)});
  require(response.status === (body ? 201 : 200) && !response.headers.get('link')?.includes('rel="next"'),
    'GitHub evidence request failed (HTTP '+response.status+')');
  return response.json();
}
async function master(c) {
  const ref=await api('/git/ref/heads/master');
  require(ref.object?.type === 'commit' && ref.object.sha === c.sha &&
    execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim() === c.sha,'Protected master moved');
  const parents=execFileSync('git',['rev-list','--parents','-n','1',c.sha],{encoding:'utf8'}).trim().split(' ');
  require(parents.length === 3 && parents[1] === seal.merged,'Not the direct protected recovery control merge');
  assertControlPaths(execFileSync('git',['diff','--name-only','-z','--no-renames',seal.merged,c.sha],
    {encoding:'utf8'}).split('\0').filter(Boolean));
}
async function ledgerCheck(claimed) {
  const l=await loadLedgerRefs(api);
  require(l.publishDone.length === 0 && l.publishClaims.length === (claimed ? 1 : 0) &&
    (!claimed || (l.publishClaims[0]?.ref === publishRefs[0] &&
      l.publishClaims[0].object?.type === 'commit' && l.publishClaims[0].object.sha === seal.merged)) &&
    l.manualClaims.some(x=>x.ref === 'refs/tags/aws-weekly-release/'+seal.priorClaim &&
      x.object?.type === 'commit' && x.object.sha === seal.head) &&
    !l.manualDone.some(x=>x.ref === 'refs/tags/aws-weekly-deployed/'+seal.priorClaim) &&
    releaseLedgerClear({...l,publishClaims:[]},{mode:'manual',key:seal.priorClaim.slice(7),head:seal.head}),
    'There is no single eligible recovery slot; do not retry');
}
function target() {
  const e=process.env;
  const sha=createHash('sha256').update([e.AWS_REGION,e.S3_BUCKET,e.DISTRIBUTION,e.RELEASE_ROLE_ARN].join('\n')).digest('hex');
  require(sha === seal.targetSha256,'Configured region, origin, distribution or role does not match the sealed target');
}
async function run(mode) {
  const permit=JSON.parse(process.env.UPLOAD_ATTESTATION ?? 'null');
  if (mode === 'verify-live') {
    require(time(permit?.expiresAt) > Date.now(),'Release verification window ended');
    return verifyLiveRelease(join(process.env.RUNNER_TEMP,'publish-396','out'));
  }
  const c=context();
  require(process.env.GH_TOKEN && ID.test(c.runId) && c.repository === seal.repo &&
    ['preflight','claim','ready','record'].includes(mode),'Missing GitHub recovery context');
  const currentRun=await api('/actions/runs/'+c.runId);
  const active=()=>establishIntent({...c,now:new Date().toISOString()},currentRun,permit);
  active();
  await master(c);
  const [pull,commit,history,artifact]=await Promise.all([
    api('/pulls/'+seal.pr),api('/git/commits/'+seal.merged),api('/actions/runs/'+seal.run),
    api('/actions/artifacts/'+seal.artifact),
  ]);
  validateUpstream({pull,commit,run:history,artifact},c);
  await ledgerCheck(mode === 'ready' || mode === 'record');
  if (mode === 'ready') target();
  if (mode === 'claim' || mode === 'ready') await checkLiveBytes('/',seal.oldLiveIndexSha256);
  if (mode !== 'claim' && mode !== 'record') return;
  await master(c);
  active();
  await api('/git/refs',{ref:publishRefs[mode === 'claim' ? 0 : 1],sha:seal.merged});
  if (mode === 'claim') await ledgerCheck(true);
  else {
    const ledger=await loadLedgerRefs(api);
    require(releaseLedgerClear(ledger) && ledger.publishDone.some(x=>x.ref===publishRefs[1] &&
      x.object?.sha === seal.merged),'Deployment receipt was not confirmed');
  }
  appendFileSync(process.env.GITHUB_STEP_SUMMARY,
    (mode === 'claim' ? 'Claimed exact upload-only recovery: ' : 'Recorded AWS-verified release: ')+publishKey+'\n');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) run(process.argv[2]).catch(error=>{
  console.error(error instanceof SyntaxError ? 'Invalid operator attestation' : error.message);
  process.exitCode=1;
});
