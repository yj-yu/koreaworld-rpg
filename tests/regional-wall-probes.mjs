// A 19 m house in a lane outside the Seoul coordinate range. Its 15.6 m
// garden wall has four panels on level ground, and splits over a hump.
import assert from 'node:assert/strict';
import { placeCivic } from '../src/civic-props.js';

const x = -50235, z = -231410;
const house = { k: 2, top: 4, pts: [x, z, x+19, z, x+19, z+7, x, z+7] };
const own = [{ c: 5, w: 3, pts: [[x-5, z-4.5], [x+24, z-4.5]] }];
const walls = opts => placeCivic({ coll: [house], own, H: () => 0, ...opts }).filter(v => v.sc?.wall);

let heights = 0, probes = 0;
const flat = walls({
  H: () => { heights++; return 0; },
  rd: () => { probes++; return false; },
});
assert.equal(flat.length, 4);
assert.equal(probes, 4 * 15, 'five columns with three probes each');
assert.ok(heights <= 20, 'reuse panel seams and collider heights');
const close = (a, b) => Math.abs(a - b) < 1e-8;
for (const [i, v] of flat.entries()) {
  assert.ok(close(v.x, x + 3.65 + 3.9 * i) && close(v.z, z - 1.5));
  const expected = [1.95, .15, -1.95, .15, -1.95, -.15, 1.95, -.15];
  assert.equal(v.sc.pts.length, 8);
  expected.forEach((d, k) => assert.ok(close(v.sc.pts[k], (k % 2 ? v.z : v.x) + d)));
  assert.equal(v.sc.top, 1.5);
}

// Place an obstruction at each probe individually, including both margins of
// the quarter points. A narrow interruption must still remove the first panel.
const first = flat[0];
for (const d of [-2, -1, 0, 1, 2]) for (const side of [-1, 0, 1]) {
  const a = first.x + d * .975, b = first.z + side * .3;
  const obstacle = { pts: [a-.02,b-.02, a+.02,b-.02, a+.02,b+.02, a-.02,b+.02] };
  const onRoad = walls({ rd: (X, Z) => close(X, a) && close(Z, b) });
  const inHouse = walls({ bAt: () => [obstacle] });
  assert.ok(onRoad.length >= 2 && onRoad.every(v => v.x !== first.x));
  assert.deepEqual(inHouse, onRoad);
}

const H = X => Math.max(0, .72 - Math.abs(X - x - 5.6) * .4);
const split = walls({ H });
assert.equal(split.length, 11);
for (const v of split) {
  const g = H(v.x);
  assert.equal(v.y, g - .6);
  assert.equal(v.sc.top, g + 1.5);
  for (const side of [-1, 1]) assert.ok(Math.abs(H(v.x + side * v.s[0] / 2) - g) <= .3);
}
assert.equal(walls({ H: X => X > x + 4 ? 2 : 0 }).length, 0, 'cliff has no usable subdivision');
console.log('[PASS] regional-wall-probes: all 15 probes, footprint, sloping panels and rejection of cliffs');
