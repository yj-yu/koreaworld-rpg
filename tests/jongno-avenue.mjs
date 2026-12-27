// Jong-ro and Gwancheol-dong: corrected heights, upper storeys that lie on their own walls, and the canopy of the Avenue of Youth.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { avenueFronts } from '../scripts/jongno/avenue-fronts.mjs';
import { HEIGHTS } from '../scripts/jongno/fit-avenue-heights.mjs';
import { buildingsOf, centre } from '../scripts/snu-station/build.mjs';
import { HALF, HALL, LINE, YMCA, bays, build } from '../public/props-ext/jongno-street.js';
const json = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url))), tile = buildingsOf('1_-1');
const ring = p => Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]);
const at = (x, z) => tile.filter(b => { const [a, c] = centre(b.pts); return Math.hypot(a - x, c - z) < 1.5; });
for (const [x, z, h] of HEIGHTS) { const [b, ...more] = at(x, z); assert.ok(b && !more.length && Math.abs(b.h - h) < .1, `height at ${x}, ${z}: node scripts/jongno/fit-avenue-heights.mjs --write`); }

// every profile has one building, and its parts stay on the wall, above the shops and below the top of the roof edge
const rows = json('data/jongno/avenue.json').buildings.filter(b => b.frontage);
assert.deepEqual(rows.map(b => b.frontage).sort((a, b) => a - b), Object.keys(avenueFronts).map(Number)); assert.ok(rows.every(b => b.frontage >= 900 && b.frontage < 930));
let parts = 0;
for (const b of rows) {
  const { pts: flat, h } = tile[+b.id.split('/')[1]], pts = ring(flat), n = pts.length;
  for (const [edge, list] of Object.entries(avenueFronts[b.frontage])) {
    assert.ok(+edge < n, `${b.n}: edge ${edge}`); const p = pts[edge], q = pts[(+edge + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); parts += list.length;
    for (const [t, , y, w, ht, depth] of list) assert.ok(t * L - w / 2 > -.06 && t * L + w / 2 < L + .06 && y >= 4.3 && y + ht < h + 1 && depth >= 0 && depth <= .7, `${b.n}, edge ${edge}: part at ${(t * L).toFixed(1)} m of ${L.toFixed(1)}, ${y.toFixed(1)} m up`);
  }
}

// the street mesh: small, flat triangles of the right size, clear of every building, stalls solid
const inside = (x, z) => tile.some(b => { let c = false; const P = ring(b.pts); for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; });
for (const [z, len] of bays()) for (const s of [-1, 1]) for (const e of [-1, 1]) assert.ok(!inside(LINE + s * (HALF + .3), z + e * len / 2), `canopy in a wall at z ${z}`);
const { o, solids, built } = build({ ground: () => 37, free: () => true, hall: 52.5, main: 67.4 });
assert.equal(built, bays().length); assert.equal(solids.length, built); assert.ok(o.I.length / 3 < 9000, `${o.I.length / 3} triangles`); assert.ok(o.P.every(Number.isFinite));
assert.equal(o.P.length, o.N.length); assert.equal(o.P.length / 3, o.U.length / 2); assert.ok(Math.max(...o.I) < o.P.length / 3);
for (let i = 0; i < o.I.length; i += 3) { // the side that is drawn is the side the light falls on
  const [a, b, c] = [0, 1, 2].map(k => o.P.slice(o.I[i + k] * 3, o.I[i + k] * 3 + 3)), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), n = o.N.slice(o.I[i] * 3, o.I[i] * 3 + 3);
  assert.ok((u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] >= -1e-6, `triangle ${i / 3} at ${a.map(v => v.toFixed(1))} faces away from its normal`);
}
const none = build({ ground: () => 37, free: () => false, hall: 52.5, main: 67.4 }); assert.equal(none.built, 0); assert.equal(none.solids.length, 0);
for (const m of [HALL, YMCA]) assert.equal(at(...m.at).length, 1, 'the building under this roof moved');
console.log(`jongno avenue: ok, ${HEIGHTS.length} heights, ${rows.length} fronts of ${parts} parts, ${built} bays of canopy, ${o.I.length / 3} triangles`);
