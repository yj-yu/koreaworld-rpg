import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cityTime, motionClock } from '../src/motion-clock.js';
import { piece } from '../src/steady.js';

// Run the loop clock with a controllable main thread and compositor.
// Durations are seconds to the game and milliseconds to the scheduler.
function street() {
  let now = 0, turns = 0, pending, motion = 0, active = true, cpu = 0, whole = 0;
  const time = { elapsedTime: 0, _t: 0, getDelta() {
    const dur = (now - this._t) / 1000;
    this._t = now;
    this.elapsedTime += dur;
    return dur;
  } };
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' vs ' + b);
  function advance(dt, wall, all) {
    assert.ok(dt > 0 && dt <= .05);
    assert.ok(wall >= dt && wall <= 1);
    motion += dt;
    cpu++;
    if (all) whole++;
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
    get whole() { return whole; },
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
// Catching up inside a frame moves the player alone: the picture's own turn
// brings the city along. This is what a slow processor sees all the time.
{
  const s = street();
  for (let i = 1; i <= 10; i++) s.draw(200 * i);
  s.check(2, 30, 10, true);
  assert.equal(s.whole, 0);
}
// While a draw holds the pictures back the city moves on every 100 ms, not at
// every turn, and starts to count again with the next picture.
{
  const s = street();
  s.draw(70);
  for (let i = 1; i <= 10; i++) s.wake(70 + 50 * i);
  s.check(.57, 11, 1, true);
  assert.equal(s.whole, 5);
  s.wake(620);
  s.draw(630);
  s.wake(680);
  assert.equal(s.whole, 5);
  s.wake(730);
  assert.equal(s.whole, 6);
  // One late timer still makes one whole turn of it.
  s.wake(930);
  assert.equal(s.whole, 7);
}
// Time a short turn leaves behind arrives with the next whole one, never twice.
{
  const t = cityTime(), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' vs ' + b);
  near(t.rest(.016, false), .016);
  assert.equal(t.rest(.04, true), 0);
  assert.equal(t.rest(.04, true), 0);
  near(t.rest(.04, false), .12);
  near(t.rest(.016, false), .016);
  for (let i = 0; i < 9; i++) t.rest(.05, true);
  near(t.rest(.05, false), .2);
  // Cars apart from the rest: on the road they move with every short turn.
  t.cars(.05, true);
  near(t.cars(.03, false), .08);
  near(t.cars(.05, false), .05);
  for (let i = 0; i < 3; i++) t.cars(.05, true);
  near(t.cars(.05, false), .1);
}
// The game itself: the word about a whole turn has to get through to stepWorld, and
// what stands before the end of a short turn is the player, the camera and the streets.
{
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const call = main.match(/\(dt, fdt, whole\) => piece\('world', stepWorld, ([^\n]*)\),\n/);
  assert.ok(call, 'main.js hands the turns of the clock to stepWorld');
  const turn = new Function('piece', 'stepWorld', 'dt', 'fdt', 'whole', `return piece('world', stepWorld, ${call[1]})`);
  const seen = [], step = (dt, fdt, live, brief) => seen.push([dt, fdt, live, brief]);
  turn(piece, step, .04, .05, false);
  turn(piece, step, .04, .05, true);
  assert.deepEqual(seen, [[.04, .05, 0, true], [.04, .05, 0, false]]);
  const body = main.slice(main.indexOf('function stepWorld(dt, fdt, live, brief)')), end = body.indexOf('if (brief) return;');
  const place = s => { const i = body.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(end > 0);
  for (const s of ["piece('walk'", "piece('fly'", "part('fleet'", "piece('camera'", "part('streamer'"]) assert.ok(place(s) < end, s + ' runs in every turn');
  for (const s of ["part('zones'", "part('streetlights'", "part('rooftops'", "part('npc'"]) assert.ok(place(s) > end, s + ' waits for a whole turn');
}
console.log('World steps below 20 fps keep movement, physics bounds and picture time distinct');
