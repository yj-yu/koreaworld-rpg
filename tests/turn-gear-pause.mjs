import assert from 'node:assert/strict';
import { createTurns } from '../public/traffic-ext/turn-round.js';

// A short reverse move between two forward segments. Trace time from
// the actual direction changes, independent of the frame boundary.
for (const hz of [24, 30, 60, 90, 120]) {
  const dt = 1 / hz, motion = new Float64Array(12);
  const edge = { L: 20, pts: [0, 0, 20, 0] };
  const car = { edge, motion, len: 4, wid: 1.8, spawnN: 1, sa: 0 };
  const path = Array.from({ length: 25 }, (_, i) => ({
    x: (i <= 8 ? i : i <= 16 ? 16 - i : i - 16) / 4,
    s: i / 4, d: i > 8 && i <= 16 ? -1 : 1, h: 0, k: 0, z: 0
  }));
  const turns = createTurns({ agents: [car] });
  const y = turns.follow(car, path, edge);
  let changes = 0, paused = 0, leaving = 0;
  for (let frame = 0; frame < 10 * hz && y.i < 20; frame++) {
    const before = motion[4], speed = motion[1], old = y.i;
    y.drive(car, motion, dt);
    assert.ok(motion[1] <= speed + 2.4 * dt + 1e-8);
    if (old !== y.i && (y.i === 8 || y.i === 16)) {
      assert.equal(motion[1], 0);
      assert.ok(y.stop >= .3 - dt && y.stop <= .3);
      changes++;
      paused = y.stop;
      leaving = 0;
    } else if (paused > 0) {
      paused -= dt;
      if (paused > 1e-9) assert.equal(motion[4], before);
    } else if (changes && (y.i === 8 || y.i === 16)) {
      leaving += dt;
      // Accelerating from rest at 2.4 m/s² clears 25 cm in 0.46 s.
      assert.ok(leaving < .46 + dt, 'stuck at the previous segment stop speed');
      assert.equal(Math.sign(motion[4] - before), y.i === 8 ? -1 : 1);
    }
  }
  assert.equal(changes, 2);
  assert.ok(y.i >= 20);
}
console.log('[PASS] forward and reverse at five frame rates, pause, acceleration and restart');
