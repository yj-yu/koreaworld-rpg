// node tests/korea-stream-water.mjs
import assert from 'node:assert/strict';
import make from '../public/app-ext/korea-stream.js';

const { shoreSand, carveStreams } = make({ Dist: {} });

function tile(n, ground = 2) {
  const cover = new Uint8Array(n * n).fill(ground);
  const heights = new Float32Array(n * n).fill(15);
  const inland = new Uint8Array(n * n);
  const lakes = new Float32Array(n * n).fill(-1e9);
  const built = new Uint8Array(n * n);
  const lc = new Uint8Array(n * n);
  function water(x, y, kind) {
    const q = y * n + x;
    cover[q] = 3;
    inland[q] = kind !== 'sea';
    if (kind === 'lake') lakes[q] = 15;
  }
  return {
    cover, heights, built, water, lc,
    sand: (mask, radius) => shoreSand(n, cover, heights, inland, lakes, built, mask, radius),
    carve: () => carveStreams(n, 10, 0, 0, cover, heights, heights.slice(), inland, lakes),
  };
}

// A narrow channel on high land. Both banks are outside the stream bounds.
// One depressed sample spreads two steps in each direction, even if a
// left-to-right in-place filter would carry it all the way downstream.
{
  const n = 13, t = tile(n);
  for (let x = 2; x <= 10; x++) t.water(x, 5, 'stream');
  t.water(4, 6, 'lake');
  t.water(6, 4, 'sea');
  t.heights[5 * n + 6] = 4;
  assert.equal(t.carve(), 8);
  assert.deepEqual([...t.heights.slice(5 * n, 6 * n)], [15,15,12,12,4,4,4,4,4,12,12,15,15]);
  assert.equal(t.heights[4 * n + 6], 15);
  assert.equal(t.heights[6 * n + 4], 15);
}

// River sand must not wrap across a row boundary, cross a diagonal,
// reach a building apron or jump to land beside a lake.
{
  const t = tile(6);
  t.water(0, 1, 'stream');
  t.water(5, 4, 'stream');
  t.water(3, 2, 'lake');
  t.built[7] = 1;
  t.cover[23] = 12;
  t.cover[28] = 0;
  t.sand(t.lc);
  assert.deepEqual([...t.cover.keys()].filter(q => t.cover[q] === 8), [0, 12, 23, 35]);
}

// A lake blocks the sea-only search but counts as water for wet ground
// if land cover is present. Raising wet ground to 12 m excludes it.
for (const withMask of [false, true]) {
  const t = tile(12, 12);
  t.heights.fill(10);
  for (let y = 0; y < 12; y++) {
    t.water(0, y, 'sea');
    t.water(3, y, 'lake');
  }
  t.heights[2] = 12;
  t.sand(withMask ? t.lc : null, 1);
  assert.equal(t.cover[1], 8);
  assert.equal(t.cover[2], 12);
  assert.equal(t.cover[4], withMask ? 8 : 12);
  assert.equal(t.cover[11], withMask ? 8 : 12);
}

// Queue indices above 65535 and a land-cover-only seed on dry ground.
{
  const n = 257, last = n * n - 1, t = tile(n, 12);
  t.heights.fill(9);
  t.lc[last] = 1;
  assert.equal(t.sand(t.lc), t.cover);
  assert.equal(t.cover[last], 8);
  assert.equal(t.cover[last - 8], 8);
  assert.equal(t.cover[last - 9], 12);
  assert.equal(t.cover[last - 4 * n - 4], 8);
  assert.equal(t.cover[last - 4 * n - 5], 12);
}

console.log('Regional stream beds and shore masks passed');
