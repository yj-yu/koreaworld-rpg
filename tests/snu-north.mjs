// Podium of Gwanak Weverpolis and the church towers (public/props-ext/snu-north.js): they stand on their own buildings, face outward and
// stay within the triangles of the area. Run: node tests/snu-north.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildingsOf, centre } from '../scripts/snu-station/build.mjs';
import { pip } from '../public/props-ext/alley-life.js';
import { parts, PODIUM, TOWERS } from '../public/props-ext/snu-north.js';
const B = buildingsOf('-5_18'), [front, back, church] = [B[367], B[368], B[307]];
const wall = (x, z, p) => { let m = 1e9; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const dx = p[i] - p[j], dz = p[i + 1] - p[j + 1], t = Math.max(0, Math.min(1, ((x - p[j]) * dx + (z - p[j + 1]) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(p[j] + dx * t - x, p[j + 1] + dz * t - z)); } return m; };
PODIUM.forEach(([ax, az, bx, bz], i) => {
  const b = i < 2 ? front : back, L = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2, nx = -(bz - az) / L, nz = (bx - ax) / L;
  for (const t of [0, .25, .5, .75, 1]) assert.ok(wall(ax + (bx - ax) * t, az + (bz - az) * t, b.pts) < .6, `face ${i} is off its wall`);
  assert.ok(!pip(mx + nx, mz + nz, b.pts) && pip(mx - nx, mz - nz, b.pts), `face ${i} looks inward`);
});
const [cx, cz] = centre(church.pts);
for (const [x, z] of TOWERS) assert.ok(pip(x, z, church.pts) && Math.hypot(x - cx, z - cz) < 26, 'a tower stands beside the church');
const { P, N, U, tris } = parts(() => 40);
assert.ok(tris < 1500 && P.every(Number.isFinite) && U.length === P.length);
for (let i = 0; i < P.length; i += 9) {
  const u = [3, 4, 5].map(k => P[i + k] - P[i + k - 3]), v = [6, 7, 8].map(k => P[i + k] - P[i + k - 6]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  assert.ok(n[0] * N[i] + n[1] * N[i + 1] + n[2] * N[i + 2] > 0, `triangle ${i / 9} is drawn from behind`);
}
const ys = P.filter((_, i) => i % 3 === 1);
assert.ok(Math.min(...ys) >= 40 && Math.max(...ys) < 40 + 72.8 + 11.5);
for (const f of ['public/props-ext/snu-north.js', 'tests/snu-north.mjs']) assert.ok(!/[\u2014\u2013\u00b7]/.test(readFileSync(new URL('../' + f, import.meta.url), 'utf8')));
console.log('snu-north: ok,', tris, 'triangles');
