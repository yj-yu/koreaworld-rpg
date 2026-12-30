import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { roadBounds } from '../src/map-road-bounds.js';

const load = file => JSON.parse(readFileSync(new URL('../public/' + file + '.json', import.meta.url)));
const index = roadBounds(), all = [];
for (const list of [load('chunks/manifest').mapRoads, load('data/korea-atlas').roads, load('data/road-links').roads]) {
  for (const road of list) {
    if (road.length < 6) continue;
    const xs = [], zs = [];
    for (let i = 2; i + 1 < road.length; i += 2) {
      xs.push(road[i]);
      zs.push(road[i + 1]);
    }
    const box = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
    assert.equal(index.add(road, ...box), all.length);
    all.push([road, box]);
  }
}
assert.equal(index.length, all.length);
for (let i = 0; i < all.length; i++) {
  const [road, [x, z, u, v]] = all[i];
  assert.equal(index.visible(i, x, z, x, z), road);
  assert.equal(index.visible(i, u, v, u, v), road);
  assert.equal(index.visible(i, x - 1, z, x - 1e-7, v), null);
  assert.equal(index.visible(i, u + 1e-7, z, u + 1, v), null);
  assert.equal(index.visible(i, x, z - 1, u, z - 1e-7), null);
  assert.equal(index.visible(i, x, v + 1e-7, u, v + 1), null);
}
const a = index.add('first', 0, 0, 12, 12);
const b = index.add('fraction', 12.00000001, 0, 20, 10);
assert.equal(index.visible(a, 12, 0, 13, 1), 'first');
assert.equal(index.visible(b, 0, 0, 12, 12), null);
for (const [x, z] of [[0, 0], [12, 0], [20, 10], [-1879, -4645], [100000, 270000]]) {
  const result = new Set();
  index.collect(x, z, result);
  const expected = new Set();
  for (let i = 0; i < index.length; i++) {
    const road = index.visible(i, x, z, x, z);
    if (road) expected.add(road);
  }
  assert.deepEqual([...result], [...expected]);
}
index.clear();
assert.equal(index.length, 0);
console.log('[PASS] exact minimap edges for', all.length, 'roads');
