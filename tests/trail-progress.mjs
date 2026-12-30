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

// A fixed lookahead on a switchback can lie further back than the
// projection. The pin should stay on the current arm until the bend.
for (const cycling of [false, true]) {
  for (const reverse of [false, true]) {
    const points = [[0, 0], [100, 0], [100, 8], [0, 8]];
    const tracker = createProgress(points, { reverse, cycling });
    const z = reverse ? 8 : 0;
    const approach = tracker.update(90, z, 0);
    assert.deepEqual(approach.next, [100, z]);
    close(approach.remainingM, 118);
    const corner = tracker.update(100, z, 1500);
    const beyond = tracker.update(100, 8 - z, 3000);
    assert.equal(corner.next[1], 8 - z);
    assert.ok(beyond.next[0] < 100);
    close(beyond.traveledM, 18);
    assert.ok(!beyond.arrived);
    const far = tracker.update(75, reverse ? 65 : -65, 4500);
    assert.ok(far.offRoute);
    assert.deepEqual(far.next, far.nearest);
  }
}

// A return pin may still be in front of the player while already on
// the wrong side of the bend. Test both banks and both lookahead lengths.
for (const cycling of [false, true]) {
  const lead = cycling ? 80 : 55;
  for (const reverse of [false, true]) {
    const track = createProgress([[0, 0], [120, 0], [120, 8], [0, 8]], { cycling, reverse });
    const z = reverse ? 8 : 0;
    assert.deepEqual(track.update(10, z, 0).next, [10 + lead, z]);
    const approach = track.update(120 - lead + 18, z, 6000);
    assert.deepEqual(approach.next, [120, z]);
    assert.equal(approach.arrived, false);
    assert.deepEqual(track.update(120, 8 - z, 13000).next, [120 - lead, 8 - z]);
  }
}

// Half a lookahead before an exact turnaround the old pin was coincident
// with the walker. The outgoing arm becomes current at the turnaround.
const turnaround = createProgress([[0, 0], [100, 0], [0, 0]]);
assert.deepEqual(turnaround.update(72.5, 0, 0).next, [100, 0]);
assert.deepEqual(turnaround.update(100, 0, 3000).next, [45, 0]);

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

// At 8 m/s, a 250 ms clock misses the exact tip of this out-and-back
// spur. The outbound and returning segments have identical projections.
const spur = [[0, 0], [40, 0], [40, 15.25], [40, 0], [80, 0]];
for (const reverse of [false, true]) {
  const tracker = createProgress(spur, { cycling: true, reverse });
  for (let d = 0; d <= 110; d += 2) {
    const x = d < 40 ? d : Math.max(40, d - 30.5);
    const z = Math.max(0, 15.25 - Math.abs(d - 55.25));
    const step = tracker.update(reverse ? 80 - x : x, z, d * 125);
    close(step.alongM, d);
    close(step.traveledM, d);
    if (d === 110) assert.ok(step.arrived);
  }
}
const shortcut = walk(createProgress(spur, { cycling: true }),
  Array.from({ length: 41 }, (_, i) => [2 * i, 0]), 250);
assert.ok(shortcut.every(s => !s.arrived));

// A pause at the exact turnaround must not send us back along the first
// arm, including when moving in reverse or stopping at a duplicated fix.
for (const reverse of [false, true]) {
  for (const cycling of [false, true]) {
    for (const resting of [false, true]) {
      const tracker = createProgress([[0, 0], [40, 0], [40, 20], [40, 20], [40, 0], [80, 0]],
        { reverse, cycling });
      for (let d = 0; d <= 120; d += 2) {
        const x = d < 40 ? d : Math.max(40, d - 40);
        const z = Math.max(0, 20 - Math.abs(60 - d));
        const time = d * 125 + (d > 60 ? 15000 : 0);
        const step = tracker.update(reverse ? 80 - x : x, z, time);
        close(step.alongM, d);
        close(step.traveledM, d);
        if (d === 60) {
          for (let n = 250; n <= 15000; n += 250) {
            if (resting) assert.ok(tracker.hold(40, 20, time + n));
            else tracker.update(40, 20, time + n);
          }
        }
        if (d === 120) assert.ok(step.arrived);
      }
    }
  }
}

const resting = createProgress(line);
assert.equal(resting.hold(0, 0, 0), false);
resting.update(0, 0, 0);
assert.equal(resting.hold(0, 0, 10001), false);
assert.equal(resting.hold(0, 0, 0), false);
assert.equal(resting.hold(1, 0, 250), false);
assert.ok(resting.hold(0, 0, 5000));
close(resting.update(10, 0, 5250).traveledM, 0);
resting.update(10, 50, 5500);
assert.equal(resting.hold(10, 50, 5750), false);
const speeding = walk(createProgress(line), [[0, 0], [4, 0], [8, 0]], 250);
close(speeding.at(-1).traveledM, 0);

// A continuous movement may stay on a long segment even when both its
// endpoints are far outside the search radius. A jump must search globally.
const extended = [...Array.from({ length: 48 }, (_, i) => [i, 0]),
  [2000, 0], ...Array.from({ length: 64 }, (_, i) => [2001 + i, 0])];
const multi = createProgress(extended);
multi.update(1000, 1, 0);
close(multi.update(1002, 1, 250).alongM, 1002);
const landed = multi.update(2050, 0, 500, true);
close(landed.alongM, 2050);
close(landed.traveledM, 2);
assert.ok(!landed.arrived);

// Joining from outside the corridor must agree with an exhaustive scan,
// including a crossing in a later block and ties on the way back.
const ridge = Array.from({ length: 113 }, (_, i) => [i * 11, (i * 31) % 97]);
ridge.push([0, 0], ...ridge.slice(1, 42));
for (const reverse of [false, true]) {
  const track = createProgress(ridge, { reverse });
  const path = reverse ? ridge.slice().reverse() : ridge;
  for (let i = 0; i < 200; i++) {
    const x = i ? (i * 137) % 1500 - 100 : 5.5;
    const z = i ? (i * 79) % 400 - 150 : 15.5;
    let best = Infinity, index;
    for (let j = 1; j < path.length; j++) {
      const [u, v] = path[j - 1];
      const dx = path[j][0] - u, dz = path[j][1] - v;
      const t = Math.max(0, Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)));
      const gap = Math.hypot(x - u - dx * t, z - v - dz * t);
      if (gap < best) {
        best = gap;
        index = reverse ? ridge.length - j - 1 : j - 1;
      }
    }
    const fix = track.update(x, z, i * 250, true);
    close(fix.offsetM, best);
    if (best < 1e-8) assert.equal(fix.index, index);
    assert.equal(fix.traveledM, 0);
  }
}

// Exercise the mobile section budget without imposing host-specific timings.
const long = createProgress(Array.from({ length: 2000 }, (_, i) => [i, 0]));
for (let i = 0; i <= 1990; i += 10) close(long.update(i, 0, i * 150).alongM, i);
assert.equal(long.update(1999, 0, 299850).arrived, true);
console.log('Trail progress, reversal, crossings, continuity and arrival passed');
