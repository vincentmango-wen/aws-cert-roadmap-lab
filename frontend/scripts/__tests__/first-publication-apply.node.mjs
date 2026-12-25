import test from 'node:test';
import assert from 'node:assert/strict';
import { CP_SEED, applyBatch, permittedInvocation } from '../first-publication-apply.mjs';

const copy = v => structuredClone(v);
const id = CP_SEED.last.id + 1;
const time = '2026-12-19T16:01:00Z';
const rel = { run: { id, created_at: time } };
const rec = { version: 1, id: 'new-id', date: '2026-12-20', completedAt: time,
  runId: id, jobId: 456, merge: 'a'.repeat(40), tree: 'b'.repeat(40) };

function harness(overrides = {}) {
  let checkpoint = copy(CP_SEED), rev = 1;
  let data;
  const writes = [];
  let seen = 0;
  return { writes, get checkpoint() { return copy(checkpoint); },
    args: { trigger: { id, createdAt: time },
      state: {
        async readCheckpoint() { return { value: copy(checkpoint), tag: String(rev) }; },
        async compareSet(tag, next) { assert.equal(tag, String(rev)); checkpoint = copy(next); rev++; return String(rev); },
        async persist(plan) { data = copy(plan); return 'f'.repeat(64); },
        async load() { return copy(data); },
      },
      async collect() { return { evidence: { version: 1, releases: [rel] }, receipts: [rec] }; },
      async verify(plan) { assert.equal(plan.receipts[0].date, rec.date); },
      async put({ key, ifNoneMatch }) { writes.push(key); assert.equal(ifNoneMatch, '*'); return ++seen === 1 ? 200 : 412; },
      async getReceipt() { return copy(rec); },
      ...overrides,
    }
  };
}

test('start disabled, require exact repo/ref, first attempt and source types; manual recovery cannot originate from PR', () => {
  const e = { flag:'true', repository:'vincentmango-wen/aws-cert-roadmap-lab', ref:'refs/heads/master',
    sha:'a'.repeat(40), event:'workflow_run', ownAttempt:'1', payload:{ action:'completed', workflow_run:{ id, path:'.github/workflows/deploy-frontend.yml', event:'workflow_dispatch', run_attempt:1, head_branch:'master' } } };
  assert.equal(permittedInvocation(e), id);
  for (const overrides of [{flag:'false'},{repository:'other/fork'},{ref:'refs/heads/dev'},{ownAttempt:'2'},
    {event:'schedule'},{event:'pull_request'},{payload:{...e.payload,workflow_run:{ ...e.payload.workflow_run,run_attempt:2 }}},
    {payload:{...e.payload,workflow_run:{...e.payload.workflow_run,event:'schedule'}}}]) {
    assert.throws(() => permittedInvocation({...e,...overrides}));
  }
  assert.equal(permittedInvocation({...e,event:'workflow_dispatch',payload:{inputs:{source_run_id:String(id)}}}),id);
});

test('persists first Taipei date, runs conditional receipt, reads exact public body and advances checkpoint', async () => {
  const h = harness();
  assert.deepEqual(await applyBatch(h.args), { outcome:'applied', created:1, existing:0 });
  assert.deepEqual(h.writes,['v1/new-id.json']);
  assert.deepEqual(h.checkpoint.last,{id,createdAt:time});
  assert(h.checkpoint.known.includes('new-id'));
  assert.equal(h.checkpoint.pending,null);
  assert.deepEqual(await applyBatch(h.args), { outcome:'already-verified', created:0, existing:0 });
  assert.equal(h.writes.length,1);
});

test('uncertain return from first put leaves pending checkpoint; same sealed evidence resumes on 412', async () => {
  let first=true, h;
  h=harness({async put({key}) { h.writes.push(key); if(first){first=false; throw new Error('connection lost');} return 412; }});
  await assert.rejects(applyBatch(h.args), /connection lost/);
  assert.equal(h.checkpoint.last.id,CP_SEED.last.id);
  assert.equal(h.checkpoint.pending.runId,id);
  h.args.collect=()=>assert.fail('resume must not replace original evidence');
  assert.deepEqual(await applyBatch(h.args), {outcome:'applied',created:0,existing:1});
});

