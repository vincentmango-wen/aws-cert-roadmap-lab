import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

function fakeServices() {
  const now='2026-12-06T14:00:00Z';
  const NativeDate=Date;
  globalThis.Date=class extends NativeDate {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return NativeDate.parse(now); }
  };
  const repo='vincentmango-wen/aws-cert-roadmap-lab';
  const [base,head,synthetic,tree,merged]=['a','b','c','d','e'].map(x=>x.repeat(40));
  const master=['deploy','record'].includes(process.env.PHASE) ? merged : base;
  let mergedHere=false;
  const pull={number:393,state:'open',draft:false,mergeable:true,merge_commit_sha:synthetic,
    created_at:'2026-12-05T00:00:00Z',user:{login:'author'},
    head:{sha:head,ref:'dev',repo:{full_name:repo}},base:{sha:base,ref:'master',repo:{full_name:repo}}};
  const pack=(data,status=200)=>new Response(JSON.stringify(data),{status});
  globalThis.fetch=async (url,req) => {
    const u=new URL(url);
    if(u.origin!=='https://api.github.com'||!u.pathname.startsWith('/repos/'+repo+'/')) throw Error('Unexpected route');
    const path=u.pathname.slice(7+repo.length);
    if(req.method==='POST'&&path==='/git/refs') {
      assertBody(req.body,process.env.PHASE==='record' ?
        {ref:'refs/tags/aws-weekly-deployed/2026-12-06',sha:merged} :
        {ref:'refs/tags/aws-weekly-release/2026-12-06',sha:head});
      return pack({},201);
    }
    if(req.method==='PUT'&&path==='/pulls/393/merge') {
      assertBody(req.body,{sha:head,merge_method:'merge'});
      if(mergedHere) throw Error('Unexpected repeated merge');
      mergedHere=true;
      return pack({merged:true,sha:merged});
    }
    if(req.method!=='GET') throw Error('Unexpected mutation');
    if(path.startsWith('/git/matching-refs/tags/aws-weekly-')) return pack([]);
    if(path==='/pulls') return pack([{number:393}]);
    if(path==='/pulls/393') return pack(mergedHere ? {...pull,merged:true,merge_commit_sha:merged} : pull);
    if(path==='/git/ref/heads/master') return pack({object:{sha:mergedHere ? merged : master}});
    if(path==='/git/ref/heads/dev') return pack({object:{sha:head}});
    if(path==='/git/commits/'+synthetic || path==='/git/commits/'+merged) return pack({
      sha:path.split('/').at(-1),tree:{sha:tree},parents:[
        {sha:process.env.WRONG_PARENT==='yes' && path.endsWith(merged) ? synthetic : base},{sha:head}]});
    if(path==='/compare/'+base+'...'+synthetic) return pack({files:process.env.NO_FILES==='yes'?[]:[{filename:'frontend/src/example.ts'}]});
    if(path==='/pulls/393/reviews') return pack([{id:1,state:'APPROVED',commit_id:head,
      submitted_at:'2026-12-05T01:00:00Z',user:{login:'reviewer',type:'User'},author_association:'OWNER'}]);
    if(path==='/actions/workflows/ci.yml/runs') return pack({workflow_runs:[{
      id:11,event:'pull_request',head_sha:head,head_branch:'dev',head_repository:{full_name:repo},
      created_at:'2026-12-05T01:30:00Z',updated_at:'2026-12-05T01:40:00Z',
      status:'completed',conclusion:'success',pull_requests:[]}]});
    if(path==='/actions/runs/11/jobs') return pack({jobs:[{
      run_id:11,status:'completed',conclusion:'success',steps:[{name:'Reviewed base '+base,conclusion:'success'}]}]});
    throw Error('Unexpected endpoint ' + path);
  };
  function assertBody(input,expected) {
    if(JSON.stringify(JSON.parse(input))!==JSON.stringify(expected)) throw Error('Unexpected request body');
  }
}

test('the actual CLI ties scheduled preparation, protected merge and sync to the same reviewed tree', () => {
  const dir=mkdtempSync(join(tmpdir(),'weekly-cli-'));
  try {
    const base='a'.repeat(40), tree='d'.repeat(40), merged='e'.repeat(40);
    const out=join(dir,'output');
    const summary=join(dir,'summary');
    const log=join(dir,'aws-called');
    mkdirSync(join(dir,'weekly-frontend','out'),{recursive:true});
    const archive=join(dir,'weekly-frontend','frontend.tar');
    writeFileSync(archive,'offline artifact bytes');
    const fake=join(dir,'aws');
    writeFileSync(fake,'#!/bin/sh\nprintf "%s\\n" "$*" >> "$AWS_FAKE_LOG"\n',{mode:0o700});
    const preload='data:text/javascript;base64,'+Buffer.from('('+fakeServices.toString()+')()').toString('base64');
    const entry=fileURLToPath(new URL('../weekly-production.mjs',import.meta.url));
    const env={PATH:dir+':'+process.env.PATH, AWS_FAKE_LOG:log, PHASE:'prepare',
      GITHUB_REPOSITORY:'vincentmango-wen/aws-cert-roadmap-lab',GITHUB_EVENT_NAME:'schedule',
      GITHUB_REF:'refs/heads/master',GITHUB_SHA:base,GITHUB_RUN_ATTEMPT:'1',GH_TOKEN:'offline-fixture',
      WEEKLY_RELEASE_ENABLED:'true',GITHUB_OUTPUT:out,GITHUB_STEP_SUMMARY:summary,RUNNER_TEMP:dir};
    const cli=(mode,extra={})=>spawnSync(process.execPath,['--import',preload,entry,mode],
      {env:{...env,...extra},encoding:'utf8',timeout:10_000});
    const outputs=()=>Object.fromEntries(readFileSync(out,'utf8').trim().split('\n').map(s=>[s.split('=',1)[0],s.slice(s.indexOf('=')+1)]));
    const skipped=cli('prepare',{NO_FILES:'yes'});
    assert.equal(skipped.status,0,skipped.stderr);
    assert.throws(()=>readFileSync(out));
    assert.match(readFileSync(summary,'utf8'),/previously merged unpublished revision/);
    let r=cli('prepare');
    assert.equal(r.status,0,r.stderr);
    const candidate=outputs().candidate;
    const digest=createHash('sha256').update(readFileSync(archive)).digest('hex');
    r=cli('merge',{RELEASE_CANDIDATE:candidate,ARTIFACT_TREE:tree,ARTIFACT_SHA256:digest});
    assert.equal(r.status,0,r.stderr);
    const readback=outputs();
    assert.equal(readback.observed_merge,merged);
    assert.equal(JSON.parse(readback.receipt).merged,merged);
    const dispatch={PHASE:'deploy',RELEASE_RECEIPT:readback.receipt,ARTIFACT_TREE:tree,S3_BUCKET:'fixture'};
    assert.notEqual(cli('sync',{...dispatch,WRONG_PARENT:'yes'}).status,0);
    assert.throws(()=>readFileSync(log));
    writeFileSync(archive,'tampered');
    assert.notEqual(cli('sync',dispatch).status,0);
    assert.throws(()=>readFileSync(log));
    writeFileSync(archive,'offline artifact bytes');
    assert.equal(cli('check-deploy',dispatch).status,0);
    assert.equal(cli('sync',dispatch).status,0);
    assert.equal(cli('record',{...dispatch,PHASE:'record'}).status,0);
    assert.equal(readFileSync(log,'utf8').trim(), 's3 sync '+dir+'/weekly-frontend/out/ s3://fixture --delete');
  } finally {rmSync(dir,{recursive:true,force:true});}
});
