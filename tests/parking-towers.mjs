// Mechanical parking towers (public/props-ext/parking-towers.js) on the real map: none in a building, on a road or before a shop front, the door
//   within reach of a street, a small share of the buildings, whole boxes, and a solid shaft that comes and goes with the player.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';
import { pip, segGrid } from '../public/props-ext/alley-life.js';
import { wallFaces } from '../public/props-ext/facade-relief.js';
import { wallReader } from '../public/props-ext/house-gates.js';
import { beforeShop, corners, createParkingTowers, HIGH, keepsWay, LOW, REACH, seedOf, shopStrips, suits, towerBoxes, towerSpot, wanted } from '../public/props-ext/parking-towers.js';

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
      chunks.set(k, { coll: last.coll, roads: last.roadSegs, F: run(wallFaces(last.wall, last.det)) });
    }
  }
  return chunks.get(k);
};
const around = (tx, tz) => { const m = new Map(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) m.set(`${tx + a},${tz + b}`, chunk(tx + a, tz + b).coll); return m; };

// Yeoksam and Seocho, Euljiro, Mapo
let all = 0, drawn = 0, houses = 0;
for (const [tx, tz] of [[9, 15], [8, 13], [0, 0], [-9, 2]]) {
  const byChunk = around(tx, tz), { F, coll } = chunk(tx, tz), { faceAt, free } = run(wallReader(F, { byChunk }, tx, tz)), road = segGrid((a, b) => chunk(a, b).roads, tx, tz), every = [...byChunk.values()].flat(), strips = shopStrips(every);
  for (const b of coll) {
    if (!suits(b, b.top)) continue;
    houses++;
    const ground = (x, z) => !beforeShop(strips, x, z), place = () => run(towerSpot(b, faceAt, free, road, () => true, ground, seedOf(b))), q = place();
    if (!q) continue;
    assert.deepEqual(place(), q, 'the same place every time');
    all++; drawn += wanted(seedOf(b));
    assert.ok(q.w > 5.8 && q.w < 7.7 && q.d > 5.8 && q.d < 7.7 && b.top > LOW && b.top < HIGH, `a shaft of ${q.w} x ${q.d} m`);
    for (let u = -1; u <= 1; u += .125) for (let v = -1; v <= 1; v += .125) {
      const x = q.x + q.ux * u * q.w / 2 + q.nx * v * q.d / 2, z = q.z + q.uz * u * q.w / 2 + q.nz * v * q.d / 2;
      assert.ok(!every.some(o => !o.bx && o.pts.length >= 6 && o !== b && !o.tank && !o.ledge && pip(x, z, o.pts)) && !pip(x, z, b.pts), 'not in a building');
      assert.ok(road(x, z, 0) > 8, 'not on a road');
      // the front of its own building may meet the wall at less than a right angle
      if ((x - q.wall[0]) * q.wall[2] + (z - q.wall[1]) * q.wall[3] > .4) assert.ok(!beforeShop(strips, x, z), 'not before a shop window');
    }
    // a car gets from the door to the street
    assert.ok(q.reach > 1 && q.reach <= REACH + .01);
    for (let e = .7; e <= q.reach; e += .7) assert.ok(free(q.x + q.nx * (q.d / 2 + e), q.z + q.nz * (q.d / 2 + e)), 'open before the door');
    assert.ok(road(q.x + q.nx * (q.d / 2 + q.reach), q.z + q.nz * (q.d / 2 + q.reach), 0) < 7, 'a street there');
    assert.ok(run(keepsWay(q, free)), 'the way past it stays open');
    // against its own building
    assert.ok(corners(q, .1).some(c => pip(...c, b.pts)) || pip(q.wall[0] - q.wall[2] * .1, q.wall[1] - q.wall[3] * .1, b.pts), 'against the wall');
  }
}
assert.ok(all > 12 && all < houses * .2 && drawn > 4 && drawn < all, `${drawn} of ${all} places at ${houses} buildings`);

