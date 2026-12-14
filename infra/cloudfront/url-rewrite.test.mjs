import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('./url-rewrite.js', import.meta.url), 'utf8');
const handler = new vm.Script(`${source}\nhandler`).runInNewContext();

function request(host, uri, querystring = {}, method = 'GET') {
  return {
    method,
    headers: { host: { value: host } },
    uri,
    querystring
  };
}

test('redirects the apex homepage to www with HTTP 301', () => {
  const response = handler({ request: request('aws-cert-roadmap-lab.com', '/') });

  assert.equal(response.statusCode, 301);
  assert.equal(response.statusDescription, 'Moved Permanently');
  assert.equal(response.headers.location.value, 'https://www.aws-cert-roadmap-lab.com/');
});

test('preserves the apex path and query string in Location', () => {
  const response = handler({
    request: request('AWS-CERT-ROADMAP-LAB.COM', '/blog/example', {
      ref: { value: 'search%20console' },
      tag: { multiValue: [{ value: 'seo' }, { value: 'gsc' }] }
    })
  });

  assert.equal(
    response.headers.location.value,
    'https://www.aws-cert-roadmap-lab.com/blog/example?ref=search%20console&tag=seo&tag=gsc'
  );
});

test('does not re-encode percent encoding, plus signs, valueless or duplicate query parameters', () => {
  const response = handler({
    request: request('aws-cert-roadmap-lab.com', '/blog/example', {
      flag: { value: '' },
      encoded: { value: '%2F' },
      plus: { value: 'a+b' },
      dup: { multiValue: [{ value: '1' }, { value: '2' }] }
    })
  });

  assert.equal(
    response.headers.location.value,
    'https://www.aws-cert-roadmap-lab.com/blog/example?flag=&encoded=%2F&plus=a+b&dup=1&dup=2'
  );
});

test('rewrites the www homepage to index.html', () => {
  const requestValue = request('www.aws-cert-roadmap-lab.com', '/');
  const result = handler({ request: requestValue });

  assert.equal(result.uri, '/index.html');
});

test('adds an html extension to extensionless www paths', () => {
  const requestValue = request('www.aws-cert-roadmap-lab.com', '/terms/cloudformation');
  const result = handler({ request: requestValue });

  assert.equal(result.uri, '/terms/cloudformation.html');
});

test('preserves static files with extensions', () => {
  const requestValue = request('www.aws-cert-roadmap-lab.com', '/sitemap.xml');
  const result = handler({ request: requestValue });

  assert.equal(result.uri, '/sitemap.xml');
});

const www = 'www.aws-cert-roadmap-lab.com';

test('redirects localized flat pages and locale roots to their no-slash canonical URLs', () => {
  for (const uri of ['/terms/s3', '/en/terms/s3', '/zh/terms/s3', '/en', '/zh', '/terms-of-service']) {
    const response = handler({ request: request(www, uri + '/') });
    assert.equal(response.statusCode, 301, uri);
    assert.equal(response.statusDescription, 'Moved Permanently');
    assert.equal(response.headers.location.value, uri);
    assert.equal(handler({ request: request(www, uri) }).uri, uri + '.html');
  }
});

test('preserves encoded, duplicate, plus and empty query values on a HEAD redirect', () => {
  const response = handler({ request: request(www, '/zh/terms/s3/', {
    ref: { value: 'search%20console' },
    path: { value: '%2F' },
    plus: { value: 'a+b' },
    flag: { value: '' },
    tag: { value: 'seo', multiValue: [{ value: 'seo' }, { value: 'stage' }] }
  }, 'HEAD') });
  assert.equal(response.statusCode, 301);
  assert.equal(response.headers.location.value, '/zh/terms/s3?ref=search%20console&path=%2F&plus=a+b&flag=&tag=seo&tag=stage');
  assert.equal(response.body, undefined);
});

test('keeps the apex redirect first, including its original trailing slash', () => {
  const response = handler({
    request: request('aws-cert-roadmap-lab.com', '/terms/s3/', {ref: {value: 'source'}})
  });
  assert.equal(response.statusCode, 301);
  assert.equal(response.headers.location.value, 'https://www.aws-cert-roadmap-lab.com/terms/s3/?ref=source');
});

test('leaves non-page directories, asset paths, non-www hosts and POST on the previous path', () => {
  for (const [host, uri, method = 'GET'] of [
    [www, '/downloads/'], [www, '/_next/static/'], [www, '/images/icons/'],
    [www, '/terms/s3.html/'], [www, '/en//terms/s3/'], [www, '/api/contact/'],
    ['assets.example.org', '/terms/s3/'], [www, '/terms/s3/', 'POST'],
  ]) {
    const result = handler({ request: request(host, uri, {}, method) });
    assert.equal(result.statusCode, undefined, uri);
    assert.equal(result.uri, uri + 'index.html', uri);
  }
});

test('does not substitute a homepage or successful synthetic page for an unknown leaf', () => {
  const response = handler({ request: request(www, '/en/terms/not-a-test-page/') });
  assert.equal(response.statusCode, 301);
  assert.equal(response.headers.location.value, '/en/terms/not-a-test-page');
  const requestToOrigin = handler({ request: request(www, response.headers.location.value) });
  assert.equal(requestToOrigin.statusCode, undefined);
  assert.equal(requestToOrigin.uri, '/en/terms/not-a-test-page.html');
});
