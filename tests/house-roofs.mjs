// Hipped roofs of ordinary houses (public/props/giwa-ridges.js): parts sit on the worker's slopes, stay within budget and share the
// rooftop material, so they add no draw. Synthetic house, no browser.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as sp from '../src/street-props.js';
import { ChunkCollider } from '../src/streamer.js';
import { make, hipPart } from '../public/props/giwa-ridges.js';

const G = make({ THREE, createStreetProps: sp.createStreetProps, run: sp.run, mergeParts: sp.mergeParts });
// 14 x 8 m, turned, walls to 10 m, roof 2.4 m high: ridge half length 3, as src/chunk-worker.js reports it.
const a = .5, ux = Math.cos(a), uz = Math.sin(a), at = (l, w) => [100 + ux * l - uz * w, 200 + uz * l + ux * w];
const house = (flip, o = {}) => {
  const q = [[-7, -4], [7, -4], [7, 4], [-7, 4]].map(([l, w]) => at(l, w)), P = (flip ? [...q.slice(1), q[0]] : q).flat();
  const xs = P.filter((_, i) => !(i % 2)), zs = P.filter((_, i) => i % 2);
  return { pts: P, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), top: 12.4, k: 2, gw: false, ridge: [...at(-3, 0), ...at(3, 0), 2.4, 4, 4], ...o };
};
for (const flip of [0, 1]) {
  const [it, more] = G.placeHouses({ coll: [house(flip)] });
  assert.ok(it && !more);
  assert.ok(Math.abs(it.x - 100) < 1e-9 && Math.abs(it.z - 200) < 1e-9 && Math.abs(it.y - 10) < 1e-9 && Math.abs(it.h - 3) < 1e-9);
  assert.ok(Math.abs(Math.hypot(...it.u) - 7) < 1e-9 && Math.abs(Math.hypot(...it.w) - 4) < 1e-9, 'long side along the ridge');
}
const skew = house(0); skew.pts = skew.pts.slice(); skew.pts[0] += 2;
assert.equal(G.placeHouses({ coll: [house(0, { gw: true }), house(0, { k: 6 }), house(0, { ridge: undefined }), skew] }).length, 0, 'giwa, factories, flat roofs and odd plans are left alone');

const tris = L => 2 * hipPart(true, L).index.length / 3 + hipPart(false, L).index.length / 3;
assert.ok(tris(0) <= 70 && tris(1) <= 300 && tris(2) <= 620, `triangles of a roof ${[0, 1, 2].map(tris)}`);
for (const end of [true, false]) for (const L of [0, 1, 2]) {
  const { position: p, normal: n, index: I } = hipPart(end, L);
  for (let i = 0; i < I.length; i += 3) {
    const [A, B, C] = [0, 1, 2].map(k => new THREE.Vector3(...p.slice(I[i + k] * 3, I[i + k] * 3 + 3)));
    assert.ok(B.sub(A).cross(C.sub(A)).dot(new THREE.Vector3(...n.slice(I[i] * 3, I[i] * 3 + 3))) > 0, 'faces look outwards');
  }
}

const cc = new ChunkCollider(); cc.setChunk('0,0', [house(0)]);
const scene = new THREE.Scene(), streamer = { root: { children: [] }, mats: {}, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround() {} };
const layer = G.create({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest: { chunks: { '0,0': 1 } } });
const turn = async n => { for (let i = 0; i < n; i++) { layer.update(1 / 60, { x: 100, y: 0, z: 200 }); await new Promise(r => setImmediate(r)); } };
await turn(100);
const ends = scene.getObjectByName('house-roof-ends'), mid = scene.getObjectByName('house-roof-ridges');
assert.equal(ends.count + mid.count, 0, 'waits for the rooftop material');
const base = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true })); base.name = 'roof-life'; scene.add(base);
await turn(5);
assert.deepEqual([ends.count, mid.count, layer.mesh.count], [2, 1, 0]);
assert.ok(ends.material === base.material && mid.material === base.material, 'one material, one draw');
// The hip corners of both ends land on the corners of the walls, the inner points on the ridge ends.
const m = new THREE.Matrix4(), v = new THREE.Vector3(), near = (p, q) => Math.hypot(p.x - q[0], p.z - q[1]) < 1e-3;
for (const [i, s] of [[0, 1], [1, -1]]) {
  ends.getMatrixAt(i, m);
  assert.ok(m.determinant() > 0);
  v.set(0, 1, 0).applyMatrix4(m); assert.ok(near(v, at(3 * s, 0)) && Math.abs(v.y - 12.4) < 1e-3);
  for (const z of [1, -1]) { v.set(1, 0, z).applyMatrix4(m); assert.ok(near(v, at(7 * s, 4)) || near(v, at(7 * s, -4))); assert.ok(Math.abs(v.y - 10) < 1e-3); }
}
let freed = 0; base.material.addEventListener('dispose', () => freed++);
layer.dispose();
assert.deepEqual([scene.children.length, freed], [1, 0], 'dispose leaves the shared material alone');
console.log('house-roofs OK', [0, 1, 2].map(tris).join('/'), 'triangles a roof');
