// node tests/trail-progress.mjs
import assert from 'node:assert/strict';
import { createProgress } from '../public/trails/progress.js';

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) <= 1e-6, `${actual} != ${expected}`);
}

function walk(tracker, points, ms = 1500) {
  return points.map(([x, z, jump], i) => tracker.update(x, z, i * ms, jump));
}

const road = [[0, 0], [100, 0], [100, 80]];
const west = createProgress(road, { reverse: true });
const east = createProgress(road);
assert.equal(east.lengthM, 180);
assert.equal(west.lengthM, 180);
const right = east.update(20, -3, 0);
assert.equal(right.index, 0);
close(right.offsetM, 3);
close(right.alongM, 20);
close(right.remainingM, 160);
assert.deepEqual(right.nearest, [20, 0]);
assert.deepEqual(right.next, [75, 0]);
assert.equal(right.turn, 'right');
close(right.turnM, 80);
const left = west.update(103, 20, 0);
assert.equal(left.index, 1);
assert.equal(left.turn, 'left');
close(left.turnM, 20);
close(left.alongM, 60);
assert.deepEqual(left.next, [65, 0]);
assert.deepEqual(road, [[0, 0], [100, 0], [100, 80]]);

const line = [[0, 0], [100, 0]];
const samples = Array.from({ length: 11 }, (_, i) => [10 * i, 0]);
for (const reverse of [false, true]) {
  const states = walk(createProgress(line, { reverse }), reverse ? [...samples].reverse() : samples);
  assert.equal(states[0].arrived, false);
  assert.equal(states.at(-1).arrived, true);
  close(states.at(-1).traveledM, 100);
  close(states.at(-1).remainingM, 0);
}

// Projection clamps at the endpoints without converting perpendicular motion
// into progress. Recovery points toward the nearest leg instead of ahead.
const [before, on, lost, rejoin, after] = walk(createProgress(line),
  [[-5, 0], [0, 0], [10, 40], [90, 0], [102, 0]]);
assert.deepEqual(before.nearest, [0, 0]);
close(before.offsetM, 5);
assert.equal(on.offRoute, false);
assert.equal(lost.offRoute, true);
assert.deepEqual(lost.next, [10, 0]);
assert.equal(rejoin.offRoute, false);
assert.deepEqual(after.nearest, [100, 0]);
assert.equal(after.arrived, false);
close(after.traveledM, 10);

// Overspeed, explicit jumps, background pauses and invalid time sequences
// never grant the missed distance or mark a tracker as complete.
for (const [meters, elapsed, jump] of [[90, 1500, false], [10, 1500, true],
  [10, 30000, false], [10, 0, false], [10, -1000, false]]) {
  const tracker = createProgress(line);
  tracker.update(0, 0, 0);
  let step = tracker.update(meters, 0, elapsed, jump);
  close(step.traveledM, 0);
  for (let x = meters + 10; x <= 100; x += 10) {
    step = tracker.update(x, 0, elapsed + (x - meters) * 150);
  }
  assert.equal(step.arrived, false);
}
const atFinish = walk(createProgress(line), [[100, 0], [100, 0], [100, 0]]);
assert.ok(atFinish.every(s => !s.arrived && !s.reachedEnd && !s.traveledM));

// Entering partway gives directions to the endpoint but never full credit.
for (const reverse of [false, true]) {
  const middle = samples.slice(5).map(([x, z]) => [reverse ? 100 - x : x, z]);
  const states = walk(createProgress(line, { reverse }), middle);
  assert.equal(states[0].reachedEnd, false);
  assert.equal(states.at(-1).reachedEnd, true);
  assert.equal(states.at(-1).arrived, false);
  close(states.at(-1).traveledM, 50);
}
for (const [from, jump] of [[50, false], [85, true]]) {
  const skipped = walk(createProgress(line), [[from, 0], [100, 0, jump], [100, 0]]);
  assert.ok(skipped.every(s => !s.reachedEnd && !s.arrived));
}

// Backtracking counts towards the odometer, not connected coverage.
const wandering = walk(createProgress(line), [0, 10, 20, 10, 20, 10, 20, 10, 20, 10, 20, 90, 100]
  .map(x => [x, 0]));
assert.ok(wandering.at(-1).traveledM > 100);
assert.equal(wandering.at(-1).arrived, false);

// Identical endpoint coordinates must refer to the finish only after
// the preceding edge of the loop has actually been followed.
const loop = [[0, 0], [20, 0], [20, 20], [0, 20], [0, 0]];
for (const reverse of [false, true]) {
  const route = reverse ? [...loop].reverse() : loop;
  const steps = walk(createProgress(loop, { reverse }), route, 2000);
  assert.equal(steps[0].alongM, 0);
  assert.equal(steps[0].arrived, false);
  assert.ok(steps.slice(0, -1).every(s => !s.reachedEnd));
  close(steps.at(-1).alongM, 80);
  assert.equal(steps.at(-1).arrived, true);
  assert.equal(steps.at(-1).reachedEnd, true);
}

const crossing = [[-60, -60], [60, 60], [60, -60], [-60, 60]];
const crossed = walk(createProgress(crossing), [[10, -10], [0, 0], [-8, 8]]);
assert.ok(crossed.every(s => s.index === 2));
close(crossed[2].traveledM, Math.sqrt(2) * 18);
const parallel = [[0, 0], [100, 0], [100, 6], [0, 6]];
const sameArm = walk(createProgress(parallel), [[70, 6], [60, 2], [50, 5]]);
assert.ok(sameArm.every(s => s.index === 2));
close(sameArm[2].traveledM, 20);

const cycle = createProgress(line, { cycling: true });
const fast = walk(cycle, [[0, 0], [25, 0], [50, 0], [75, 0], [100, 0]]);
assert.equal(fast.at(-1).arrived, true);
close(fast.at(-1).traveledM, 100);

for (const invalid of [null, [], [[0, 0]], [[0, 0], [0, 0]], [[0, 1], [NaN, 3]]]) {
  assert.throws(() => createProgress(invalid));
}
assert.throws(() => cycle.update(0, 0, Infinity));
const duplicate = createProgress([[10, 1], [10, 1], [20, 1], [20, 1]]);
assert.equal(duplicate.update(12, 1, 0).index, 1);
close(duplicate.lengthM, 10);

// Exercise the mobile section budget without imposing host-specific timings.
const long = createProgress(Array.from({ length: 2000 }, (_, i) => [i, 0]));
for (let i = 0; i <= 1990; i += 10) close(long.update(i, 0, i * 150).alongM, i);
assert.equal(long.update(1999, 0, 299850).arrived, true);
console.log('Trail progress, reversal, crossings, continuity and arrival passed');
