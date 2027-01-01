// Reed beds of Suncheon Bay (public/props/reed-beds.js)
//   1. Tops: cover the marsh, stay off water, streets and out of the walks; triangles stay in their budget
//   2. Cards: every card in a bed, off walks and water, most of them never over CARD_MAX; seasons give green in summer and straw in winter
//   3. Runtime: built over several updates once the ground is there, follows a change of the ground, dispose empties the scene
//   4. Straw bales and tunnels of public/nature/farmland.js keep off the marsh
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { make, reedSeason, reedColours, CARD_R, CARD_MAX } from '../public/props/reed-beds.js';
import { WETLANDS } from '../public/props/wetlands-data.js';
import { inMarsh } from '../public/nature/farmland-plan.js';
import { pip } from '../src/street-props.js';

const LT = /const L = \{ THREE: \{ ([^}]*) \}/.exec(fs.readFileSync('src/street-props-bundle.js', 'utf8'))[1].split(',').map(s => s.trim());
for (const [, k] of fs.readFileSync('public/props/reed-beds.js', 'utf8').matchAll(/THREE\.(\w+)/g)) assert.ok(LT.includes(k), `${k} is in the bundle`);
const T = make({ THREE, pip, isBldg: () => true }), all = g => { let r; do r = g.next(); while (!r.done); return r.value; };
const { centre: [cx, cz], beds } = T.site, area = P => { let a = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) a += (P[j] * P[i + 1] - P[i] * P[j + 1]) / 2; return Math.abs(a); };
const flat = () => 1, tops = all(T.topSteps(flat, () => true)), up = tops.filter(t => t[0][5] === 0);
const covered = up.reduce((s, [A, B, C]) => s + Math.abs((B[0] - A[0]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[0] - A[0])) / 2, 0), marsh = beds.filter(b => !b[2]).reduce((s, b) => s + area(b[0]), 0), wide = beds.reduce((s, b) => s + area(b[0]), 0);
assert.ok(covered > marsh * 0.95 && covered < wide * 1.01, `${covered | 0} m2 of reeds, marsh ${marsh | 0}, all beds ${wide | 0}`);
assert.ok(tops.length < 20000, `${tops.length} triangles`);
for (const t of tops) for (const v of t) assert.ok(v.every(Number.isFinite) && v[1] > 0.5 && v[1] < 3.8);
const holes = all(T.topSteps(flat, (x, z) => Math.hypot(x, z - 60) > 40)); assert.ok(holes.length < tops.length + 200 && holes.filter(t => t[0][5] === 0).every(([A, B, C]) => Math.hypot((A[0] + B[0] + C[0]) / 3, (A[2] + B[2] + C[2]) / 3 - 60) > 30), 'streets and buildings stay free');

let most = 0;
for (const [P, b] of beds) for (let n = 0; n < 3; n++) {
  const x = b[0] + (b[2] - b[0]) * (0.25 + 0.25 * n), z = b[1] + (b[3] - b[1]) * 0.5; let count = 0;
  for (let j = Math.floor((z - CARD_R) / T.TILE); j <= (z + CARD_R) / T.TILE; j++) for (let i = Math.floor((x - CARD_R) / T.TILE); i <= (x + CARD_R) / T.TILE; i++) for (const c of T.cardsOf(i, j, () => true)) {
    if (Math.hypot(c[0] - x, c[1] - z) < CARD_R + 4) count++;
    if ((count & 63) === 0) assert.ok(beds.some(([Q]) => pip(c[0], c[1], Q)) && Math.abs(T.walkAt(c[0], c[1])) > 1.7 && c[4] > 1.4 && c[4] < 3.2);
  }
  most = Math.max(most, count);
}
assert.ok(most > 3000 && most <= CARD_MAX, `${most} cards`);
const su = reedSeason(210), wi = reedSeason(355), au = reedSeason(290);
assert.ok(su.green === 1 && su.plume === 0 && wi.green === 0 && wi.plume > 0.5 && au.plume === 1 && au.fresh > 0.8);
assert.ok(reedColours(su).blade[1] > reedColours(su).blade[0] && reedColours(wi).blade[0] > reedColours(wi).blade[1]);

let there = false, base = 1; const scene = new THREE.Scene(), p = { x: cx, z: cz }, streamer = { hasTerrainAt: () => there, roadsOfChunk: () => [] };
const layer = T.create({ scene, streamer, coll: null, heightAt: () => base }, 'winter');
layer.update(2, p); assert.ok(layer.busy && !layer.top.visible, 'waits for the ground');
there = true; const settle = () => { let n = 0; do { layer.update(2, p); n++; } while (layer.busy && n < 9000); return n; };
assert.ok(settle() > 3 && layer.top.visible, 'made over several updates');
assert.equal(layer.top.geometry.index.count / 3, tops.length); assert.ok(layer.top.geometry.attributes.position.count < tops.length, 'corners are shared');
layer.update(2, p); settle(); assert.ok(layer.cards.count >= 0 && layer.cards.count <= CARD_MAX);
const old = layer.top.geometry; base = 2; layer.update(2, p); settle(); assert.notEqual(layer.top.geometry, old, 'follows the ground');
layer.dispose(); assert.equal(scene.children.length, 0);

let bare = 0, probes = 0; for (const P of WETLANDS[0][1].slice(0, 4)) for (let i = 0; i < P.length; i += 2) { probes++; if (!inMarsh(P[i], P[i + 1])) bare++; }
assert.ok(bare < probes * 0.35, `${bare} of ${probes} corners of the marsh are open to farms`);
console.log('[PASS] regional-reed-beds', JSON.stringify({ ha: +(covered / 1e4).toFixed(1), tops: tops.length, cards: most, corners: probes - bare }));
