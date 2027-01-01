// Beaches of Jeju (public/props/beaches.js, data scripts/bake-beaches.mjs)
//   1. Data: small-parks.js knows the centres; the sea walls and the car parks stay off the sand; the forest is kept off it
//   2. Pieces: the sand covers the beach above the terrain, triangles stay in their budget
//   3. Runtime: built over several updates after the terrain, leaves streets free, follows a change of the terrain, dispose empties the scene
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { make, BEACHES } from '../public/props/beaches.js';
import { BEACH_KEEP, BEACH_SAND } from '../public/props/beach-keep.js';
import { BEACH_AT, make as makeParks } from '../public/props/small-parks.js';
import { pip } from '../src/street-props.js';

const T = make({ THREE, pip }), all = g => { let r; do r = g.next(); while (!r.done); return r.value; };
assert.deepEqual(BEACHES.map(b => b[1]), BEACH_AT, 'small-parks.js knows where the beaches are');
assert.equal(new Set(BEACHES.map(b => b[0])).size, BEACHES.length);
const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin;
const clear = JSON.parse(fs.readFileSync('public/data/landmark-tree-clear.json', 'utf8')).circles.filter(c => c[3].startsWith('모래 해변(')).map(([la, lo, r]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz, r]);
const area = P => { let a = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) a += (P[j] * P[i + 1] - P[i] * P[j + 1]) / 2; return Math.abs(a); };
let spots = 0, kept = 0;
for (const R of BEACH_SAND) { const xs = R.filter((_, i) => i % 2 === 0), zs = R.filter((_, i) => i % 2); for (let x = Math.min(...xs) + 2; x < Math.max(...xs); x += 7) for (let z = Math.min(...zs) + 2; z < Math.max(...zs); z += 7) if (pip(x, z, R)) { spots++; if (clear.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2])) kept++; } }
assert.ok(spots > 3000 && kept / spots > 0.85, `forest kept off ${kept} of ${spots}`);
assert.ok(BEACH_KEEP.every(([x, z, r]) => r >= 20 && BEACHES.some(b => Math.hypot(b[1][0] - x, b[1][1] - z) < 1300)));

const most = { id: '', n: 0 }, areaOf = L => L.reduce((s, [A, B, C]) => s + Math.abs((B[0] - A[0]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[0] - A[0])) / 2, 0);
for (const b of BEACHES) {
  const F0 = T.fieldOf(b), H = (x, z) => { const c = F0.coast(x, z); return c > 0 ? 0 : Math.min(3, -c * 0.12); }, F = T.fitted(F0, H);
  const ground = all(T.groundSteps(b, H, undefined, F)), sand = ground.filter(t => t[0][5] === 0), n = ground.length;
  if (n > most.n) { most.n = n; most.id = b[0]; }
  assert.ok(n <= 20000, `${b[0]} ${n} triangles`);
  if (b[8]?.lit) { assert.equal(sand.length, 0, `${b[0]}: its sand is drawn by the ground`); continue; }
  const want = b[4].reduce((s, R) => s + area(R), 0), got = areaOf(sand); let dry = 0;
  for (let x = b[7][0]; x < b[7][2]; x += 4) for (let z = b[7][1]; z < b[7][3]; z += 4) if (F.coast(x, z) < 0 && F.inSand(x, z)) dry += 16;
  assert.ok(got > dry * 0.95 && got < want * 1.02, `${b[0]} sand ${got | 0} of ${dry} m2`);
  for (const t of sand) for (const v of t) assert.ok(v[1] >= H(v[0], v[2]) + 0.045 && v[1] < H(v[0], v[2]) + 1.05 && Number.isFinite(v[3]), `${b[0]} sand lies on the ground`);
}

const site = BEACHES.find(b => b[0] === 'gimnyeong'), [, [cx, cz]] = site, F = T.fieldOf(site); let up = 0, there = false;
const p = { x: cx, z: cz }, scene = new THREE.Scene(), R = BEACH_SAND.filter(r => Math.hypot(r[0] - cx, r[1] - cz) < 600).sort((a, b) => area(b) - area(a))[0], mx = R.filter((_, i) => !(i % 2)).reduce((a, b) => a + b, 0) / (R.length / 2), mz = R.filter((_, i) => i % 2).reduce((a, b) => a + b, 0) / (R.length / 2);
const road = { c: 4, w: 6, pts: [[mx - 25, mz], [mx + 25, mz]] }, streamer = { hasTerrainAt: () => there, roadsOfChunk: (i, j) => i === Math.floor(mx / 500) && j === Math.floor(mz / 500) ? [road] : [] };
const layer = T.create({ scene, streamer, coll: null, heightAt: (x, z) => F.coast(x - cx, z - cz) > 0 ? 0 : 1.5 + up }, site);
layer.update(2, p); assert.ok(layer.busy && !layer.ground.visible, 'waits for the terrain');
there = true; const settle = () => { let n = 0; do { layer.update(2, p); n++; } while (layer.busy && n < 9000); return n; };
assert.ok(settle() > 3 && layer.ground.visible, 'made over several updates');
const hits = () => { const q = layer.ground.geometry.attributes.position, a = layer.ground.geometry.attributes.aAt; let n = 0; for (let i = 0; i < q.count; i += 3) if (a.getZ(i) === 0) { const x = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3 + cx, z = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3 + cz; if (Math.abs(x - mx) < 20 && Math.abs(z - mz) < 3 && (a.getY(i) + a.getY(i + 1) + a.getY(i + 2)) / 3 > 0.2) n++; } return n; };
assert.equal(hits(), 0, 'no sand on the street');
const old = layer.ground.geometry; up = 1; layer.update(2, p); settle(); assert.notEqual(layer.ground.geometry, old, 'follows the terrain');
layer.dispose(); assert.equal(scene.children.length, 0);
// One place gives way to the next when the player jumps between two beaches or the next one is nearer
const world = new THREE.Scene(), parks = makeParks({ THREE, pip }).create({ scene: world, streamer: { hasTerrainAt: () => false, addTrees() {}, removeTrees() {} }, coll: null, isLowSpec: () => false, heightAt: () => 0, manifest: { origin: O } });
const visit = async id => { const [, [x, z]] = BEACHES.find(b => b[0] === id); for (let i = 0; i < 40 && parks.beach?.id !== id; i++) { parks.update(0, { x, z }); await new Promise(ok => setTimeout(ok, 5)); } assert.equal(parks.beach?.id, id); assert.equal(world.children.filter(c => c.name === 'beach-ground').length, 1, 'the former beach is gone'); };
await visit('hyeopjae'); await visit('hamdeok'); await visit('jungmun'); parks.dispose();
console.log('[PASS] regional-beaches', JSON.stringify({ beaches: BEACHES.length, spots, kept, most }));
