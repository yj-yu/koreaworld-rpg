// Fallen leaves under street trees (public/props-ext/fallen-leaves.js): litter by date, species, colours.
// Run: node tests/fallen-leaves.mjs
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { litterAt, brownAt, speciesOf, LEAF } from '../public/props-ext/fallen-leaves.js';

const kst = (m, d) => Date.UTC(2026, m - 1, d, 3);
assert.ok(litterAt(kst(7, 1)) < .05, 'summer: stray leaves only');
assert.ok(litterAt(kst(10, 20)) < .05);
assert.ok(litterAt(kst(11, 5)) > .3 && litterAt(kst(11, 5)) < .7, 'rising in early November');
assert.equal(litterAt(kst(11, 25)), 1, 'peak late November');
assert.ok(litterAt(kst(12, 22)) > .15 && litterAt(kst(12, 22)) < .3, 'mostly collected by late December');
assert.ok(litterAt(kst(2, 15)) < .1 && litterAt(kst(4, 10)) < .05);
for (let m = 1; m <= 12; m++) for (let d = 1; d <= 28; d += 3) { const v = litterAt(kst(m, d)); assert.ok(v >= 0 && v <= 1); }
assert.ok(brownAt(kst(11, 1)) === 0 && brownAt(kst(12, 22)) === 1);
assert.deepEqual([0, 1, 2, 3, 4].map(speciesOf), [0, 2, -1, 1, 3], 'the litter matches the tree above it: ginkgo, zelkova, pine, plane, cherry');
assert.ok(statSync(new URL('../public/textures/fallen_leaves.webp', import.meta.url)).size < 60000, 'leaf sheet stays small');
for (const L of LEAF) { assert.ok(Math.max(...L.fresh, ...L.dry) < .7, 'dark albedo'); assert.ok(L.w[0] < L.w[1] && L.w[1] <= .22); }
console.log('PASS fallen-leaves', { dec22: +litterAt(kst(12, 22)).toFixed(2) });
