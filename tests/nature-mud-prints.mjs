// Footprints in the mud: one a step, left and right in turn, none in the water, a ring of fixed length, washed away by the tide
import assert from 'node:assert/strict';
import { MOST, STEP, track } from '../public/nature/mud-prints.js';

const dry = { depth: 0, soft: .8 };
const T = track();
for (let k = 0; k <= 200; k++) T.walk(k * .1, 0, 0, dry, k);
const steps = Math.floor(20 / STEP);
assert(Math.abs(T.list.length - steps) <= 5, `${T.list.length} prints on 20 m`);
const sides = T.list.map(p => Math.sign(p[2]));
assert(sides.every((s, k) => !k || s === -sides[k - 1]), 'left, right, left');
assert(T.list.every(p => Math.abs(p[3] - Math.PI / 2) < 1e-9), 'toes point the way one goes');
for (let k = 1; k < T.list.length; k++) assert(T.list[k][0] - T.list[k - 1][0] >= STEP - 1e-9);

// standing still, wading or being carried away leaves none
let n = T.list.length;
for (let k = 0; k < 20; k++) T.walk(20, 0, 0, dry, 300);
assert.equal(T.list.length, n);
for (let k = 0; k < 40; k++) T.walk(20 + k * .2, 0, 0, { depth: .3, soft: 1 }, 300);
assert.equal(T.list.length, n, 'none under water');
T.walk(500, 0, 0, dry, 300);
T.walk(900, 0, 0, dry, 300);
assert.equal(T.list.length, n, 'none across a jump');
T.walk(901, 0, 0, null, 300);

// the ring
for (let k = 0; k < 4000; k++) T.walk(1000 + k * .3, 0, 5, dry, 400);
assert.equal(T.list.length, MOST);

// the tide comes from the east
const east = T.list[MOST - 20][0];
assert.equal(T.wash(x => x > east, 500), true);
assert.equal(T.list.length, MOST - 19);
assert.equal(T.wash(() => false, 500), false);
T.wash(() => false, 1e7);
assert.equal(T.list.length, 0, 'mud closes in time');
assert(MOST * 2 < 500, 'triangles');
console.log(`[OK] ${n} prints on 20 m, ${MOST} at most`);
