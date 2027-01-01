// Tea fields of Boseong and Seogwang (public/props/tea-fields.js, data scripts/bake-tea-fields.mjs)
//   1. Data: site centres in small-parks.js match, rings are simple shapes, the forest is kept off the fields
//   2. Pieces: the sheet covers the field area, rows keep their spacing (straight and along contours), hedges stay in the field, off the
//      paths and off the ground of the site's own model
//   3. Runtime: fields appear with their terrain, go away with it, follow a change of height; triangle budget; dispose empties the scene
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { make, rowField, TEA, CELL, HEDGE_MAX } from '../public/props/tea-fields.js';
import { clipBox, ears } from '../public/props/field-kit.js';
import { TEA_AT } from '../public/props/small-parks.js';
import { pip } from '../src/street-props.js';

const L = { THREE, pip }, T = make(L), area = P => { let a = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) a += P[j] * P[i + 1] - P[i] * P[j + 1]; return Math.abs(a) / 2; };
const flat = ([A, B, C]) => Math.abs((B[0] - A[0]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[0] - A[0])) / 2;
assert.deepEqual(TEA.map(t => t[2]), TEA_AT, 'small-parks.js knows where the fields are');
const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin;
const clear = JSON.parse(fs.readFileSync('public/data/landmark-tree-clear.json', 'utf8')).circles.filter(c => c[3].startsWith('차밭(')).map(([la, lo, r]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz, r]);

assert.equal(ears([[0, 0], [2, 0], [2, 2], [1, 0.5], [0, 2]]).length, 3);
assert.ok(Math.abs(area(clipBox([-5, -5, 5, -5, 5, 5, -5, 5], 0, 0, 9, 9)) - 25) < 1e-9);
{ // A cone: rows along the contours are rings with even spacing
  const n = 30, c = 9, h = Array.from({ length: n * n }, (_, k) => 0.3 * Math.hypot((k % n + 8) * c, (Math.floor(k / n) + 8) * c)), f = rowField(h, n, n, c);
  for (let j = 4; j < 26; j += 3) for (let i = 4; i < 26; i += 3) { const k = j * n + i, g = Math.hypot(f[k + 1] - f[k - 1], f[k + n] - f[k - n]) / 2 / c; assert.ok(Math.abs(g - 1) < 0.12, `spacing on a cone ${g}`); }
}

const hill = (x, z) => 40 + x * 0.12 + z * 0.05 + 6 * Math.sin(x / 90) + 5 * Math.cos(z / 110);
const stat = {};
for (const [id, row, [cx, cz], skip, fields, paths] of TEA) {
  let sheet = 0, total = 0, tris = 0, off = 0, spots = 0, covered = 0, pieces = 0;
  for (const f of fields) {
    const [deg, P] = f, F = T.buildField(f, row, hill), a = area(P); total += a; tris += F.length;
    const s = F.reduce((q, t) => q + flat(t), 0); sheet += s;
    assert.ok(Math.abs(s - a) < Math.max(4, a * 0.02), `${id} sheet ${s.toFixed(0)} of ${a.toFixed(0)} m2`);
    assert.ok(F.every(t => (t[1][2] - t[0][2]) * (t[2][0] - t[0][0]) - (t[1][0] - t[0][0]) * (t[2][2] - t[0][2]) > 0), 'faces up');
    if (deg !== null) for (const t of F.slice(0, 40)) for (const [p, q] of [[0, 1], [1, 2]]) {
      const d = deg * Math.PI / 180, across = -Math.sin(d) * (t[q][0] - t[p][0]) + Math.cos(d) * (t[q][2] - t[p][2]);
      assert.ok(Math.abs((t[q][3] - t[p][3]) * row - across) < 1e-6, 'straight rows');
    }
    const mid = F[F.length >> 1][0];
    for (const [ax, , az, bx, , bz] of T.hedgesNear(F, paths, skip, mid[0], mid[2])) {
      const x = (ax + bx) / 2, z = (az + bz) / 2; pieces++;
      if (!pip(x, z, P)) off++;
      assert.ok(Math.hypot(x - skip[0], z - skip[1]) >= skip[2], 'clear of the model of the site');
      for (const [hw, Q] of paths) for (let i = 0; i + 3 < Q.length; i += 2) {
        const dx = Q[i + 2] - Q[i], dz = Q[i + 3] - Q[i + 1], t = Math.max(0, Math.min(1, ((x - Q[i]) * dx + (z - Q[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
        assert.ok(Math.hypot(x - Q[i] - t * dx, z - Q[i + 1] - t * dz) > hw - 0.3, 'hedge clear of a path');
      }
    }
    for (const t of F) { const x = (t[0][0] + t[1][0] + t[2][0]) / 3 + cx, z = (t[0][2] + t[1][2] + t[2][2]) / 3 + cz; spots++; if (clear.some(c => (c[0] - x) ** 2 + (c[1] - z) ** 2 < c[2] ** 2)) covered++; }
  }
  assert.ok(off <= pieces * 0.01, `${id}: ${off} of ${pieces} hedges outside`);
  assert.ok(covered / spots > 0.85, `${id}: forest kept off ${covered} of ${spots}`);
  assert.ok(tris < 12000, `${id} sheet triangles ${tris}`);
  stat[id] = { fields: fields.length, ha: +(total / 1e4).toFixed(1), tris };
}

for (const site of TEA) {
  const [id, , [cx, cz], , fields] = site, scene = new THREE.Scene(); let edge = Infinity, up = 0;
  const o = { scene, heightAt: (x, z) => hill(x - cx, z - cz) + up, streamer: { hasTerrainAt: x => x - cx < edge } };
  const big = fields.map(f => f[1]).sort((a, b) => area(b) - area(a))[0], p = { x: cx + big[0], z: cz + big[1] }, layer = T.create(o, site);
  const run = n => { for (let i = 0; i < n; i++) layer.update(1 / 60, p); };
  run(500); assert.equal(layer.built.size, fields.length, `${id} every field`);
  assert.ok(layer.sheet.visible && layer.hedges.visible && layer.hedges.count > 60 && layer.hedges.count < HEDGE_MAX, `${id} hedges ${layer.hedges.count}`);
  stat[id].hedges = layer.hedges.count;
  let most = 0;
  for (const f of fields) for (let i = 0; i < f[1].length; i += 6) { p.x = cx + f[1][i]; p.z = cz + f[1][i + 1]; layer.update(1 / 60, p); most = Math.max(most, layer.hedges.count); }
  stat[id].most = layer.sheet.geometry.attributes.position.count / 3 + most * 8;
  assert.ok(stat[id].most < 20000, `${id} triangles ${stat[id].most}`);
  const y = layer.sheet.geometry.attributes.position.getY(0); up = 3; run(700);
  assert.ok(Math.abs(layer.sheet.geometry.attributes.position.getY(0) - y - 3) < 1e-3, 'follows the terrain');
  edge = 0; run(700); assert.ok(layer.built.size < fields.length && layer.built.size > 0, 'fields leave with their terrain');
  layer.dispose(); assert.equal(scene.children.length, 0);
}
assert.ok(T.siteNear({ x: TEA[0][2][0], z: TEA[0][2][1] }, 2200) === TEA[0] && !T.siteNear({ x: 0, z: 0 }, 2200) && CELL === 11);
console.log('[PASS] regional-tea-fields', JSON.stringify(stat));
