// Shrubs of the shop front planters (public/props/shop-alley-kit.js shrubby, scripts/lib/shop-alley/fronts.mjs): leaves face outwards,
// stay over the planter, keep a dull evergreen colour, and the three versions stay cheap. Run: node tests/planter-shrubs.mjs
import assert from 'node:assert/strict';
import { Kit, shrubby } from '../public/props/shop-alley-kit.js';
import { shape } from '../public/props/shop-alley-shapes.js';
import { planting } from '../public/props/ped-streets.js';
import { build } from '../scripts/gen-shop-alley-props.mjs';

for (const cone of [false, true]) {
  const k = new Kit(2); shrubby(k, 0, 0, 0, .2, .4, .2, 200, .06, [.06, .09, .03], 5, { cone, n: 8, m: 4 });
  const { P, I, C } = k.pack(); let out = 0, n = 0;
  assert.ok(P.every(Number.isFinite) && C.every(v => v >= 0 && v < .3));
  for (let i = 0; i < P.length; i += 3) assert.ok(Math.hypot(P[i], P[i + 2]) < .3 && P[i + 1] > -.06 && P[i + 1] < .48, 'leaf off the plant');
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(q => P.slice(I[i + q] * 3, I[i + q] * 3 + 3)), u = b.map((v, q) => v - a[q]), w = c.map((v, q) => v - a[q]);
    const N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = a.map((v, q) => (v + b[q] + c[q]) / 3 - (q === 1 ? (cone ? 0 : .19) : 0));
    n++; if (N[0] * m[0] + N[1] * m[1] + N[2] * m[2] > 0) out++;
  }
  assert.ok(out > n * .9, `${out} of ${n} faces look outwards`);
}
const t = [0, 1, 2].map(lv => build('commercial-awning', lv).tris);
assert.ok(t[0] <= 300 && t[1] <= 1200 && t[2] <= 2200, 'triangles ' + t);
// the rows of the regional pedestrian streets keep to their planter (2.0 x .9 m) and stand on its soil
for (const lv of [0, 1, 2]) {
  const k = shape(planting, lv); assert.ok(k.tris <= [120, 650, 1300][lv], 'planting ' + k.tris);
  assert.ok(k.v.every(v => Math.abs(v[0]) < .5 && Math.abs(v[2]) < 1.05 && v[1] > -.1 && v[1] < .65), 'leaves off the planter');
}
const g = [0, 1, 2].map(lv => build('apt-gate', lv).tris); assert.ok(g[0] <= 900 && g[1] <= 3000 && g[2] <= 6000, 'gate ' + g);
console.log('[PASS] planter shrubs', t.join(' / '));
