#!/usr/bin/env node
// Regional car ferries (public/traffic-ext/ferries.js, data by scripts/bake-ferries.mjs) in a browser without the online map tiles:
// gpu-a saw the Mokpo ferry hidden at its berth (the offline render drew beach, cover 8, under it) while its 8 cars still stood at deck
// height on the water, and the island end queue on grass with no road (shots-1212-t section B).
// 1) every hull point of every route is on water in the offline render too (no network needed: offline builds from public/korea)
// 2) both ends of every route queue on a road that comes within 60 m of the quay, on dry land in the offline render
// 3) runtime: with the ferry hidden, nothing is drawn at deck height; slipways from quay to road are laid on the ground
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from '../src/three-ns.js';
import * as F from '../public/traffic-ext/ferries.js';
import { FERRIES as D } from '../public/traffic-ext/ferries-data.js';
import { cellOf, segD } from '../scripts/lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const realFetch = globalThis.fetch;
const { renderTerrain } = await import('../scripts/lib/render-terrain.mjs');
const RT = await renderTerrain({ offline: true });

// 1) hull on water offline
let checks = 0, off = 0;
for (const r of D.routes) {
  const T = F.routeTable(r.path);
  for (let s = 0; s <= T.L; s += 5) {
    const [x, z] = T.at(s), y = F.headingAt(T, s), fx = Math.sin(y), fz = Math.cos(y);
    for (const a of [0, F.HULL[0], -F.HULL[0]]) for (const w of [0, F.HULL[1], -F.HULL[1]]) { checks++; off += (await RT.coverAt(x + fx * a + fz * w, z + fz * a - fx * w)) !== 3; }
  }
}
assert.equal(off, 0, `${off} of ${checks} hull points off water in the offline render`);
console.log(`[PASS] 1. offline render: ${checks} hull points on water`);

// 2) queues on a road near the quay, dry offline
const info = {};
for (const r of D.routes) for (const e of ['a', 'b']) {
  const E = r[e];
  let rd = 1e9;
  for (let tx = Math.floor((E.land[0] - 100) / 500); tx <= Math.floor((E.land[0] + 100) / 500); tx++) for (let tz = Math.floor((E.land[1] - 100) / 500); tz <= Math.floor((E.land[1] + 100) / 500); tz++)
    for (const [, p] of cellOf(tx, tz).r) for (let i = 0; i + 3 < p.length; i += 2) rd = Math.min(rd, segD(E.q[0][0], E.q[0][1], p[i], p[i + 1], p[i + 2], p[i + 3]));
  assert.ok(rd < 1, `${r.id} ${e}: queue head on a road (${rd.toFixed(1)} m off)`);
  const dq = Math.hypot(E.q[0][0] - E.land[0], E.q[0][1] - E.land[1]);
  assert.ok(dq < 62, `${r.id} ${e}: road ${dq.toFixed(0)} m from the quay`);
  for (const [x, z] of E.q) { const c = await RT.coverAt(x, z); assert.ok(c >= 0 && c !== 3, `${r.id} ${e}: queue slot on water offline`); }
  info[r.id + '.' + e] = Math.round(dq);
}
console.log('[PASS] 2. queues on a road, metres from quay to queue head:', JSON.stringify(info));

// 3) runtime
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (fs.existsSync(fp)) { const bb = fs.readFileSync(fp); return { ok: true, json: async () => JSON.parse(bb), arrayBuffer: async () => bb.buffer.slice(bb.byteOffset, bb.byteOffset + bb.byteLength) }; }
  return realFetch ? { ok: false, status: 404 } : null;
};
let land = false;
const GY = 2;
globalThis.__game = { hour: 8, streamer: { hasTerrainAt: () => true }, heightAt: () => GY, coverAt: () => (land ? 8 : 3) };
const scene = new THREE.Scene(), fe = F.createFerries({ THREE, scene, assetUrl: p => p });
for (let k = 0; k < 40 && !fe.routes.length; k++) await new Promise(r => setTimeout(r, 30));
assert.equal(fe.routes.length, 3);
const [FM, CM, SM] = fe.meshes, R0 = D.routes[0], T0 = F.routeTable(R0.path), P0 = new THREE.Vector3(R0.a.c[0] + 30, 0, R0.a.c[1] + 30);
const Pc = 2 * (F.DWELL + T0.T), M = new THREE.Matrix4(), pos = new THREE.Vector3();
fe.update(((Pc - fe.routes[0].off) % Pc + Pc) % Pc, P0);
let hiddenChecks = 0, shownAboard = 0;
for (let t = 0; t < Pc; t += 3) {
  land = (t / 3) % 2 === 1;
  fe.update(3, P0);
  if (land) {
    assert.equal(FM.count, 0, 'ferry hidden on a land cell');
    assert.equal(fe.stats.aboard[0], 0, 'no cars counted aboard a hidden ferry');
    for (let j = 0; j < CM.count; j++) { CM.getMatrixAt(j, M); pos.setFromMatrixPosition(M); assert.ok(Math.abs(pos.y - GY) < 1e-6, `car at ${pos.y.toFixed(2)} m with the ferry hidden`); }
    hiddenChecks++;
  } else shownAboard = Math.max(shownAboard, fe.stats.aboard[0]);
}
assert.ok(hiddenChecks > 100 && shownAboard >= 5, `hidden steps ${hiddenChecks}, aboard when shown ${shownAboard}`);
// slipways: the two Mokpo ends are laid (the player is near Mokpo only), flat on the ground, from the quay towards the queue head
assert.ok(SM.visible && SM.name === 'regional-ferry-slipways');
const sp = SM.geometry.attributes.position.array, per = F.SLIP_SEG * 18;
for (const [j, e] of [[0, 'a'], [1, 'b']]) {
  const E = R0[e], seg = sp.slice(j * per, (j + 1) * per);
  let near = false;
  for (let k = 0; k < seg.length; k += 3) { assert.ok(Math.abs(seg[k + 1] - (GY + 0.05)) < 1e-4, 'slipway on the ground'); if (Math.hypot(seg[k] - E.q[0][0], seg[k + 2] - E.q[0][1]) < F.SLIP_W) near = true; }
  assert.ok(near, `slipway ${e} reaches the queue head`);
  for (let k = 0; k < seg.length; k += 9) { const ax = seg[k + 3] - seg[k], az = seg[k + 5] - seg[k + 2], bx = seg[k + 6] - seg[k], bz = seg[k + 8] - seg[k + 2]; assert.ok(az * bx - ax * bz > 0, 'slipway faces up'); }
}
assert.ok(sp.slice(2 * per).every(v => v === 0), 'far ends not laid');
fe.dispose(); assert.ok(!scene.children.includes(SM), 'slipways disposed');
console.log(`[PASS] 3. runtime: ${hiddenChecks} steps with the ferry hidden and no car at deck height (up to ${shownAboard} aboard when shown), Mokpo slipways on the ground`);
process.exit(0);
