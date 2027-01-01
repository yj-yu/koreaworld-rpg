// Nurseries and kindergartens (public/props-ext/nurseries.js): where they stand (real chunks: off the roads, outside every building, on a wall)
// and what is built there (inside its own ground, clear of windows, bounded in number, nothing before the gate).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { NURSERIES } from '../public/props-ext/nurseries-data.js';
import { behind, nurseriesNear, nurseryOf, onNursery } from '../public/props-ext/nursery-places.js';
import { maker, wallParts, yardParts, word, clearGround, WORDS } from '../public/props-ext/nurseries.js';
import { isBldg, pip } from '../public/props-ext/alley-life.js';

assert.ok(NURSERIES.length > 80, 'fronts ' + NURSERIES.length);
for (const [x, z, ux, uz, W, D, kind, guess] of NURSERIES) {
  assert.ok(Math.abs(Math.hypot(ux, uz) - 1) < 1e-3 && W >= 5 && W <= 13 && (D === 0 || D >= 3.4 && D <= 6) && kind in WORDS && (guess === 0 || guess === 1));
  assert.equal(nurseriesNear(x, z, 1).length, 1, 'one front at a place');
}

// two real tiles with yards, as the chunk worker builds them
const { WORKER_TABLES } = await import('../src/worker-tables.js'), { ChunkCollider } = await import('../src/streamer.js'), { ROOF_PALETTE } = await import('../src/chunk-format.js');
const per = new Map();
for (const r of NURSERIES) if (r[5]) { const k = Math.floor(r[0] / 500) + '_' + Math.floor(r[1] / 500), u = r[0] / 500 - Math.floor(r[0] / 500), v = r[1] / 500 - Math.floor(r[1] / 500); if (u > .05 && u < .95 && v > .05 && v < .95) per.set(k, [...per.get(k) || [], r]); }
const tiles = [...per].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1)).slice(0, 3), fetched = globalThis.fetch;
let last, up; const ready = new Promise(r => { up = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') up(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
await import('../src/chunk-worker.js');
self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
await ready;
globalThis.fetch = fetched;
let seen = 0;
for (const [k, rows] of tiles) {
  const b = fs.readFileSync(`public/chunks/c_${k}.bin`), coll = new ChunkCollider();
  self.onmessage({ data: { type: 'build', lod: 'near', buffer: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) } });
  assert.equal(last?.type, 'built');
  coll.setChunk(k.replace('_', ','), last.coll); coll.setRoad(k.replace('_', ','), last.road, last.roadSegs);
  const houses = last.coll.filter(isBldg);
  for (const row of rows) {
    const [x, z, ux, uz, W, D] = row, own = houses.find(h => pip(...behind(row), h.pts));
    assert.ok(own, 'a building behind the front'); assert.equal(nurseryOf(own), row); assert.ok(!own.tops, 'no shop front');
    const at = (a, d) => [x - ux * a + uz * d, z - uz * a - ux * d];
    assert.ok(clearGround(at, W / 2, D, (px, pz) => coll.kindAt(px, pz) || houses.some(h => pip(px, pz, h.pts))), 'yard free of roads and buildings');
    assert.ok(onNursery(...at(0, 1)) && !onNursery(...at(0, D + 1)) && !onNursery(...at(W / 2 + 1, 1)));
    seen++;
  }
}
assert.ok(seen > 2, 'yards checked: ' + seen);

// the boxes: corners of each in the frame of the front
const e = new THREE.Euler(), M = new THREE.Matrix4(), R = new THREE.Matrix4(), V = new THREE.Vector3();
const reach = ([x, y, z, sx, sy, sz, , , tilt, roll, turn]) => {
  M.makeRotationFromEuler(e.set(tilt, turn, 0)).multiply(R.makeRotationZ(roll));
  const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], s = sz === 'door' ? .0613 : sz;
  for (const i of [-.5, .5]) for (const j of [-.5, .5]) for (const k of [-.5, .5]) { V.set(sx * i, sy * j, s * k).applyMatrix4(M); [V.x + x, V.y + y, V.z + z].forEach((v, q) => { b[q] = Math.min(b[q], v); b[q + 3] = Math.max(b[q + 3], v); }); }
  return b;
};
let most = 0, slides = 0, far = 0;
for (let seed = 1; seed < 160; seed++) for (const D of [0, 3.4, 4.2, 6]) {
  const w = 3 + seed % 7 * .5, bay = 2.4 + seed % 5 * .3, gap = .3, tall = [3.6, 6.9, 10.2][seed % 3], plain = seed % 4 === 0;
  const rows = plain ? [] : Array.from({ length: Math.round(tall / 3.3) }, (_, i) => [i * 3.3 + .95, i * 3.3 + 2.4]), lines = plain ? [] : Array.from({ length: 9 }, (_, i) => (i - 4) * bay + seed % 3 * .4), drop = seed % 8 / 10;
  const m = maker(), door = wallParts(m, { w, rows, lines, gap, bay, tall, drop, kind: seed % 2, seed, room: D || 1.4 });
  if (!door) continue;
  assert.ok(Math.abs(door.x) + door.half <= w + .03, 'door on the front');
  // painted parts leave the panes free, except where the door stands
  for (const b of m.B) {
    const q = reach(b);
    assert.ok(q.every(Number.isFinite) && b[3] > 0 && b[4] > 0 && (b[5] === 'door' || b[5] > 0));
    assert.ok(q[0] > -w - .2 && q[3] < w + .2 && q[5] < 1.45 && q[4] < tall + .05, 'on its own wall');
    if (!plain && b[7] === 0 && (q[0] > door.x + door.half || q[3] < door.x - door.half)) for (const [a, c] of rows) for (const l of lines) assert.ok(!(q[4] > a + .02 && q[1] < c - .02 && q[3] > l + gap && q[0] < l + bay - gap), 'window free');
  }
  const wall = m.B.length;
  // heights and depths that box-surface.js reads as something else (heaps of rice rolls, a pancake, fans)
  const plainBox = () => { for (const [, , , sx, sy, sz] of m.B) if (sz !== 'door') assert.ok(![.0451, .0401, .0261, .0127, .0137].some(v => Math.abs(sy - v) < .0004) && !(sx > .3 && Math.abs(sx - sy) < .003 && sz < .03) && ![.0157, .0162, .0665, .0457, .1317, .0417, .2313, .0207, .0273, .1007, .1873].some(v => Math.abs(sz - v) < .0003), 'plain box ' + [sx, sy, sz]); };
  if (D) {
    const { gate } = yardParts(m, { w, D, drop, step: drop * .7, seed, door });
    for (const b of m.B.slice(wall)) { const q = reach(b); assert.ok(q[0] > -w - .06 && q[3] < w + .06 && q[2] > 0 && q[5] < D + (b[3] === 1.64 ? .86 : .06), 'inside the yard ' + q.map(v => v.toFixed(2)) + ' w ' + w + ' D ' + D); }
    for (const [x, z, a, c, top] of m.S) assert.ok(top < .1 || !(Math.abs(x - gate) < a + .5 && z + c > .9), 'the way from the gate to the door is open');
    slides += m.S.some(q => q[4] === 2.2 && q[2] === .52);
  }
  plainBox();
  most = Math.max(most, m.B.length); far = Math.max(far, m.B.filter(b => b[7] === 0).length);
}
assert.ok(slides > 50, 'slides ' + slides); assert.ok(most < 420, 'boxes ' + most); assert.ok(far < 190, 'large shapes ' + far);
for (const t of WORDS) { const m = maker(); word(m, t, 0, 0, 0, .6, [[1, 1, 1]]); const q = m.B.map(reach); assert.ok(Math.min(...q.map(v => v[1])) > -.36 && Math.max(...q.map(v => v[4])) < .36 && m.B.length < 60, t + ' ' + m.B.length); }
console.log(`nurseries ok: ${NURSERIES.length} fronts, ${seen} yards on real ground, at most ${most} boxes near, ${far} far`);
process.exit(0);
