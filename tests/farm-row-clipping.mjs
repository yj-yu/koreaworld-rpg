import assert from 'node:assert/strict';
import { CELL, frame } from '../public/nature/farmland-plan.js';

// Independent exhaustive reference for the original four-metre lattice.
function sample(inside, at, across) {
  let first, last;
  for (let t = -CELL * .75; t <= CELL * .75; t += 4) {
    if (!(across ? inside(at, t) : inside(t, at))) continue;
    first ??= t;
    last = t;
  }
  return last - first > 24 ? [first, last] : null;
}

let rows = 0;
function compare(angle, offsets) {
  const { inside, reach } = frame(-17, 830, angle);
  for (const across of [false, true]) {
    for (const at of offsets) {
      const expected = sample(inside, at, across);
      assert.deepEqual(reach(at, across), expected, JSON.stringify({ angle, at, across }));
      rows++;
    }
  }
}

const offsets = Array.from({ length: 337 }, (_, k) => k - 168);
for (let degree = -180; degree <= 180; degree++) {
  compare(degree * Math.PI / 180, offsets);
}
// Probe near-parallel rows, diagonal corner touches, and strict endpoints.
for (let turn = -4; turn <= 4; turn++) {
  for (const delta of [0, 1e-14, -1e-10, 1e-8, -1e-7]) {
    const edge = 106 * Math.SQRT2;
    compare(turn * Math.PI / 4 + delta, [
      -106, -106 + 1e-10, 105.999999, 106, 106 + 1e-10, 168.5, -edge, edge, edge - 28, 2.9, 0,
    ]);
  }
}
console.log(rows, 'farm row spans match the exhaustive scan');
