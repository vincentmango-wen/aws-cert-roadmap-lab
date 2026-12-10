import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const REPO = 'vincentmango-wen/aws-cert-roadmap-lab';

// Reviewed no-write reconciliation; keep the original claim and never synthesize a completion.
export const NO_WRITE_ABORT = Object.freeze({
  runId: '48491804475',
  number: 396,
  originalBase: '414c5dc70d3e48d6890248edc9890380f2e8689b',
  head: '996688268395b5895185b517f4d2837b145fef2c',
});
const publishSeal=JSON.parse(readFileSync(new URL('./publish-existing-396.seal.json',import.meta.url)));
export const publishKey='publish-existing-'+publishSeal.run+'-'+publishSeal.merged;
const publishPrefixes=['refs/tags/aws-weekly-release/publish-existing-','refs/tags/aws-weekly-deployed/publish-existing-'];
export const publishRefs=publishPrefixes.map(p=>p+publishKey.slice('publish-existing-'.length));
const recoveryKey = 'recovery-'+NO_WRITE_ABORT.runId+'-'+NO_WRITE_ABORT.head;
const recoveryWindow = 'manual-'+recoveryKey;
const SHA = /^[a-f0-9]{40}$/u;
const DIGEST = /^[a-f0-9]{64}$/u;
const DAY = /^\d{4}-\d{2}-\d{2}$/u;
const POS = /^[1-9]\d*$/u;
const instant = value => typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/u.test(value) ? Date.parse(value) : NaN;

export function manualIntent(c, permit) {
  if (c.repository !== REPO || c.event !== 'workflow_dispatch' || c.ref !== 'refs/heads/master' ||
      c.attempt !== '1' || !POS.test(c.ownerId) || c.actorId !== c.ownerId ||
      !POS.test(c.runId) || !POS.test(c.number) || !Number.isSafeInteger(Number(c.number)) ||
      !SHA.test(c.head) || !SHA.test(c.triggerSha)) return null;
  if (!permit || permit.number !== Number(c.number) || permit.head !== c.head ||
      permit.base !== c.triggerSha || !SHA.test(permit.live) || !DIGEST.test(permit.manifestSha256) || !DIGEST.test(permit.liveIndexSha256) ||
      typeof permit.artifact !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/u.test(permit.artifact)) return null;
  const recoveryRunId = c.recoveryRunId ?? '';
  const approvedRecovery = permit.recoveryRunId === undefined ? '' : permit.recoveryRunId;
  if (recoveryRunId !== approvedRecovery) return null;
  if (recoveryRunId !== '' &&
      (recoveryRunId !== NO_WRITE_ABORT.runId || c.runId === NO_WRITE_ABORT.runId ||
       c.head !== NO_WRITE_ABORT.head || permit.number !== NO_WRITE_ABORT.number)) return null;
  if (c.head === NO_WRITE_ABORT.head && recoveryRunId === '') return null;
  const now=instant(c.now), start=instant(c.startedAt), checked=instant(permit.verifiedAt), expires=instant(permit.expiresAt);
  if (![now,start,checked,expires].every(Number.isFinite) || start > now || now-start >= 30*60_000 ||
      checked > start || expires <= now || expires-checked > 24*60*60_000) return null;
  return { number:Number(c.number), head:c.head, window:recoveryRunId ? recoveryWindow : 'manual-'+c.head, runId:c.runId,
    permitDigest:createHash('sha256').update(JSON.stringify(permit)).digest('hex') };
}

export const isRecovery = c => c?.window === recoveryWindow && c.head === NO_WRITE_ABORT.head &&
  c.number === NO_WRITE_ABORT.number && c.runId !== NO_WRITE_ABORT.runId;
export const isManual = c => c?.window === recoveryWindow || /^manual-[a-f0-9]{40}$/u.test(c?.window);
export const sameManual = (c,intent) => !!intent &&
  ['number','head','window','runId','permitDigest'].every(k=>c[k]===intent[k]);
export const validManual = c => (isRecovery(c) ||
  (c.head !== NO_WRITE_ABORT.head && c.window === 'manual-'+c.head)) && POS.test(c.runId) && DIGEST.test(c.permitDigest);

export const namespaces = {
  weekly: ['refs/tags/aws-weekly-release/','refs/tags/aws-weekly-deployed/'],
  manual: ['refs/tags/aws-weekly-release/manual-','refs/tags/aws-weekly-deployed/manual-'],
};
export const slot = c => isManual(c) ? {mode:'manual',key:c.window.slice('manual-'.length)} : {mode:'weekly',key:c.window};

export const abortedManualClaim = namespaces.manual[0]+NO_WRITE_ABORT.head;

export function hasAbortedManualClaim(ledger) {
  return ledger.manualClaims.some(x=>x?.ref===abortedManualClaim && x.object?.type==='commit' &&
    x.object.sha===NO_WRITE_ABORT.head) &&
    !ledger.manualDone.some(x=>x?.ref===namespaces.manual[1]+NO_WRITE_ABORT.head);
}

