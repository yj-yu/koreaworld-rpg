// Compare to the shipped linear scan, including exact tile/visibility boundaries.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TILE, SEEN, solarWindow } from '../public/nature/solar-parks.js';

const { tiles } = JSON.parse(readFileSync('public/data/nature/solar-parks.json'));
const select = solarWindow(tiles), want = new Set();
function scan(x, z, result) {
  result.clear();
  for (let i = 0; i < tiles.length; i += 3) {
    const r = SEEN + tiles[i + 2], a = tiles[i] * TILE, b = tiles[i + 1] * TILE;
    if (x > a - r && x < a + TILE + r && z > b - r && z < b + TILE + r)
      result.add(tiles[i] + '_' + tiles[i + 1]);
  }
}
const points = [];
for (let i = 0; i < tiles.length; i += 3) {
  const x = tiles[i] * TILE, z = tiles[i + 1] * TILE, r = SEEN + tiles[i + 2];
  assert(tiles[i + 2] < 65535);
  for (const edge of [-r, 0, TILE, TILE + r]) {
    for (const d of [-.01, 0, .01]) {
      points.push([x + edge + d, z + TILE / 2], [x + TILE / 2, z + edge + d],
        [x + edge + d, z + edge + d]);
    }
  }
}
const expected = new Set();
for (const [x, z] of points) {
  scan(x, z, expected);
  select(x, z, want);
  assert.deepEqual(want, expected, [x, z].join());
}
solarWindow([])(0, 0, want);
assert.equal(want.size, 0);
console.log(points.length, 'solar visibility probes match across', tiles.length / 3, 'tiles');

if (process.argv.includes('--bench')) {
  function measure(fn) {
    const samples = [];
    for (let j = 0; j < 11; j++) {
      const start = performance.now();
      for (const [x, z] of points) fn(x, z, want);
      if (j) samples.push(performance.now() - start);
    }
    return samples.sort((a, b) => a - b)[5];
  }
  console.log({ scanMs: measure(scan), windowMs: measure(select) });
}
