import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { releaseWindow, qualify, claimWindow, newestSuccess, isApproved } from '../weekly-production.mjs';

const repo = 'vincentmango-wen/aws-cert-roadmap-lab';
const merged = 'a'.repeat(40), head = 'b'.repeat(40), previous = 'c'.repeat(40);
const date = '2026-11-29T22:00:00Z';
const event = { action: 'closed', number: 42, pull_request: { merged: true, merged_at: date,
  merge_commit_sha: merged, head: { ref: 'dev', repo: { full_name: repo }, sha: head },
  base: { ref: 'master', repo: { full_name: repo } } } };
const candidate = { event, repository: repo, ref: 'refs/heads/master', sha: merged, now: date,
  parents: [previous, head], master: merged, paths: ['frontend/contents/example.mdx'],
  approval: true, checks: true, attempt: '1' };

test('Monday 06:00–06:29:59 Taipei only, using the local calendar date', () => {
  assert.equal(releaseWindow('2026-12-13T22:00:00Z'), '2026-12-14');
  assert.equal(releaseWindow('2026-12-13T22:29:59.999Z'), '2026-12-14');
  for (const t of ['2026-12-13T21:59:59.999Z','2026-12-13T22:30:00Z',
    '2026-12-13T14:00:00Z','2026-12-14T22:00:00Z','2026-12-15T22:00:00Z',
    'invalid','2026-02-30T22:00:00Z']) assert.equal(releaseWindow(t), null);
  assert.equal(releaseWindow('2027-01-31T22:00:00Z'), '2027-02-01');
});

test('only a current, reviewed, green, same-repo dev release with real frontend changes qualifies', () => {
  assert.equal(qualify(candidate)?.window, '2026-11-30');
  for (const override of [{ repository: 'fork/repo' }, { ref: 'refs/heads/dev' }, { sha: previous },
    { master: previous }, { parents: [previous] }, { parents: [previous, merged] },
    { approval: false }, { checks: false }, { paths: [] }, { paths: ['docs/a.md'] },
    { now: '2026-12-06T22:00:00Z' }, { attempt: '2' }, { event: { ...event, action: 'synchronize' } },
    { event: { ...event, pull_request: { ...event.pull_request, merged: false } } },
    { event: { ...event, pull_request: { ...event.pull_request, head: { ...event.pull_request.head, ref: 'fix/376' } } } },
    { event: { ...event, pull_request: { ...event.pull_request, head: { ...event.pull_request.head, repo: { full_name: 'other/repo' } } } } }]) {
    assert.equal(qualify({ ...candidate, ...override }), null);
  }
});

test('only the latest same-repo dev PR CI for the reviewed SHA and time interval can pass', () => {
  const opened = '2026-11-29T12:00:00Z', ran = '2026-11-29T13:00:00Z';
  const ok = { id: 5, event: 'pull_request', head_sha: head, head_branch: 'dev', head_repository: { full_name: repo },
    created_at: ran, updated_at: ran, pull_requests: [{ number: 42 }], status: 'completed', conclusion: 'success' };
  const pass = (runs, sha = head) => newestSuccess(runs, 42, sha, opened, date);
  assert.equal(pass([ok]), true);
  assert.equal(pass([{ ...ok, pull_requests: [] }]), true);
  assert.equal(pass([ok, { ...ok, id: 6, status: 'in_progress', conclusion: null }]), false);
  for (const override of [{ conclusion: 'failure' }, { event: 'push' }, { head_branch: 'feature' },
    { head_repository: { full_name: 'other/repo' } }, { pull_requests: [{ number: 43 }] },
    { updated_at: '2026-11-29T22:00:01Z' }, { created_at: '2026-11-29T11:59:59Z' }]) {
    assert.equal(pass([{ ...ok, ...override }]), false);
  }
  assert.equal(pass([ok], merged), false);
});

test('the merger must have approved the exact head before merge without unresolved changes requested', () => {
  const review = { id: 12, user: { login: 'maintainer' }, commit_id: head, state: 'APPROVED',
    author_association: 'OWNER', submitted_at: '2026-11-29T13:00:00Z' };
  const approve = reviews => isApproved(reviews, head, 'contributor', 'maintainer', date);
  assert.equal(approve([review]), true);
  for (const override of [{ commit_id: merged }, { state: 'DISMISSED' }, { author_association: 'NONE' },
    { submitted_at: '2026-11-29T22:00:01Z' }, { user: { login: 'contributor' } }]) {
    assert.equal(approve([{ ...review, ...override }]), false);
  }
  assert.equal(approve([review, { ...review, id: 13, state: 'CHANGES_REQUESTED', user: { login: 'other' } }]), false);
});

