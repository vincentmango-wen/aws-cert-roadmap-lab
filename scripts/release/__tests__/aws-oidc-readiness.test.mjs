import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const yaml = readFileSync(new URL('../../../.github/workflows/deploy-frontend.yml', import.meta.url), 'utf8');
const verifyJob = () => {
  const body = yaml.split('\n  verify-aws-readiness:\n')[1]?.split('\n  prepare:\n')[0];
  assert.ok(body, 'OIDC verification must be a separate job');
  return body;
};
const jobGuard = "github.event_name == 'workflow_dispatch' && inputs.verify_aws_read_only";
const script = () => {
  const body = verifyJob().split('      - name: Read back role and target without writes\n')[1].split('        run: |\n')[1];
  assert.ok(body);
  return body.split('\n').map(l => l.slice(10)).join('\n');
};

test('the AWS probe is opt-in, exact master only, and excludes normal prepare and result', () => {
  assert.match(yaml, /verify_aws_read_only:\n[\s\S]*?default: false\n\s+type: boolean/);
  for (const k of ['pr_number','dev_sha']) assert.match(yaml,new RegExp(k+':\\n\\s+description: .*\\n\\s+required: false\\n\\s+type: string'));
  const body = verifyJob();
  assert.ok(body.includes(jobGuard));
  assert.ok(body.includes("github.repository == 'vincentmango-wen/aws-cert-roadmap-lab'"));
  assert.ok(body.includes("github.ref == 'refs/heads/master'"));
  assert.ok(body.includes("github.run_attempt == '1'"));
  assert.match(body,/environment: aws-production\n\s+permissions:\n\s+id-token: write/);
  assert.doesNotMatch(body, /checkout|contents: write|pull-requests: write|GH_TOKEN|aws s3 sync|cloudfront|weekly-production\.mjs/);
  assert.ok(yaml.split('\n  prepare:\n')[1].startsWith(`    if: ${'$'}{{ !(${jobGuard}) }}\n`));
  assert.ok(yaml.split('\n  result:\n')[1].startsWith(`    if: ${'$'}{{ always() && !(${jobGuard}) }}\n`));
  for (const k of ['build','merge','deploy-frontend','record']) {
    const block = yaml.split('\n  '+k+':\n')[1];
    assert.ok(block.startsWith('    needs:'), k);
    assert.doesNotMatch(block.split('\n  ')[0], /always\(\)/);
  }
});

test('the temporary session explicitly denies every AWS action except two reads', () => {
  const body = verifyJob();
  assert.match(body,/uses: aws-actions\/configure-aws-credentials@[a-f0-9]{40}/);
  assert.match(body,/role-duration-seconds: 900/);
  assert.match(body,/mask-aws-account-id: true/);
  const block = body.split('inline-session-policy: >-\n')[1].split('\n      - ')[0];
  const doc = JSON.parse(block.replace('${{ secrets.S3_BUCKET_NAME }}','example-backup-bucket'));
  assert.deepEqual(doc.Statement,[
    {Effect:'Deny',NotAction:['sts:GetCallerIdentity','s3:GetBucketLocation'],Resource:'*'},
    {Effect:'Allow',Action:'s3:GetBucketLocation',Resource:'arn:aws:s3:::example-backup-bucket'},
  ]);
});

test('probe checks the exact assumed identity and region before emitting its success marker', () => {
  const dir=mkdtempSync(join(tmpdir(),'oidc-readiness-'));
  try {
    writeFileSync(join(dir,'aws'), `#!/bin/sh
case "$1 $2" in
  'sts get-caller-identity') printf '%s\\n' "$FIXTURE_ARN" ;;
  's3api get-bucket-location') printf '%s\\n' "$FIXTURE_LOCATION" ;;
  *) exit 71 ;;
esac
`,{mode:0o700});
    const summary=join(dir,'summary');
    const expected='arn:aws:sts::123456789012:assumed-role/aws376-weekly-production/aws376-verify-42';
    const run=(arn,region='ap-northeast-1')=>{
      writeFileSync(summary,'');
      const x=spawnSync('bash',['-eu','-c',script()],{encoding:'utf8',env:{
        PATH:dir+':'+process.env.PATH,GITHUB_RUN_ID:'42',GITHUB_STEP_SUMMARY:summary,
        PRODUCTION_ROLE:'arn:aws:iam::123456789012:role/aws376-weekly-production',
        PRODUCTION_BUCKET:'example-restore-origin',EXPECTED_REGION:'ap-northeast-1',
        FIXTURE_ARN:arn,FIXTURE_LOCATION:region,
      }});
      return {exit:x.status,summary:readFileSync(summary,'utf8')};
    };
    const ok=run(expected);
    assert.equal(ok.exit,0);
    assert.match(ok.summary,/AWS_OIDC_READ_ONLY_OK/);
    for(const [arn,loc] of [[expected.replace('123456789012','123456789013'),'ap-northeast-1'],[expected.replace('42','41'),'ap-northeast-1'],[expected,'ap-east-2']]){
      const no=run(arn,loc);
      assert.notEqual(no.exit,0);
      assert.doesNotMatch(no.summary,/AWS_OIDC_READ_ONLY_OK/);
    }
  } finally { rmSync(dir,{force:true,recursive:true}); }
});
