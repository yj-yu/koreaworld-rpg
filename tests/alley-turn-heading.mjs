// Reversing to give way in an alley can join headings calculated on
// opposite sides of atan2's cut. The original samples are from the sedan
// near (4893, 6039) in turn-round.mjs. Mirror the bend and vary frame rate.
import assert from 'node:assert/strict';
import { createTurns } from '../public/traffic-ext/turn-round.js';

const start = 2.9464416543708216, end = -3.201773673191842;
const step = .332, delta = end + 2 * Math.PI - start;
for (const sign of [-1, 1]) for (const hz of [24, 30, 60, 120]) {
  const edge = { L: 20, pts: [-80008, 225000, -79988, 225000] };
  const motion = new Float64Array(12);
  const car = { edge, motion, len: 4.8, wid: 1.9, spawnN: 1, sa: 0 };
  const path = Array.from({ length: 10 }, (_, i) => ({
    x: -80000 + step * i, z: 225000, s: step * i, k: 0, d: -1,
    h: sign * (i < 3 ? start : end),
  }));
  path.stop = true;
  const turn = createTurns({ agents: [car] }).follow(car, path, edge);
  turn.mute = 1;
  let inside = 0;
  for (let frame = 0; frame < 4 * hz && turn.i < 4; frame++) {
    turn.drive(car, motion, 1 / hz);
    const fraction = (motion[4] + 80000) / step - 2;
    if (fraction > 0 && fraction < 1) inside++;
    const h = sign * (start + delta * Math.min(1, Math.max(0, fraction)));
    assert(Math.abs(motion[7] - Math.cos(h)) < 1e-8, 'facing the short arc throughout the step');
    assert(Math.abs(motion[8] - Math.sin(h)) < 1e-8, 'correct side of the bend');
  }
  assert(inside >= 3 && turn.i >= 4, 'passes through the bend without stalling');
}
console.log('[PASS] alley reverse headings in both directions at 24, 30, 60 and 120 Hz');
