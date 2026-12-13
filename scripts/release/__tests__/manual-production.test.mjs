import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as policy from '../manual-release-policy.mjs';
import { createHash } from 'node:crypto';

const repo = 'vincentmango-wen/aws-cert-roadmap-lab';
const head = 'a'.repeat(40), base = 'b'.repeat(40), live = 'c'.repeat(40);
const ctx = { repository:repo, event:'workflow_dispatch', ref:'refs/heads/master', attempt:'1',
  actorId:'123', ownerId:'123', runId:'200', triggerSha:base, number:'396', head,
  startedAt:'2026-12-08T04:00:00Z', now:'2026-12-08T04:05:00Z' };
const permit = { number:396, head, base, live, artifact:'vault-2026-11-29',
  manifestSha256:'d'.repeat(64), liveIndexSha256:'e'.repeat(64), verifiedAt:'2026-12-08T03:59:00Z', expiresAt:'2026-12-08T06:00:00Z' };
const tag = (prefix,key,sha) => ({ ref:'refs/tags/'+prefix+'/'+key, object:{type:'commit',sha} });
const weeklyClaim = tag('aws-weekly-release','2026-12-06',head);
const weeklyDone = tag('aws-weekly-deployed','2026-12-06',live);
const manualClaim = tag('aws-weekly-release','manual-'+head,head);
const manualDone = tag('aws-weekly-deployed','manual-'+head,live);

test('manual context requires default master, owner, first attempt, exact inputs and bounded time', () => {
  assert.equal(typeof policy.manualIntent,'function');
  assert.equal(policy.manualIntent(ctx,permit)?.head,head);
  for (const override of [{actorId:'9'},{attempt:'2'},{ref:'refs/heads/dev'},{repository:'fork/repo'},
    {head:'dev'},{head:live},{number:'0396'},{number:'397'},{triggerSha:live},
    {startedAt:'junk'},{now:'2026-12-08T04:45:00Z'}])
    assert.equal(policy.manualIntent({...ctx,...override},permit),null,JSON.stringify(override));
  assert.equal(policy.manualIntent(ctx,undefined),null);
  for (const override of [{liveIndexSha256:''},{base:live},{expiresAt:'2026-12-08T04:01:00Z'},{manifestSha256:''},{live:''},{artifact:''}])
    assert.equal(policy.manualIntent(ctx,{...permit,...override}),null,JSON.stringify(override));
});

test('unresolved claims cross-block; only this run’s verified claim may be re-inspected', () => {
  assert.equal(typeof policy.releaseLedgerClear,'function');
  const ledger = { weeklyClaims:[weeklyClaim], weeklyDone:[], manualClaims:[], manualDone:[] };
  assert.equal(policy.releaseLedgerClear(ledger,null),false);
  assert.equal(policy.releaseLedgerClear({...ledger,weeklyDone:[weeklyDone],manualClaims:[manualClaim]},null),false);
  assert.equal(policy.releaseLedgerClear({...ledger,weeklyDone:[weeklyDone],manualClaims:[manualClaim]},
    {mode:'manual',key:head,head}),true);
  assert.equal(policy.releaseLedgerClear({...ledger,weeklyDone:[weeklyDone],manualClaims:[manualClaim],manualDone:[manualDone]},null),true);
  assert.equal(policy.releaseLedgerClear({...ledger,weeklyDone:[weeklyDone],manualDone:[manualDone]},null),false);
});

test('production workflow has a bounded form, retains the weekly trigger and cannot mark success before verification', () => {
  const yaml = readFileSync(new URL('../../../.github/workflows/deploy-frontend.yml',import.meta.url),'utf8');
  assert.match(yaml,/workflow_dispatch:/);
  assert.match(yaml,/pr_number:/);
  assert.match(yaml,/dev_sha:/);
  assert.match(yaml,/cron: '0 22 \* \* 0'/);
  assert.match(yaml,/group: aws-production-frontend\s+cancel-in-progress: false/);
  assert.match(yaml,/verify-live[\s\S]+\n  record:/);
});

test('production smoke rejects stale bytes and unexpected paths', async () => {
  const digest=createHash('sha256').update('release bytes').digest('hex');
  await policy.checkLiveBytes('/',digest,async ()=>new Response('release bytes'));
  await assert.rejects(policy.checkLiveBytes('/',digest,async ()=>new Response('old bytes')), /do not match/);
  await assert.rejects(policy.checkLiveBytes('/other',digest,async ()=>new Response('release bytes')), /Invalid/);
});
