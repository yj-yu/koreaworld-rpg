import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMarketLoader } from '../public/journey/regional-pass/market-extra.js';
import { indexMarkets } from '../public/journey/regional-pass/market-records.js';

const path = new URL('../public/data/regional-pass/market-circuits.json', import.meta.url);
const fixture = JSON.parse(readFileSync(path));
const small = { ...fixture, routes: fixture.routes.slice(0, 2) };
const when = Date.UTC(2027, 1, 25);
const sample = 'cargo-extra-' + small.routes[0][0];
let reads = 0;
const load = createMarketLoader(async url => {
  assert.equal(url.href, path.href);
  reads++;
  return small;
});

const aborted = new AbortController();
aborted.abort();
for (const category of ['bus', 'tourism', 'unknown', null]) {
  assert.deepEqual(await load(category), []);
}
for (const options of [{ signal: aborted.signal }, { id: 'cargo-goesan' }, { limit: 0 }]) {
  assert.deepEqual(await load('delivery', options), []);
}
assert.equal(reads, 0);
const [a, b] = await Promise.all([
  load('delivery', { now: () => when }),
  load('delivery', { now: when }),
]);
assert.equal(reads, 1);
assert.deepEqual(a, b);
assert.notEqual(a[0].stops[0], b[0].stops[0]);
a[0].stops[0][0] = 'changed';
assert.notEqual(a[0].stops[0][0], b[0].stops[0][0]);
const saved = await load('delivery', { id: sample });
assert.equal(saved[0].id, sample);
assert.equal(reads, 2, 'completed responses must not keep a discarded catalogue alive');

let attempts = 0;
const retry = createMarketLoader(async () => {
  attempts++;
  if (attempts === 1) throw Error('Temporary network error');
  if (attempts === 2) return { ...small, version: 2 };
  return small;
});
await assert.rejects(retry('delivery'), /network/);
await assert.rejects(retry('delivery'), /Unsupported/);
assert.equal((await retry('delivery')).length, 2);
assert.equal(attempts, 3);

const pending = [];
const deferred = createMarketLoader((url, signal) => new Promise((resolve, reject) => {
  pending.push({ resolve, reject, signal });
}));
const cancel = new AbortController();
const abandoned = deferred('delivery', { signal: cancel.signal });
const other = deferred('delivery', { id: sample });
await Promise.resolve();
assert.equal(pending.length, 2);
assert.equal(pending[0].signal, cancel.signal);
cancel.abort();
pending[0].resolve(small);
pending[1].resolve(small);
assert.deepEqual(await abandoned, []);
assert.equal((await other)[0].id, sample);

const closed = new AbortController();
const interrupted = deferred('delivery', { signal: closed.signal });
await Promise.resolve();
closed.abort();
pending[2].reject(new Error('Fetch interrupted'));
assert.deepEqual(await interrupted, []);

for (const mutate of [
  data => { data.dataset = 'unrelated'; },
  data => { data.routes = []; },
  data => { data.routes[1][0] = data.routes[0][0]; },
  data => { data.routes[0][0] = '../invalid'; },
  data => { data.routes[0][1] = 'unknown'; },
  data => { data.routes[0][3] = ''; },
  data => { data.routes[0][4] = 10; },
  data => { data.routes[0][5][4] = 0; },
  data => { data.routes[0][5][2] = '37.3'; },
  data => { data.routes[0][5][2] = NaN; },
  data => { data.routes[0][6][3] = 135; },
  data => { data.routes[0][6] = data.routes[0][5]; },
  data => { data.routes[0][6].pop(); },
  data => { data.routes[0].push('unknown'); },
]) {
  const data = structuredClone(small);
  mutate(data);
  assert.throws(() => indexMarkets(data), /Unsupported/);
}
console.log('Market pack validation, deduplication, cancellation and retries passed');
