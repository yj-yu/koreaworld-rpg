// node tests/snu-plaza.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildingsOf, centre } from '../scripts/snu-station/build.mjs';
import { ChunkCollider, pointInPoly, triHitY } from '../src/streamer.js';
import { createSnuNorth, parts } from '../public/props-ext/snu-north.js';

const key = '-5,18', building = buildingsOf('-5_18')[0];
assert.ok(Math.abs(building.h - 21.4) < .001);
const top = 66.298879, ground = () => 40, host = { ...building, top };
const towers = parts(ground), combined = parts(ground, [host]);
const { P, N, C, roofs, tris } = combined;
assert.equal(roofs.length, 1);
assert.ok(tris > towers.tris && tris < 200);
assert.deepEqual(P.slice(0, towers.P.length), towers.P);
for (const bad of [[], [{ ...host, top: top - 4 }], [{ ...host, fittedRoof: true }], [{ ...host, ridge: [1] }]]) {
  assert.deepEqual(parts(ground, bad), towers);
}
const roof = roofs[0], r = roof.ridge, pos = Float32Array.from(P);
assert.equal(r[7], 1);
for (const a of [P, C, N]) assert.ok(a.every(Number.isFinite) && a.length === P.length);
for (let i = towers.P.length; i < P.length; i += 9) {
  const point = k => new THREE.Vector3().fromArray(pos, i + k);
  const normal = point(3).sub(point(0)).cross(point(6).sub(point(0)));
  for (const k of [0, 3, 6]) {
    const { x, y, z } = point(k);
    assert.ok(pointInPoly(x, z, host.pts) && y > top - .001 && y < roof.top + .001);
    assert.ok(normal.dot(new THREE.Vector3().fromArray(N, i + k)) > 0, 'bad winding');
  }
}

// liftNear probes the roof at 1.6 and 4 metres from the pavement. Both must still
// find the flat perimeter. A probe on the arch would also count it as extra floors.
const edges = pts => {
  const q = [];
  for (let i = 0; i < pts.length; i += 2) q.push(new THREE.Vector3(pts[i], 0, pts[i + 1]));
  return q.map((a, i) => new THREE.Line3(a, q[(i + 1) % q.length]));
};
for (const line of edges(host.pts)) for (const side of edges(roof.pts)) {
  for (const [a, b] of [[line, side], [side, line]]) {
    const closest = a.closestPointToPoint(b.start, true, new THREE.Vector3());
    assert.ok(closest.distanceTo(b.start) >= 4 - .001, 'roof too close to a lift probe');
  }
}

// The roof must cover the existing three-metre machinery room in chunk-worker.js.
const xs = host.pts.filter((_, i) => !(i % 2)), zs = host.pts.filter((_, i) => i % 2);
const half = .11 * Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
const [cx, cz] = centre(host.pts);
const coll = new ChunkCollider();
coll.addExtra(roofs);
for (const dx of [-half, half]) for (const dz of [-half, half]) {
  assert.ok(coll.roofAt(cx + dx, cz + dz, Infinity) >= top + 3.1);
}
const len = Math.hypot(r[2] - r[0], r[3] - r[1]), vx = (r[2] - r[0]) / len, vz = (r[3] - r[1]) / len;
let error = 0;
for (const f of [.1, .5, .85]) for (let j = -99; j <= 99; j++) {
  const u = r[5] * Math.sin(j * Math.PI / 200), x = r[0] + f * len * vx + u * vz, z = r[1] + f * len * vz - u * vx;
  let y = -Infinity;
  for (let i = towers.P.length; i < P.length; i += 9) {
    const h = triHitY(pos, i, i + 3, i + 6, x, z);
    if (h > y) y = h;
  }
  const landing = coll.roofAt(x, z, Infinity);
  assert.ok(landing > top && !coll.push({ x, z }, .4, top - .5));
  error = Math.max(error, Math.abs(y - landing));
}
assert.ok(error < .065, 'the rendered and landable heights must agree');
coll.removeExtra(roofs);

// Hold the drawn host during upload, release the landing on retire, rebuild only for a match.
const scene = new THREE.Scene(), tile = {}, stream = { collider: coll, isChunkLoaded: () => true, facadeTiles: new Map([[key, tile]]) };
const before = globalThis.__game, timer = globalThis.setInterval;
let tick, model;
try {
  globalThis.__game = { heightAt: ground, st: { pos: { x: cx, z: cz } }, streamer: stream };
  globalThis.setInterval = fn => { tick = fn; };
  model = createSnuNorth({ THREE }, scene);
  const check = (draws, landings) => {
    tick(); tick();
    assert.equal(scene.children.length, draws);
    assert.equal(coll.extra.length, landings);
  };
  coll.setChunk(key, [host]); check(1, 1);
  tile.waiting = true; tile.back = {}; coll.setChunk(key, null); check(1, 1);
  tile.waiting = false; check(1, 0);
  coll.setChunk(key, [host]); check(1, 1);
  stream.isChunkLoaded = () => false; check(0, 0);
  stream.isChunkLoaded = () => true; check(1, 1);
} finally {
  model?.dispose();
  globalThis.setInterval = timer;
  globalThis.__game = before;
}
assert.equal(coll.extra.length + scene.children.length, 0);
console.log('snu-plaza ok', tris, 'triangles, max landing error', error.toFixed(3), 'm');
