import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { make } from '../public/props/block-yards.js';
import { yardCircles } from '../public/props/yard-circles.js';

const read = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
const { origin } = read('chunks/manifest.json');
const yards = make({});
const rows = [
  ...yards.exOf(['props-ext/ktx-stations.json', 'data/lot-gates.json', 'props/rest-areas.json', 'props-ext/station-halls.json'].map(read)),
  ...yards.plazaEx(origin),
  ...yards.siteEx(read('data/landmark-tree-clear.json'), origin),
];

// Every column can repeat after 1,024 km. Touching an edge is not enough.
const sample = [[-41, 0, 1], [-40.999999, 0, 1], [-1024000, 0, 5],
  [540, 540, 2], [541, 0, 1], [0, 541, 1], [-1000, 200, 1000]];
const extra = [[0, 0, 1]];
assert.deepEqual(yardCircles(sample)(-40, -40, 580, extra.slice()).sort(),
  [...extra, sample[1], sample[3], sample[6]].sort());
assert.deepEqual(yardCircles([])(0, 0, 580, []), []);

// Build an independent inventory by visiting each circle's affected tiles
// rather than scanning the whole list once per tile.
const tiles = new Map();
for (const row of rows) {
  const [x, z, r] = row;
  for (let i = Math.floor((x - r - 40) / 500); i <= Math.floor((x + r + 40) / 500); i++) {
    for (let j = Math.floor((z - r - 40) / 500); j <= Math.floor((z + r + 40) / 500); j++) {
      const a = i * 500 - 40, b = j * 500 - 40;
      if (x + r <= a || x - r >= a + 580 || z + r <= b || z - r >= b + 580) continue;
      const key = [a, b].join(',');
      if (!tiles.has(key)) tiles.set(key, { a, b, circles: [] });
      tiles.get(key).circles.push(row);
    }
  }
}
const nearby = yardCircles(rows);
assert.ok(tiles.size > 1000);
for (const { a, b, circles } of tiles.values()) {
  assert.deepEqual(nearby(a, b, 580, []).sort(), circles.sort(), [a, b].join(','));
}
console.log('[PASS] regional-yard-circles', rows.length, 'circles in', tiles.size, 'tiles');
