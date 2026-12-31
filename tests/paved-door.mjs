// Existing industrial doors. Dimensions are estimates sampled from the
// two raised footways, rounded to centimetres. No new leaf or collider.
import assert from 'node:assert/strict';
import { recessedSill } from '../public/props-ext/low-glass.js';
import { doorOf, writer } from '../public/props-ext/storefront-kit.js';
import { create as iron, front } from '../public/props-ext/mullae.js';
import { create as hall } from '../public/props-ext/seongsu.js';

const M = iron({}, {}), S = hall({}, {});
const yes = () => true;
function fit({ kit = M, w = 4.28, height = 4.2, bay = 1, edge = .26, rise = .25,
  sign = [], shop = {}, can = yes, bare = () => 15, grade = (_, d) => d < edge ? 0 : rise } = {}) {
  const f = [0, 0, 1, 0, 0, 1, 15, height, w, bay, -1, 1];
  const parts = [];
  const base = recessedSill({ box: (...a) => parts.push(a) }, f, 0, shop, grade, can, bare, kit, sign);
  const [l, r] = doorOf(w, bay), m = (l + r) / 2;
  if (!base) {
    assert.equal(parts.length, 0, 'no leftover tread');
    return;
  }
  assert.ok(Math.abs(base.x - m) < 1e-6 && base.z === 0);
  assert.ok(base.h >= 1.9 && base.lintel - (base.y - 15 + base.h) >= .01799);
  assert.ok(height - 1.8 - (base.y - 15 + base.h) > .08999);
  for (const [a,b,,,c,d] of parts) assert.ok(a >= l && b <= r && c >= 0 && d <= .32);
  for (let j = 0; j <= 60; j++) {
    const a = j * 1.45 / 60;
    for (let k = 0; k <= 10; k++) {
      const p = .095 * k - .905;
      assert.ok(base.y - 15 - grade(m + .43 + p * Math.cos(a), .03 - p * Math.sin(a)) > .016);
    }
  }
  return { base, parts };
}
for (const bay of [0, 1]) {
  const { base, parts } = fit({ bay });
  assert.equal(parts.length, 1, 'pavement already inside the step');
  assert.equal(fit({ kit: S, height: 4.09, rise: .235, edge: .68, bay }).parts.length, 2);
  const [a,b] = doorOf(4.28, bay);
  for (const open of [false,true]) for (const level of [0,1,2]) {
    const W = writer(), box = W.box;
    W.put({ x: 0, y: 0, z: 0, rx: 1, rz: 0, nx: 0, nz: 1, ky: 1 }, 12);
    W.box = (...p) => {
      box(...p);
      const [l,r,y,h] = p;
      if (r > a && l < b && h > 1.85) assert.ok(y >= base.y - 15 + base.h + .01799);
    };
    front(W, { style: 'C', s: 12 }, 4.28, bay, level, yes, open, 4.2, () => 0, null, base.lintel);
  }
  // A tray centred above the neighbour still reaches this frame.
  const plate = (h, nz = 1) => [base.x + 1.7, .04, h, h + .55, 1.28, 0, nz];
  assert.equal(fit({ bay, sign: plate(15 + base.lintel + .09) }), undefined);
  assert.ok(fit({ bay, sign: plate(15 + base.lintel + .11) }));
  assert.ok(fit({ bay, sign: plate(16.9, -1) }));
}
for (const opts of [
  { kit: null }, { w: 2.59 }, { rise: .14 }, { rise: .32 }, { height: 3.98 },
  { edge: .79 }, { bare: (_, d) => d < .26 ? 15 : 15.25 },
  { can: (_, d) => d < .9 }, { shop: { threshold: true } },
  { shop: { out: ['step'] } }, { shop: { more: 'deck' } },
]) assert.equal(fit(opts), undefined);
console.log('[PASS] Raised paving, two door hands, opening arc, trim, signs and exclusions');
