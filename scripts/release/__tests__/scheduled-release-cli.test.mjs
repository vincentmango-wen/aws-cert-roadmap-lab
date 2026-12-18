import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

function fakeServices() {
  const manual=process.env.GITHUB_EVENT_NAME==='workflow_dispatch';
  const recovery=process.env.RECOVERY_FIXTURE==='yes';
  const prior='48491804475';
  const pr=recovery ? 396 : 393;
  const now=manual ? '2026-12-08T04:00:00Z' : '2026-12-06T22:00:00Z';
  const NativeDate=Date;
  globalThis.Date=class extends NativeDate {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return NativeDate.parse(now); }
  };
  const repo='vincentmango-wen/aws-cert-roadmap-lab';
  const [base,ordinaryHead,synthetic,tree,merged]=['a','b','c','d','e'].map(x=>x.repeat(40));
  const head=recovery ? '996688268395b5895185b517f4d2837b145fef2c' : ordinaryHead;
  const master=['deploy','record'].includes(process.env.PHASE) ? merged : base;
  let mergedHere=false, claimed=false;
  const fault=process.env.MERGE_FIXTURE_FAILURE;
  const trace=event=>{ if (fault) console.log('fixture:'+event); };
  const slot=manual ? 'manual-'+(recovery ? 'recovery-'+prior+'-' : '')+head : '2026-12-07';
  const claimName='aws-weekly-release/'+slot;
  const doneName='aws-weekly-deployed/'+slot;
  const claimsPresent=()=>claimed || ['deploy','record'].includes(process.env.PHASE);
  const tag=(name,sha)=>({ref:'refs/tags/'+name,object:{type:'commit',sha}});
  const pull={number:pr,state:'open',draft:false,mergeable:true,merge_commit_sha:synthetic,
    created_at:'2026-12-05T00:00:00Z',user:{login:'author'},
    head:{sha:head,ref:'dev',repo:{full_name:repo}},base:{sha:base,ref:'master',repo:{full_name:repo}}};
  const pack=(data,status=200)=>new Response(JSON.stringify(data),{status});
  globalThis.fetch=async (url,req) => {
    const u=new URL(url);
    if(u.origin==='https://www.aws-cert-roadmap-lab.com' && u.pathname==='/')
      return new Response(process.env.DRIFT==='yes'?'changed':'live baseline');
    if(u.origin!=='https://api.github.com'||!u.pathname.startsWith('/repos/'+repo+'/')) throw Error('Unexpected route');
    const path=u.pathname.slice(7+repo.length);
    if(req.method==='POST'&&path==='/git/refs') {
      assertBody(req.body,process.env.PHASE==='record' ?
        {ref:'refs/tags/'+doneName,sha:merged} : {ref:'refs/tags/'+claimName,sha:head});
      if(claimed) throw Error('Repeated claim');
      claimed=true;
      trace('claim-created');
      return pack({},201);
    }
    if(req.method==='PUT'&&path==='/pulls/'+pr+'/merge') {
      assertBody(req.body,{sha:head,merge_method:'merge'});
      if(mergedHere) throw Error('Unexpected repeated merge');
      trace('merge-called');
      if (fault==='merge-denied' || fault==='unsafe-request-id') {
        const requestId=fault==='merge-denied' ? 'ABCD:0123:45:6789:12345678' : 'unsafe_header_value';
        return new Response(JSON.stringify({message:'private server response marker'}),{status:405,
          headers:{'x-github-request-id':requestId,'x-private-debug':'private header marker'}});
      }
      if (fault==='merge-unconfirmed') return pack({merged:false,message:'private server response marker'});
      mergedHere=true;
      return pack({merged:true,sha:merged});
    }
    if(req.method!=='GET') throw Error('Unexpected mutation');
    if(path.startsWith('/git/matching-refs/tags/')) {
      const names=[];
      if (recovery && path.endsWith('/aws-weekly-release/')) {
        if (process.env.RECOVERY_PRIOR!=='missing-claim') names.push(tag('aws-weekly-release/manual-'+head,head));
        if (process.env.RECOVERY_PRIOR==='claimed-recovery') names.push(tag(claimName,head));
      }
      if (claimed && fault==='claim-read-http' && path.endsWith('/aws-weekly-release/'))
        return new Response('private server response marker',{status:503,
          headers:{'x-github-request-id':'ABC:DEF:456:789:ABCDEF01'}});
      if (claimsPresent() && !(claimed && fault==='claim-not-visible') &&
          claimName.startsWith(path.split('tags/')[1])) names.push(tag(claimName,head));
      if(process.env.PENDING==='weekly' && path.endsWith('/aws-weekly-release/'))
        names.push(tag('aws-weekly-release/2026-11-29',tree));
      if(process.env.PENDING==='manual' && path.endsWith('/aws-weekly-release/'))
        names.push(tag('aws-weekly-release/manual-'+tree,tree));
      if(process.env.DONE==='manual' && path.endsWith('/aws-weekly-deployed/'))
        names.push(tag('aws-weekly-deployed/manual-'+tree,merged));
      return pack(names);
    }
    if(path==='/actions/runs/99') return pack({id:99,event:'workflow_dispatch',head_sha:base,
      actor:{id:123},path:'.github/workflows/deploy-frontend.yml',created_at:'2026-12-08T03:59:00Z'});
    if(path==='/actions/runs/'+prior) return pack({id:Number(prior),event:'workflow_dispatch',
      status:'completed',conclusion:'failure',run_attempt:1,head_branch:'master',
      head_sha:'414c5dc70d3e48d6890248edc9890380f2e8689b',actor:{id:123},
      path:'.github/workflows/deploy-frontend.yml'});
    if(path==='/actions/runs/'+prior+'/jobs') {
      const outcome=process.env.RECOVERY_PRIOR==='aws-ran' ? 'failure' : 'skipped';
      return pack({jobs:[{name:'merge',conclusion:'failure',status:'completed'},
        {name:'deploy-frontend',conclusion:outcome,status:'completed'},
        {name:'record',conclusion:'skipped',status:'completed'}]});
    }
    if(path==='/pulls') return pack([{number:pr}]);
    if(path==='/pulls/'+pr) return pack(mergedHere ? {...pull,merged:true,merge_commit_sha:merged} : pull);
    if(path==='/git/ref/heads/master') return pack({object:{sha:mergedHere ? merged : master}});
    if(path==='/git/ref/heads/dev') return pack({object:{sha:claimed && fault==='candidate-moved' ? merged : head}});
    if(path==='/git/commits/'+synthetic || path==='/git/commits/'+merged) return pack({
      sha:path.split('/').at(-1),tree:{sha:tree},parents:[
        {sha:process.env.WRONG_PARENT==='yes' && path.endsWith(merged) ? synthetic : base},{sha:head}]});
    if(path==='/pulls/'+pr+'/reviews') return pack([{id:1,state:'APPROVED',commit_id:head,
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

for (const mode of ['scheduled','manual','recovery']) test('the actual CLI ties '+mode+' preparation, protected merge and sync to the same reviewed tree', () => {
  const manual=mode!=='scheduled', recovery=mode==='recovery';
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
    // The identities for the sealed historical run are fixed. Mock only the
    // git transport here; scheduled-release.test exercises real Git trees.
    writeFileSync(join(dir,'git'), `#!/usr/bin/env node
const args=process.argv.slice(2);
const [base,synthetic,tree]=['a','c','d'].map(x=>x.repeat(40));
if(process.env.GIT_INVENTORY_FAILURE==='yes') process.exit(2);
if(args.join(' ')==='cat-file -e '+synthetic+'^{commit}') process.exit(0);
if(args.join(' ')==='rev-parse --verify '+base+'^{commit}') console.log(base);
else if(args.join(' ')==='rev-parse --verify '+synthetic+'^{tree}') console.log(tree);
else if(args.join(' ')==='diff --name-status -z --no-relative --no-renames --no-ext-diff --no-textconv --ignore-submodules=none '+base+' '+synthetic+' --') {
  if(process.env.NO_FILES!=='yes') process.stdout.write(['A','frontend/src/example.ts',''].join(String.fromCharCode(0)));
} else process.exit(2);
`,{mode:0o700});
    const preload='data:text/javascript;base64,'+Buffer.from('('+fakeServices.toString()+')()').toString('base64');
    const entry=fileURLToPath(new URL('../weekly-production.mjs',import.meta.url));
    const env={PATH:dir+':'+process.env.PATH, AWS_FAKE_LOG:log, PHASE:'prepare',
      GITHUB_REPOSITORY:'vincentmango-wen/aws-cert-roadmap-lab',GITHUB_EVENT_NAME:'schedule',
      GITHUB_REF:'refs/heads/master',GITHUB_SHA:base,GITHUB_RUN_ATTEMPT:'1',GH_TOKEN:'offline-fixture',
      WEEKLY_RELEASE_ENABLED:'true',GITHUB_OUTPUT:out,GITHUB_STEP_SUMMARY:summary,RUNNER_TEMP:dir};
    if(manual) {
      const number=recovery ? 396 : 393;
      const head=recovery ? '996688268395b5895185b517f4d2837b145fef2c' : 'b'.repeat(40);
      Object.assign(env,{ GITHUB_EVENT_NAME:'workflow_dispatch',GITHUB_ACTOR_ID:'123',RELEASE_OWNER_ID:'123',
        GITHUB_RUN_ID:'99',RELEASE_PR_NUMBER:String(number),RELEASE_DEV_SHA:head,
        ...(recovery ? {RECOVERY_FIXTURE:'yes',RELEASE_RECOVERY_RUN_ID:'48491804475'} : {}),
        MANUAL_RECOVERY_ATTESTATION:JSON.stringify({number,head,base,live:'f'.repeat(40),artifact:'offline-fixture',
          ...(recovery ? {recoveryRunId:'48491804475'} : {}),
          liveIndexSha256:createHash('sha256').update('live baseline').digest('hex'), manifestSha256:'c'.repeat(64),
          verifiedAt:'2026-12-08T03:55:00Z',expiresAt:'2026-12-08T05:00:00Z'}) });
    }
    const cli=(mode,extra={})=>spawnSync(process.execPath,['--import',preload,entry,mode],
      {env:{...env,...extra},encoding:'utf8',timeout:10_000});
    const outputs=()=>Object.fromEntries(readFileSync(out,'utf8').trim().split('\n').map(s=>[s.split('=',1)[0],s.slice(s.indexOf('=')+1)]));
    const skipped=cli('prepare',{NO_FILES:'yes'});
    assert.equal(skipped.status,0,skipped.stderr);
    assert.throws(()=>readFileSync(out));
    assert.match(readFileSync(summary,'utf8'),/previously merged unpublished revision/);
    const missingInventory=cli('prepare',{GIT_INVENTORY_FAILURE:'yes'});
    assert.equal(missingInventory.status,0,missingInventory.stderr);
    assert.throws(()=>readFileSync(out));
    const opposite=manual?'weekly':'manual';
    assert.notEqual(cli('prepare',{PENDING:opposite}).status,0);
    assert.throws(()=>readFileSync(out));
    if(manual) {
      assert.notEqual(cli('prepare',{DRIFT:'yes'}).status,0);
      assert.throws(()=>readFileSync(out));
    }
    if(recovery) {
      for (const prior of ['aws-ran','missing-claim']) {
        const stopped=cli('prepare',{RECOVERY_PRIOR:prior});
        assert.equal(stopped.status,0,stopped.stderr);
        assert.throws(()=>readFileSync(out));
      }
      const ordinaryPermit=JSON.parse(env.MANUAL_RECOVERY_ATTESTATION);
      delete ordinaryPermit.recoveryRunId;
      assert.equal(cli('prepare',{RELEASE_RECOVERY_RUN_ID:'',MANUAL_RECOVERY_ATTESTATION:JSON.stringify(ordinaryPermit)}).status,0);
      assert.throws(()=>readFileSync(out));
      assert.notEqual(cli('prepare',{RECOVERY_PRIOR:'claimed-recovery'}).status,0);
      assert.throws(()=>readFileSync(out));
    }
    let r=cli('prepare',manual?{}:{PENDING:'manual',DONE:'manual'});
    assert.equal(r.status,0,r.stderr);
    const candidate=outputs().candidate;
    if(!manual) assert.equal(JSON.parse(candidate).window,'2026-12-07');
    if(recovery) assert.equal(JSON.parse(candidate).window,'manual-recovery-48491804475-'+env.RELEASE_DEV_SHA);
    const digest=createHash('sha256').update(readFileSync(archive)).digest('hex');
    const mergeInputs={RELEASE_CANDIDATE:candidate,ARTIFACT_TREE:tree,ARTIFACT_SHA256:digest};
    if (manual) for (const [fault, message, mergeCalls] of [
      ['claim-not-visible',/phase=claim-readback reason=claim-not-confirmed/,0],
      ['claim-read-http',/phase=claim-readback reason=http-error http=503 request-id=ABC:DEF:456:789:ABCDEF01/,0],
      ['candidate-moved',/phase=candidate-recheck reason=candidate-changed/,0],
      ['merge-denied',/phase=merge-api reason=http-error http=405 request-id=ABCD:0123:45:6789:12345678/,1],
      ['unsafe-request-id',/phase=merge-api reason=http-error http=405(?:\r?\n|$)/,1],
      ['merge-unconfirmed',/phase=merge-api reason=merge-unconfirmed/,1],
    ]) {
      const failure=cli('merge',{...mergeInputs,MERGE_FIXTURE_FAILURE:fault});
      assert.equal(failure.status,1,fault);
      assert.match(failure.stderr,message,fault);
      assert.doesNotMatch(failure.stderr+failure.stdout,
        /private server response marker|private header marker|unsafe_header_value|offline-fixture/,fault);
      assert.equal(failure.stdout.match(/fixture:claim-created/g)?.length??0,1,fault);
      assert.equal(failure.stdout.match(/fixture:merge-called/g)?.length??0,mergeCalls,fault);
      assert.equal(outputs().observed_merge,undefined,fault);
      assert.equal(outputs().receipt,undefined,fault);
    }
    r=cli('merge',mergeInputs);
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
