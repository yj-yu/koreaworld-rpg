import assert from 'node:assert/strict';
import { recommend } from '../public/journey/regional-pass/relay/dispatch.js';

// A virtual catalogue makes copying, sorting or retaining all routes
// observable. Each entry is generated only as the board reads its index.
const size = 24000;
const emitted = new Array(13);
let reads = 0;
const catalog = new Proxy(new Array(size), {
  get(target,key) {
    if (typeof key === 'symbol' || key === 'length') return target[key];
    assert.match(key, /^\d+$/, 'no array-wide operations on the input');
    const i = Number(key);
    const lat = 34 + (size - i) / 10000;
    const entry = {
      id: 'rel-' + i,
      district: 'district-' + (i % 20),
      stops: [['우체국', 'Post', lat, 127], ['배달', 'Drop', 34, 127]],
    };
    if (i >= size - emitted.length) emitted[size - 1 - i] = entry;
    reads++;
    return entry;
  },
  set() { throw Error('catalogue is read-only'); },
});
const origin = [34,127];
for (const mode of ['short', 'near', 'daily']) {
  reads = 0;
  const result = recommend(catalog, { mode, origin, day:'2026-12-27' });
  assert.equal(reads, size, 'one pass over the catalogue');
  assert.equal(result.length, 6);
  assert.equal(new Set(result.map(r => r.id)).size, 6);
  if (mode !== 'daily') {
    for (let i = 0; i < result.length; i++) assert.equal(result[i], emitted[i]);
  }
}
reads = 0;
assert.deepEqual(recommend(catalog, {limit:0}), []);
assert.equal(reads, 0);
console.log('PASS one-pass selection of six postal routes from', size, 'entries');
