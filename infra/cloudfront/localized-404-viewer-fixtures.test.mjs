import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const dir = new URL('./test-events/issue-413/', import.meta.url);
const expectations = JSON.parse(readFileSync(new URL('expected.json', dir), 'utf8'));
const source = readFileSync(new URL('./url-rewrite.js', import.meta.url), 'utf8');
const handler = new vm.Script(source + '\nhandler').runInNewContext();
assert.deepEqual(readdirSync(dir).sort(), ['expected.json', ...Object.keys(expectations).map(x => x + '.json')].sort());

for (const [name, expected] of Object.entries(expectations)) {
  test('TestFunction fixture: ' + name, () => {
    const event = JSON.parse(readFileSync(new URL(name + '.json', dir), 'utf8'));
    const result = handler(event);
    if (expected.kind === 'uri') {
      assert.equal(result.statusCode, undefined);
      assert.equal(result.uri, expected.value);
    } else {
      assert.equal(result.statusCode, 301);
      assert.equal(result.headers.location.value, expected.value);
      assert.equal(result.headers['cache-control']?.value, expected.cacheControl);
      assert.equal(result.body, undefined);
    }
  });
}
