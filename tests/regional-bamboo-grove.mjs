// Bamboo grove of Juknokwon (public/props/bamboo-groves.js, data scripts/bake-bamboo-groves.mjs)
//   1. Data: the centre in small-parks.js matches, the forest is kept off the grove
//   2. Pieces: the roof covers the grove, stems stay in the outline, off the walks, streets, buildings and the ground of the site's own model
//   3. Runtime: appears with the terrain, follows new buildings, triangle and stem limits, dispose empties the scene
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { make, GROVES, CULM_R, CULM_MAX, topOf } from '../public/props/bamboo-groves.js';
import { BAMBOO_AT } from '../public/props/small-parks.js';
import { pip } from '../src/street-props.js';

const T = make({ THREE, pip, isBldg: b => b.k !== 9 }), [site] = GROVES, [, [cx, cz], skip, P, walks] = site;
assert.deepEqual(GROVES.map(g => g[1]), BAMBOO_AT, 'small-parks.js knows where the grove is');
const segD = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin;
const clear = JSON.parse(fs.readFileSync('public/data/landmark-tree-clear.json', 'utf8')).circles.filter(c => c[3].startsWith('대숲(')).map(([la, lo, r]) => [(lo - O.lon) * O.kx - cx, -(la - O.lat) * O.kz - cz, r]);
let area = 0, spots = 0, kept = 0;
for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) area += (P[j] * P[i + 1] - P[i] * P[j + 1]) / 2; area = Math.abs(area);
for (let x = -400; x < 400; x += 9) for (let z = -400; z < 400; z += 9) if (pip(x, z, P)) { spots++; if (clear.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2])) kept++; }
assert.ok(kept / spots > 0.88, `forest kept off ${kept} of ${spots}`);

const hill = (x, z) => 60 + 20 * Math.cos(x / 170) * Math.cos(z / 190);
const roof = T.buildCanopy(site, hill, () => true), flat = roof.filter(t => t[0][5] === 0), m2 = flat.reduce((s, [A, B, C]) => s + Math.abs((B[0] - A[0]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[0] - A[0])) / 2, 0);
assert.ok(m2 > area * 0.94 && m2 < area * 1.01, `roof ${m2 | 0} of ${area | 0} m2`);
for (const t of flat) for (const v of t) { const h = v[1] - hill(v[0], v[2]); assert.ok(h > 6 && h < 17.5 && h <= topOf(v[0], v[2]) + 1e-9, `roof height ${h}`); }
assert.ok(roof.filter(t => t[0][5] === 1).length > 300 && roof.filter(t => t[0][5] === 2).length > 300);

// A street through the middle of the grove and a building beside it
const mid = [0, 0]; { let best = 0; for (let x = -200; x < 200; x += 20) for (let z = -200; z < 200; z += 20) if (pip(x, z, P)) { let d = Math.hypot(x - skip[0], z - skip[1]) - skip[2]; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) d = Math.min(d, segD(x, z, [P[j], P[j + 1]], [P[i], P[i + 1]])); if (d > best) { best = d; mid[0] = x; mid[1] = z; } } }
const road = { c: 4, w: 6, pts: [[cx + mid[0] - 60, cz + mid[1] + 12], [cx + mid[0] + 60, cz + mid[1] + 12]] }, key = (x, z) => Math.floor(x / 500) + ',' + Math.floor(z / 500);
const B = [cx + mid[0] - 8, cz + mid[1] - 20, cx + mid[0] + 8, cz + mid[1] - 20, cx + mid[0] + 8, cz + mid[1] - 8, cx + mid[0] - 8, cz + mid[1] - 8], b = { k: 2, pts: B, x0: B[0], x1: B[2], z0: B[1], z1: B[5] };
const byChunk = new Map(), scene = new THREE.Scene(); let ground = false;
const streamer = { hasTerrainAt: () => ground, roadsOfChunk: (i, j) => i + ',' + j === key(...road.pts[0]) || i + ',' + j === key(...road.pts[1]) ? [road] : [] };
const layer = T.create({ scene, streamer, coll: { byChunk }, heightAt: (x, z) => hill(x - cx, z - cz) }, site), p = { x: cx + mid[0], z: cz + mid[1] }, M = new THREE.Matrix4();
layer.update(2, p); assert.ok(!layer.roof.visible && layer.busy, 'waits for the terrain');
ground = true; layer.update(2, p); assert.ok(layer.roof.visible && layer.culms.count > 1500 && layer.culms.count <= CULM_MAX, `stems ${layer.culms.count}`);
const stems = layer.culms.count;
byChunk.set(key(b.x0, b.z0), [b]); layer.update(2, p); assert.ok(layer.culms.count < stems, 'a new building makes room');
for (let i = 0; i < layer.culms.count; i++) {
  layer.culms.getMatrixAt(i, M); const x = M.elements[12], z = M.elements[14], h = M.elements[5];
  assert.ok(pip(x, z, P) && Math.hypot(x - mid[0], z - mid[1]) <= CULM_R + 1e-3 && h > 4 && h < 18);
  assert.ok(Math.abs(z - mid[1] - 12) > 5 - 1e-3, 'no stem on the street or its pavement');
  assert.ok(!(Math.abs(x - mid[0]) < 9 && z - mid[1] > -21 && z - mid[1] < -7), 'no stem in the building');
  assert.ok(Math.hypot(x - skip[0], z - skip[1]) >= skip[2] - 1e-3);
  for (const [hw, Q] of walks) for (let k = 0; k + 3 < Q.length; k += 2) assert.ok(segD(x, z, [Q[k], Q[k + 1]], [Q[k + 2], Q[k + 3]]) > hw, 'walks are open');
}
let most = 0; for (let x = -240; x <= 240; x += 24) for (let z = -240; z <= 240; z += 24) if (pip(x, z, P)) { p.x = cx + x; p.z = cz + z; layer.update(0.01, p); most = Math.max(most, layer.culms.count); }
const tris = layer.roof.geometry.attributes.position.count / 3, total = tris + most * 6;
assert.ok(most <= CULM_MAX && total < 36000, `triangles ${total}`);
layer.dispose(); assert.equal(scene.children.length, 0);
console.log('[PASS] regional-bamboo-grove', JSON.stringify({ ha: +(area / 1e4).toFixed(1), roof: tris, most, total }));
