// Transport-neutral, offline #413 origin model. No AWS adapter or association.
const errorPages = Object.freeze({ ja: '404.html', en: 'en/404.html', zh: 'zh/404.html' });
const releaseId = /^[a-z0-9][a-z0-9_-]{0,63}$/u;
const htmlKey = /^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.html$/u;
const segment = /^[a-z0-9][a-z0-9_-]*$/u;
const reserved = new Set(['404', 'api', 'assets', 'fonts', 'images', 'search-data']);
const html = () => ({ 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
const unavailable = () => ({ status: 503, headers: { 'cache-control': 'no-store', 'retry-after': '1' } });
const forbidden = () => ({ status: 403, headers: { 'cache-control': 'no-store' } });
const isReleaseId = (id) => typeof id === 'string' && releaseId.test(id);

function pageLocale(path) {
  if (path === '/') return 'ja';
  if (typeof path !== 'string' || !path.startsWith('/') || path.length > 512) return null;
  const parts = path.slice(1).split('/');
  const locale = ['en', 'zh'].includes(parts[0]) ? parts.shift() : 'ja';
  const blogPagination = parts.length === 3 && parts[0] === 'blog' && parts[1] === 'page' && /^[1-9][0-9]*$/u.test(parts[2]);
  if ((parts.length > 2 && !blogPagination) || parts.some((part) => !segment.test(part)) || reserved.has(parts[0])) return null;
  return locale;
}

// The classifier only establishes path shape; the separate trusted authority
// decides whether this is a public HTML namespace or genuinely denied.
export async function resolveLocalizedPage({ method, path }, { authorize, readActive, readSnapshot, getObject }) {
  const locale = pageLocale(path);
  if (!locale || !['GET', 'HEAD'].includes(method)) return { kind: 'bypass' };
  try {
    const access = await authorize(path);
    if (access === 'deny') return forbidden();
    if (access === 'bypass') return { kind: 'bypass' };
    if (access !== 'public') return unavailable();
    const pointer = await readActive();
    const id = pointer?.id;
    if (!isReleaseId(id) || !Number.isSafeInteger(pointer.generation) || pointer.generation < 0) return unavailable();
    const snapshot = await readSnapshot(id);
    if (snapshot?.id !== id || snapshot.complete !== true || typeof snapshot.lookup !== 'function') return unavailable();
    const route = snapshot.lookup(path);
    const exists = route !== undefined;
    const key = exists ? route : errorPages[locale];
    if (typeof key !== 'string' || !htmlKey.test(key)) return unavailable();
    const object = await getObject({ id, key, method });
    if (object?.id !== id) return unavailable();
    if (object.status === 403) return forbidden();
    if (object.status !== 200 || (method === 'GET' && typeof object.body !== 'string')) return unavailable();
    return { status: exists ? 200 : 404, headers: html(), ...(method === 'GET' ? { body: object.body } : {}) };
  } catch {
    // An unreadable or inconsistent release is not proof that a page is absent.
    return unavailable();
  }
}

// Deliberately local. Production needs a separately verified immutable artifact
// store and a strongly consistent conditional pointer, not this process memory.
export function createReleaseStore(initial) {
  const released = new Map();
  let active;

  function stage({ id, routes, objects }) {
    if (!isReleaseId(id) || !Array.isArray(routes) || !Array.isArray(objects)) throw Error('INVALID_RELEASE');
    if (released.has(id)) throw Error('IMMUTABLE_RELEASE');
    const objectsByKey = new Map();
    for (const [key, body] of objects) {
      if (typeof key !== 'string' || !htmlKey.test(key) || typeof body !== 'string' ||
          !body.trim() || objectsByKey.has(key)) throw Error('INVALID_OBJECT');
      objectsByKey.set(key, body);
    }
    const map = new Map();
    for (const [path, key] of routes) {
      if (!pageLocale(path) || map.has(path) || typeof key !== 'string' || !htmlKey.test(key) ||
          Object.values(errorPages).includes(key)) throw Error('INVALID_ROUTE');
      map.set(path, key);
    }
    if (!map.has('/') || [...Object.values(errorPages), ...map.values()].some(key => !objectsByKey.has(key))) {
      throw Error('INCOMPLETE_RELEASE');
    }
    released.set(id, {
      snapshot: Object.freeze({ id, complete: true, lookup: path => map.get(path) }),
      objects: objectsByKey,
    });
  }

  stage(initial);
  active = Object.freeze({ id: initial.id, generation: 0 });
  return Object.freeze({
    stage,
    readActive: () => active,
    readSnapshot: id => released.get(id)?.snapshot,
    getObject: ({ id, key, method }) => {
      const body = released.get(id)?.objects.get(key);
      if (body === undefined) return { id, status: 404 };
      return { id, status: 200, ...(method === 'HEAD' ? {} : { body }) };
    },
    compareAndSwitch: (expected, id) => {
      if (expected?.id !== active.id || expected.generation !== active.generation) throw Error('STALE_ACTIVE');
      if (!released.has(id)) throw Error('NOT_STAGED');
      if (id === active.id) throw Error('ALREADY_ACTIVE');
      if (active.generation >= Number.MAX_SAFE_INTEGER) throw Error('GENERATION_EXHAUSTED');
      active = Object.freeze({ id, generation: active.generation + 1 });
      return active;
    },
  });
}
