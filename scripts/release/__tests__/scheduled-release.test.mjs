import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { changedFiles, selectCandidate, sameCandidate, mergeApproved, authorizeDeploy, priorClaimsComplete, releaseWindow, trustsReview, successfulCheck } from '../weekly-production.mjs';

const repo = 'vincentmango-wen/aws-cert-roadmap-lab';
const [base, head, synthetic, tree, merged, other] = ['a','b','c','d','e','f'].map(c => c.repeat(40));
const digest = '9'.repeat(64);
const now = '2026-12-06T22:00:00Z';
const window = '2026-12-07';
const context = { repository: repo, event: 'schedule', ref: 'refs/heads/master', attempt: '1', triggerSha:base, now };
const pr = { number: 393, state: 'open', draft: false, mergeable: true, merge_commit_sha: synthetic,
  created_at: '2026-12-04T00:00:00Z', user: { login: 'author' },
  head: { ref: 'dev', sha: head, repo: { full_name: repo } },
  base: { ref: 'master', sha: base, repo: { full_name: repo } } };
const gitCommit = { sha: synthetic, parents: [{sha: base}, {sha: head}], tree: {sha: tree} };
const ready = { context, candidates: [pr], base, head, gitCommit,
  files: [{filename: 'frontend/src/change.ts'}], approval: true, checks: true };
const candidate = { number: 393, head, base, synthetic, tree, window };
const artifact = { tree, digest };
const receipt = { candidate, merged, digest };
const actual = { sha: merged, parents: [{sha: base}, {sha: head}], tree: {sha: tree} };
const review = { id: 1, state: 'APPROVED', commit_id: head, submitted_at: '2026-12-05T00:00:00Z',
  user: {login: 'reviewer', type: 'User'}, author_association: 'OWNER' };
const run = { id: 3, event: 'pull_request', head_branch: 'dev', head_sha: head,
  head_repository: {full_name: repo}, status: 'completed', conclusion: 'success',
  created_at: '2026-12-05T00:01:00Z', updated_at: '2026-12-05T00:05:00Z',
  pull_requests: [{number:393, base:{sha:base}, head:{sha:head}}] };

test('only the trusted, in-window, unretried schedule selects one exact candidate', () => {
  assert.deepEqual(selectCandidate(ready), candidate);
  for (const c of [{event:'pull_request'},{ref:'refs/heads/dev'},{attempt:'2'},
    {repository:'other/repo'},{triggerSha:other},{now:'2026-12-06T22:30:00Z'}])
    assert.equal(selectCandidate({...ready,context:{...context,...c}}), null);
  assert.equal(releaseWindow('2026-12-06T22:29:59Z'), window);
  assert.equal(releaseWindow('2026-12-06T21:59:59Z'), null);
});

test('empty, ambiguous, unreviewed, red, stale, conflict and disallowed paths skip', () => {
  for (const patch of [{candidates:[]},{candidates:[pr,pr]}, {candidates:[{...pr,draft:true}]},
    {candidates:[{...pr,mergeable:false}]},{approval:false},{checks:false},{base:other},{head:other},
    {gitCommit:{...gitCommit,parents:[{sha:other},{sha:head}]}},
    {files:[]},{files:[{filename:'docs/example.md'}]},
    {files:[{filename:'frontend/a'},{filename:'.github/workflows/ci.yml'}]}])
    assert.equal(selectCandidate({...ready,...patch}), null);
  assert.equal(sameCandidate(candidate,{...candidate,base:other}),false);
});

test('complete Git inventory admits a large frontend change but blocks a late control path', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'weekly-inventory-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  git('init', '-q');
  git('config', 'user.name', 'Release test');
  git('config', 'user.email', 'release-test@example.test');
  mkdirSync(join(cwd, 'frontend'));
  mkdirSync(join(cwd, 'scripts/release'), { recursive: true });
  writeFileSync(join(cwd, 'scripts/release/z.mjs'), 'existing control file');
  git('add', '.');
  git('commit', '-qm', 'base');
  const localBase = git('rev-parse', 'HEAD');
  for (let i = 0; i < 802; i++) writeFileSync(join(cwd, 'frontend', i + '.txt'), 'new');
  git('add', '.');
  git('commit', '-qm', 'large frontend change');
  const paths = () => changedFiles(localBase, git('rev-parse', 'HEAD'), git('rev-parse', 'HEAD^{tree}'), cwd);
  const files = paths();
  assert.equal(files.length, 802);
  assert.deepEqual(selectCandidate({ ...ready, files }), candidate);
  assert.throws(() => changedFiles(localBase, git('rev-parse', 'HEAD'), other, cwd));
  assert.throws(() => changedFiles(other, git('rev-parse', 'HEAD'), git('rev-parse', 'HEAD^{tree}'), cwd));
  renameSync(join(cwd, 'scripts/release/z.mjs'), join(cwd, 'frontend/moved.mjs'));
  git('add', '-A');
  git('commit', '-qm', 'move out of a protected directory');
  const protectedFiles = paths();
  assert.equal(protectedFiles.length, 804);
  assert.deepEqual(protectedFiles.at(-1), { filename: 'scripts/release/z.mjs' });
  assert.equal(selectCandidate({ ...ready, files: protectedFiles }), null);
});

