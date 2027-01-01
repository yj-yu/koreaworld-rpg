// Works of art before large buildings (public/props-ext/building-art.js) on the real map: only before large ones, on open ground clear of
//   roads, buildings and shop fronts, the same place every time, and six shapes that stay light.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';
import { isBldg, pip, segGrid } from '../public/props-ext/alley-life.js';
import { wallFaces } from '../public/props-ext/facade-relief.js';
import { wallReader } from '../public/props-ext/house-gates.js';
import { beforeShop, seedOf, shopStrips } from '../public/props-ext/parking-towers.js';
import { BENCH, SEAT, artGeometry, artLater, artSpot, FLOOR, floors, KINDS, SIZE, wanted } from '../public/props-ext/building-art.js';

let last, done;
const ready = new Promise(r => { done = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') done(); } };
globalThis.postMessage = (...a) => self.postMessage(...a);
globalThis.fetch = async () => ({ ok: false, json: async () => ({ circles: [] }) });
await import('../src/chunk-worker.js');
self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
await ready;
const run = g => { let r; do r = g.next(); while (!r.done); return r.value; }, chunks = new Map();
const chunk = (x, z) => {
  const k = x + ',' + z, f = new URL(`../public/chunks/c_${x}_${z}.bin`, import.meta.url);
  if (!chunks.has(k)) {
    if (!existsSync(f)) chunks.set(k, { coll: [], roads: [], F: new Float32Array(0) });
    else {
      const b = readFileSync(f);
      self.onmessage({ data: { type: 'build', lod: 'near', buffer: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) } });
      assert.equal(last.type, 'built', k);
      chunks.set(k, { coll: last.coll, roads: last.roadSegs, F: last.wall ? run(wallFaces(last.wall, last.det)) : new Float32Array(0) });
    }
  }
  return chunks.get(k);
};

// Gangnam, Mapo
let large = 0, placed = 0;
for (const [tx, tz] of [[8, 15], [-6, 6]]) {
  const byChunk = new Map(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) byChunk.set(`${tx + a},${tz + b}`, chunk(tx + a, tz + b).coll);
  const { F, coll } = chunk(tx, tz), { free } = run(wallReader(F, { byChunk }, tx, tz)), road = segGrid((a, b) => chunk(a, b).roads, tx, tz), every = [...byChunk.values()].flat().filter(isBldg), strips = shopStrips(every);
  const open = (x, z) => free(x, z) && road(x, z, .6) > 8 && !beforeShop(strips, x, z);
  for (const b of coll) {
    if (!isBldg(b) || b.ridge || floors(b, b.top) < FLOOR || !wanted(b)) continue;
    large++;
    const q = run(artSpot(b, open, road, seedOf(b)));
    if (!q) continue;
    placed++;
    assert.deepEqual(run(artSpot(b, open, road, seedOf(b))), q, 'the same place every time');
    for (let a = 0; a < 12; a++) {
      const r = SIZE[q.kind][0] / 2, x = q.x + Math.cos(a * Math.PI / 6) * r, z = q.z + Math.sin(a * Math.PI / 6) * r;
      assert.ok(!every.some(o => pip(x, z, o.pts)), 'not in a building');
      assert.ok(road(x, z, 0) > 8, 'not on a road');
      assert.ok(!beforeShop(strips, x, z), 'not before a shop window');
    }
  }
}
assert.ok(large > 5 && placed > large * .15, `${placed} of ${large} have room`);
assert.ok(floors({ pts: [0, 0, 20, 0, 20, 20, 0, 20], k: 3 }, 20) < FLOOR && floors({ pts: [0, 0, 40, 0, 40, 40, 0, 40], k: 3 }, 40) >= FLOOR);

const parts = await artLater(THREE, 0, 1); // made in steps, the same shape
assert.equal(parts.index.count / 3, 1528);
for (let k = 0; k < KINDS; k++) {
  const T = [0, 1, 2].map(lv => { const g = artGeometry(THREE, k, lv); g.computeBoundingBox(); return [g.index.count / 3, g.boundingBox, g]; });
  assert.ok(T[0][0] < 400 && T[1][0] < 1700 && T[2][0] < 4500, `kind ${k}: ${T.map(t => t[0])} triangles`);
  assert.ok(T[0][0] < T[1][0] && T[1][0] < T[2][0]);
  for (const [, b, g] of T) {
    assert.ok(b.max.x - b.min.x < SIZE[k][0] + .3 && b.max.y <= SIZE[k][1] + .3 && b.min.y < -.3, `kind ${k} fits its base and reaches into the ground`);
    assert.ok(![...g.attributes.position.array, ...g.attributes.normal.array].some(Number.isNaN));
  }
}
// Both ends of the steel arc must be fastened to the plinth at each
// distance, including the far model that omits leaves and mount plates.
for (const lv of [0, 1, 2]) {
  const g = artGeometry(THREE, 0, lv), { position:p, normal:n, color:c } = g.attributes;
  const fastened = new Set();
  for (let j = 0; j < g.index.count; j += 3) {
    const ids = [0,1,2].map(k => g.index.getX(j+k));
    if (!ids.every(i => Math.abs(c.getX(i)-.6) < .001)) continue;
    if (ids.some(i => p.getY(i) > .7) && ids.some(i =>
      p.getY(i) < .62 && Math.abs(p.getX(i)) < .45 && Math.abs(p.getZ(i)) < .45)) {
      fastened.add(Math.sign(p.getX(ids[0])));
    }
  }
  assert.deepEqual(fastened, new Set([-1,1]));
  let foliage = 0;
  for (let i = 0; i < n.count; i++) {
    if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) <= .55) continue;
    assert.ok(c.getY(i) > c.getX(i)*1.1 && c.getY(i) > c.getZ(i)*2, 'only leaves get detailed shading');
    foliage++;
  }
  assert.equal(foliage > 0, lv > 0);
}
const seat = [0, 1, 2].map(lv => artGeometry(THREE, BENCH, lv)); seat[2].computeBoundingBox();
assert.ok(seat[2].index.count / 3 < 150 && seat[0].index.count < seat[1].index.count && Math.abs(seat[2].boundingBox.max.y - SEAT[2]) < .01);
console.log('PASS building art', { large, placed });
