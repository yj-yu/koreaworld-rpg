import assert from 'node:assert/strict';
import { createProgress } from '../public/trails/progress.js';

const points = [[0, 0], [40, 0], [40, 20], [40, 0], [80, 0]];
for (const reverse of [false, true]) {
  for (const cycling of [false, true]) {
    function returning() {
      const tracker = createProgress(points, { reverse, cycling });
      for (let d = 0; d <= 70; d += 2) {
        const x = Math.min(d, 40);
        const z = Math.max(0, 20 - Math.abs(60 - d));
        assert.equal(tracker.update(reverse ? 80 - x : x, z, d * 125).alongM, d);
      }
      return tracker;
    }

    const track = returning();
    const resume = 40000;
    const paused = track.update(40, 10, resume);
    assert.equal(paused.alongM, 70);
    assert.equal(paused.traveledM, 70);
    assert.equal(paused.remainingM, 50);
    for (let d = 72; d <= 120; d += 2) {
      const x = Math.max(40, d - 40);
      const sample = track.update(reverse ? 80 - x : x, Math.max(0, 80 - d), resume + (d - 70) * 125);
      assert.equal(sample.alongM, d);
      assert.equal(sample.traveledM, d);
      assert.equal(sample.arrived, d >= 108);
    }

    // Changed positions, explicit transport and clock resets still need a global match.
    for (const [z, time, teleport] of [[9, resume, false], [10, resume, true], [10, 100, false]]) {
      const step = returning().update(40, z, time, teleport);
      assert.equal(step.alongM, 40 + z);
      assert.equal(step.traveledM, 70);
      assert.equal(step.arrived, false);
    }
  }
}
console.log('Trail return after a long background pause passed');
