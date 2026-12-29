import assert from 'node:assert/strict';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

// The two terminal bays are 60 m apart. Both services also visit the
// clinic, after the initial walk would already have put us on bus two.
const stops = [0, 1000, 1060, 2000, 3000, 4000, 5000].map(x => ({ x, z: 0 }));
const line = (stops, offsets, departure) => ({ stops, offsets, departures: [departure] });
const feeder = line([0, 1, 3], [0, 10, 15], 480);
const onward = line([2, 3, 4], [0, 4, 12], 493);
function connection(second = onward, first = feeder, query = 480) {
  return createPlanner({ stops, routes: [first, second] }).plan(0, 4, query, { maxTransfers: 1 });
}

const trip = connection();
assert.deepEqual(trip.legs.map(l => [l.type, l.from, l.to, l.depart, l.arrive]), [
  ['bus', 0, 3, 480, 495],
  ['bus', 3, 4, 497, 505]
]);
assert.equal(trip.estimated, false);
assert.equal(trip.arrive, 505);

// A single minute at the clinic cannot replace a feasible terminal walk.
const tight = connection(line([2, 3, 4], [0, 3, 12], 493));
assert.equal(tight.legs[1].type, 'walk');
assert.equal(tight.legs[1].meters, 60);
assert.equal(tight.estimated, true);

// Don't turn a short crossing into a longer wait at an exposed platform.
const slow = connection(line([2, 3, 4], [0, 9, 12], 493));
assert.equal(slow.legs[1].type, 'walk');

// Use the feasible visit rather than the last one on a circular line.
const loop = connection(line([2, 3, 5, 3, 4], [0, 4, 7, 10, 12], 493));
assert.equal(loop.legs.length, 2);
assert.equal(loop.legs[1].start, 1);
assert.equal(loop.legs[1].depart, 497);

// A bus cannot be boarded at its final stop.
assert.equal(connection(line([2, 4], [0, 12], 493), line([0, 1, 4], [0, 10, 30], 480)).legs[1].type, 'walk');

// Signed origins after midnight still refer to the same previous-day run.
const night = connection(line([2, 3, 4], [0, 4, 12], 1453), line([0, 1, 3], [0, 10, 15], 1440), 0);
assert.deepEqual(night.legs.map(l => [l.depart, l.arrive]), [[0, 15], [17, 25]]);
