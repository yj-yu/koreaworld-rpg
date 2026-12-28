import assert from 'node:assert/strict';
import * as THREE from 'three';
import { runAll } from '../src/frame-work.js';
import { landAt, toXZ } from '../scripts/bake-salt-pans.mjs';
import { SPOTS } from '../public/nature/ice-fishing-plan.js';
import { CELL, MOST_CM, SIZE, iceMap, shores } from '../public/nature/ice-map.js';
import { profile, read } from '../public/nature/ice-plan.js';
import { createLakeIce } from '../public/nature/lake-ice.js';

// Independent oracle: walk diagonally as far as possible, then straight.
// The open boundary contributes no dry cells.
function nearest(wet, n, q) {
  let best = 1e4;
  for (let k = 0; k < wet.length; k++) {
    if (wet[k]) continue;
    const dx = Math.abs(k % n - q % n);
    const dz = Math.abs(Math.floor(k / n) - Math.floor(q / n));
    best = Math.min(best, Math.min(dx, dz) * Math.SQRT2 + Math.abs(dx - dz));
  }
  return best;
}

for (let mask = 0; mask < 512; mask++) {
  const wet = Uint8Array.from({ length: 9 }, (_, k) => (mask >> k) & 1);
  const actual = shores(wet, 3);
  actual.forEach((d, q) => assert.ok(Math.abs(d - nearest(wet, 3, q)) < 1e-6));
}

const cover = (x, z) => {
  const cell = landAt(x, z);
  return cell?.cover === 13 && !cell.sea ? 3 : 0;
};
let total = 0;
for (const { name, at } of SPOTS) {
  const [x, z] = toXZ(...at);
  const line = profile(...at, 100, 80);
  const wet = new Uint8Array(SIZE * SIZE);
  let k = 0;
  const steps = iceMap(x, z, (a, b) => {
    const c = cover(a, b);
    wet[k++] = +(c === 3);
    return c;
  }, line);
  let turn, slices = 0;
  do {
    turn = steps.next();
    if (k === wet.length) slices++;
  } while (!turn.done);
  const map = turn.value;
  assert.ok(map.wet > 0 && slices > 4, name + ': work must yield after terrain sampling');
  assert.equal(map.wet, wet.reduce((n, cell) => n + cell, 0));
  total += map.wet;
  // Check the packed thickness, shoreline and alpha bytes for a sample
  // of both wet and dry cells without assuming a fixed land-cover version.
  let water = 0;
  for (let q = 0; q < wet.length; q++) {
    if (wet[q] ? water++ % 101 : q % 4096) continue;
    const d = nearest(wet, SIZE, q);
    const cm = read(line, Math.max(0, d - .5) * CELL);
    assert.equal(map.data[q * 4], Math.round(Math.min(1, cm / MOST_CM) * 255), name);
    assert.equal(map.data[q * 4 + 1], Math.min(255, Math.round(d * CELL / 4)), name);
    assert.equal(map.data[q * 4 + 3], 255);
  }
}

// Move the texture across two reservoirs. No second copy of the latest
// RGBA map may be pinned by the texture after the first refresh.
const origin = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
globalThis.__game = { coverAt: cover, manifest: { origin }, streamer: { hasTerrainAt: () => true }, st: {} };
globalThis.__koopSea = { uSea: { value: new Float32Array(4) }, tSea: { value: null } };
let latest, clock = 0;
globalThis.__koopWork = { run: steps => (latest = runAll(steps)) };
globalThis.performance = { now: () => clock };
Date.now = () => Date.UTC(2026, 0, 20);
const ice = createLakeIce({ THREE, H: () => 100 }, { stats: {} });
let texture;
for (const spot of [SPOTS[0], SPOTS[2]]) {
  const point = toXZ(...spot.at);
  clock += 3000;
  ice.tick(...point);
  await new Promise(resolve => setImmediate(resolve));
  ice.tick(...point);
  assert.ok(ice.stats.on);
  texture ||= __koopSea.tSea.value;
  assert.equal(texture, __koopSea.tSea.value);
  assert.equal(texture.image.data, latest.data);
}
clock += 3000;
__game.coverAt = () => 0;
ice.tick(10000, 0);
await new Promise(resolve => setImmediate(resolve));
assert.equal(ice.stats.wet, 0);
__game.coverAt = () => 3;
assert.equal(ice.at(10000, 0), 0, 'no stale ice before the next tick');
ice.dispose();
console.log('[OK] ice distance, pixels and texture reuse', { spots: SPOTS.length, wet: total });