export function confirmsNoWriteAbort(run,jobs,ownerId) {
  if (String(run?.id)!==NO_WRITE_ABORT.runId || run.run_attempt!==1 ||
      run.status!=='completed' || run.conclusion!=='failure' || run.event!=='workflow_dispatch' ||
      run.path!=='.github/workflows/deploy-frontend.yml' || run.head_branch!=='master' ||
      run.head_sha!==NO_WRITE_ABORT.originalBase || String(run.actor?.id)!==ownerId || !Array.isArray(jobs)) return false;
  const sole = name => {
    const matches=jobs.filter(j=>j?.name===name);
    return matches.length===1 && matches[0].status==='completed' ? matches[0] : null;
  };
  const skipped = name => {
    const job=sole(name);
    return job?.conclusion==='skipped' && (job.steps ?? []).every(step=>step.conclusion==='skipped');
  };
  return sole('merge')?.conclusion==='failure' && skipped('deploy-frontend') && skipped('record');
}

const manualSource = k => SHA.test(k) ? k : k===recoveryKey ? NO_WRITE_ABORT.head : null;

function map(entries,prefix,isKey,expectedSha) {
  if (!Array.isArray(entries)) return null;
  const m=new Map();
  for (const e of entries) {
    if (!e?.ref?.startsWith(prefix) || e.object?.type !== 'commit' || !SHA.test(e.object.sha)) return null;
    const key=e.ref.slice(prefix.length);
    if (!isKey(key) || m.has(key) || (expectedSha && expectedSha(key)!==e.object.sha)) return null;
    m.set(key,e.object.sha);
  }
  return m;
}

export async function loadLedgerRefs(read) {
  const [claims,done]=await Promise.all(namespaces.weekly.map(p=>read('/git/matching-refs/'+p.slice(5))));
  if (![claims,done].every(Array.isArray)) throw new Error('Invalid release ledger');
  const matches=(entry,prefix)=>entry?.ref?.startsWith(prefix);
  return {
    weeklyClaims:claims.filter(x=>!matches(x,namespaces.manual[0]) && !matches(x,publishPrefixes[0])),
    weeklyDone:done.filter(x=>!matches(x,namespaces.manual[1]) && !matches(x,publishPrefixes[1])),
    manualClaims:claims.filter(x=>matches(x,namespaces.manual[0])),
    manualDone:done.filter(x=>matches(x,namespaces.manual[1])),
    publishClaims:claims.filter(x=>matches(x,publishPrefixes[0])),
    publishDone:done.filter(x=>matches(x,publishPrefixes[1])),
  };
}

export function releaseLedgerClear(ledger,own) {
  const [publishedClaims,publishedDone]=['publishClaims','publishDone'].map((name,i)=>
    map(ledger[name] === undefined ? [] : ledger[name],namespaces.weekly[i],
      key=>key===publishKey,()=>publishSeal.merged));
  if (!publishedClaims || !publishedDone || publishedClaims.size!==publishedDone.size) return false;
  const recovered=publishedDone.has(publishKey);

  for (const mode of ['weekly','manual']) {
    const [a,b]=namespaces[mode], manual=mode==='manual';
    const isKey=manual ? k=>!!manualSource(k) : k=>DAY.test(k);
    const claims=map(ledger[mode+'Claims'],a,isKey,manual ? manualSource : null);
    const done=map(ledger[mode+'Done'],b,isKey);
    if (!claims || !done || [...done.keys()].some(key=>!claims.has(key))) return false;
    if (manual && (done.has(NO_WRITE_ABORT.head) ||
        (claims.has(recoveryKey) && !claims.has(NO_WRITE_ABORT.head)) ||
        (recovered && (!claims.has(recoveryKey) || done.has(recoveryKey))))) return false;
    if ([...claims].some(([key,head])=>!done.has(key) &&
        !(manual && (key===NO_WRITE_ABORT.head || (recovered && key===recoveryKey))) &&
        !(own?.mode===mode && own.key===key && own.head===head))) return false;
  }
  return true;
}

export function claimMatches(ledger,c) {
  const {mode,key}=slot(c), [a,b]=namespaces[mode];
  if (mode==='manual' && (key===NO_WRITE_ABORT.head ||
      (key===recoveryKey && (!isRecovery(c) || !hasAbortedManualClaim(ledger))))) return false;
  return ledger[mode+'Claims'].some(x=>x.ref===a+key && x.object.sha===c.head) &&
    !ledger[mode+'Done'].some(x=>x.ref===b+key);
}

const liveFiles = new Map([
  ['/', 'index.html'],
  ['/sitemap.xml', 'sitemap.xml'],
  ['/terms/lambda', 'terms/lambda.html'],
]);

export async function verifyLiveRelease(out, request=fetch) {
  for (const [route, file] of liveFiles) {
    const expected = createHash('sha256').update(readFileSync(join(out, file))).digest('hex');
    await checkLiveBytes(route, expected, request);
  }
}

export async function checkLiveBytes(path,expected,request=fetch) {
  if (!liveFiles.has(path) || !DIGEST.test(expected)) throw new Error('Invalid live verification input');
  const r=await request('https://www.aws-cert-roadmap-lab.com'+path,{
    redirect:'error', cache:'no-store', signal:AbortSignal.timeout(15_000),
  });
  if (r.status!==200 || !r.body) throw new Error('Live release not confirmed');
  const hash=createHash('sha256');
  let size=0;
  for await (const chunk of r.body) {
    size+=chunk.length;
    if (size>10*1024*1024) throw new Error('Unexpected live response size');
    hash.update(chunk);
  }
  if (!size || hash.digest('hex')!==expected) throw new Error('Live release bytes do not match');
}
