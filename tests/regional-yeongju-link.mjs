// Yeongju Station: the covered way can be walked from a platform to the street in the east without a gap or a step, walls keep people
//   on it, no pier stands on a track, and the paving of the square follows the ground (node tests/regional-yeongju-link.mjs)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { solids, out, AT, PLATFORMS, SQUARE, square } from '../scripts/lib/r4-north/yeongju-link.mjs';

const rd = f => JSON.parse(fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8')), id = 'yeongju-station-link';
const { heroLandmarks, landmarkDemY } = rd('data/world-static.json');
const { origin: O } = rd('chunks/manifest.json'), hero = heroLandmarks.find(h => h.id === id), meta = rd('data/landmarks-meta.json').meta.find(m => m.id === id);
assert.equal(landmarkDemY[id], 141.9, 'ground in the station model frame (r4-north/yeongju-link.mjs)');
assert.ok(Math.hypot((hero.lon - O.lon) * O.kx - AT.x, (O.lat - hero.lat) * O.kz - AT.z) < .1);
const s = solids(); assert.deepEqual(meta.plat, s.plat); assert.deepEqual(meta.coll, s.coll);
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
assert.ok([...s.plat, ...s.coll].every(p => p.pts.every(q => Math.hypot(...q) < meta.r)));
const top = (x, z, cur) => Math.max(-9, ...meta.plat.filter(p => inside(p.pts, x, z)).map(p => p.slope ? p.slope[0] + p.slope[1] * (z + p.slope[2]) + p.slope[3] * (x + p.slope[4]) : p.h).filter(y => y <= cur + .5));
const hit = (x, z, y) => meta.coll.some(c => inside(c.pts, x, z) && (c.low ?? -9) < y + 1.7 && c.h > y + .3);

// 1. every platform stair on both sides leads up to the bridge, and from there down to the street
let steps = 0;
for (const p of PLATFORMS) for (const side of [1, -1]) {
  const c = p[0] + p[1] * (side > 0 ? 2 : -2), path = [[c, 11.1 + side * 15], [c, 11.1], [104, 11.1], [279.95, 11.1], [279.95, -1.8], [283.85, -1.8], [283.85, 6.4]];
  let y = 1.8;
  for (let i = 1; i < path.length; i++) { const [a, b] = [path[i - 1], path[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .2);
    for (let k = 0; k <= n; k++) { const [x, z] = out(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n), h = top(x, z, y); assert.ok(Math.abs(h - y) < .2, `${y} to ${h} at ${i}, ${k}`); assert.ok(!hit(x, z, h), `a wall across the way at ${i}, ${k}`); y = h; steps++; } }
  assert.ok(Math.abs(y - .1) < .1);
}
// 2. walls on both sides over the tracks
for (let u = 105; u < 277; u += 1) for (const v of [-1.87, 1.87]) assert.ok(hit(...out(u, 11.1 + v), 7.7), `open side at ${u}`);

// 3. no pier within 1.7 m of a track, and trains pass under the deck
const D = rd('korea/rw_9_5.json'), piers = s.coll.filter(c => c.low == null && c.h === 6.9);
assert.ok(piers.length >= 12);
for (const [, a] of D.t) { let x = 0, z = 0, q = null; for (let i = 0; i < a.length; i += 3) { x += a[i]; z += a[i + 1]; const n = [x / 10 - AT.x, z / 10 - AT.z];
  if (q && Math.hypot(...n) < 400) for (const c of piers) { const cx = (c.pts[0][0] + c.pts[2][0]) / 2, cz = (c.pts[0][1] + c.pts[2][1]) / 2, dx = n[0] - q[0], dz = n[1] - q[1], t = Math.max(0, Math.min(1, ((cx - q[0]) * dx + (cz - q[1]) * dz) / (dx * dx + dz * dz || 1))), m = Math.hypot(cx - q[0] - t * dx, cz - q[1] - t * dz); assert.ok(m > 1.7, `pier ${cx.toFixed(1)}, ${cz.toFixed(1)}: ${m.toFixed(2)} m from a track`); } q = n; } }

// 4. the square falls evenly toward the road
for (let a = SQUARE.s0; a < SQUARE.s1; a += 2) for (let t = SQUARE.t0; t < SQUARE.t1; t += 2) assert.ok(Math.abs(square(a + 1, t) - square(a, t)) < .05 && square(a, t) < 0 && square(a, t) > -1);
console.log(`yeongju link OK: ${steps} steps walked, ${piers.length} pier legs clear of the tracks`);
