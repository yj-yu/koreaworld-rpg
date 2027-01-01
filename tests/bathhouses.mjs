// Bathhouses (public/props-ext/bathhouses.js): chimneys on real ground (off the roads, outside every building, against a wall, no passage closed),
// built of whole boxes that box-surface.js does not take for something else, cheap from afar, and the way in inside its own bay.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { CHIMNEYS } from '../public/props-ext/bathhouses-data.js';
import { chimneyBoxes, frontBoxes, isBath, FAR } from '../public/props-ext/bathhouses.js';
import { isBldg, pip } from '../public/props-ext/alley-life.js';
import { world, segD } from '../scripts/build-nurseries.mjs';

assert.ok(isBath('어디목욕탕', 4) && isBath('어디탕', 4) && !isBath('해물탕', 0) && !isBath('어디사우나매점', 1));
assert.ok(CHIMNEYS.length > 50 && CHIMNEYS.length < 100, 'chimneys ' + CHIMNEYS.length);
const seen = new Set();
for (const r of CHIMNEYS) {
  const [x, z, y, h, ux, uz, w, build, turn] = r;
  assert.ok(r.length === 9 && r.every(Number.isFinite) && Math.abs(Math.hypot(ux, uz) - 1) < 1e-3 && y > -5 && h > 11 && h < 31 && w > .6 && w < .85 && [0, 1, 2].includes(build) && (turn === 0 || turn === 1));
  seen.add(build);
}
assert.equal(seen.size, 3);
// a sample on the ground of the real map
const W = await world();
for (const [x, z, , , ux, uz, w] of CHIMNEYS.filter((_, i) => i % 6 === 0)) {
  W.around(x, z);
  const near = W.buildings(x, z, 30).filter(isBldg), roads = W.roads(x, z, 60), nx = uz, nz = -ux;
  for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) {
    const X = x + (ux * a + nx * b) * w, Z = z + (uz * a + nz * b) * w;
    assert.ok(!near.some(q => pip(X, Z, q.pts)) && !W.coll.kindAt(X, Z) && roads.every(q => segD(X, Z, q) > q[4]), `free ground at ${X}, ${Z}`);
  }
  assert.ok(near.some(q => pip(x - nx * (w + .6), z - nz * (w + .6), q.pts)), 'a wall behind it');
}

const M = new THREE.Matrix4(), Q = new THREE.Matrix4(), E = new THREE.Euler(), V = new THREE.Vector3();
const reach = ([x, y, z, sx, sy, sz, , , , turn, roll]) => {
  M.makeRotationFromEuler(E.set(0, turn, 0)).multiply(Q.makeRotationZ(roll));
  const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const i of [-.5, .5]) for (const j of [-.5, .5]) for (const k of [-.5, .5]) { V.set(sx * i, sy * j, sz * k).applyMatrix4(M); [V.x + x, V.y + y, V.z + z].forEach((v, q) => { b[q] = Math.min(b[q], v); b[q + 3] = Math.max(b[q + 3], v); }); }
  return b;
};
const at = (B, k) => B.filter(b => b[7] <= k && k <= b[8]);
const plain = (B, t) => { for (const [, , , sx, sy, sz, c] of B) {
  assert.ok([sx, sy, sz].every(v => v > 0 && Number.isFinite(v)) && c.length === 3 && c.slice(1).every(v => v >= 0 && v < 1), t);
  assert.ok(![.0451, .0401, .0261, .0127, .0137].some(v => Math.abs(sy - v) < .0003) && ![.01595, .06155, .0665, .0457, .1317, .0417, .3437, .1873, .0273, .1007].some(v => Math.abs(sz - v) < .0004) && Math.abs(sx - .0207) > .0002, `${t}: ${sx} ${sy} ${sz} means something else`);
  if (sz !== .0827) { const f = sz * 100 % 1; assert.ok(f < .239 || f > .301, t + ' is no glass ' + sz); }
} };
let far = 0, mid = 0, close = 0;
for (const [x, z, , h, , , w, build, turn] of CHIMNEYS) {
  const B = chimneyBoxes(h, w, build, turn, Math.round(x * 4) * 7919 + Math.round(z * 4));
  plain(B, 'chimney');
  for (const b of B) { const q = reach(b); assert.ok(q[1] > -1 && q[4] < h + 2 && q[2] > -w - .72 && Math.max(-q[0], q[3], q[5]) < w + .95, 'round its shaft ' + q); }
  // what is seen from FAR covers the whole height
  const f = at(B, 0).map(reach); assert.ok(Math.min(...f.map(q => q[1])) < 0 && Math.max(...f.map(q => q[4])) > h - .02);
  far = Math.max(far, at(B, 0).length); mid = Math.max(mid, at(B, 1).length); close = Math.max(close, at(B, 3).length);
}
assert.ok(far <= 20 && mid <= 150 && close <= 280, `boxes ${far} ${mid} ${close}`);
let most = 0;
for (let seed = 0; seed < 30; seed++) for (const w of [1.3, 1.7, 2.15]) for (const only of ['', '여', '남']) for (const slot of [-1, 0, 1]) {
  const top = 2.75 + seed % 4 * .13, B = frontBoxes(w, top, seed % 5 / 10, seed, only, seed % 3 - 1, slot);
  plain(B, 'front');
  for (const b of B) { const q = reach(b); assert.ok(q[0] > -w - .15 && q[3] < w + .15 && q[2] > -.07 && q[5] < 1.05 && q[4] < top + 3.5, 'inside its bay ' + q); }
  most = Math.max(most, B.length);
}
assert.ok(most <= 200, 'boxes ' + most);
console.log(`bathhouses ok: ${CHIMNEYS.length} chimneys, at most ${far} boxes from ${FAR} m, ${mid} with letters, ${close} close by, way in ${most}`);
process.exit(0);
