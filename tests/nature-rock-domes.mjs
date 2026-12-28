import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createDomes, SEOUL, SANBANG, HALLA, ULSAN, MAISAN } from '../public/nature/rock-domes.js';

globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
globalThis.requestAnimationFrame = setImmediate;
globalThis.__game = { streamer: { collider: { extra: [] } } };
let time = 0, attempts = 0;
globalThis.fetch = async url => {
  if (++attempts === 1) return { ok: false };
  return new Response(readFileSync(url));
};
const scene = new THREE.Scene();
const sets = [SEOUL, SANBANG, HALLA, ULSAN, MAISAN];
const peaks = sets.map(set => createDomes({ THREE }, scene, set));
const wait = () => new Promise(resolve => setImmediate(resolve));
const tick = i => peaks[i].tick(...sets[i].at);

// A failed response must not permanently block this peak or poison a
// shared picture. No automatic retry while the player has left.
const real = performance;
globalThis.performance = { now: () => time };
tick(0);
await wait();
tick(0);
time += 16000;
peaks[0].tick(1e6, 1e6);
assert.equal(attempts, 1);
time += real.now();
globalThis.performance = { now: () => real.now() + time };

// All the remaining peaks start before the first has finished painting.
// Dispose the first owner while others still need its pending picture.
const early = createDomes({ THREE }, scene, SEOUL);
early.tick(...SEOUL.at);
peaks.forEach((_, i) => tick(i));
await wait();
assert.equal(early.mesh, null);
early.dispose();
const until = real.now() + 15000;
while (!peaks.every(p => p.mesh) && real.now() < until) await wait();
assert.equal(scene.children.length, peaks.length);
const textures = new Set();
let vertices = 0;
for (const [i, peak] of peaks.entries()) {
  tick(i);
  const { geometry, material } = peak.mesh;
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' };
  material.onBeforeCompile(shader);
  textures.add(shader.uniforms.uRock.value);
  textures.add(shader.uniforms.uRockG.value);
  assert.equal(textures.size, sets[i].gravel ? 4 : 2);
  // Both detail levels and the little hillside pines must be inside the
  // sphere used by Three's frustum test, even above 1,900 m on Hallasan.
  const position = geometry.getAttribute('position');
  const v = new THREE.Vector3();
  for (let k = 0; k < position.count; k++) {
    v.fromBufferAttribute(position, k);
    assert.ok(geometry.boundingSphere.containsPoint(v), sets[i].file);
  }
  vertices += position.count;
}
let disposed = 0;
for (const t of textures) t.addEventListener('dispose', () => disposed++);
for (const p of peaks.slice(0, 3)) p.dispose();
assert.equal(disposed, 0);
peaks[3].dispose();
assert.equal(disposed, 2);
peaks[4].dispose();
assert.equal(disposed, 4);
assert.equal(scene.children.length, 0);
assert.equal(__game.streamer.collider.extra.length, 0);
console.log('[OK] rock bounds and texture lifetime', { vertices, textures: textures.size });
