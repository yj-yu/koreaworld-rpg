import assert from 'node:assert/strict';
import { along, film, hedge } from '../public/grounds/orchards/body.js';
import { FRUITS, fruitOf } from '../public/grounds/orchards/fruits.js';
import { single } from '../public/grounds/orchards/trees.js';

const row = { from: -12, to: 12, v: 3 };
const site = { long: 24, rows: [row], seed: 51 };
const points = [];
let height = u => 10 + u / 4;
const f = {
  ground(u, v) {
    points.push([u, v]);
    return height(u, v);
  },
  zero: s => s,
};
const slope = along(f, row);
assert.deepEqual(slope, [{ t: -12, y: 7 }, { t: 12, y: 13 }]);
assert.equal(points.length, 5, 'two ends and three interior probes');
assert.equal(new Set(points.map(p => p[0])).size, 5);

// A ridge at the quarter point can be missed by a midpoint-only check.
// The 30 cm bound is strict, including at the last quarter.
for (const at of [-6, 0, 6]) {
  height = u => u === at ? .299 : 0;
  assert.equal(along(f, row).length, 2);
  height = u => u === at ? .3 : 0;
  assert(along(f, row).length > 2);
}
height = u => Math.abs(u);
assert.deepEqual(along(f, row), [{ t: -12, y: 12 }, { t: 0, y: 0 }, { t: 12, y: 12 }]);
height = u => u * u;
assert.deepEqual(along(f, row), [-12, -4, 4, 12].map(t => ({ t, y: t * t })));
assert.deepEqual(along(f, { ...row, to: -8 }), [{ t: -12, y: 144 }, { t: -8, y: 64 }]);

const strips = [];
const shape = { mark() {}, tri() {}, quad(...args) { strips.push(args); return shape; } };
points.length = 0;
film(shape, f, FRUITS[fruitOf('apple')], row);
assert.equal(strips.length, 6);
assert.equal(points.filter(([, v]) => v !== row.v).length, 16);
for (const i of [1, 2, 4, 5]) {
  assert.deepEqual(strips[i - 1][3], strips[i][0]);
  assert.deepEqual(strips[i - 1][2], strips[i][1]);
}

// At middle distance, individual humps have their own fixed grid.
const now = { leaf: 1, bloom: 0, fruit: 0, colour: [.2, .5, .2] };
const peach = FRUITS[fruitOf('peach')];
points.length = 0;
hedge(shape, f, peach, now, site, row, true);
assert.deepEqual(points.map(([u]) => u), [-12, -9, -6, -3, 0, 3, 6, 9, 12]);

// Pear branches and support wires share the same surface during this
// construction step. A later build samples the new terrain independently.
const pear = FRUITS[fruitOf('pear')];
for (const level of [10, 25]) {
  points.length = 0;
  height = () => level;
  const build = single(site, f, { near: shape, far: shape }, pear, now, 3);
  assert.equal(build.next().done, false);
  assert.equal(points.filter(([u]) => u === row.from).length, 1);
  assert.equal(points.filter(([u]) => u === row.to).length, 1);
  assert.equal(strips.at(-1)[0][1], level + pear.tall * .82);
  build.return();
}
console.log('Orchard slope, ridge, film, crown and trellis checks passed');
