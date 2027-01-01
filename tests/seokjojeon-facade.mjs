// Cast against the actual five material buckets on both sides of the KHS handoff.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import '../scripts/lib/world-static.mjs';
import { swap } from '../public/palaces/delivery.js';

const catalog = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
const original = globalThis.fetch;
let framework;
try {
  globalThis.fetch = async () => Response.json(catalog);
  framework = await import('../src/landmarks/index.js');
} finally {
  globalThis.fetch = original;
}
const { LandmarkAssembler, SEOKJOJEON_SPEC: o, localFrame } = framework;
const { seokjojeon: buildSeokjojeon } = await framework.heroRegionFor('seokjojeon')();

const A = new LandmarkAssembler(), id = 'seokjojeon';
buildSeokjojeon(A);
const mats = Object.fromEntries(Object.keys(A.b).map(k => [k, new THREE.MeshBasicMaterial()]));
const nearGroup = A.buildGroup(mats, id), meshes = nearGroup.children;
const { V } = localFrame(A, o.ry), v = p => new THREE.Vector3(...V(...p));
const up = [0, 1, 0], down = [0, -1, 0], north = [0, 0, -1], west = [-1, 0, 0];
const tris = meshes.reduce((s, m) => s + m.geometry.attributes.position.count / 3, 0);
assert.equal(meshes.length, 5);
assert.ok(tris <= 10290 + 6900);
for (const { geometry } of meshes) {
  for (const a of Object.values(geometry.attributes)) {
    assert.equal(a.count, geometry.attributes.position.count);
    assert.ok(a.array.every(Number.isFinite));
  }
}
const cast = (p, d) => new THREE.Raycaster(v(p), v(d)).intersectObjects(meshes, false)[0];
function hit(p, d, name, distance, eps = .002) {
  const h = cast(p, d);
  assert.ok(h && h.object.material === mats[name] && h.face.normal.dot(v(d)) < -.5 &&
    Math.abs(h.distance - distance) < eps, name + ' from ' + p + ' got ' + h?.distance);
}

// Compare every stair with its map platform, then check the pool and eaves.
const { plat } = catalog.meta.find(m => m.id === id);
assert.equal(plat.length, 16);
for (const { pts, h } of plat) {
  const [x, z] = localFrame(A, -o.ry).P((pts[0][0] + pts[2][0]) / 2, (pts[0][1] + pts[2][1]) / 2);
  hit([x, 5, z], down, 'stone', 5 - h);
}
hit([-2.4, 1, 51.6], down, 'glass', 1.26);
// The pedestal is continuous behind the side porticos and has square
// piers under the exposed columns of the upper gallery.
for (const x of [-23, 23]) hit([x, 1.45, 15], north, 'stone', 2.1);
for (const x of [-9.8, 10.1]) {
  const z = o.cols[o.cols.indexOf(x) + 1];
  hit([x, 1.45, 15], north, 'stone', 15 - z - .62);
}
hit([26, 1.45, 4.4], west, 'stone', .88);
hit([-26, 1.45, 4.3], [1, 0, 0], 'stone', 1.08);
for (const [x, z] of [[0, 16.2], [25.4, -2]]) {
  hit([x, 6, z], up, 'stone', 3);
  hit([x, 11, z], up, 'stone', 2);
}
hit([-.74, 11.9, 16.43], up, 'stone', .25);
hit([.6, 4.4, 12], north, 'glass', .98);
hit([.6, 6.5, 12], north, 'glow', .95);
hit([.35, 16.42, 18], north, 'stone', .39, .02);
hit([.35, 16, 9], [0, 0, 1], 'stone', 1.4);

// The gallery remains visible with the hall replaced. Both faces of each
// pane must straddle its surveyed wall, including the more oblique south end.
const slot = { spec: [id, 0, 0, 0, o.ry, 33, 24], obj: {} };
const entry = { id, nearGroup, khs: [slot] };
swap(THREE, entry);
assert.ok(!cast([.6, 4.4, 12], north));
for (const [i, start] of [[8, 21], [16, 66]]) {
  const [ax, az] = o.mus[i], [bx, bz] = o.mus[i + 1];
  for (let k = 0; k < 8; k++) {
    const z = start + 3.2 * k, x = ax + (bx - ax) * (z - az) / (bz - az);
    for (const y of [4.3, 8.5]) {
      hit([x + 1, y, z + .3], west, 'glass', .88);
      hit([x - .2, y, z + .3], [1, 0, 0], 'glass', .08);
    }
  }
}
for (let k = 0; k < 6; k++) {
  const z = 47.25 + 3 * k;
  hit([-31, 1.4, z], west, 'stone', .6);
  hit([-31, 5, z], west, 'stone', .79, .01);
  hit([-31, 11.5, z], west, 'stone', .63, .02);
  if (k < 5) hit([-32.3, 10, z + 1.5], up, 'glow', 1.74);
}
for (const z of [51.75, 54.75, 57.75]) {
  hit([-31.9, 2, z], down, 'stone', .8);
  hit([-31, 2.4, z + .3], west, 'glass', 2.38);
  hit([-31, 2.4, z - .16], west, 'metal', 2.27);
  hit([-31, 4.4, z + .3], west, 'glow', 2.35);
  hit([-31.8, 10, z], up, 'stone', 1.8);
}
slot.obj = null;
swap(THREE, entry);
hit([.6, 4.4, 12], north, 'glass', .98);
console.log('[PASS] Seokjojeon stairs, colonnades, west gallery and hall handoff', tris);
