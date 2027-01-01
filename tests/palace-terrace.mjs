// The terrace before Donhwamun: size, stairs a person can take, the ground beneath it, and the same rows for looks and feet
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';
import { createTerrace, treads, TURN, FLOOR, WIDE, Z0, Z1, TOP } from '../public/palaces/terrace.js';

const pen = { fillRect() {}, setTransform() {}, createRadialGradient: () => ({ addColorStop() {} }) };
globalThis.document ??= {}; document.createElement = () => ({ getContext: () => pen });
assert.ok(Math.abs(WIDE * (Z1 - Z0) - 678) < 2, 'the measured size of the top');

const { lm } = await loadLandmarks(new ChunkCollider(), m => /^(changdeokgung-donhwamun|palace-changdeokgung)$/.test(m.id), heightAt);
const e = lm.get('changdeokgung-donhwamun'), c = Math.cos(TURN), s = Math.sin(TURN), at = (u, v) => [e.x + u * c + v * s, e.z - u * s + v * c];
assert.ok(Math.abs(e.y - FLOOR) < .01, 'gate and terrace stand at one height');
const foot = (u, v) => { const [x, z] = at(u, v); return Math.max(heightAt(x, z), lm.platformAt(x, z)); };
for (const [a, b, z0, z1, h] of treads) for (const u of [a + .1, 0, b - .1]) {
  const v = (z0 + z1) / 2, [x, z] = at(u, v);
  assert.ok(Math.abs(foot(u, v) - FLOOR - h) < .02, `feet at ${u}, ${v}: ${foot(u, v)} for ${FLOOR + h}`);
  assert.ok(heightAt(x, z) < FLOOR + h, 'soil through the stone');
}
for (let v = Z0 + .5; v < Z1; v += 2) for (const u of [-15.2, -8, 8, 15.2]) { const [x, z] = at(u, v); assert.ok(heightAt(x, z) < FLOOR + TOP - .05, `soil on the terrace at ${u}, ${v}`); }
// From the street through the gate into the palace no step is higher than a stair
for (const u of [-1, 0, 1]) for (let v = 36, last = foot(u, 36); v > -12; v -= .1) { const y = foot(u, v); assert.ok(Math.abs(y - last) < .3, `a step of ${(y - last).toFixed(2)} at ${v.toFixed(1)}`); last = y; }

// East of the gate: hardly a rise up to the palace wall, which starts at the gate, reaches the street and is higher than a person on both sides
const palace = lm.get('palace-changdeokgung'), solids = JSON.parse(fs.readFileSync(new URL('../public/data/landmarks-meta.json', import.meta.url))).meta.find(m => m.id === palace.id).coll;
const inside = (pts, x, z) => { let r = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [c, d] = pts[j]; if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) r = !r; } return r; };
for (let i = 0; i <= 60; i++) {
  // The bend of the two runs is at 33, -.5
  const [u, v] = i < 28 ? [15 + i * 17.9 / 28, 0] : [33.2 + (i - 28) * 21.4 / 32, (i - 28) * 34.8 / 32 - .3], [x, z] = at(u, v);
  const box = solids.find(q => q.pts && [[0, 0], [0, .35], [0, -.35]].some(([a, b]) => { const [X, Z] = at(u + a, v + b); return inside(q.pts, X - palace.x, Z - palace.z); }));
  assert.ok(box, `a hole in the wall at ${u.toFixed(1)}, ${v.toFixed(1)}`);
  const high = palace.y + box.h - heightAt(x, z);
  assert.ok(high > 1.8 && high < 7, `wall ${high.toFixed(1)} m above the soil at ${u.toFixed(1)}, ${v.toFixed(1)}`);
}
for (let v = 1; v < 36; v += 2) for (let u = 17; u < 32 + v * .6; u += 2) { const y = heightAt(...at(u, v)); assert.ok(y < 39.7, `a heap of ${y.toFixed(1)} m before the wall at ${u}, ${v}`); }

const scene = new THREE.Group(), mesh = createTerrace(THREE, scene, e.x, e.z), n = mesh.geometry.index.count / 3;
assert.ok(n < 7000, n + ' triangles');
mesh.geometry.computeBoundingBox(); const b = mesh.geometry.boundingBox;
assert.ok(b.max.y < .01 && b.max.z < Z1 + 1.7 && b.max.x < 15.5);
// Every face looks outwards
const P = mesh.geometry.attributes.position, N = mesh.geometry.attributes.normal, I = mesh.geometry.index, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Vector3();
for (let i = 0; i < I.count; i += 3) { A.fromBufferAttribute(P, I.getX(i)); B.fromBufferAttribute(P, I.getX(i + 1)).sub(A); C.fromBufferAttribute(P, I.getX(i + 2)).sub(A); assert.ok(B.cross(C).dot(M.fromBufferAttribute(N, I.getX(i))) > 0, 'a face turned inwards'); }
console.log(`[PASS] terrace before Donhwamun: ${n} triangles, ${treads.length} levels to walk on`);
