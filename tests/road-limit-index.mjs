import assert from 'node:assert/strict';
import { createLimitIndex } from '../public/carjack/limit-index.js';

const index = createLimitIndex();
const way = (x, z, limit = 50) => ({ pts: [x, z, x + 18, z, x + 18, z + 14], vl: limit / 3.6 });
const first = way(-52, -40);
const roads = [first, way(-52, -40, 80), { ...way(-52, -41), ys: [2, 2] }];
assert.equal(index.nearest(roads, -50, -40), first);
assert.equal(index.nearest(roads, -34, -26), first);
assert.equal(index.nearest(roads, -50, -70), null);
first.dead = true;
assert.equal(index.nearest(roads, -50, -40), roads[1]);
const last = way(32145, -1930, 60);
roads.splice(1, 2, way(-392, 72), last);
assert.equal(index.nearest(roads, -50, -40), null);
assert.equal(index.nearest(roads, 32145, -1930), last);
assert.equal(index.nearest([way(20, 10), way(30, 12), last], 20, 10).vl, 50 / 3.6);
index.clear();
assert.equal(index.nearest([], 0, 0), null);
assert.equal(index.nearest([{ pts: [], vl: 20 }], 0, 0), null);
const one = { pts: [8, 9, 8, 9], vl: 30 };
assert.equal(index.nearest([one], 8, 9), one);

const long = { pts: [0, 0, 140, 0, -480, 540], vl: 25 };
const stretch = [long];
assert.equal(index.nearest(stretch, 110, -29), long);
assert.equal(index.nearest(stretch, -480, 569), long);
assert.equal(index.nearest(stretch, 110, -30), null);
for (let i = 0; i <= 100; i++) {
  const x = 140 - 6.2 * i, z = 5.4 * i;
  for (const [dx, dz] of [[0, 29], [-29, 0], [19, 22]]) {
    assert.equal(index.nearest(stretch, x + dx, z + dz), long);
  }
}

// Repeated regional replacements have identical counts but different
// positions. Exercise both segments and nearby cells in each region.
for (let round = 0; round < 20; round++) {
  const base = round * 5000 - 50000;
  roads.length = 0;
  for (let i = 0; i < 100; i++) roads.push(way(base + i * 77, i * 7 - 350));
  for (const road of roads) {
    const [x, z] = road.pts;
    for (const [dx, dz] of [[0, 0], [17, 8], [-5, 8], [29, 24]]) {
      assert.equal(index.nearest(roads, x + dx, z + dz), road);
    }
  }
}
console.log('[PASS] Road limits follow equal-sized regional graph replacements and ignore retired roads');
