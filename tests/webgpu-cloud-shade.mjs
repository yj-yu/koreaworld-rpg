// The shade of drifting clouds on the WebGPU renderer: the map lies in a buffer, two neighbours to a word, and is sent only when it is new.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SIZE, createCloudShade } from '../public/app-ext/cloud-shade.js';
import { cloudShade, pack } from '../src/webgpu/light/cloud-shade.js';

const px = new Uint8Array(SIZE * SIZE * 4); for (let i = 0; i < px.length; i++) px[i] = i * 7 % 256;
const words = pack(px, new Uint32Array(SIZE * SIZE)), byte = (w, n) => words[w] >>> n * 8 & 255;
for (const [i, j] of [[0, 0], [5, 0], [SIZE - 2, 3], [SIZE - 1, 3], [0, SIZE - 1], [SIZE - 1, SIZE - 1]]) {
  const k = j * SIZE + i, next = i < SIZE - 1 ? k + 1 : k; // the last of a row has no neighbour and stands beside itself
  assert.deepEqual([0, 1, 2, 3].map(n => byte(k, n)), [px[k * 4], px[k * 4 + 1], px[next * 4], px[next * 4 + 1]], `${i},${j}`);
}

// ---- what the node reads is what the map says: the same place and the same share as in the WebGL shader
const u = { sunPosition: { value: { x: .5, y: .6, z: .62 } }, cloudCoverage: { value: .32 }, cloudDensity: { value: .6 }, cloudScale: { value: .0002 }, cloudSpeed: { value: .0001 }, cloudElevation: { value: .5 }, time: { value: 60 }, uOvc: { value: 0 } }, scene = new THREE.Scene();
const light = { visible: true, decay: -1, distance: 0, map: null, shadow: { matrix: new THREE.Matrix4() } };
const shade = createCloudShade({ THREE, scene, carrier: { light }, sky: u, shadows: () => true });
assert.equal(shade.light, light);
const sent = [], card = { backend: { isWebGPUBackend: true }, _attributes: { update: (a, type) => sent.push(type) } }, noon = new THREE.Vector3(.3, .9, .2).normalize();
const step = t => { const on = shade.update(130, -50, 0, noon, t, { streetlights: { glow: 0 } }); cloudShade.follow(card, shade); return on; };
if (step(0)) {
  const m = light.shadow.matrix, at = new THREE.Vector3(200, 0, -90), uv = at.clone().applyMatrix4(m), p = cloudShade.place;
  assert.ok(Math.abs(at.x * p.x + p.y - uv.x) < 1e-6 && Math.abs(-at.z * p.x + p.z - uv.y) < 1e-6, 'the same spot of the map');
  assert.equal(p.w, light.distance);
  assert.deepEqual(sent, [3]);
  cloudShade.follow(card, shade); assert.equal(sent.length, 1, 'an old map is not sent again');
  for (let t = 16; sent.length < 2 && t < 4000; t += 16) step(t);
  assert.equal(sent.length, 2, 'a new map is');
} else assert.fail('no shade at noon under broken cloud');
cloudShade.off = true; cloudShade.follow(card, shade); assert.equal(cloudShade.place.w, 0); cloudShade.off = false;
cloudShade.follow({ ...card, backend: {} }, shade); assert.equal(cloudShade.place.w, 0, 'without storage buffers the sun is even, as before');
cloudShade.follow(card, null); assert.equal(cloudShade.place.w, 0, 'a room has no clouds');
console.log('[PASS] webgpu-cloud-shade');
