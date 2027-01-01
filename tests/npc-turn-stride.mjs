import assert from 'node:assert/strict';
import { stepGait, turnStride } from '../public/npc/gait.js';

// One second on a new pavement segment, first at a corner and then after
// turning back. The logical direction stays on the path throughout.
for (const heading of [Math.PI / 2, Math.PI, -Math.PI / 2]) {
  const travel = [];
  for (const hz of [20, 30, 60, 120]) {
    const a = { yaw: 0, p: .25, hs: 1, arch: 'kr-office-m' };
    const dt = 1 / hz, x = Math.sin(heading), z = Math.cos(heading);
    let distance = 0;
    for (let i = 0; i < hz; i++) {
      const prev = a.yaw, phase = a.p;
      const k = turnStride(a, x, z, dt);
      assert.ok(k >= 0 && k <= 1);
      assert.ok(Math.abs(a.yaw - prev) <= 5.2 * dt + 1e-9, 'bounded yaw');
      if (Math.cos(a.yaw - heading) <= 0) assert.equal(k, 0, 'no backwards glide');
      const step = k * 1.35 * dt;
      stepGait(a, step, dt, step > 0);
      if (!step) assert.equal(a.p, phase, 'pivot does not advance walking phase');
      distance += step;
    }
    assert.ok(Math.cos(a.yaw - heading) > .9999 && distance > .75);
    travel.push(distance);
  }
  assert.ok(Math.max(...travel) - Math.min(...travel) < .002, 'same progress at different frame rates');
}

for (const laps of [-5, 0, 7]) {
  const a = { yaw: (2 * laps + 1) * Math.PI - .02 };
  const before = a.yaw;
  assert.equal(turnStride(a, -.02, -1, 1 / 60), 1);
  assert.ok(a.yaw > before && a.yaw < before + .04, 'short turn at angle wrap');
}
console.log('[PASS] pavement corners and reversals at 20 to 120 Hz');
