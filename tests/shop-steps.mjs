import assert from 'node:assert/strict';
import { doorSteps, OUT, RISER } from '../public/props-ext/shop-steps.js';
import { sill } from '../public/structs/road-structs.js';

// ground rises to the right by `slope`, `at` metres under the floor at the door
const hill = (gap, slope) => s => -gap + (s - 1) * slope;
assert.equal(doorSteps(.5, 1.45, hill(.05, 0)).length, 0, 'a level door needs no steps');
assert.equal(doorSteps(.5, 1.45, hill(3, .1)).length, 0, 'a door a storey up gets none');
for (const slope of [-.12, .12, .05]) for (const gap of [.25, .45, .8, 1.4]) {
  const boxes = doorSteps(.5, 1.45, hill(gap, slope));
  assert.ok(boxes.length, `steps at ${gap} m`);
  for (const [a, b, low, high, start, depth] of boxes) {
    assert.ok(b > a && high > low && depth > 0 && start >= 0, 'boxes have a size');
    assert.ok(start + depth <= OUT + .35, 'stays near the wall');
  }
  const flat = doorSteps(.5, 1.45, hill(gap, slope), false).filter(b => b[4] === 0 && b[3] < 0 && b[3] > -3 && b[1] - b[0] < 1).map(b => b[3]).sort((p, q) => q - p);
  for (let i = 1; i < flat.length; i++) assert.ok(flat[i - 1] - flat[i] < RISER + .01, 'no riser is too high');
  if (gap > .5) {
    const treads = doorSteps(.5, 1.45, hill(gap, slope), false).filter(b => Math.abs(b[1] - b[0] - .28) < 1e-6), last = treads.at(-1), s = (last[0] + last[1]) / 2;
    assert.ok(Math.sign(s - 1) === Math.sign(slope), 'the steps lead uphill');
    assert.ok(last[3] - hill(gap, slope)(s) < RISER + .06, 'the last step ends at the ground');
    const rail = boxes.filter(b => b[7]);
    assert.equal(rail.length, treads.length > 1 ? 2 : 0, 'two bars run down the steps');
    for (const r of rail) assert.ok(Math.sign(r[7]) === -Math.sign(slope) && Math.abs(Math.abs(r[7]) / (r[1] - r[0]) - RISER / .28) < 1e-6, 'they fall with the steps');
    for (const t of treads) assert.ok(t[2] < hill(gap, slope)((t[0] + t[1]) / 2), 'no step hangs in the air');
  }
}
// The floor itself: a wall of 7 m along x, ground in metres by the slope.
const floor = slope => sill((t, d) => [7 * t, d], x => 20 + (x - 3.5) * slope);
assert.equal(floor(0), 20, 'level ground: the floor lies on it');
assert.equal(floor(.03), 20, 'a slight slope changes nothing');
for (const s of [.129, -.129]) assert.ok(Math.abs(floor(s) + .15 - (20 + 3.15 * .129)) < 1e-9, 'the street covers no more than 15 cm of the upper end');
assert.equal(floor(.4), 20.5, 'never raised by more than half a metre');
console.log('[PASS] shop steps: floor on a slope, level, straight ahead, along the wall');