test('independent human approval must cover the exact head, with blocking review respected', () => {
  assert.equal(trustsReview([review],pr,now),true);
  for (const item of [{...review,commit_id:other}, {...review,user:{login:'author',type:'User'}},
    {...review,user:{login:'robot',type:'Bot'}},{...review,author_association:'NONE'},
    {...review,submitted_at:'2026-12-06T22:00:01Z'}]) assert.equal(trustsReview([item],pr,now),false);
  const blocker={...review,id:2,user:{login:'second',type:'User'},state:'CHANGES_REQUESTED'};
  assert.equal(trustsReview([review,blocker],pr,now),false);
  assert.equal(trustsReview([review,{...review,id:2,state:'DISMISSED'}],pr,now),false);
});

test('CI must be a completed success for the same PR, base and head, not an older run or a push', () => {
  assert.equal(successfulCheck([run],candidate,pr.created_at,now),true);
  for (const item of [{...run,event:'push'},{...run,pull_requests:[]},{...run,
    pull_requests:[{number:393,base:{sha:other},head:{sha:head}}]}, {...run,updated_at:'2026-12-06T22:00:01Z'}])
    assert.equal(successfulCheck([item],candidate,pr.created_at,now),false);
  assert.equal(successfulCheck([run,{...run,id:4,status:'in_progress'}],candidate,pr.created_at,now),false);
});

function fake(options={}) {
  const events=[];
  return { events, ports: {
    now:()=>options.now??now,
    inspect:async()=>{events.push('inspect');return options.candidate??candidate},
    claim:async()=>{events.push('claim');return options.claim??true},
    merge:async(number,sha)=>{events.push('merge');assert.equal(number,393);assert.equal(sha,head);
      if(options.error) throw Error('connection lost');return {merged:true,sha:merged}},
    reconcile:async()=>{events.push('reconcile');return options.actual??actual},
  }};
}

test('one scheduled merge yields the confirmed SHA, not the schedule SHA, for one deploy', async () => {
  const f=fake();
  assert.deepEqual(await mergeApproved(candidate,artifact,true,f.ports),receipt);
  assert.deepEqual(f.events,['inspect','claim','inspect','merge','reconcile']);
  assert.equal(authorizeDeploy(receipt,actual,merged,artifact,now,true),true);
  assert.equal(authorizeDeploy(receipt,actual,base,artifact,now,true),false);
});

test('a duplicate, clock expiry, disabled control or stale candidate never calls merge', async () => {
  for(const opt of [{claim:false},{now:'2026-12-06T22:30:00Z'},{candidate:{...candidate,base:other}},{disabled:true}]) {
    const f=fake(opt);
    await assert.rejects(mergeApproved(candidate,artifact,!opt.disabled,f.ports));
    assert.ok(!f.events.includes('merge'));
  }
});

test('wrong parents, ambiguous merge or wrong artifact never authorize AWS', async () => {
  for(const opt of [{error:true},{actual:{...actual,parents:[{sha:other},{sha:head}]}},{actual:{...actual,tree:{sha:other}}}]) {
    const f=fake(opt);await assert.rejects(mergeApproved(candidate,artifact,true,f.ports));
    assert.equal(f.events.filter(x=>x==='merge').length,1);
  }
  assert.equal(authorizeDeploy(receipt,actual,merged,{...artifact,digest:'8'.repeat(64)},now,true),false);
  assert.equal(authorizeDeploy(receipt,actual,merged,artifact,'2026-12-06T22:30:00Z',true),false);
  assert.equal(authorizeDeploy(receipt,actual,merged,artifact,now,false),false);
});

test('empty GitHub PR association requires the successful same-run git-parent proof', () => {
  const empty = {...run,pull_requests:[]};
  const job = {run_id:run.id,status:'completed',conclusion:'success',
    steps:[{name:'Reviewed base ' + base,conclusion:'success'}]};
  assert.equal(successfulCheck([empty],candidate,pr.created_at,now,[job]),true);
  assert.equal(successfulCheck([empty],candidate,pr.created_at,now,[{...job,run_id:7}]),false);
  assert.equal(successfulCheck([empty],candidate,pr.created_at,now,[{...job,steps:[{name:'Reviewed base ' + other,conclusion:'success'}]}]),false);
});

test('an unconfirmed prior weekly claim blocks a subsequent writer until reconciled', () => {
  const claim = (date) => ({ref:'refs/tags/aws-weekly-release/'+date,object:{sha:head}});
  const done = (date) => ({ref:'refs/tags/aws-weekly-deployed/'+date,object:{sha:merged}});
  assert.equal(priorClaimsComplete([claim('2026-11-29')],[],window),false);
  assert.equal(priorClaimsComplete([claim('2026-11-29')],[done('2026-11-29')],window),true);
  assert.equal(priorClaimsComplete([claim(window)],[],window),true);
  assert.equal(priorClaimsComplete([claim('2026-12-13')],[],window),false);
  assert.equal(priorClaimsComplete([claim('bad')],[],window),false);
});