// a gap 7 m wide between two long houses: a shaft closes it when it is open behind, not when a wall stands there
{
  const q = { x: 0, z: 0, ux: 1, uz: 0, nx: 0, nz: 1, w: 6.6, d: 6.4 }, gap = end => (x, z) => (Math.abs(x) < 3.5 || z > 6) && z > end;
  assert.equal(run(keepsWay(q, gap(-99))), false);
  assert.equal(run(keepsWay(q, gap(-4))), true);
  assert.equal(run(keepsWay(q, (x, z) => x > -3.4)), true); // open ground on one side
}

const at = (B, k) => B.filter(b => b[7] <= k).length;
let most = 0;
for (let s = 0; s < 40; s++) for (const h of [19, 27, 51]) {
  const B = towerBoxes(5.9 + s % 5 * .4, 6.4, h, s * 71, !!(s & 1));
  assert.ok(B.every(b => b.slice(0, 6).every(Number.isFinite) && b[3] > 0 && b[4] > 0 && b[5] > 0 && b[6].length === 3));
  assert.ok(Math.max(...B.map(b => b[1] + b[4] / 2)) < h + .5 && at(B, 0) < 70 && at(B, 0) < at(B, 1) && at(B, 1) < at(B, 2));
  // depths that box-surface.js would take for a flag, a window or a lobby door
  for (const b of B) assert.ok(![.01595, .06155, .0665, .0457, .1317, .0417, .3437, .1873, .0273, .2313].some(z => Math.abs(b[5] - z) < .0005));
  most = Math.max(most, at(B, 2));
}
assert.ok(most <= 120, `${most} boxes`);

// in a running city: shown once the street round it is there, solid, gone with the player
let stand = null;
const raf = globalThis.requestAnimationFrame, P = { x: 4722, y: 0, z: 7790 }, extra = new Set(), byChunk = new Map();
for (let a = 8; a <= 10; a++) for (let b = 14; b <= 16; b++) byChunk.set(`${a},${b}`, chunk(a, b).coll);
globalThis.requestAnimationFrame = f => setTimeout(f, 0); globalThis.cancelAnimationFrame = clearTimeout; globalThis.document = { baseURI: 'http://example.test/' };
const collider = { byChunk, kindAt: () => 0, hits: p => !!stand && Math.hypot(p.x - stand.x, p.z - stand.z) < 1, addExtra: l => l.forEach(b => extra.add(b)), removeExtra: l => l.forEach(b => extra.delete(b)) };
globalThis.__game = { camera: { position: P }, st: { pos: P }, heightAt: () => 0, manifest: { chunks: {} }, boards: { items: [] }, streamer: { collider, roadsOfChunk: (a, b) => chunk(a, b).roads } };
const scene = new THREE.Scene(), part = createParkingTowers({ THREE }, scene, { faces: k => { const [a, b] = k.split(',').map(Number); return a > 7 && a < 11 && b > 13 && b < 17 ? chunk(a, b).F : null; } }), st = scene.userData.parkingTowers;
const until = async (f, s) => { for (let i = 0; i < s * 10 && !f(); i++) await new Promise(r => setTimeout(r, 100)); return f(); };
assert.ok(await until(() => st.list.length > 1, 45), 'towers near the player');
assert.equal(extra.size, st.list.length);
for (const q of st.list) { assert.ok(pip(q.x, q.z, q.solid.pts) && q.solid.top > LOW); assert.ok(q.B.length); }
const seen = st.list, n = seen.length, boxes = st.boxes;
assert.ok(boxes <= 420);
P.x = 90000;
assert.ok(await until(() => !st.list.length && !extra.size, 8), 'gone with the player');
// a stand in the way of the cars: no tower there
const gone = seen[0];
stand = { x: gone.x + gone.nx * (gone.d / 2 + gone.reach * .6), z: gone.z + gone.nz * (gone.d / 2 + gone.reach * .6) };
P.x = 4722;
assert.ok(await until(() => st.list.length > 1, 45));
assert.ok(!st.list.some(q => Math.hypot(q.x - gone.x, q.z - gone.z) < 1), 'the way to the door is free');
part.dispose();
assert.equal(extra.size, 0);
globalThis.requestAnimationFrame = raf;
console.log(`[PASS] parking towers: ${all} places at ${houses} buildings, ${drawn} used, ${n} round the player in ${boxes} boxes`);
process.exit(0);
