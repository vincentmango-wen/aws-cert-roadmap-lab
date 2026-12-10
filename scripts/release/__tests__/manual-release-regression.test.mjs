import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as policy from '../manual-release-policy.mjs';

const checker = fileURLToPath(new URL('../../../frontend/scripts/check-update-publications.mjs', import.meta.url));
const termPath = 'frontend/contents/terms/terms.ja.json';

function write(root, path, data) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
}

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'publication-candidate-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => {
    const result = spawnSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid',
      '-c', 'commit.gpgsign=false', ...args], { cwd: dir, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  const commit = (label) => {
    git('add', '.');
    git('commit', '-qm', label);
    return git('rev-parse', 'HEAD');
  };
  git('init', '-q');
  write(dir, 'frontend/src/contents/updates/publication-records.json', '[]');
  write(dir, 'frontend/src/contents/updates/announcements.ts', 'export const announcements = [];');
  write(dir, 'frontend/src/i18n/release-gate.ts', 'export const LOCALIZED_ROUTES_PUBLISHED = true;');
  write(dir, termPath, '[{"termId":"lambda","title":"Lambda"}]');
  const base = commit('base');
  write(dir, 'frontend/contents/blog/readme.md', 'A content-only change outside the tracked term/question ledger.');
  const goodHead = commit('content candidate with no checker');
  write(dir, termPath, '[{"termId":"lambda","title":"Changed without a publication record"}]');
  const badHead = commit('unrecorded term change');
  return { dir, base, goodHead, badHead };
}

test('trusted publication checker accepts a content-only candidate without its own checker, but rejects uncovered terms', (t) => {
  const { dir, base, goodHead, badHead } = fixture(t);
  const run = (head) => spawnSync(process.execPath, [checker, '--repo', dir, '--base', base,
    '--candidate', head, '--today', '2026-12-10'], { cwd: dir, encoding: 'utf8', timeout: 30_000 });
  const good = run(goodHead);
  assert.equal(good.status, 0, good.stderr);
  assert.match(good.stdout, /Coverage verified for committed snapshots only/);
  assert.ok(good.stdout.includes(goodHead));
  const bad = run(badHead);
  assert.equal(bad.status, 1, bad.stderr);
  assert.match(bad.stderr, /uncovered content changes:[\s\S]*terms\.ja\.json#lambda/);
});

test('the manual build executes trusted policy separately and before candidate npm scripts', () => {
  const yaml = readFileSync(new URL('../../../.github/workflows/deploy-frontend.yml', import.meta.url), 'utf8');
  const build = yaml.split('\n  build:\n')[1].split('\n  merge:\n')[0];
  assert.match(build, /ref: \$\{\{ github\.sha \}\}[\s\S]*?path: release-policy/);
  const verifier = build.indexOf('node scripts/check-update-publications.mjs --repo "$GITHUB_WORKSPACE/candidate"');
  assert.ok(verifier >= 0, 'run the trusted verifier against the separate candidate Git tree');
  const candidateInstall = build.indexOf('      - run: npm ci\n');
  assert.ok(candidateInstall > verifier, 'finish trusted verification before any candidate lifecycle scripts');
  assert.match(build, /working-directory: release-policy\/frontend[\s\S]*?npm ci --ignore-scripts/);
});

test('manual live verification cannot pass on a 404 or stale bytes for the extensionless term route', async (t) => {
  const out = mkdtempSync(join(tmpdir(), 'publication-smoke-'));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  write(out, 'index.html', 'home');
  write(out, 'sitemap.xml', 'sitemap');
  write(out, 'terms/lambda.html', 'Lambda article');
  const pages = new Map([['/', 'home'], ['/sitemap.xml', 'sitemap'], ['/terms/lambda', 'Lambda article']]);
  const requested = [];
  const request = async (url, options) => {
    const path = new URL(url).pathname;
    requested.push(path);
    assert.equal(options.redirect, 'error');
    return pages.has(path) ? new Response(pages.get(path)) : new Response('Not found', { status: 404 });
  };
  assert.equal(typeof policy.verifyLiveRelease, 'function');
  await policy.verifyLiveRelease(out, request);
  assert.deepEqual(requested, ['/', '/sitemap.xml', '/terms/lambda']);
  pages.delete('/terms/lambda'); // The object exists; the public route does not.
  await assert.rejects(policy.verifyLiveRelease(out, request), /Live release not confirmed/);
  pages.set('/terms/lambda', 'Old Lambda article');
  await assert.rejects(policy.verifyLiveRelease(out, request), /bytes do not match/);
});
