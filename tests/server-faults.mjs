// A file server that answers 5xx now and then: the page asks again (first scripts of index.html). Anything else passes as it is.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('window.fetch = '));
assert.ok(script, 'index.html asks again after a server fault');
assert.ok(html.indexOf('window.fetch = ') < html.indexOf('fetch(new URL'), 'before the first file is asked for');

async function ask(answers, input = 'data/a.json', init) {
  let calls = 0;
  const waits = [], origin = 'https://game.example';
  const window = { fetch: async () => { const status = answers[calls++]; assert.ok(status, 'one request too many'); return { status, url: new URL(input, origin + '/').href }; } };
  vm.runInNewContext(script, { window, URL, Math, location: { href: origin + '/', origin }, setTimeout: (f, ms) => { waits.push(ms); init?.stop?.(); f(); } });
  const r = await window.fetch(input, init);
  return { status: r.status, calls, waits };
}

const twice = await ask([503, 200]);
assert.deepEqual([twice.status, twice.calls], [200, 2]);
assert.ok(twice.waits[0] >= 500 && twice.waits[0] <= 1000, 'after a moment, not all at the same time');
assert.deepEqual([(await ask([503, 502, 503])).status, (await ask([503, 502, 200])).status], [503, 200], 'three requests at most');
assert.equal((await ask([404])).calls, 1, 'a missing file stays missing');
assert.equal((await ask([503], 'data/a', { method: 'POST' })).calls, 1, 'writes are never repeated');
assert.equal((await ask([503], 'https://other.example/x')).calls, 1, 'other servers have their own rules');
const ctrl = new AbortController();
await assert.rejects(ask([503, 200], 'data/a.json', { signal: ctrl.signal, stop: () => ctrl.abort(Error('left')) }), /left/, 'nobody waits for it any more');
console.log('[PASS] Files are asked for again after a server fault');
