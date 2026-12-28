import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { roadCells } from '../src/map-road-cells.js';

const file = f => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url)));
const sets = [
  file('chunks/manifest.json').mapRoads,
  file('data/road-links.json').roads,
  [[1, 1, 0, 0, 1000, 1000], [1, 3, -1001, -1001, 1001, 0], [2, 4, 0, 0, 28001, 10]],
];
const target = new Map();
const cell = (x, z) => x * 100003 + z;
const callbacks = [];
for (const roads of sets) {
  callbacks.push(roadCells(roads, 1000));
  for (const road of roads) {
    const xs = [], zs = [];
    for (let i = 2; i < road.length; i += 2) {
      xs.push(road[i]);
      zs.push(road[i + 1]);
    }
    const left = Math.min(...xs), right = Math.max(...xs);
    const top = Math.min(...zs), bottom = Math.max(...zs);
    if (Math.max(right - left, bottom - top) > 28000) continue;
    for (let x = Math.floor(left / 1000); x <= Math.floor(right / 1000); x++) {
      for (let z = Math.floor(top / 1000); z <= Math.floor(bottom / 1000); z++) {
        const key = cell(x, z);
        if (!target.has(key)) target.set(key, new Set());
        target.get(key).add(road);
      }
    }
  }
}
for (const [key, reference] of target) {
  const actual = new Set();
  for (const collect of callbacks) collect(key, actual);
  assert.equal(actual.size, reference.size);
  const ordered = [...reference];
  let index = 0;
  for (const road of actual) assert.equal(road, ordered[index++], 'road order in ' + key);
}
const out = new Set();
for (const collect of callbacks) collect(cell(100, 100), out);
assert.equal(out.size, 0);
const first = [1, 3, 0, 0, 2, 2], last = [2, 3, 1, 1, 3, 3];
const huge = Array(65537).fill(first);
huge[65536] = last;
roadCells(huge, 1000)(0, out);
assert.deepEqual([...out], [first, last], 'IDs must not wrap at 65536');
console.log('[PASS] road identity and order in', target.size, 'map tiles');
