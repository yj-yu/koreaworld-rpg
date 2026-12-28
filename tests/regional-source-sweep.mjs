import assert from 'node:assert/strict';
import { regionalSourceSweep } from '../public/app-ext/korea-stream.js';
import { tileFiles } from '../src/tile-files.js';

// Synthetic 2 km Mercator tiles, with both signs of the world coordinates.
const project = (x, z) => [1024 + x / 2000, 1024 + z / 2000];
const dem = new Map();
for (const key of ['14/1024/1024', '14/960/1024', '10/68/64', '12/272/256', '14/1075/1024']) {
  dem.set(key, new Int16Array(1));
}
dem.set('14/1023/1024', null);
const empty = {};
const vectors = tileFiles(8, async key => key === '1023_1024' ? empty : [key]);
await vectors('1023_1024');
let finish;
const macros = tileFiles(8, async key => {
  if (key === '0_1') return new Promise(resolve => { finish = resolve; });
  if (key === '0_2') throw new Error('offline');
  return [key];
});
const sweep = regionalSourceSweep(project, dem, vectors, [macros], empty);
const pinned = new Map([['west', { tx: -256, tz: 0 }]]);
const target = { x: 128000, z: 0 };
const late = macros('0_1');
const active = await macros('8_0');
await Promise.all(['0_0', '-8_0', '0_2'].map(macros));
await Promise.all(['1024_1024', '1088_1024', '960_1024'].map(vectors));
sweep({ x: 0, z: 0 }, pinned, 0);
sweep({ x: 48000, z: 0 }, pinned, 10000);
sweep({ x: 47000, z: 0 }, pinned, 15000);
assert.ok(macros.peek('0_0'));
sweep(target, pinned, 16000);
sweep(target, pinned, 18999);
assert.ok(macros.peek('0_0'));
sweep(target, pinned, 19000);
assert.equal(macros.peek('0_0'), undefined);
assert.equal(vectors.peek('1024_1024'), undefined);
assert.equal(dem.has('14/1024/1024'), false);
assert.equal(vectors.peek('1023_1024'), empty, 'do not retry known empty maps');
assert.equal(dem.size, 5, 'coarse tiles, touching boundary, pin and 404 survive');
assert.equal(await macros('8_0'), active);
assert.ok(vectors.peek('1088_1024'));
assert.ok(vectors.peek('960_1024'));
assert.ok(macros.peek('-8_0'));
assert.ok(macros.waiting('0_2'), 'failure backoff remains');
assert.equal(macros('0_1'), late, 'shared request still in flight');
finish([]);
await late;
sweep(target, new Map(), 39000);
assert.equal(macros.peek('0_1'), undefined);
assert.equal(macros.peek('-8_0'), undefined);
assert.equal(vectors.peek('960_1024'), undefined);
assert.equal(dem.has('14/960/1024'), false);
assert.equal(macros.peek('8_0'), active);
await macros('0_0');
sweep(target, new Map(), 90000);
assert.ok(macros.peek('0_0'), 'no recurring sweep while stationary');
console.log('Regional source sweep passed');
