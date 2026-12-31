// The hills beyond the detailed ground (public/app-ext/far-hills.js): closed surface, triangles, what is drawn, ground under loaded tiles.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { build, calm, createFarHills, Q, R, SIDE } from '../public/app-ext/far-hills.js';
import { COVER_COL, TERRAIN_TILE_SIZE } from '../src/chunk-format.js';

// a false peak in the elevation goes, a steep real mountain (over 40 degrees on every side) and a long ridge stay
{
  const n = 21, hill = f => Float32Array.from({ length: n * n }, (_, k) => f(k % n - 10, Math.floor(k / n) - 10));
  const horn = calm(hill((i, j) => i === 0 && j === 0 ? 1323 : i === 0 && j === 1 ? 551 : i % 7 ? 40 : -8), n);
  assert.ok(Math.max(...horn) <= 60, `false peak left: ${Math.max(...horn)}`);
  for (const f of [(i, j) => Math.max(0, 900 - 110 * Math.hypot(i, j)), i => Math.max(0, 1200 - 150 * Math.abs(i))]) assert.deepEqual(calm(hill(f), n), hill(f));
}
const origin = { lat: 37.4784, lon: 126.9516, kx: 88350, kz: 111000 };
// Ridges of 700 m in the east, flat land in the middle, sea in the west. One made up elevation tile for every request.
const tile = (x, y) => {
  const out = new Int16Array(65536);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
    const e = x * 256 + i - 223300;
    out[j * 256 + i] = e < -40 ? 0 : e < 30 ? 120 : 10 * (12 + 350 * (1 + Math.sin(i * .21) * Math.sin((y * 256 + j) * .17)));
  }
  return out;
};
const nx = 60, nz = 60, x0 = 0, z0 = 200000;
const source = { nx, nz, heights: new Float32Array(nx * nz).fill(20), cover: new Uint8Array(nx * nz).fill(1) };
const qW = nx - 1, qH = nz - 1;
const horizon = { x0, z0, qW, qH, source, sq: new Uint8Array(qW * qH), qC: new Uint8Array(qW * qH), mT: new Set(), sv: new Map(), iA: {} };
const hidden = new Set(), scene = new THREE.Scene();
let asked = 0, offline = true;
const hills = createFarHills({ THREE, scene, host: {
  origin, colours: COVER_COL, horizon: () => horizon, installer() {}, skip: x => x >= 84000,
  segment(h, p, n, hide) { if (hide) { h.sv.set(p, 1); hidden.add(p / 6); } else { h.sv.delete(p); hidden.delete(p / 6); } },
  elevation: async (z, x, y) => { asked++; assert.equal(z, 10); return offline ? null : tile(x, y); },
} });
const now = Date.now;
await hills.update(61000, 261000);
assert.equal(hills.active, undefined, 'without elevation the overview stays');
assert.equal(hidden.size, 0);
offline = false; Date.now = () => now() + 60000;
await hills.update(61000, 261000);
const a = hills.active;
assert.ok(a, 'the hills are there after the next try');
assert.ok(asked <= 12, `${asked} elevation tiles`);
assert.equal(hidden.size, a.squares.size);
for (const q of hidden) assert.ok(q % qW * Q < 84000, 'nothing of ours beyond the border');

// Every inner side of a triangle has its partner at exactly the same two points: no slits between squares of different fineness.
const { pos, index, corners, table } = a;
assert.ok(corners / 3 < 50000, `${corners / 3} triangles`);
for (let k = 0; k < corners; k++) assert.equal(index[k], index[k + corners]);
const line = new Map();
for (let k = 0; k < table.length / 8; k++) {
  const [x, z, , , , n, from] = table.subarray(k * 8);
  const put = (side, m) => { if (!line.has(side)) line.set(side, []); line.get(side).push(m); };
  const row = f => Array.from({ length: n + 1 }, (_, t) => { const m = (from + f(t)) * 3; return [t / n, pos[m + 1]]; });
  put(`z${x},${z}`, row(t => t)); put(`z${x},${z + Q}`, row(t => n * (n + 1) + t));
  put(`x${x},${z}`, row(t => t * (n + 1))); put(`x${x + Q},${z}`, row(t => t * (n + 1) + n));
}
const on = (row, t) => { const k = Math.max(1, row.findIndex(p => p[0] >= t)), [a0, y0] = row[k - 1], [a1, y1] = row[k]; return y0 + (y1 - y0) * (t - a0) / (a1 - a0); };
let shared = 0;
for (const [side, rows] of line) if (rows.length === 2) {
  shared++;
  for (const [p, q] of [rows, [...rows].reverse()]) for (const [t, y] of p) assert.ok(Math.abs(on(q, t) - y) < .01, `slit at ${side}: ${y} and ${on(q, t)}`);
} else for (const [t, y] of rows[0]) assert.ok(Math.abs(y - 16.8) < .01, `the rim lies on the overview (${side} ${t} ${y})`);
assert.ok(shared > 400);

