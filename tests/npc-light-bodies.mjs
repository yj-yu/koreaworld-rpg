// Lighter bodies for citizens who are small in the picture (public/npc/kind-draw.js, light-bodies-worker.js): how far they leave
// the full body, and who gets which.
// Run: node tests/npc-light-bodies.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MeshoptSimplifier } from '../public/lib/meshopt_simplifier.js';
import { lighten } from '../public/npc/light-bodies-worker.js';
import { drawKinds, lightBodies, SIZES, TALL } from '../public/npc/kind-draw.js';

await MeshoptSimplifier.ready;
// Two bodies: capsules with a head of another colour class, glasses, a mask, a phone and eyes.
const P = [], N = [], U = [], C = [], K = [], I = [], IA = THREE.InstancedBufferAttribute;
const add = (g, kind, cls, face = 0) => {
  const base = P.length / 3, n = g.attributes.position.count;
  P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
  for (let i = 0; i < n; i++) { U.push(face ? 5 * 256 : 256, face ? 10 : 1); C.push(cls); K.push(kind); }
  for (const i of g.index.array) I.push(base + i);
};
for (const kind of [0, 1]) {
  add(new THREE.CapsuleGeometry(.24, 1, 10, 24).translate(0, .75, 0), kind, 3);
  add(new THREE.SphereGeometry(.12, 16, 12).translate(0, 1.6, 0), kind, 1);
  add(new THREE.PlaneGeometry(.1, .02, 6, 2).translate(0, 1.62, .13), kind, 7);
  add(new THREE.PlaneGeometry(.15, .1, 12, 7).translate(0, 1.56, .13), kind, 8);
  add(new THREE.BoxGeometry(.01, .14, .07).translate(.3, .9, 0), kind, 9);
  add(new THREE.PlaneGeometry(.02, .02).translate(0, 1.62, .125), kind, 0, 1);
}
const G = new THREE.BufferGeometry();
for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['aCls', C, 1], ['aKd', K, 1]]) G.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s));
G.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1));
const cap = 300, inst = s => new IA(new Float32Array(cap * s), s);
G.setAttribute('aAnim', inst(3)); G.setAttribute('aFade', inst(4));

const light = lightBodies(THREE, G, lighten);
assert.equal(lightBodies(THREE, G), light, 'one list for all who draw this geometry');
assert.equal(light.levels.length, 1, 'everybody in full until the lighter bodies are there');
assert.ok(!light.geometry.attributes.aAnim && light.geometry.attributes.position === G.attributes.position);
await light.ready;
const list = light.geometry.index.array, full = light.levels[0];
assert.deepEqual([...list.subarray(0, I.length)], I, 'the full bodies stay as they are');
const v = (i, o = new THREE.Vector3()) => o.fromArray(P, i * 3), tri = new THREE.Triangle(), at = new THREE.Vector3();
for (const kind of [0, 1]) SIZES.forEach((size, l) => {
  const [from, count] = light.levels[l + 1][kind], used = list.subarray(from, from + count), part = {};
  assert.ok(count / 3 <= size + 40 && count < full[kind][1], `${count / 3} triangles`);
  for (let i = 0; i < count; i += 3) {
    const c = new Set([0, 1, 2].map(k => C[used[i + k]])); assert.equal(c.size, 1, 'no triangle joins two parts');
    for (let k = 0; k < 3; k++) assert.equal(K[used[i + k]], kind);
    part[[...c][0]] = (part[[...c][0]] || 0) + 1;
  }
  assert.ok(part[3] && part[1] && part[8] && part[9] === 12 && !part[7] && !part[0], JSON.stringify(part));
  // Every vertex of the full body lies close to the lighter one.
  let worst = 0;
  for (let i = 0; i < C.length; i += 3) if (K[i] === kind && (C[i] === 3 || C[i] === 1)) {
    let d = 9;
    for (let t = 0; t < count; t += 3) { tri.set(v(used[t]), v(used[t + 1]), v(used[t + 2])); d = Math.min(d, tri.closestPointToPoint(v(i), at).distanceTo(v(i))); }
    worst = Math.max(worst, d);
  }
  assert.ok(worst < [.03, .05][l], `level ${l + 1} leaves the body by ${(worst * 1000).toFixed(0)} mm`);
});

// By height in the picture, for a camera and for a shadow map.
const mesh = new THREE.InstancedMesh(G, new THREE.MeshBasicMaterial(), cap), scene = new THREE.Scene(), gl = { extensions: { has: () => true }, getCurrentViewport: t => t.copy({ w: 1080 }) };
const draw = drawKinds({ THREE, DataTexture: THREE.DataTexture, mesh, uRows: { value: null }, light });
scene.add(mesh, draw);
const camera = new THREE.PerspectiveCamera(60, 16 / 9, .1, 1000); camera.position.set(0, 1.6, 0); camera.updateMatrixWorld();
const tall = d => 1.7 * 1080 / (2 * Math.tan(Math.PI / 6) * d), away = [10, 1.7 * 1080 / 1.1547 / TALL[0] - 1, 1.7 * 1080 / 1.1547 / TALL[0] + 1, 300];
away.forEach((d, i) => mesh.setMatrixAt(i, new THREE.Matrix4().setPosition(0, 0, -d))); mesh.count = 4;
draw.onBeforeRender(gl, scene, camera);
const level = i => light.levels.findIndex(l => l[0][1] === draw._multiDrawCounts[i] && l[0][0] * light.bytes === draw._multiDrawStarts[i]);
assert.deepEqual([0, 1, 2, 3].map(level), [0, 0, 1, 2], away.map(tall).join());
const sun = new THREE.OrthographicCamera(-140, 140, 140, -140, 1, 900); sun.updateMatrixWorld();
draw.onBeforeShadow({ ...gl, getCurrentViewport: t => t.copy({ w: 2048 }) }, draw, camera, sun);
assert.deepEqual([0, 1, 2, 3].map(level), [2, 2, 2, 2], 'a person is 12 texels tall in the shadow map');

// A failure leaves everybody in full.
const G2 = G.clone(); G2.userData = {}; const warn = console.warn; console.warn = () => {};
const none = lightBodies(THREE, G2, () => Promise.reject(new Error('no worker'))); await none.ready; console.warn = warn;
assert.equal(none.levels.length, 1);
console.log('[PASS] light bodies: parts, distance to the full body, choice by height in the picture and in the shadow map, fallback');
