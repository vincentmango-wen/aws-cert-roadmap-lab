import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { releaseLedgerClear } from '../manual-release-policy.mjs';
import { establishIntent, validateUpstream, assertControlPaths } from '../publish-existing-396.mjs';

const source = '203be5bf18ae6095b2c94f96a99360b56dacaacd';
const control = 'a'.repeat(40);
const base = '34e2dbefd1580bd1fd75a04cd27309ff2e8596c3';
const head = '996688268395b5895185b517f4d2837b145fef2c';
const tree = 'd5161f80c5ff544ea35292c6d970d59d21bd2b9f';
const previous = 'manual-recovery-48491804475-'+head;
const current = 'publish-existing-48502755877-'+source;
const repo = 'vincentmango-wen/aws-cert-roadmap-lab';
const checkRun = { id: 1234, run_attempt: 1, actor: { id: 123 }, event: 'workflow_dispatch',
  path: '.github/workflows/publish-existing-396.yml', head_branch: 'master', head_sha: control,
  created_at: '2026-12-10T09:05:00Z' };
const permit = { control, source, originalRunId: '48502755877', artifactId: '16381445536',
  baselineInventorySha256: 'b'.repeat(64),
  liveIndexSha256: '42ae848d5636868019c3dbaa96d8ed2012517c07642710b3131edfe4e0bb4c5b',
  policyEvidenceSha256: 'c'.repeat(64),
  verifiedAt: '2026-12-10T09:00:00Z', expiresAt: '2026-12-10T09:45:00Z' };
const context = { repository: repo, ref: 'refs/heads/master', attempt: '1', event: 'workflow_dispatch',
  ownerId: '123', actorId: '123', runId: '1234', sha: control, weekly: '',
  now: '2026-12-10T09:10:00Z' };
const upstream = {
  pull: {number:396, merged:true, merge_commit_sha:source,
    head:{sha:head,ref:'dev',repo:{full_name:repo}},base:{ref:'master',repo:{full_name:repo}}},
  commit:{sha:source,tree:{sha:tree},parents:[{sha:base},{sha:head}]},
  run:{id:48502755877, run_attempt:1, actor:{id:123},status:'completed',conclusion:'failure',
    event:'workflow_dispatch',head_branch:'master',head_sha:base,path:'.github/workflows/deploy-frontend.yml'},
  artifact:{id:16381445536, name:'weekly-frontend-48502755877-'+tree, size_in_bytes:17715184,
    digest:'sha256:5f0cd3327c7820c633cf039d2a43f5f9a012f50c084b6560afd09404275c9dce',
    expired:false,expires_at:'2026-12-24T08:16:39.000Z',
    workflow_run:{id:48502755877,head_sha:base,repository_id:1254376985,head_repository_id:1254376985}},
};
test('one owner, first attempt, exact protected ref and fresh permit only', () => {
  assert.equal(establishIntent(context,checkRun,permit).source,source);
  for (const edit of [{attempt:'2'}, {actorId:'124'}, {ref:'refs/heads/dev'}, {weekly:'true'},
    {sha:head}, {now:'2026-12-10T09:45:00Z'}]) assert.throws(()=>establishIntent({...context,...edit},checkRun,permit));
  assert.throws(()=>establishIntent(context,checkRun,{...permit,liveIndexSha256:'c'.repeat(64)}));
  assert.throws(()=>establishIntent(context,checkRun,{...permit,expiresAt:'2026-12-10T09:46:00Z'}));
});
test('rejects foreign, expired or unsealed GitHub evidence', () => {
  assert.doesNotThrow(()=>validateUpstream(upstream,context));
  for (const edit of [{artifact:{...upstream.artifact,expired:true}},
    {artifact:{...upstream.artifact,digest:'sha256:'+'0'.repeat(64)}},
    {run:{...upstream.run,head_sha:source}}, {commit:{...upstream.commit,parents:[{sha:head},{sha:base}]}},
    {pull:{...upstream.pull,merge_commit_sha:control}}]) assert.throws(()=>validateUpstream({...upstream,...edit},context));
});
test('control change permits only exact reviewed recovery paths', () => {
  assert.doesNotThrow(()=>assertControlPaths(['.github/workflows/publish-existing-396.yml']));
  assert.throws(()=>assertControlPaths(['.github/workflows/publish-existing-396.yml','frontend/src/content.ts']));
  assert.throws(()=>assertControlPaths(['.github/workflows/deploy-frontend.yml']));
});
const entry = (kind,key,sha) => ({ref:'refs/tags/aws-weekly-'+kind+'/'+key,object:{type:'commit',sha}});
test('only a matching distinct publish receipt reconciles the failed merged attempt', () => {
  const l={weeklyClaims:[],weeklyDone:[],
    manualClaims:[entry('release','manual-'+head,head),entry('release',previous,head)], manualDone:[],
    publishClaims:[entry('release',current,source)],publishDone:[]};
  assert.equal(releaseLedgerClear(l),false);
  l.publishDone.push(entry('deployed',current,source));
  assert.equal(releaseLedgerClear(l),true);
  assert.equal(releaseLedgerClear({...l,publishDone:[entry('deployed',current,head)]}),false);
  assert.equal(releaseLedgerClear({...l,manualDone:[entry('deployed',previous,source)]}),false);
  assert.equal(releaseLedgerClear({...l,manualClaims:l.manualClaims.slice(0,1)}),false);
  assert.equal(releaseLedgerClear({...l,weeklyClaims:[entry('release','2026-12-13',head)]}),false);
});
test('workflow is manual only and records only after verification', () => {
  const yaml=readFileSync(new URL('../../../.github/workflows/publish-existing-396.yml', import.meta.url),'utf8');
  assert.match(yaml,/on:\s+workflow_dispatch:/u);
  assert.doesNotMatch(yaml,/schedule:|pull_request_target:|--delete|s3 sync|\/merge/u);
  assert.match(yaml,/group: aws-production-frontend/u);
  assert.match(yaml,/needs: publish/u);
  assert.match(yaml,/needs\.publish\.result == 'success'/u);
  assert.match(yaml,/if: always\(\)/u);
});
