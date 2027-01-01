import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TILE, decodeVillages, encodeVillages } from '../public/countryside/village-format.js';
import { createVillages } from '../public/countryside/villages.js';
import { villageCounty } from '../public/countryside/roadside/regions.js';

import { overhang } from '../scripts/bake-villages.mjs';

// A village crosses an eastern edge in negative world coordinates.
// Older indexes still find it. A precise index avoids a request beyond
// its actual footprint and small radii retain the normal prefetch limit.
const sample = encodeVillages(-1, 0, [{
  x: -20.25, z: 6000, r: 100, houses: 30, town: 0, yards: [],
  gate: { x: -10, z: 6000, yaw: 0, half: 3 },
}]);
assert.deepEqual(overhang(sample), [0, 0, 80, 0]);
for (const edges of [undefined, [[-1, 0, 0, 0]], [overhang(sample)]]) {
  let reads = 0;
  const old = createVillages(async file => {
    if (file === 'index.json') return { tiles: ['-1_0'], towns: ['A|B|C'], overhang: edges };
    reads++;
    return sample;
  });
  old.near(1600, 6000, 100);
  await Promise.resolve();
  old.near(1600, 6000, 100);
  assert.equal(reads, 0);
  old.near(1600, 6000, 1500);
  if (edges?.[0][2] === 80) assert.equal(reads, 0);
  old.near(1579, 6000, 1500);
  await Promise.resolve();
  assert.equal(old.near(1579, 6000, 1500).length, 1);
  assert.equal(old.near(1579.75, 6000, 1500).length, 0);
  assert.equal(reads, 1);
  old.away();
}

const root = new URL('../public/data/country/', import.meta.url);
const index = JSON.parse(readFileSync(new URL('index.json', root)));
const bytes = new Map(), tiles = new Map();
for (const key of index.tiles) {
  const file = 'v_' + key + '.bin';
  bytes.set(file, readFileSync(new URL(file, root)));
  assert.deepEqual(index.overhang[tiles.size], overhang(bytes.get(file)));
  tiles.set(key, decodeVillages(...key.split('_').map(Number), bytes.get(file)));
}
let requests = 0, missing = 0, wrongCounty = 0, cases = 0;
const store = createVillages(async file => {
  if (file === 'index.json') return index;
  requests++;
  return bytes.get(file);
});
const settle = () => new Promise(resolve => setImmediate(resolve));
store.near(0, 0, 20);
await settle();
const r = 1500;
for (const [key, list] of tiles) {
  const [gx, gz] = key.split('_').map(Number);
  for (const v of list) {
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const x = v.x + dx * (r + v.r - .125);
      const z = v.z + dz * (r + v.r - .125);
      if (Math.floor((x - dx * r) / TILE) === gx && Math.floor((z - dz * r) / TILE) === gz) continue;
      const expected = [];
      for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) {
        for (const q of tiles.get(i + '_' + j) ?? []) {
          if (Math.hypot(q.x - x, q.z - z) < r + q.r) expected.push(q);
        }
      }
      store.near(x, z, r);
      await settle();
      const got = store.near(x, z, r);
      if (!got.some(q => q.key === v.key)) missing++;
      const county = villages => villageCounty({ villages }, x, z);
      const ref = county({ near: () => expected, town: store.town });
      if (JSON.stringify(county(store)) !== JSON.stringify(ref)) wrongCounty++;
      assert.deepEqual(got.map(q => q.key), expected.map(q => q.key), key);
      assert.ok(store.stats.tiles <= 4);
      cases++;
    }
  }
}
console.log('Village tile boundaries', { cases, missing, wrongCounty, requests });
assert.ok(cases > 1500);
assert.equal(missing, 0);
assert.equal(wrongCounty, 0);
store.away();