// Loaded tiles: the ground of ours goes down below them, but not at the edge of the loaded area, and comes back.
const uploaded = pos.slice();
const T = TERRAIN_TILE_SIZE, load = (tx, tz, on) => {
  const q = Math.floor((tz * T - z0) / Q) * qW + Math.floor((tx * T - x0) / Q);
  on ? horizon.mT.add(tx * 65536 + tz) : horizon.mT.delete(tx * 65536 + tz);
  const version = a.position.version;
  assert.equal(hills.mask(tx, tz, q), true);
  const ranges = a.position.updateRanges;
  assert.equal(a.position.version !== version, ranges.length > 0);
  for (const { start, count } of ranges) {
    assert.equal(start % 3, 0);
    assert.equal(count % 3, 0);
    uploaded.set(pos.subarray(start, start + count), start);
  }
  a.position.clearUpdateRanges();
  assert.deepEqual(uploaded, pos, 'changed heights reach the GPU');
};
const before = pos.slice(), at = (x, z) => { let y = Infinity; for (let m = 0; m < pos.length; m += 3) if (pos[m] === x && pos[m + 2] === z) y = Math.min(y, pos[m + 1]); return y; };
for (let i = 58; i < 65; i++) for (let j = 258; j < 265; j++) load(i, j, true);
const coveredVersion = a.position.version;
load(61, 261, true);
assert.equal(a.position.version, coveredVersion, 'unchanged coverage needs no upload');
assert.ok(at(61000, 261000) < -100);
assert.ok(at(58000, 261000) > 0, 'the edge stays up');

// A camera sees one stretch of the ring, and every square in front of it is inside.
a.mesh.updateMatrixWorld();
for (let d = 0; d < 360; d += 15) {
  const cam = new THREE.PerspectiveCamera(50, 1.6, .3, 24000);
  cam.position.set(61500, 30, 260700); cam.rotation.y = d * Math.PI / 180; cam.updateMatrixWorld();
  a.mesh.onBeforeRender(null, null, cam);
  const { start, count } = a.geometry.drawRange, f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  assert.ok(count / 3 < 20000, `${count / 3} triangles at ${d}`);
  for (let k = 0; k < table.length / 8; k++) {
    const [x, z, lo, hi, o, , , sunk] = table.subarray(k * 8);
    if (sunk) continue;
    const seen = [0, 1, 2, 3].some(c => {
      const X = x + (c & 1) * 1000, Z = z + (c >> 1) * 1000;
      return !horizon.mT.has(X / 1000 * 65536 + Z / 1000) && f.intersectsBox(new THREE.Box3(new THREE.Vector3(X, lo, Z), new THREE.Vector3(X + 1000, hi, Z + 1000)));
    });
    if (!seen) continue;
    assert.ok(o >= start && o < start + count || o + corners >= start && o + corners < start + count, `square ${k} is missing at ${d}`);
  }
}

for (let i = 58; i < 65; i++) for (let j = 258; j < 265; j++) load(i, j, false);
assert.deepEqual(pos, before);

// Moving on: new hills round the new middle, and the overview is back where they ended.
await hills.update(62100, 261000);
assert.equal(hills.active, a, 'a short walk changes nothing');
await hills.update(65000, 261000);
assert.notEqual(hills.active, a);
assert.equal(scene.children.length, 1);
assert.equal(hidden.size, hills.active.squares.size);
hills.dispose();
assert.equal(hidden.size, 0);
assert.equal(scene.children.length, 0);
const t = performance.now();
build({ x0: 44000, z0: 244000, origin, tiles: {}, low: new Float32Array((SIDE + 1) ** 2), cover: new Uint8Array((SIDE + 1) ** 2), gap: new Uint8Array(SIDE * SIDE), colours: COVER_COL });
console.log(`far hills: ${corners / 3} triangles in ${a.squares.size} squares out to ${R * Q / 1000 + 1} km, built in ${(performance.now() - t).toFixed(0)} ms`);