test('412 requires exact immutable public receipt; mismatch does not advance', async () => {
  const h=harness({async put(){return 412;},async getReceipt(){return {...rec,date:'2026-12-21'};}});
  await assert.rejects(applyBatch(h.args), /receipt differs/);
  assert.equal(h.checkpoint.last.id,CP_SEED.last.id);
  assert(h.checkpoint.pending);
});

test('409 gets one retry; a second conflict stops before checkpoint advancement', async () => {
  let calls=0;
  const h=harness({async put(){calls++;return 409;}});
  await assert.rejects(applyBatch(h.args), /conditional put not confirmed/);
  assert.equal(calls,2);
  assert.equal(h.checkpoint.last.id,CP_SEED.last.id);
});

test('false eligibility or an unverified artifact prevents writes and pending reservation', async () => {
  const h=harness({async collect(){throw new Error('missing evidence');}});
  await assert.rejects(applyBatch(h.args), /missing evidence/);
  assert.equal(h.checkpoint.pending,null);
  assert.deepEqual(h.writes,[]);
});

test('known historical IDs never rewritten', async () => {
  const h=harness({async collect(){return {evidence:{version:1,releases:[rel]},receipts:[{...rec,id:CP_SEED.known[0]}]};}, async getReceipt(){assert.fail('known receipt is not repaired or re-dated');}});
  assert.deepEqual(await applyBatch(h.args),{outcome:'applied',created:0,existing:0});
  assert.equal(h.writes.length,0);
});

