import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const workflow = name => readFileSync(new URL(`../../../.github/workflows/${name}.yml`, import.meta.url), 'utf8');
const stepScript = (yaml, step) => {
  const section = yaml.split(`      - name: ${step}\n`)[1]?.split('\n      - ')[0];
  assert.ok(section, step);
  const body = section.split('        run: |\n')[1];
  assert.ok(body, step);
  return body.split('\n').map(line => line.slice(10)).join('\n');
};

test('an always-reported master PR check runs frontend and policy verification with no deployment rights', () => {
  const yaml = workflow('master-pr-gate');
  assert.match(yaml, /^on:\n  pull_request:\n    branches: \[master\]\n    types: \[opened, synchronize, reopened, ready_for_review\]\n\npermissions:\n  contents: read$/m);
  assert.match(yaml, /^  master-pr-gate:\n    name: Master PR Gate\n    runs-on: ubuntu-latest/m);
  assert.doesNotMatch(yaml, /^\s*(?:paths|paths-ignore|if|environment|id-token):/m);
  assert.doesNotMatch(yaml, /pull_request_target|:\s*write\b|secrets\.|configure-aws|\baws\s+(?:s3|sts|cloudfront)/);
  assert.match(yaml, /persist-credentials: false/);
  for (const command of ['lint', 'typecheck', 'test', 'build', 'check:html-lang', 'check:locale-seal']) {
    assert.ok(yaml.includes(command === 'test' ? 'npm test' : 'npm run ' + command), command);
  }
  assert.match(yaml, /node --test scripts\/release\/__tests__\/\*\.test\.mjs/);
  assert.match(yaml, /python3 -B -m unittest discover/);
});

test('a different pull request merge parent cannot pass the Master PR Gate', () => {
  const dir = mkdtempSync(join(tmpdir(), 'master-gate-'));
  const git = (...args) => {
    const out = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
    assert.equal(out.status, 0, out.stderr);
    return out.stdout.trim();
  };
  try {
    git('init', '-q');
    git('config', 'user.name', 'Gate test');
    git('config', 'user.email', 'gate-test@example.invalid');
    git('commit', '--allow-empty', '-qm', 'base');
    const base = git('rev-parse', 'HEAD');
    const tree = git('rev-parse', 'HEAD^{tree}');
    const head = git('commit-tree', tree, '-p', base, '-m', 'head');
    const merge = git('commit-tree', tree, '-p', base, '-p', head, '-m', 'synthetic');
    git('checkout', '--detach', '-q', merge);
    const script = stepScript(workflow('master-pr-gate'), 'Require the exact PR merge parents');
    const run = (baseSha, headSha) => spawnSync('bash', ['-eu', '-c', script], {
      cwd: dir, env: { PATH: process.env.PATH, EXPECTED_BASE: baseSha, EXPECTED_HEAD: headSha }, encoding: 'utf8',
    });
    assert.equal(run(base, head).status, 0);
    assert.notEqual(run(head, base).status, 0);
    assert.notEqual(run('0'.repeat(40), head).status, 0);
    assert.notEqual(run(base, '0'.repeat(40)).status, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('diagnostic schedule is independent, first-attempt only, and never has repository or AWS writes', () => {
  const yaml = workflow('release-schedule-probe');
  assert.match(yaml, /cron: '30 15 13 12 \*'/);
  assert.match(yaml, /cron: '7 14 20 12 \*'/);
  assert.match(yaml, /^permissions: \{\}$/m);
  assert.match(yaml, /github\.repository == 'vincentmango-wen\/aws-cert-roadmap-lab'/);
  assert.match(yaml, /github\.event_name == 'schedule'/);
  assert.match(yaml, /github\.ref == 'refs\/heads\/master'/);
  assert.match(yaml, /github\.run_attempt == '1'/);
  assert.doesNotMatch(yaml, /(?:uses|environment|id-token|workflow_dispatch):|:\s*write\b|secrets\.|configure-aws/);
  assert.match(workflow('deploy-frontend'), /cron: '0 14 \* \* 0'/);
});

test('scheduler receipt only appears for the matching UTC date and window', () => {
  const script = stepScript(workflow('release-schedule-probe'), 'Record scheduler delivery without credentials');
  const dir = mkdtempSync(join(tmpdir(), 'release-probe-'));
  try {
    writeFileSync(join(dir, 'date'), '#!/bin/sh\nprintf "%s\\n" "$FIXTURE_UTC"\n', { mode: 0o700 });
    const run = (cron, utc) => {
      const out = spawnSync('bash', ['-eu', '-c', script], {
        env: { PATH: dir + ':' + process.env.PATH, PROBE_CRON: cron, FIXTURE_UTC: utc, GITHUB_RUN_ID: '42' }, encoding: 'utf8',
      });
      assert.equal(out.status, 0, out.stderr);
      return out.stdout;
    };
    assert.match(run('30 15 13 12 *', '2026-12-13T15:30:00Z'), /SCHEDULE_PROBE_OK .*run=42/);
    assert.match(run('30 15 13 12 *', '2026-12-13T15:59:59Z'), /SCHEDULE_PROBE_OK/);
    assert.match(run('7 14 20 12 *', '2026-12-20T14:29:59Z'), /SCHEDULE_PROBE_OK/);
    for (const [cron, utc] of [
      ['30 15 13 12 *', '2026-12-13T15:29:59Z'],
      ['30 15 13 12 *', '2026-12-13T16:00:00Z'],
      ['7 14 20 12 *', '2026-12-20T14:06:59Z'],
      ['7 14 20 12 *', '2026-12-20T14:30:00Z'],
      ['30 15 13 12 *', '2026-12-20T14:07:00Z'],
      ['7 14 20 12 *', '2027-12-20T14:07:00Z'],
      ['0 14 * * 0', '2026-12-20T14:07:00Z'],
    ]) assert.doesNotMatch(run(cron, utc), /SCHEDULE_PROBE_OK/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
