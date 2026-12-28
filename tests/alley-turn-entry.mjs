import assert from 'node:assert/strict';
import { alleyTurnEntry } from '../src/traffic/alley-entry.js';

// Nonhyeon: snapshots of four vehicles whose initial alley exit became
// blocked. Each row stores world X/Z, forward vector, remaining distance
// after a 30 Hz step and speed. All changed course inside the normal bend.
const cases = [
  [4829.670923, 5921.658321, -.934450, .356095, .843113, 6.111110],
  [4981.075934, 5788.932258, -.052942, -.998598, 1.230568, 6.111111],
  [5269.975686, 6171.524847, -.933413, .358805, .841586, 6.111111],
  [4972.381276, 6249.262876, -.937119, .349010, .842843, 6.111111]
];
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' vs ' + b);
const lane = new Float64Array(8), m = new Float64Array(10);
for (const [x, z, tx, tz, remaining, speed] of cases) {
  m[4] = x; m[6] = z; m[7] = tx; m[8] = tz;
  const previous = remaining + speed / 30;
  for (const hz of [15, 24, 30, 60, 120]) for (const v of [0, speed]) {
    m[1] = v;
    const step = v / hz, left = previous - step;
    const nominal = 5;
    lane.fill(NaN);
    const entry = alleyTurnEntry(lane, m, left, nominal, 1 / hz);
    close(entry, previous);
    assert.deepEqual([lane[6], lane[7], lane[2], lane[3]], [x, z, tx, tz]);
    // Reconstruct a right turn with a full-length exit tangent. At the
    // original pose the curve parameter must be zero, even if stationary.
    const span = entry + nominal, t = (entry - left) / span;
    close((entry - previous) / span, 0);
    close(t * span, step);
    const forward = t * (2 - t) * entry, side = t * t * nominal;
    const dx = forward * lane[2] - side * lane[3];
    const dz = forward * lane[3] + side * lane[2];
    assert.ok(Math.hypot(dx, dz) <= step + 1e-9, 'no jump on curve entry');
  }
}

// Crossing a normal start during this step must still sample the lane.
// No previous world pose should be copied, including on a round-off tie.
m[1] = 6;
for (const left of [5, 4.9, 4.8, 4.8 - Number.EPSILON * 8, 4.6, 4.5]) {
  lane.fill(0);
  assert.equal(alleyTurnEntry(lane, m, left, 5, 1 / 30), 5);
  assert.ok(lane.every(value => value === 0));
}
console.log('[PASS] four late alley reroutes at five frame rates, stops and ordinary entries');
