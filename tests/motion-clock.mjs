import assert from 'node:assert/strict';
import { motionClock } from '../src/motion-clock.js';

// Run the loop clock with a controllable main thread and compositor.
// Durations are seconds to the game and milliseconds to the scheduler.
function street() {
  let now = 0, turns = 0, pending, motion = 0, active = true, cpu = 0;
  const time = { elapsedTime: 0, _t: 0, getDelta() {
    const dur = (now - this._t) / 1000;
    this._t = now;
    this.elapsedTime += dur;
    return dur;
  } };
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' vs ' + b);
  function advance(dt, wall) {
    assert.ok(dt > 0 && dt <= .05);
    assert.ok(wall >= dt && wall <= 1);
    motion += dt;
    cpu++;
  }
  motionClock(time, () => active, advance, () => now, (callback, delay) => {
    assert.equal(pending, undefined, 'one wakeup per city');
    assert.equal(delay, 50);
    pending = callback;
  });
  let shown = 0;
  function draw(at) {
    now = at;
    const raw = time.getDelta();
    const slice = time.frame(raw);
    close(time.span * 1000, at - shown);
    if (slice) motion += Math.min(slice, .05);
    shown = at;
    turns++;
  }
  function wake(at) {
    now = at;
    assert.ok(pending);
    const f = pending;
    pending = undefined;
    f();
  }
  return { draw, wake, time, close,
    set play(value) { active = value; },
    check(t, steps, draws, armed) {
      close(motion, t);
      assert.deepEqual([cpu, turns, !!pending], [steps, draws, armed]);
      close(time.elapsedTime, time._t / 1000);
    },
  };
}
{
  const s = street();
  for (let i = 1; i <= 90; i++) s.draw(16 * i);
  s.check(1.44, 0, 90, false);
  s.draw(1500);
  s.draw(1516);
  s.wake(1550);
  s.check(1.516, 1, 92, false);
}
// Same 1 s of play after a stall. Pictures may come back between timers.
{
  const fast = street(), slow = street();
  fast.draw(70);
  slow.draw(70);
  for (let i = 1; i <= 50; i++) fast.draw(70 + 20 * i);
  fast.wake(120);
  for (let i = 1; i < 20; i++) slow.wake(70 + 50 * i);
  slow.draw(1070);
  slow.wake(1070);
  fast.check(1.07, 1, 51, false);
  slow.check(1.07, 20, 2, false);
}
// A stalled callback cannot queue unbounded physics work or count as a
// picture. Releasing the input while the tab is hidden stops further work.
{
  const s = street();
  s.draw(100);
  s.wake(4100);
  s.check(.3, 5, 1, true);
  s.play = false;
  s.wake(4150);
  s.check(.3, 5, 1, false);
  s.draw(4166);
  s.check(.35, 5, 2, false);
}
// Timer and frame can share a timestamp. Paused input never starts the pump.
{
  const s = street();
  s.play = false;
  s.draw(500);
  s.check(.05, 0, 1, false);
  s.play = true;
  s.draw(600);
  s.wake(710);
  s.draw(710);
  s.wake(711);
  s.check(.26, 4, 3, false);
}
console.log('World steps below 20 fps keep movement, physics bounds and picture time distinct');