test('real sealed trilingual ZIP survives partial apply; same immutable plan resumes without GitHub download', async t => {
  const { execFileSync } = await import('node:child_process');
  const { createHash } = await import('node:crypto');
  const { mkdtemp, readFile, writeFile, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { attestSource, runWrite } = await import('../first-publication-apply.mjs');
  const dir = await mkdtemp(join(tmpdir(), 'first-publication-apply-fixture-'));
  t.after(() => rm(dir, { recursive:true, force:true }));
  const zip = join(dir,'artifact.zip'), zipB = join(dir,'artifact-b.zip');
  const makeZIP = (filename, second) => execFileSync('python3',['-c',`
import io, sys, tarfile, zipfile
slugs = ("first-opaque", sys.argv[2])
data = ''.join(f'<article id="announcement:{slug}" data-first-publication-id="{slug}"></article>' for slug in slugs).encode()
payload = io.BytesIO()
with tarfile.open(fileobj=payload, mode="w") as tar:
    for name in ("updates.html", "en/updates.html", "zh/updates.html"):
        entry = tarfile.TarInfo(name)
        page = data + b" " * (13 * 1024 * 1024) if name == "updates.html" and sys.argv[2] == "third-opaque" else data
        entry.size = len(page)
        tar.addfile(entry, io.BytesIO(page))
with zipfile.ZipFile(sys.argv[1], "w") as arc:
    arc.writestr("frontend.tar", payload.getvalue())
`,filename,second]);
  makeZIP(zip,'second-opaque');
  makeZIP(zipB,'third-opaque');
  const zipBytes = await readFile(zip), zipBytesB = await readFile(zipB);
  const fhash = bytes => createHash('sha256').update(bytes).digest('hex');
  const base = '7'.repeat(40), head = '8'.repeat(40), tree = '9'.repeat(40), merge = 'a'.repeat(40);
  const headB = 'b'.repeat(40), treeB = 'c'.repeat(40), mergeB = 'd'.repeat(40);
  const repository = { id:12, full_name:'vincentmango-wen/aws-cert-roadmap-lab' };
  const workflow = { id:34, path:'.github/workflows/deploy-frontend.yml' };
  const run = { id, workflow_id:workflow.id, path:workflow.path, repository, head_repository:repository,
    status:'completed', conclusion:'success', event:'workflow_dispatch', run_attempt:1,
    head_branch:'master', head_sha:base, created_at:'2026-12-19T15:47:01Z' };
  const runB = {...run, id:id+1, head_sha:merge, created_at:'2026-12-20T15:47:00Z'};
  const items = ['deploy-frontend','record'].map((name,n)=>({ id:500+n, name, run_id:id,
    status:'completed', conclusion:'success', head_sha:base, started_at:'2026-12-19T15:58:00Z', completed_at:time }));
  const served = { name:'Verify served frontend against the release artifact', number:10, status:'completed', conclusion:'success',
    started_at:'2026-12-19T16:00:00Z', completed_at:'2026-12-19T16:00:30Z' };
  const itemsB = items.map(row=>({...row,id:row.id+10,run_id:id+1,head_sha:merge,
    started_at:'2026-12-20T15:58:00Z',completed_at:'2026-12-20T16:01:00Z'}));
  const stepsB = [{...served,started_at:'2026-12-20T16:00:00Z',completed_at:'2026-12-20T16:00:30Z'}];
  let sourceRerun = false, simulateB = false, unrecordedA = false, expiredA = false;
  let steps = [served];
  const api = async p => {
    if (p === '') return repository;
    if (p === 'actions/workflows/deploy-frontend.yml') return workflow;
    if (p === `actions/runs/${id}`) return sourceRerun ? {...run,run_attempt:2} : run;
    if (p === `actions/runs/${id+1}` && simulateB) return runB;
    if (p === `actions/runs/${id}/attempts/1/jobs?per_page=100`) return { total_count:2,
      jobs:[{...items[0],steps}, unrecordedA ? {...items[1],conclusion:'skipped'} : items[1]] };
    if (p === `actions/runs/${id+1}/attempts/1/jobs?per_page=100` && simulateB) return { total_count:2,
      jobs:[{...itemsB[0],steps:stepsB},itemsB[1]] };
    if (p.startsWith(`actions/workflows/${workflow.id}/runs?`)) return simulateB
      ? { total_count:2, workflow_runs:[run,runB] } : { total_count:1, workflow_runs:[run] };
    if (p === `actions/runs/${id}/artifacts?per_page=100`) {
      assert(!expiredA,'expired committed archive must not be requested');
      return { total_count:1, artifacts:[{
        id:100, size_in_bytes:zipBytes.length, digest:'sha256:'+fhash(zipBytes),
        name:`weekly-frontend-${id}-${tree}`, expired:false, expires_at:'2099-01-01T00:00:00Z',
        workflow_run:{ id, head_sha:base, repository_id:repository.id },
      }] };
    }
    if (p === `actions/runs/${id+1}/artifacts?per_page=100` && simulateB) return { total_count:1, artifacts:[{
      id:101, size_in_bytes:zipBytesB.length, digest:'sha256:'+fhash(zipBytesB),
      name:`weekly-frontend-${id+1}-${treeB}`, expired:false, expires_at:'2099-01-01T00:00:00Z',
      workflow_run:{ id:id+1, head_sha:merge, repository_id:repository.id },
    }] };
    if (p === 'git/ref/heads/master') return { ref:'refs/heads/master', object:{ type:'commit', sha:simulateB ? mergeB : merge } };
    if (p === `git/commits/${mergeB}`) return {sha:mergeB,parents:[{sha:merge},{sha:headB}],tree:{sha:treeB}};
    if (p === `git/commits/${merge}`) return { sha:merge, parents:[{sha:base},{sha:head}], tree:{sha:tree} };
    if (p === `git/ref/tags/aws-weekly-release/manual-${head}`) return { ref:`refs/tags/aws-weekly-release/manual-${head}`, object:{type:'commit',sha:head} };
    if (p === `git/ref/tags/aws-weekly-deployed/manual-${head}`) return { ref:`refs/tags/aws-weekly-deployed/manual-${head}`,object:{type:'commit',sha:merge} };
    if (p === `git/ref/tags/aws-weekly-release/manual-${headB}`) return {ref:`refs/tags/aws-weekly-release/manual-${headB}`,object:{type:'commit',sha:headB}};
    if (p === `git/ref/tags/aws-weekly-deployed/manual-${headB}`) return {ref:`refs/tags/aws-weekly-deployed/manual-${headB}`,object:{type:'commit',sha:mergeB}};
    assert.fail(`unexpected fixture call ${p}`);
  };
  const stateKey = 'controller/v1/checkpoint.json';
  const stored = new Map([[stateKey, Buffer.from(JSON.stringify(CP_SEED))]]);
  const receipt = new Map();
  const tag = key => `"${fhash(stored.get(key))}"`;
  const stateCommand = async (op,key,args) => {
    if (op === 'get-object') {
      assert(stored.has(key),key); await writeFile(args.at(-1),stored.get(key));
      return {status:200,details:{ETag:tag(key)}};
    }
    assert.equal(op,'put-object');
    if (key === stateKey) assert.equal(args[args.indexOf('--if-match')+1],tag(key));
    else {
      assert.match(key,/^evidence\/v1\/[a-f0-9]{64}\/(?:release-\d+\.zip|manifest\.json)$/);
      assert.equal(args[args.indexOf('--if-none-match')+1],'*');
      if (stored.has(key)) return {status:412};
    }
    stored.set(key,await readFile(args[args.indexOf('--body')+1]));
    return {status:200,details:{ETag:tag(key)}};
  };
  let interrupted = false, downloadCount=0;
  const source = await attestSource(api,id);
  for (const broken of [[], [{...served,conclusion:'skipped'}], [{...served,conclusion:'failure'}],
    [{...served,started_at:'2026-12-19T15:00:00Z'}]]) {
    steps=broken;
    await assert.rejects(attestSource(api,id),/deployed job steps|live-site verification/);
  }
  steps=[served];
  const reports = [];
  const d = { api, source, directory:dir, stateCommand, report: line => reports.push(line),
    async download(artifact,filename,count) {
      assert([100,101].includes(artifact));
      const bytes = artifact===100 ? zipBytes : zipBytesB;
      assert.equal(count,bytes.length);
      downloadCount++; await writeFile(filename,bytes);
    },
    async receiptCommand(op,key,args) {
      assert.equal(op,'put-object');
      assert.equal(args[args.indexOf('--if-none-match')+1],'*');
      if (stored.has(key)) assert.fail('receipt key must never reach the state principal');
      if (key === 'v1/second-opaque.json' && interrupted) { interrupted=false; throw new Error('simulated unknown write'); }
      if (receipt.has(key)) return {status:412};
      receipt.set(key,JSON.parse(await readFile(args[args.indexOf('--body')+1],'utf8')));
      return {status:200};
    },
    async getReceipt(id) { return receipt.get(`v1/${id}.json`); },
  };
  simulateB=true;
  let later = await attestSource(api,id+1);
  unrecordedA=true;
  await assert.rejects(runWrite({...d,source:later}),/Unresolved deployment in earlier run/);
  assert.equal(receipt.size,0);
  assert.equal(stored.size,1);
  unrecordedA=false;
  assert.deepEqual(await runWrite({...d,source:later}),{outcome:'applied',created:3,existing:0});
  const warningLines = reports.filter(line => line.startsWith('Capacity warning'));
  assert.equal(warningLines.length,1,'one warning per run/size despite independent re-verification');
  assert.match(warningLines[0],new RegExp(`run ${id+1} HTML-ja [0-9]+/16777216 bytes$`));
  assert.deepEqual(Object.keys(receipt.get('v1/third-opaque.json')).sort(),
    ['completedAt','date','id','jobId','merge','runId','tree','version']);
  assert.equal(receipt.get('v1/first-opaque.json').date,'2026-12-20');
  assert.equal(receipt.get('v1/third-opaque.json').date,'2026-12-21');
  assert.equal(downloadCount,2);
  simulateB=false;
  stored.clear(); receipt.clear(); downloadCount=0; interrupted=true;
  stored.set(stateKey,Buffer.from(JSON.stringify(CP_SEED)));
  await assert.rejects(runWrite(d),/simulated unknown write/);
  assert.equal(downloadCount,1);
  assert.equal(receipt.get('v1/first-opaque.json').date,'2026-12-20');
  let cp = JSON.parse(stored.get(stateKey));
  assert.equal(cp.last.id, CP_SEED.last.id);
  assert.equal(cp.pending.runId,id);
  assert(stored.has(`evidence/v1/${cp.pending.manifest}/manifest.json`));
  assert(stored.has(`evidence/v1/${cp.pending.manifest}/release-${id}.zip`));
  sourceRerun = true;
  await assert.rejects(runWrite(d),/first-attempt source run/);
  assert.equal(receipt.size,1);
  sourceRerun = false;
  steps=[{...served,completed_at:'2026-12-19T16:00:25Z'}];
  await assert.rejects(runWrite(d),/Saved source proof has changed/);
  assert.equal(receipt.size,1);
  steps=[served];
  assert.deepEqual(await runWrite(d),{outcome:'applied',created:1,existing:1});
  assert.equal(downloadCount,1);
  cp = JSON.parse(stored.get(stateKey));
  assert.equal(cp.last.id,id);
  assert.equal(cp.pending,null);
  assert.equal(receipt.size,2);
  assert.deepEqual(await runWrite(d),{outcome:'already-verified',created:0,existing:0});
  expiredA=true; simulateB=true;
  later=await attestSource(api,id+1);
  assert.deepEqual(await runWrite({...d,source:later}),{outcome:'applied',created:1,existing:0});
  assert.equal(receipt.get('v1/third-opaque.json').date,'2026-12-21');
  assert.equal(downloadCount,2,'successor fetched only its own archive; committed earlier ZIP expiry is irrelevant');
});

test('lost private checkpoint reservation performs no receipt put', async () => {
  const h=harness();
  h.args.state.compareSet=async()=>{ throw new Error('stale checkpoint ETag'); };
  await assert.rejects(applyBatch(h.args),/stale checkpoint ETag/);
  assert.deepEqual(h.writes,[]);
  assert.equal(h.checkpoint.pending,null);
});

test('late proof or protected ref drift preserves pending reservation before any receipt put', async () => {
  const h=harness({async verifyBeforeWrite(){throw new Error('protected ref drift');}});
  await assert.rejects(applyBatch(h.args),/protected ref drift/);
  assert.deepEqual(h.writes,[]);
  assert.equal(h.checkpoint.pending.runId,id);
});

test('public read-back uses canonical same-origin JSON route and never follows redirect', async () => {
  const { publicReceipt } = await import('../first-publication-apply.mjs');
  async function response(url, options) {
    assert.equal(url,'https://www.aws-cert-roadmap-lab.com/.well-known/first-publication/v1/new-id.json');
    assert.equal(options.redirect,'error');
  }
  assert.deepEqual(await publicReceipt('new-id', async (url, opts) => {
    await response(url,opts); return new Response(JSON.stringify(rec), {headers:{'Content-Type':'application/json'}});
  }),rec);
  await assert.rejects(publicReceipt('new-id',async()=>new Response('<!doctype html>',{headers:{'Content-Type':'text/html'}})),/read-back not confirmed/);
  await assert.rejects(publicReceipt('new-id',async()=>new Response(' '.repeat(4097),{headers:{'Content-Type':'application/json'}})),/size bound/);
  await assert.rejects(publicReceipt('../x',()=>assert.fail('malformed IDs never fetched')),/Invalid publication/);
});

test('sealed artifact reader does not send the GitHub token to storage or accept another origin', async t => {
  const { sourceReadOnly } = await import('../first-publication-apply.mjs');
  const { mkdtemp, readFile, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = await mkdtemp(join(tmpdir(),'receipt-http-fixture-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const seen = [], blob = 'https://valid.blob.core.windows.net/archive?signature=opaque';
  const client = sourceReadOnly('fixture-token', async (url, options) => {
    seen.push(String(url));
    if (seen.length===1) {
      assert.equal(options.headers.Authorization,'Bearer fixture-token');
      assert.equal(options.redirect,'manual');
      return new Response(null,{status:302,headers:{Location:blob}});
    }
    assert.equal(String(url),blob);
    assert.equal(options.headers,undefined);
    assert.equal(options.redirect,'error');
    return new Response('zip');
  });
  const path=join(dir,'fixture.zip');
  await client.download(2,path,3);
  assert.equal(await readFile(path,'utf8'),'zip');
  assert.equal(seen.length,2);
  const outside=sourceReadOnly('fixture-token',async ()=>new Response(null,{status:302,headers:{Location:'https://example.invalid/archive'}}));
  await assert.rejects(outside.download(2,join(dir,'blocked.zip'),3),/Unexpected artifact storage origin/);
});
