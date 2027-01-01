// Church towers behind Bongcheon-ro (public/props-ext/snu-north.js): they stand on their own building, face outward and
// stay within the triangles of the area. Run: node tests/snu-north.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildingsOf, centre } from '../scripts/snu-station/build.mjs';
import { pip } from '../public/props-ext/alley-life.js';
import { parts, TOWERS } from '../public/props-ext/snu-north.js';
const church = buildingsOf('-5_18')[307];
const [cx, cz] = centre(church.pts);
for (const [x, z] of TOWERS) assert.ok(pip(x, z, church.pts) && Math.hypot(x - cx, z - cz) < 26, 'a tower stands beside the church');
const { P, N, tris } = parts(() => 40);
assert.ok(tris < 200 && P.every(Number.isFinite));
for (let i = 0; i < P.length; i += 9) {
  const u = [3, 4, 5].map(k => P[i + k] - P[i + k - 3]), v = [6, 7, 8].map(k => P[i + k] - P[i + k - 6]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  assert.ok(n[0] * N[i] + n[1] * N[i + 1] + n[2] * N[i + 2] > 0, `triangle ${i / 9} is drawn from behind`);
}
const ys = P.filter((_, i) => i % 3 === 1);
assert.ok(Math.min(...ys) >= 40 && Math.max(...ys) < 40 + 46);
for (const f of ['public/props-ext/snu-north.js', 'tests/snu-north.mjs']) assert.ok(!/[\u2014\u2013\u00b7]/.test(readFileSync(new URL('../' + f, import.meta.url), 'utf8')));
console.log('snu-north: ok,', tris, 'triangles');
