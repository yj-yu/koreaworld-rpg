import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeTerrainOverview, decodeTerrainTile } from '../src/chunk-format.js';
import { manifest, terrainY } from '../scripts/lib/seoul-road-worker.mjs';
import { urbanSpikes } from '../scripts/lib/urban-spikes.mjs';

// Use the same world grid as the seam repair, including negative coordinates.
const dx = 655360, dz = 10;
function sample(n = 3) {
  const h = new Map(), c = new Map();
  for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) {
    const k = i * dx + j * dz;
    const high = i >= 0 && i < n && j >= 0 && j < n;
    h.set(k, high ? 1088 : 747 - i + j);
    c.set(k, +high);
  }
  return { h, c, result: (keep = new Set()) => urbanSpikes(h, c, dx, dz, keep) };
}

const patch = sample();
const rows = patch.result();
assert.equal(rows.length, 9);
for (const [k, height, cover] of rows) {
  const x = Math.round(k / dx), z = (k - x * dx) / dz;
  assert.equal(height, 747 - x + z, 'Continue the surrounding slope');
  assert.equal(cover, 1);
  assert.equal(patch.h.get(k), 1088, 'The check is read only');
  patch.h.set(k, height);
}
assert.deepEqual(patch.result(), []);
assert.equal(sample(2).result().length, 4);
assert.deepEqual(sample(1).result(), []);
// A level ring exactly 20 m below the peak is outside this repair.
// A single low interior vertex also vetoes the entire patch.
const drop = sample();
for (const [k, cover] of drop.c) if (cover === 0) drop.h.set(k, 888);
assert.deepEqual(drop.result(), []);
for (const [k, cover] of drop.c) if (cover === 0) drop.h.set(k, 887);
assert.equal(drop.result().length, 9);
drop.h.set(dx + dz, 1087);
assert.deepEqual(drop.result(), []);
assert.deepEqual(sample(4).result(), []);
assert.deepEqual(sample().result(new Set([dx + dz])), []);
for (const change of [
  ({ c }) => c.set(-dx - dz, 3), // diagonal water contact
  ({ c }) => c.set(3 * dx, 1), // connected hillside
  ({ c }) => c.delete(-dz), // incomplete ring
  ({ h }) => h.set(-dx, 800), // steep urban boundary
  ({ h }) => h.set(dx + dz, 1010), // do not pull down a lower interior
  ({ h }) => h.delete(-dx - dz), // missing height on the urban ring
]) {
  const s = sample();
  change(s);
  assert.deepEqual(s.result(), []);
}

// The field and overview share a vertex. The 10 m samples on either
// side of z = 1500 must agree with the grade of both approach streets.
const bytes = file => Uint8Array.from(readFileSync(new URL('../public/' + file, import.meta.url))).buffer;
const overview = decodeTerrainOverview(bytes(manifest.terrain.overview));
const local = decodeTerrainTile(bytes('chunks/height_4_1.bin'));
for (let x = 4600; x <= 4620; x += 10) for (let z = 1490; z <= 1510; z += 10) {
  const y = terrainY(x, z);
  for (const [a, b] of [[-10, 0], [0, -10], [10, 0], [0, 10]]) {
    assert.ok(Math.abs(terrainY(x + a, z + b) - y) < 1, 'Urban step ' + [x, z]);
  }
}
const index = (t, n) => (4600 - t.x0) / t.cell + n * (1500 - t.z0) / t.cell;
const a = index(overview, overview.nx), b = index(local, local.n);
assert.equal(overview.heights[a], local.heights[b]);
assert.equal(overview.cover[a], local.cover[b]);
console.log('[PASS] Isolated urban heights, preserved cover, protected sites and overview grade');
