import assert from 'node:assert/strict';
import { outsidePad } from '../scripts/lib/fuel-pad-bounds.mjs';
import { inPoly, segD } from '../scripts/lib/korea-cells.mjs';

const x = -53720.5, z = 313500.25;
const around = offsets => offsets.map((value, i) => value + (i % 2 ? z : x));
const outside = offsets => outsidePad(around(offsets), x, z, 14);
assert.ok(outside([15, -80, 16, 0, 15, 80]));
assert.ok(outside([-100, -16, 100, -16]));
assert.ok(!outside([-100, 0, 100, 0]), 'a long road crosses the forecourt');
assert.ok(!outside([14, 14, 14, 14]), 'repeated vertex on a corner');
const enclosing = [-40, -40, -40, 40, 40, 40, 40, -40];
assert.ok(inPoly(x, z, around(enclosing)));
assert.ok(!outside(enclosing), 'a building surrounds the entire pad');

// Exercise both sides of each rotated pad at the exact road clearance.
// Even a corner at the maximum radial distance must reach the fine test.
let checked = 0;
for (const [hl, hd] of [[10, 7], [10, 6], [8, 6], [10, 5], [8, 5]]) {
  for (let i = 0; i < 256; i++) {
    const angle = i * Math.PI / 128, u = Math.cos(angle), v = Math.sin(angle);
    const radius = Math.hypot(hl + 1, hd + 1);
    for (const sign of [-1, 1]) {
      const px = x + u * (hl + 1) - sign * v * (hd + 1);
      const pz = z + v * (hl + 1) + sign * u * (hd + 1);
      for (const hw of [2, 5.5, 13]) {
        const a = px + sign * (hw + .999), b = pz - 2, d = pz + 2;
        assert.ok(segD(px, pz, a, b, a, d) < hw + 1);
        assert.ok(!outsidePad([a, b, a, d], x, z, radius + hw + 1));
        checked++;
      }
    }
  }
}
console.log('[PASS] regional fuel pad bounds', checked, 'corner contacts');