test('same calendar window and another candidate compete for one atomic claim; uncertainty never proceeds', async () => {
  const tags = new Set();
  const create = async (ref) => tags.has(ref) ? 422 : (tags.add(ref), 201);
  const claims = await Promise.all([claimWindow(create, '2026-11-29', merged), claimWindow(create, '2026-11-29', head)]);
  assert.deepEqual(claims.sort(), [false, true]);
  assert.equal(await claimWindow(async () => 403, '2026-11-29', merged), false);
  await assert.rejects(claimWindow(async () => { throw Error('unknown response'); }, '2026-11-29', merged));
});

test('only owner-gated dispatch enters the same-run merge and deploy chain', () => {
  const y = readFileSync(new URL('../../../.github/workflows/deploy-frontend.yml', import.meta.url), 'utf8');
  const triggerBlock = y.match(/^on:\n((?:[^\S\n].*\n)+)/m);
  assert.ok(triggerBlock, 'Use a block mapping for production workflow triggers');
  assert.deepEqual([...triggerBlock[1].matchAll(/^  ([a-z_]+):/gm)].map(([, event]) => event), ['workflow_dispatch']);
  assert.match(y, /workflow_dispatch:/);
  assert.match(y, /MANUAL_RECOVERY_ATTESTATION/);
  const [readOnly,writer] = y.split(/^  deploy-frontend:/m);
  const build = readOnly.split(/^  build:/m)[1].split(/^  merge:/m)[0];
  assert.doesNotMatch(build, /id-token: write|contents: write|configure-aws-credentials|AWS_ROLE_ARN/);
  assert.match(build, /ref: .*needs\.prepare\.outputs\.synthetic/);
  assert.match(writer, /environment: aws-production/);
  assert.match(writer, /needs\.merge\.outputs\.receipt/);
  assert.ok(writer.indexOf('weekly-production.mjs check-deploy') < writer.indexOf('configure-aws-credentials'));
  assert.ok(writer.indexOf('configure-aws-credentials') < writer.indexOf('weekly-production.mjs sync'));
  assert.doesNotMatch(writer, /aws s3 sync/);
});

test('scheduled compare accepts commit pagination on its first page and reports capped evidence conservatively', async () => {
  const { inspectCandidate } = await import('../weekly-production.mjs');
  const mock = (body, status = 200) => async (url, options) => {
    assert.match(url, /\/compare\/master\.\.\.dev\?page=1&per_page=1$/);
    assert.equal(options.method, 'GET');
    return new Response(JSON.stringify(body), { status, headers: {
      link: '<https://api.github.com/next>; rel="next"',
    } });
  };
  assert.equal(await inspectCandidate(mock({ files: [{ filename: 'frontend/src/a.ts' }] })), 'pending');
  assert.equal(await inspectCandidate(mock({ files: [{ filename: 'docs/README.md' }] })), 'none-observed');
  assert.equal(await inspectCandidate(mock({ files: Array(300).fill({ filename: 'docs/README.md' }) })), 'inconclusive');
  assert.equal(await inspectCandidate(mock({})), 'inconclusive');
  await assert.rejects(inspectCandidate(mock({}, 503)), /HTTP 503/);
});

test('the post-credential upload gate starts sync only inside the claimed window', async () => {
  const { syncWithinWindow } = await import('../weekly-production.mjs');
  const calls = [];
  const launch = () => calls.push('fake aws s3 sync');
  assert.equal(releaseWindow('2026-11-29T22:29:30Z'), '2026-11-30');
  syncWithinWindow('2026-11-30', () => '2026-11-29T22:29:59Z', launch);
  for (const [claimed, now] of [
    ['2026-11-30', '2026-11-29T22:30:00Z'],
    ['2026-11-30', '2026-11-29T14:00:00Z'],
    ['2026-11-29', '2026-11-29T22:00:00Z'],
    ['2026-11-30', '2026-12-06T22:00:00Z'],
    ['', date],
  ]) assert.throws(() => syncWithinWindow(claimed, () => now, launch), /no S3 sync/);
  assert.deepEqual(calls, ['fake aws s3 sync']);
});
