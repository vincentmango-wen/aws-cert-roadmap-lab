import assert from 'node:assert/strict';
import test from 'node:test';
import { createReleaseStore, resolveLocalizedPage } from './localized-404-origin.mjs';

const pages = { ja: '404.html', en: 'en/404.html', zh: 'zh/404.html' };
function input(id) {
  const specific = id === 'a' ? '/terms/old' : '/terms/new';
  return {
    id,
    routes: [['/', 'index.html'], ['/en', 'en.html'], [specific, specific.slice(1) + '.html']],
    objects: [['index.html', id + ':home'], ['en.html', id + ':en-home'],
      [specific.slice(1) + '.html', id + ':' + specific],
      ...Object.entries(pages).map(([locale, path]) => [path, id + ':' + locale + ':missing'])],
  };
}
function create() {
  const store = createReleaseStore(input('a'));
  store.stage(input('b'));
  const dependencies = {
    authorize: async path => path === '/en/denied' ? 'deny' : 'public',
    readActive: store.readActive,
    readSnapshot: store.readSnapshot,
    getObject: store.getObject,
  };
  const ask = (path, method = 'GET', overrides = {}) =>
    resolveLocalizedPage({ method, path }, { ...dependencies, ...overrides });
  return { store, ask, dependencies };
}

test('GET localized 404 uses the exact release document and never redirects', async () => {
  const { ask } = create();
  for (const [path, locale] of [['/missing-413','ja'], ['/en/missing-413','en'], ['/zh/missing-413','zh'], ['/zhish/missing-413','ja']]) {
    assert.deepEqual(await ask(path), {
      status: 404, body: 'a:' + locale + ':missing',
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
    });
    assert.deepEqual(await ask(path,'HEAD'), {
      status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
});

test('existing canonical HTML returns 200; API, receipts, assets, unsafe and non-page requests bypass', async () => {
  const { ask } = create();
  assert.equal((await ask('/en')).body, 'a:en-home');
  assert.equal((await ask('/terms/old')).status, 200);
  assert.equal((await ask('/terms/old','HEAD')).body, undefined);
  let calls = 0;
  for (const [path, method] of [
    ['/api/demo','GET'], ['/en/api/demo','GET'], ['/assets/main','GET'],
    ['/_next/static/x.js','GET'], ['/.well-known/first-publication/v1/sample.json','GET'],
    ['/404.html','GET'], ['/terms/old/','GET'], ['/terms/%2e%2e','GET'],
    ['//zh/missing','GET'], ['/zh/missing','POST'], ['/zhish/not-a-page/','GET'],
    ['/en/a/b/c','GET'], ['/terms/old?drift=1','GET'], ['/en/404','GET'], ['/zh/example\n','GET'],
  ]) {
    assert.deepEqual(await ask(path, method, {authorize: () => { calls++; }}), {kind:'bypass'});
  }
  assert.equal(calls, 0);
});

test('real denial remains 403; neither an ambiguous access result nor origin failure is a 404', async () => {
  const { ask } = create();
  const forbidden = {status:403,headers:{'cache-control':'no-store'}};
  assert.deepEqual(await ask('/en/denied'), forbidden);
  assert.deepEqual(await ask('/terms/old','GET',{authorize: ()=>'bypass'}), {kind:'bypass'});
  assert.deepEqual(await ask('/terms/old','GET',{getObject: ({id}) => ({id,status:403,body:'private'})}), forbidden);
  for (const overrides of [
    {authorize: ()=>'unverified'}, {readActive: () => {throw Error('unavailable');}},
    {readActive: ()=>({id:'c',generation:0})}, {readSnapshot: ()=>null},
    {readSnapshot: ()=>({id:'a',complete:false,lookup:()=>undefined})},
    {getObject: ({id})=>({id,status:404})}, {getObject: ({id})=>({id,status:200})},
    {getObject: ()=>({id:'b',status:200,body:'mixed'})}, {getObject: ()=>({id:'b',status:403})},
  ]) {
    const response = await ask('/en/missing-413','GET',overrides);
    assert.equal(response.status,503);
    assert.equal(response.headers['cache-control'],'no-store');
  }
});

test('A→B→A uses one immutable snapshot per request, including if switched during the read', async () => {
  const { store, ask, dependencies } = create();
  const a = store.readActive();
  assert.equal((await ask('/terms/new')).status,404);
  let reads = 0;
  const inFlight = await ask('/terms/new','GET',{
    readActive: () => { reads++; return store.readActive(); },
    readSnapshot: id => { store.compareAndSwitch(a,'b'); return dependencies.readSnapshot(id); },
  });
  assert.equal(inFlight.status,404);
  assert.equal(inFlight.body,'a:ja:missing');
  assert.equal(reads,1);
  assert.equal((await ask('/terms/new')).status,200);
  assert.equal((await ask('/terms/old')).body,'b:ja:missing');
  store.compareAndSwitch(store.readActive(),'a');
  assert.equal((await ask('/terms/old')).status,200);
  assert.equal((await ask('/terms/new')).body,'a:ja:missing');
  assert.throws(()=>store.compareAndSwitch(a,'b'),/STALE_ACTIVE/);
});

test('incomplete or mutable releases never become active', async () => {
  const { store, ask } = create();
  const c = input('c');
  c.objects.pop();
  assert.throws(()=>store.stage(c),/INCOMPLETE_RELEASE/);
  assert.throws(()=>store.compareAndSwitch(store.readActive(),'c'),/NOT_STAGED/);
  assert.throws(()=>store.stage(input('b')),/IMMUTABLE_RELEASE/);
  const d = input('d');
  store.stage(d);
  d.objects[0][1] = 'tampered';
  d.routes[0][1] = 'tampered.html';
  store.compareAndSwitch(store.readActive(),'d');
  assert.equal((await ask('/')).body,'d:home');
  assert.throws(()=>store.stage(input('e\n')),/INVALID_RELEASE/);
  const e=input('e');
  e.routes.push(['/api/private','index.html']);
  assert.throws(()=>store.stage(e),/INVALID_ROUTE/);
});

test('all three languages accept actual blog pagination routes but limit deeper paths to that family', async () => {
  const a = input('a');
  for (const [prefix, locale] of [['','ja'],['/en','en'],['/zh','zh']]) {
    a.routes.push([prefix + '/blog/page/2', prefix.slice(1) + (prefix ? '/' : '') + 'blog/page/2.html']);
    a.objects.push([prefix.slice(1) + (prefix ? '/' : '') + 'blog/page/2.html', locale + ' page 2']);
  }
  const store = createReleaseStore(a);
  const ask = path => resolveLocalizedPage({method:'GET',path}, {authorize:()=> 'public', ...store});
  for (const [prefix, locale] of [['','ja'],['/en','en'],['/zh','zh']]) {
    assert.equal((await ask(prefix + '/blog/page/2')).body, locale + ' page 2');
    assert.equal((await ask(prefix + '/blog/page/9')).status, 404);
    assert.equal((await ask(prefix + '/blog/page/9')).body, 'a:' + locale + ':missing');
    assert.deepEqual(await ask(prefix + '/blog/page/2/extra'), {kind:'bypass'});
    assert.deepEqual(await ask(prefix + '/blog/page/02'), {kind:'bypass'});
  }
});
