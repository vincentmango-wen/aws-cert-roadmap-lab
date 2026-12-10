import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const REPO = 'vincentmango-wen/aws-cert-roadmap-lab';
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
  const now=instant(c.now), start=instant(c.startedAt), checked=instant(permit.verifiedAt), expires=instant(permit.expiresAt);
  if (![now,start,checked,expires].every(Number.isFinite) || start > now || now-start >= 30*60_000 ||
      checked > start || expires <= now || expires-checked > 24*60*60_000) return null;
  return { number:Number(c.number), head:c.head, window:'manual-'+c.head, runId:c.runId,
    permitDigest:createHash('sha256').update(JSON.stringify(permit)).digest('hex') };
}

export const isManual = c => /^manual-[a-f0-9]{40}$/u.test(c?.window);
export const sameManual = (c,intent) => !!intent &&
  ['number','head','window','runId','permitDigest'].every(k=>c[k]===intent[k]);
export const validManual = c => c.window === 'manual-'+c.head && POS.test(c.runId) && DIGEST.test(c.permitDigest);

export const namespaces = {
  weekly: ['refs/tags/aws-weekly-release/','refs/tags/aws-weekly-deployed/'],
  manual: ['refs/tags/aws-weekly-release/manual-','refs/tags/aws-weekly-deployed/manual-'],
};
export const slot = c => isManual(c) ? {mode:'manual',key:c.head} : {mode:'weekly',key:c.window};

function map(entries,prefix,pattern,bindSha=false) {
  if (!Array.isArray(entries)) return null;
  const m=new Map();
  for (const e of entries) {
    if (!e?.ref?.startsWith(prefix) || e.object?.type !== 'commit' || !SHA.test(e.object.sha)) return null;
    const key=e.ref.slice(prefix.length);
    if (!pattern.test(key) || m.has(key) || (bindSha && key !== e.object.sha)) return null;
    m.set(key,e.object.sha);
  }
  return m;
}

export function releaseLedgerClear(ledger,own) {
  for (const mode of ['weekly','manual']) {
    const [a,b]=namespaces[mode], pattern=mode==='weekly'?DAY:SHA;
    const claims=map(ledger[mode+'Claims'],a,pattern,mode==='manual');
    const done=map(ledger[mode+'Done'],b,pattern);
    if (!claims || !done || [...done.keys()].some(key=>!claims.has(key))) return false;
    if ([...claims].some(([key,head])=>!done.has(key) &&
        !(own?.mode===mode && own.key===key && own.head===head))) return false;
  }
  return true;
}

export function claimMatches(ledger,c) {
  const {mode,key}=slot(c), [a,b]=namespaces[mode];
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
