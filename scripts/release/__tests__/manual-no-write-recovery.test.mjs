import { test } from 'node:test';
import assert from 'node:assert/strict';
import { manualIntent, releaseLedgerClear, claimMatches, slot, validManual } from '../manual-release-policy.mjs';

const head='996688268395b5895185b517f4d2837b145fef2c';
const base='a'.repeat(40);
const run='48491804475';
const original='manual-'+head;
const recovery='manual-recovery-'+run+'-'+head;
const tag=(namespace,key,sha=head)=>({ref:'refs/tags/aws-weekly-'+namespace+'/'+key,object:{type:'commit',sha}});
const oldClaim=tag('release',original);
const recoveryClaim=tag('release',recovery);
const ledger=(claims=[oldClaim],done=[],weeklyClaims=[])=>({manualClaims:claims,manualDone:done,weeklyClaims,weeklyDone:[]});
const ctx={repository:'vincentmango-wen/aws-cert-roadmap-lab',event:'workflow_dispatch',ref:'refs/heads/master',
  attempt:'1',actorId:'123',ownerId:'123',runId:'100',recoveryRunId:run,number:'396',triggerSha:base,head,
  startedAt:'2026-12-10T15:00:00Z',now:'2026-12-10T15:05:00Z'};
const permit={number:396,base,head,live:'b'.repeat(40),artifact:'fixture',
  recoveryRunId:run,manifestSha256:'c'.repeat(64),liveIndexSha256:'d'.repeat(64),
  verifiedAt:'2026-12-10T14:59:00Z',expiresAt:'2026-12-10T15:45:00Z'};

test('only the approved incident and exact explicit attestation select the distinct recovery slot', ()=>{
  const intent=manualIntent(ctx,permit);
  assert.equal(intent?.window,recovery);
  assert.equal(validManual(intent),true);
  assert.deepEqual(slot(intent),{mode:'manual',key:recovery.slice('manual-'.length)});
  assert.equal(manualIntent({...ctx,recoveryRunId:'48491804476'},{...permit,recoveryRunId:'48491804476'}),null);
  assert.equal(manualIntent({...ctx,recoveryRunId:''},permit),null);
  assert.equal(manualIntent(ctx,{...permit,recoveryRunId:undefined}),null);
  assert.equal(manualIntent({...ctx,number:'395'},{...permit,number:395}),null);
  assert.equal(manualIntent({...ctx,head:base},{...permit,head:base}),null);
  assert.equal(manualIntent({...ctx,runId:run},permit),null);
  assert.equal(manualIntent({...ctx,event:'schedule'},permit),null);
  assert.equal(manualIntent({...ctx,attempt:'2'},permit),null);
  assert.equal(manualIntent({...ctx,actorId:'987'},permit),null);
  assert.equal(manualIntent({...ctx,now:'2026-12-10T15:30:00Z'},permit),null);
});

test('the audited old claim stays archived and is never accepted as a deployment receipt', ()=>{
  assert.equal(releaseLedgerClear(ledger()),true);
  assert.equal(claimMatches(ledger(),{head,window:original}),false);
  assert.equal(releaseLedgerClear(ledger([tag('release',original,base)])),false);
  assert.equal(releaseLedgerClear(ledger([oldClaim],[tag('deployed',original,base)])),false);
  assert.equal(releaseLedgerClear(ledger([oldClaim,tag('release','manual-'+base,base)])),false);
  assert.equal(releaseLedgerClear(ledger([oldClaim],[],[tag('release','2026-12-06',base)])),false);
});

test('only the distinct confirmed recovery claim can advance; an incomplete new attempt blocks again', ()=>{
  const candidate=manualIntent(ctx,permit);
  assert.ok(candidate);
  const own={...slot(candidate),head};
  assert.equal(claimMatches(ledger(),candidate),false);
  assert.equal(releaseLedgerClear(ledger([recoveryClaim]),own),false);
  assert.equal(releaseLedgerClear(ledger([oldClaim,recoveryClaim])),false);
  assert.equal(releaseLedgerClear(ledger([oldClaim,recoveryClaim]),own),true);
  assert.equal(claimMatches(ledger([oldClaim,recoveryClaim]),candidate),true);
  const completed=ledger([oldClaim,recoveryClaim],[tag('deployed',recovery,base)]);
  assert.equal(releaseLedgerClear(completed),true);
  assert.equal(claimMatches(completed,candidate),false);
  const wrong=tag('release','manual-recovery-48111111111-'+head);
  assert.equal(releaseLedgerClear(ledger([oldClaim,wrong]),own),false);
});
