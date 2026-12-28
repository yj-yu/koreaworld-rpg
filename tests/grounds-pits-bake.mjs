// The bake of quarries, landfills and brownfields answers the committed tiles, and the parts it is made of keep to their rules (node scripts/bake-grounds-pits.mjs)
import assert from 'node:assert/strict';
import { bake } from '../scripts/bake-grounds-pits.mjs';
import { meet, alongRing, spots } from '../scripts/lib/grounds/pits/plot.mjs';
import { facesOf } from '../scripts/lib/grounds/pits/quarry.mjs';
import { reliefOf } from '../scripts/lib/grounds/pits/relief.mjs';

// boxes that touch, cross, or lie apart
const box = (x, z, w, d, yaw = 0) => ({ x, z, w, d, yaw });
assert(meet(box(0, 0, 4, 4), box(4.5, 0, 4, 4)), 'nearer than a metre');
assert(!meet(box(0, 0, 4, 4), box(5.5, 0, 4, 4)));
assert(!meet(box(0, 0, 10, 1), box(3, 3.5, 10, 1)) && meet(box(0, 0, 10, 1), box(3, 3.5, 10, 1, Math.PI / 3)), 'turned into the other one');

// along an outline of either direction the way inwards is the way inwards
const square = [[0, 0], [40, 0], [40, 40], [0, 40]];
for (const ring of [square, [...square].reverse()]) {
  const P = alongRing(ring, 10);
  assert.equal(P.length, 16);
  for (const p of P) assert(Math.hypot(p.x + p.nx * 5 - 20, p.z + p.nz * 5 - 20) < Math.hypot(p.x - 20, p.z - 20));
}
const near = spots(square, { x: 0, z: 0 }, { step: 10 });
assert(near.length === 16 && near.every((p, i) => !i || p.d >= near[i - 1].d));

// heights: a plane that rises one in two along x, on a grid of 20 m
const wide = 12;
const heights = Array.from({ length: wide * 6 }, (_, k) => (k % wide) * 50); // in units of .2 m
const relief = reliefOf('a', { unit: .2, rows: { a: [20, 0, 0, wide, ...heights.map((h, i) => h - (heights[i - 1] || 0))] } });
assert(Math.abs(relief.at(50, 30) - 25) < 1e-9 && Math.abs(relief.slope(50, 30)[0] - .5) < 1e-9 && Math.abs(relief.slope(50, 30)[1]) < 1e-9);
assert(Number.isNaN(relief.at(-30, 0)) && reliefOf('b', { unit: .2, rows: {} }) === null);
assert.deepEqual(facesOf([[-1000, -1000], [-940, -1000], [-940, -940]], { slope: () => [NaN, NaN] }, () => true), [], 'no face where the heights are not known');

const { things, count, tiles, differ } = bake({ check: true });
assert.deepEqual(differ.filter(name => name !== 'index.json'), [], 'run node scripts/bake-grounds-pits.mjs');
for (const [kind, { mapped, ...rest }] of Object.entries(count)) assert.equal(Object.values(rest).reduce((a, b) => a + b), mapped, `every ${kind} is kept or counted as left out`);
assert(count.quarry.kept > 150 && count.landfill.kept > 65 && count.brownfield.kept > 200);
console.log(`[PASS] ${things.length} things of ${count.quarry.kept} quarries, ${count.landfill.kept} landfills and ${count.brownfield.kept} brownfields in ${tiles} tiles as committed`);
