// Frame guard (public/lib/frame-guard.js): which step it takes and when it undoes it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { frameGuard, frameMeter } from '../public/lib/frame-guard.js';
import { frameLimit } from '../public/lib/frame-pacer.js';
import { weakChip } from '../public/lib/weak-chip.js';

function rig(opts = {}) {
  const log = [], on = { dpr: 0, reflect: 0, quality: 0 };
  const act = (name, limit) => () => {
    if (on[name] >= limit) return null;
    on[name]++; log.push('-' + name);
    return () => { on[name]--; log.push('+' + name); };
  };
  const g = frameGuard({ ...opts, actions: { dpr: f => act('dpr', 9)(), reflect: act('reflect', 1), quality: act('quality', 2) } });
  return { g, log, on, run(n, fps, work, cap) { for (let i = 0; i < n; i++) g.sample(fps, work, cap); } };
}

// Main thread at 30 ms of a 33 ms frame: fewer pixels would not help.
{
  const r = rig();
  r.run(60, 22, 40);
  assert.ok(r.g.cpuBound);
  assert.deepEqual(r.log, ['-reflect', '-quality', '+quality'], 'CPU bound: no resolution step, and a preset step that did not help is undone');
  r.run(200, 22, 40);
  assert.deepEqual(r.log.length, 3, 'and not tried again for five minutes');
}
// CPU bound and the preset step helps: it stays, but only one.
{
  const r = rig();
  let fps = 22;
  for (let i = 0; i < 80; i++) { r.g.sample(fps, 40); if (r.on.quality) fps = 26; }
  assert.deepEqual(r.log, ['-reflect', '-quality']);
}
// GPU bound (main thread idle half the frame): resolution first, at most two steps.
{
  const r = rig();
  r.run(60, 22, 8);
  assert.equal(r.g.cpuBound, false);
  assert.deepEqual(r.log, ['-dpr', '-dpr', '-reflect', '-quality', '-quality']);
}
// Far behind with the GPU as the limit (an integrated chip at 6 fps): six larger resolution steps, two seconds apart,
// then reflections and the preset; state.far lets a desktop's quality action step too.
{
  const sizes = [];
  const g = frameGuard({ actions: { dpr: f => { sizes.push(f); return () => {}; }, reflect: () => () => {}, quality: () => () => {} } });
  const names = [];
  for (let i = 0; i < 40; i++) { const n = g.sample(6, 10); if (n) names.push(n); }
  assert.equal(g.far, true);
  assert.deepEqual(names.slice(0, 8), ['-dpr', '-dpr', '-dpr', '-dpr', '-dpr', '-dpr', '-reflect', '-quality']);
  assert.ok(sizes.every(f => f === .8), 'larger steps when far behind');
  const fast = frameGuard({ actions: {} }); fast.sample(6, 150); assert.equal(fast.far, false, 'CPU bound is never far: fewer pixels would not help');
}
// Short dips do nothing; a change gets a few seconds to settle before the next one.
{
  const r = rig();
  for (let i = 0; i < 30; i++) r.g.sample(i % 3 === 2 ? 60 : 22, 8);
  assert.deepEqual(r.log, []);
  r.run(3, 22, 8);
  assert.deepEqual(r.log, ['-dpr']);
  r.run(3, 22, 8);
  assert.deepEqual(r.log, ['-dpr'], 'waits for the first step to settle');
  r.run(1, 22, 8);
  assert.deepEqual(r.log, ['-dpr', '-dpr']);
}
// Undo in reverse order after 20 calm seconds; no flicker when the load returns.
{
  const r = rig();
  r.run(8, 22, 8);
  assert.deepEqual(r.log, ['-dpr', '-dpr']);
  r.log.length = 0;
  r.run(19, 60, 5);
  assert.deepEqual(r.log, []);
  r.run(1, 60, 5);
  assert.deepEqual(r.log, ['+dpr']);
  // The load comes back right after the undo: step down again and wait twice as long.
  r.run(4, 22, 8);
  assert.deepEqual(r.log, ['+dpr', '-dpr']);
  assert.equal(r.g.wait, 40);
  r.log.length = 0;
  r.run(39, 60, 5);
  assert.deepEqual(r.log, []);
  r.run(1, 60, 5);
  assert.deepEqual(r.log, ['+dpr']);
  // A main thread near full is not headroom, whatever the frame rate.
  r.log.length = 0;
  r.run(400, 34, 20);
  assert.deepEqual(r.log, []);
}
// A frame cap (battery saver) sets the goal; the phone aims at an even 30.
{
  const r = rig();
  r.run(60, 29.5, 8, 30);
  assert.deepEqual(r.log, [], '29.5 of a 30 cap is on target');
  const p = rig({ aim: 28 });
  p.run(60, 31, 10);
  assert.deepEqual(p.log, []);
  p.run(10, 24, 10);
  assert.deepEqual(p.log.slice(0, 1), ['-dpr']);
}
// The first measured seconds (loading) are ignored.
{
  const r = rig({ grace: 10 });
  r.g.sample(0, 0); r.run(12, 20, 8);
  assert.deepEqual(r.log, []);
  r.run(1, 20, 8);
  assert.deepEqual(r.log, ['-dpr']);
}
// A jump to another place: its loading (4 s at 9 fps, 3 s at 18, measured on a fast card) takes nothing from the picture.
{
  const arrive = rest => {
    const r = rig({ aim: 33 }); let far = false;
    r.run(25, 48, 20); if (rest) r.g.rest(12);
    r.run(4, 9, 48); far ||= r.g.far; r.run(3, 18, 32); far ||= r.g.far; r.run(30, 53, 18);
    return [r.log, far];
  };
  assert.ok(arrive(false)[0].length, 'without the rest the picture steps down');
  assert.deepEqual(arrive(true), [[], false]);
  const slow = rig({ aim: 33 });
  slow.g.rest(12); slow.run(20, 6, 10);
  assert.ok(slow.g.far && slow.log[0] === '-dpr', 'a device that stays slow is still helped');
}
// A display held at 30 Hz (Low Power Mode) with light frames is not slow; heavy frames at 30 still are.
{
  const r = rig({ aim: 33 });
  r.run(60, 30, 9);
  assert.deepEqual(r.log, []);
  r.run(4, 30, 30);
  assert.deepEqual(r.log, ['-reflect']);
}
// The same 30 with the same light frames on a screen that showed 60 a moment ago is the graphics card taking two refreshes
// for each picture: a card a tenth too slow for 60 runs at half the rate. A run of resolution steps wins the 60 back.
// The model is an Apple M5 at 3840 x 2160 on High: 30 at full size and after one step, a mix of short and long frames
// after two (the usual gap then reads 60, but only 39 pictures are shown), a steady 60 after three.
{
  const r = rig({ aim: 33 });
  const second = () => { const n = r.on.dpr; return r.g.sample(n >= 2 ? 60 : 30, 9, 60, 60, n >= 3 ? 60 : n === 2 ? 39 : 30); };
  for (let i = 0; i < 16; i++) second();
  assert.deepEqual(r.log, ['-dpr', '-dpr', '-dpr'], 'three steps: the mix after two is not a rhythm');
  assert.equal(r.g.half, true, 'the action is told that it may go lower than usual');
  for (let i = 0; i < 8; i++) second();
  assert.deepEqual(r.log, ['-dpr', '-dpr', '-dpr'], 'and no more once the rate is back');
  // With room for a long while a step is given back, as always. The rate that was won is what counts as slow now:
  // the step comes again, and the wait before the next such try doubles.
  for (let i = 0; i < 40; i++) second();
  assert.deepEqual(r.log.slice(3), ['+dpr', '-dpr'], r.log.join());
  assert.ok(r.g.wait > 20 && r.g.half);
  // Without a run the same mix is left alone, as it always was: 37 to 45 a second keep the look.
  const mix = rig({ aim: 33 });
  for (let i = 0; i < 60; i++) mix.g.sample(60, 9, 60, 60, 39);
  assert.deepEqual(mix.log, []);
  // Nobody knows what the screen can do (no peak): as before, left alone. And a screen that never showed more than
  // its 30 is held, whatever the cap says.
  const blind = rig({ aim: 33 }), low = rig({ aim: 33 });
  for (let i = 0; i < 60; i++) { blind.g.sample(30, 9, 60); low.g.sample(30, 9, 60, 31); }
  assert.deepEqual([blind.log, low.log, blind.g.half], [[], [], false]);
}
// The card is further behind than four steps can mend (or the screen went to 30 Hz after showing 60): the whole run is
// undone, the picture is sharp again at the same 30, and the frames are left alone for five minutes like a held screen,
// without touching the reflections either. Then one more try, and after that ten minutes.
{
  const r = rig({ aim: 33 });
  const seen = [], until = n => { let k = 0; while (r.log.length < n && k++ < 5000) seen.push(r.g.sample(30, 9, 60, 60)); return k; };
  assert.ok(until(8) < 20, 'a run is a chase: its steps come two seconds apart');
  assert.deepEqual(r.log, ['-dpr', '-dpr', '-dpr', '-dpr', '+dpr', '+dpr', '+dpr', '+dpr'], 'tried, no use, undone');
  assert.deepEqual([r.on.dpr, r.g.half, r.g.wait], [0, false, 20], 'nothing left behind, and no longer wait for the ordinary steps');
  assert.equal(seen.filter(Boolean).join(), '-dpr,-dpr,-dpr,-dpr,+dpr', 'one report for the undoing');
  for (let i = 0; i < 295; i++) r.g.sample(30, 9, 60, 60);
  assert.equal(r.log.length, 8, 'left alone for five minutes, the reflections too: ' + r.log.slice(8));
  assert.ok(until(16) < 20, 'then one more try');
  assert.deepEqual(r.log.slice(8), ['-dpr', '-dpr', '-dpr', '-dpr', '+dpr', '+dpr', '+dpr', '+dpr']);
  for (let i = 0; i < 595; i++) r.g.sample(30, 9, 60, 60);
  assert.equal(r.log.length, 16, 'and ten minutes of rest after the second failure');
  assert.ok(until(24) < 20);
  // A run that wins puts the rest back to five minutes.
  const again = rig({ aim: 33 });
  let win = false;
  const go = n => { for (let i = 0; i < n; i++) again.g.sample(win && again.on.dpr >= 2 ? 60 : 30, 9, 60, 60); };
  go(20); go(300); go(20); assert.equal(again.log.length, 16, 'two failures: ' + again.log.length);
  go(570); win = true; go(30); // a failed run now ends five seconds later, and so does the rest after it
  assert.equal(again.log.slice(16).join(), '-dpr,-dpr', 'the third run, after ten minutes, wins with two steps');
  win = false;
  for (let i = 0; i < 40 && again.on.dpr; i++) go(1);
  assert.equal(again.on.dpr, 0, 'lost again and undone');
  const at = again.log.length; go(290); assert.equal(again.log.length, at); go(30);
  assert.ok(again.log.length > at, 'the next try comes after five minutes, not twenty');
}
// Where the action has nothing to give (a preset the player chose, or a floor already reached) nothing happens at all.
{
  const log = [], g = frameGuard({ aim: 33, actions: { dpr: () => null, reflect: () => { log.push('-reflect'); return () => log.push('+reflect'); } } });
  for (let i = 0; i < 700; i++) g.sample(30, 9, 60, 60);
  assert.deepEqual(log, [], 'no resolution step, and the reflections are not slowed for a rate nobody is going to win');
  assert.equal(g.half, false);
  // Two steps and then the floor: the run ends there and is undone.
  let on = 0;
  const two = frameGuard({ aim: 33, actions: { dpr: () => on >= 2 ? null : (on++, log.push('-dpr'), () => { on--; log.push('+dpr'); }) } });
  for (let i = 0; i < 30; i++) two.sample(30, 9, 60, 60);
  assert.deepEqual(log, ['-dpr', '-dpr', '+dpr', '+dpr']);
}
// A run that won its rate loses it for good later (a heavier street): one more step is tried, then all is undone.
{
  const r = rig({ aim: 33 });
  let heavy = false;
  const second = () => r.g.sample(!heavy && r.on.dpr >= 2 ? 60 : 30, 9, 60, 60);
  for (let i = 0; i < 16; i++) second();
  assert.deepEqual(r.log, ['-dpr', '-dpr']);
  heavy = true;
  for (let i = 0; i < 20; i++) second();
  assert.deepEqual(r.log.slice(2), ['-dpr', '-dpr', '+dpr', '+dpr', '+dpr', '+dpr'], r.log.join());
  assert.equal(r.on.dpr, 0);
}
// The scripts become the limit during a run: fewer pixels cannot help, so the run is given up at once.
{
  const r = rig({ aim: 33 });
  for (let i = 0; i < 4; i++) r.g.sample(30, 9, 60, 60);
  assert.deepEqual(r.log, ['-dpr']);
  for (let i = 0; i < 8; i++) r.g.sample(30, 30, 60, 60);
  assert.deepEqual(r.log.slice(0, 2), ['-dpr', '+dpr'], r.log.join());
  assert.equal(r.g.half, false);
  assert.ok(r.log.length > 2 && r.g.wait === 20, 'the ordinary steps go on, and this undo is not held against them: ' + r.log + ' ' + r.g.wait);
}
// The screen itself drops to 30 Hz while a run holds its steps, and later nobody remembers a faster rate: the steps
// are not kept for a held screen. The run loses and is undone.
{
  const r = rig({ aim: 33 });
  let held = false;
  const second = () => r.g.sample(!held && r.on.dpr >= 2 ? 60 : 30, 9, 60, held ? 0 : 60);
  for (let i = 0; i < 12; i++) second();
  assert.equal(r.on.dpr, 2);
  held = true;
  for (let i = 0; i < 20; i++) second();
  assert.equal(r.on.dpr, 0, r.log.join());
  for (let i = 0; i < 400; i++) second();
  assert.equal(r.on.dpr, 0, 'and a held screen is left alone from then on');
}
// Ordinary slowness is as it was: 22 a second is no half rate, two steps, and they stay whether they help or not.
{
  const r = rig({ aim: 33 });
  for (let i = 0; i < 20; i++) r.g.sample(22, 8, 60, 60);
  assert.deepEqual(r.log.slice(0, 3), ['-dpr', '-dpr', '-reflect']);
  assert.ok(!r.log.includes('+dpr') && !r.g.half);
  // A phone aims lower than 30: nothing is slow there, with or without a peak.
  const phone = rig({ aim: 28 });
  for (let i = 0; i < 60; i++) phone.g.sample(30, 9, 60, 60);
  assert.deepEqual(phone.log, []);
}
// Far behind (an integrated chip at 6 fps) is not a run either: the six larger steps come and stay.
{
  const r = rig({ aim: 33 });
  let fps = 6;
  for (let i = 0; i < 60; i++) { r.g.sample(fps, 8, 60, 60); fps = 6 + r.on.dpr * 1.2; }
  assert.equal(r.on.dpr, 6, r.log.join());
  assert.ok(!r.log.includes('+dpr'));
}
// What counts as a picture (frameMeter). The browser calls back for every refresh of the screen, also for one the game lets
// pass because the graphics card is busy: the callbacks are the screen's rate, the world frames are the pictures.
// One second of callbacks at `hz`, with the game drawing where draw(i) says so. Returns what the meter takes.
function second(meter, hz, draw, at = { t: 1000, frame: 0 }, work = 6) {
  for (let i = 0; i < hz; i++) { at.t += 1000 / hz; if (draw === null) meter.tick(at.t, null, work); else { if (draw(i)) at.frame++; meter.tick(at.t, at.frame, work); } }
  return meter.take();
}
const near = (a, b, within = .6) => assert.ok(Math.abs(a - b) <= within, a + ' is not about ' + b);
{
  // A picture with every refresh.
  const m = frameMeter(), at = { t: 0, frame: 0 };
  second(m, 60, () => true, at);
  const every = second(m, 60, () => true, at);
  near(every.gap, 16.67, .01); near(every.mean, 60); near(every.screen, 60); assert.equal(every.work, 6);
  // Every second refresh: 30 pictures on a screen that still refreshes 60 times. Counted by callbacks this read as 60.
  const half = second(m, 60, i => i % 2 === 0, at);
  near(half.gap, 33.33, .01); near(half.mean, 30); near(half.screen, 60);
  // Two of three (40 a second) and three of four (45): the usual gap is the long one as soon as it is no rarer than the short one.
  const two = second(m, 60, i => i % 3 !== 2, at), three = second(m, 60, i => i % 4 !== 3, at);
  near(two.gap, 33.33, .01); near(two.mean, 40, 1.5);
  near(three.gap, 16.67, .01); near(three.mean, 45, 1.5); near(three.screen, 60);
  // A screen held at 30 Hz (Low Power Mode) draws with every refresh it has.
  const held = second(m, 30, () => true, at);
  near(held.gap, 33.33, .01); near(held.mean, 30); near(held.screen, 30);
  // 120 Hz with the game capped at 60.
  const fast = second(m, 120, i => i % 2 === 0, at);
  near(fast.gap, 16.67, .01); near(fast.screen, 120, 1);
  // Nothing drawn (a paused scene): nothing to judge, but the screen is still known.
  const none = second(m, 60, () => false, at);
  assert.deepEqual([none.gap, none.mean, none.work], [0, 0, 0]); near(none.screen, 60);
  // The first picture after a pause is timed from the last one before it: one long gap, which the usual gap ignores.
  const back = second(m, 60, () => true, at);
  near(back.gap, 16.67, .01); assert.ok(back.mean < 60 && back.mean > 25, 'the pause is part of the mean: ' + back.mean);
  // Two world frames between two callbacks (the loop also runs from a timer) share the time between them.
  at.frame += 0; m.tick(at.t += 1000 / 60, at.frame += 1); m.tick(at.t += 100 / 3, at.frame += 2);
  assert.deepEqual(m.take().gap.toFixed(2), '16.67');
  // A scene that draws by itself on every callback (window.__loopHook) has no world frames: each callback is a picture.
  const own = second(m, 60, null, at);
  near(own.gap, 16.67, .01); near(own.mean, 60);
  // Back in the city the first frame only sets the count.
  const city = second(m, 60, i => i % 2 === 0, at);
  near(city.gap, 33.33, .01);
  // A time that does not move, a count that runs backwards (a new game object): nothing is counted, nothing breaks.
  m.tick(at.t, at.frame); m.tick(at.t, at.frame - 5); m.tick(at.t += 16, at.frame - 4);
  assert.ok(Number.isFinite(m.take().gap));
  // No more than `limit` gaps are kept when nobody takes them (a hidden tab's timer).
  const small = frameMeter(4);
  for (let i = 0; i < 50; i++) small.tick(i * 16, i);
  near(small.take().mean, 62.5);
}
// The guard with the meter, as the menu joins them.
function watched(opts, hz, draw, seconds, cap = 0) {
  const r = rig(opts), m = frameMeter(), at = { t: 0, frame: 0 };
  let peak = 0, means = [];
  second(m, hz, draw, at);
  for (let i = 0; i < seconds; i++) {
    // fewer pixels help a card that is too slow: every resolution step brings the pictures closer to the screen's rate
    const speed = typeof draw === 'function' ? i2 => draw(i2, r.on.dpr) : draw;
    const { gap, mean, work, screen } = second(m, hz, speed, at);
    if (screen >= peak) peak = screen;
    const fps = gap ? 1000 / gap : 0;
    r.g.sample(fps, work, cap, peak, fps && mean);
    means.push(mean);
  }
  return { ...r, means };
}
{
  // An Apple M5 at 2560 x 1440: a picture with every second refresh, now and then with the next one (33 a second), on a
  // 60 Hz screen. It reads as 30, the screen as 60, and the run for the screen's rate begins. Three steps get there.
  const card = (i, steps) => steps >= 3 ? true : steps === 2 ? i % 5 !== 4 : steps === 1 ? i % 3 !== 2 : i % 2 === 0 || i % 20 === 19;
  const r = watched({ aim: 33, grace: 0 }, 60, card, 24);
  assert.deepEqual(r.log, ['-dpr', '-dpr', '-dpr'], 'the run takes resolution steps until the screen\'s rate is back');
  assert.ok(r.g.half, 'and keeps them');
  near(r.means.at(-1), 60, 1);
  assert.ok(r.means[0] > 31 && r.means[0] < 35, 'before it: ' + r.means[0]);
  // Later it tries, as with every step, whether one can be given back, and takes it again when the rate falls (each time after a longer wait).
  const long = watched({ aim: 33, grace: 0 }, 60, card, 200);
  assert.ok(long.on.dpr >= 2 && long.on.dpr <= 3 && long.g.half, long.log.join());
  assert.ok(long.log.filter(x => x === '+dpr').length <= 3, 'it does not swing: ' + long.log.join());
  // The same card, counted by the callbacks as before (every callback a picture): 60 a second, and nothing is done.
  const blind = watched({ aim: 33, grace: 0 }, 60, null, 40);
  assert.deepEqual(blind.log, []);
  // A card that no step brings back gives all of them up again, and is left alone.
  const stuck = watched({ aim: 33, grace: 0 }, 60, i => i % 2 === 0, 60);
  assert.deepEqual(stuck.log, ['-dpr', '-dpr', '-dpr', '-dpr', '+dpr', '+dpr', '+dpr', '+dpr']);
  assert.ok(!stuck.g.half);
  // With the last step taken the card shows 50 to 54 of the screen's 60: not all the way, but far from the 33 it began
  // at. The steps stay. (Giving them all up for a second or two under the goal put it back to 33 for five minutes.)
  const most = watched({ aim: 33, grace: 0 }, 60, (i, steps) => steps >= 4 ? i % 8 !== 7 : i % 2 === 0, 120);
  assert.deepEqual(most.log, ['-dpr', '-dpr', '-dpr', '-dpr'], most.log.join());
  assert.ok(most.g.half && most.means.at(-1) > 50 && most.means.at(-1) < 55);
  // An Apple M5 at 3840 x 2160: 25 pictures a second after the two ordinary steps, mostly with every second refresh. The
  // run's two further steps bring 40, which is not the screen's 60 but well above where it began. They stay too.
  const uhd = watched({ aim: 33, grace: 0 }, 60, (i, steps) => steps >= 4 ? i % 3 !== 2 : steps >= 2 ? i % 12 < 10 && i % 2 === 0 : i % 4 === 0, 90);
  assert.deepEqual(uhd.log.filter(x => x === '-dpr').length - uhd.log.filter(x => x === '+dpr').length, 4, uhd.log.join());
  assert.ok(uhd.means.at(-1) > 38 && uhd.means.at(-1) < 42, 'pictures a second at the end: ' + uhd.means.at(-1));
  // Less than a fifth more than it began with (30 that became 32.5): the softer picture bought too little, all undone.
  const little = watched({ aim: 33, grace: 0 }, 60, (i, steps) => steps >= 4 ? i % 2 === 0 || i % 24 === 5 : i % 2 === 0, 60);
  assert.equal(little.on.dpr, 0, little.log.join() + ' ' + little.means.at(-1));
  // One bad second, or four, is not the end of a run that is worth keeping: 40 of 60, with a few seconds at 30 in between.
  let dip = 0;
  const bumpy = watched({ aim: 33, grace: 0 }, 60, (i, steps) => steps >= 4 && !(dip > 40 && dip < 45) ? (i === 0 && dip++, i % 3 !== 2) : (i === 0 && dip++, i % 2 === 0), 90);
  assert.equal(bumpy.on.dpr, 4, bumpy.log.join());
  // Back at every second refresh later (a far heavier street): nothing was won any more, and all is undone.
  let heavy = false;
  const lost = rig({ aim: 33, grace: 0 }), lm = frameMeter(), lat = { t: 0, frame: 0 };
  const lsec = () => { const { gap, mean, work, screen } = second(lm, 60, i => !heavy && lost.on.dpr >= 4 ? i % 8 !== 7 : i % 2 === 0, lat); lost.g.sample(gap ? 1000 / gap : 0, work, 0, 60, mean); };
  lsec(); for (let i = 0; i < 40; i++) lsec();
  assert.equal(lost.on.dpr, 4);
  heavy = true; for (let i = 0; i < 12; i++) lsec();
  assert.deepEqual([lost.on.dpr, lost.g.half], [0, false], lost.log.join());
  // A screen held at 30 Hz draws with every refresh: not slow, no run.
  assert.deepEqual(watched({ aim: 33, grace: 0 }, 30, () => true, 60).log, []);
  // Three pictures of four (45 a second) keep the chosen look, as a steady 37 to 45 always did.
  assert.deepEqual(watched({ aim: 33, grace: 0 }, 60, i => i % 4 !== 3, 60).log, []);
  // One picture in four refreshes (15 a second, far behind): the large steps, as for any slow chip. By callbacks this was 60 too.
  const far = watched({ aim: 33, grace: 0 }, 60, (i, steps) => i % Math.max(1, 4 - steps) === 0, 30);
  assert.deepEqual(far.log.slice(0, 2), ['-dpr', '-dpr']);
  assert.ok(far.on.dpr >= 3, 'stepped until the pictures came: ' + far.log);
}
// A cap that does not divide the screen's rate. The loop's limiter (frameLimit) then draws after two and after three
// refreshes in turn, and the usual gap may be the long one: 25 read on a 75 Hz screen that shows all 30.
// slow(second): pictures a second that a slow spell really shows in that second, or 0 for a device that keeps the cap.
function capped(hz, cap, aim, seconds, slow = () => 0) {
  const r = rig({ aim, grace: 0 }), m = frameMeter(), due = frameLimit();
  let frame = 0, peak = 0, k = 0, mean = 0;
  for (let s = 0; s < seconds; s++) {
    const crawl = slow(s);
    for (let i = 0; i < hz; i++) { const t = ++k * 1000 / hz; if (crawl ? k % Math.round(hz / crawl) === 0 : due(t, cap)) frame++; m.tick(t, frame, 4); }
    const x = m.take(); if (x.screen >= peak) peak = x.screen;
    const fps = x.gap ? 1000 / x.gap : 0; mean = x.mean;
    r.g.sample(fps, x.work, cap, peak, fps && mean);
  }
  return { ...r, mean };
}
{
  for (const hz of [50, 60, 75, 90, 120, 144, 165]) for (const aim of [28, 33]) {
    const fine = capped(hz, 30, aim, 120);
    near(fine.mean, 30, 1);
    assert.deepEqual(fine.log, [], 'all 30 of the cap shown on a ' + hz + ' Hz screen is not slow: ' + fine.log.join());
  }
  // Really slow for a while, then fine: the steps are given back on a 144 Hz screen as on one of 60.
  const spell = hz => capped(hz, 30, 28, 400, s => s < 12 ? 12 : 0);
  for (const hz of [60, 75, 144]) {
    const r = spell(hz);
    assert.ok(r.log.includes('-dpr'), 'the slow spell is seen at ' + hz + ' Hz');
    assert.deepEqual(r.on, { dpr: 0, reflect: 0, quality: 0 }, 'and all is given back at ' + hz + ' Hz: ' + r.log.join());
  }
  // Under the cap for real (about 22 of 30) is still caught, whatever the screen.
  for (const hz of [60, 75, 144]) assert.ok(capped(hz, 30, 28, 30, () => 22).log.includes('-dpr'), '22 of 30 at ' + hz + ' Hz is slow');
}
// Poor seconds fail a run only on end. A run that won most of the way (33 became 52 with its last step) meets a busy
// street for two seconds, five times, with good seconds at the screen's rate between them: it keeps its steps.
{
  const r = rig({ aim: 33, grace: 0 }), sec = (fps, mean) => r.g.sample(fps, 6, 60, 60, mean);
  for (let i = 0; i < 20; i++) sec(30, r.on.dpr >= 4 ? 52 : 33);
  assert.deepEqual([r.on.dpr, r.g.half], [4, true]);
  for (let dip = 0; dip < 6; dip++) { for (let i = 0; i < 16; i++) sec(60, 57); sec(30, 36); sec(30, 36); }
  assert.deepEqual([r.on.dpr, r.g.half], [4, true], 'separate dips are not five seconds on end: ' + r.log.join());
  // Five on end still are.
  for (let i = 0; i < 8; i++) sec(30, 36);
  assert.deepEqual([r.on.dpr, r.g.half], [0, false], r.log.join());
}
// The menu joins them: pictures from the world frames, the screen from the callbacks, and seconds that say nothing left out.
{
  const menu = readFileSync(new URL('../public/ui/menu.js', import.meta.url), 'utf8');
  assert.match(menu, /meter\.tick\(t, window\.__loopHook \? null : g\?\.worldFrames \?\? 0, g\?\.workLast \|\| 0\);/, 'a callback is a picture only when the game drew a world frame');
  assert.match(menu, /const \{ gap, mean, work, screen: quick \} = meter\.take\(\);/);
  assert.match(menu, /if \(quick >= peak \|\| performance\.now\(\) - peakAt > 18e4\) \{ peak = quick; peakAt = performance\.now\(\); \}/, 'a peak is forgotten after three minutes');
  assert.match(menu, /const idle = D\.hidden \|\| st\.away \|\| st\.covered \|\| !\(g\?\.worldFrames > 0\) \|\| !!\$\('loading'\)\?\.getClientRects\?\.\(\)\.length;/, 'behind a loading screen the world frames build the street: they say nothing about the device');
  assert.match(menu, /if \(choice\.second\(idle \|\| st\.fpsCap === 30 \? 0 : gap\)\)/, 'the comparison of the two renderers reads the same pictures');
  assert.match(menu, /const fps = idle \|\| !gap \? 0 : 1000 \/ gap;\n\s*guard\.sample\(fps, work, st\.fpsCap \|\| 0, peak, fps && mean\);\n\s*offerLite\(fps\);/, 'no mean where no frames count (hidden, away, behind the map, loading)');
  assert.ok(!/gaps\.push\(t - lastT\)/.test(menu), 'the callbacks are counted as pictures again');
  assert.equal(menu.split('guard.far || guard.half ? .6 : .75').length, 3, 'both resolution actions, the world targets and the canvas');
  assert.match(menu, /dpr\(f\) \{\n\s*const r = G\(\)\?\.renderer; if \(s\.q && !lite && !touch \|\| !r\) return null;/, 'a preset the player chose is still never blurred');
  // The loop counts a world frame for every pass that gets as far as drawing, and hands other scenes the frame before that.
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /if \(window\.__loopHook\) return window\.__loopHook\(dt\);/);
  assert.match(main, /worldFrames\+\+; env\.recordFrame\(frameTime\);/);
  assert.match(main, /G\.workLast = work;/);
}
// A strong PC that drives at a steady 37 to 45 fps keeps its look.
{
  const r = rig({ aim: 33 });
  for (let i = 0; i < 300; i++) r.g.sample(37 + (i % 9), 20);
  assert.deepEqual(r.log, []);
}
// Hidden tab or no measurement resets the counters.
{
  const r = rig();
  r.run(2, 22, 8); r.g.sample(0, 0); r.run(2, 22, 8);
  assert.deepEqual(r.log, []);
}
// Weak integrated chips open on Low with either renderer (public/lib/weak-chip.js).
{
  let closed = 0;
  const context = name => ({ RENDERER: 1, getExtension: e => e === 'WEBGL_lose_context' ? { loseContext: () => closed++ } : { UNMASKED_RENDERER_WEBGL: 2 }, getParameter: p => p === 2 ? name : 'WebKit WebGL' });
  const doc = name => ({ createElement: () => ({ getContext: () => context(name) }) });
  const uhd = 'ANGLE (Intel, Intel(R) UHD Graphics (0x0000A788) Direct3D11 vs_5_0 ps_5_0, D3D11)', iris = 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x000046A6) Direct3D11 vs_5_0 ps_5_0, D3D11)';
  const gpu = vendor => ({ ownsPace: true, getContext: () => ({}), backend: { device: { adapterInfo: { vendor } } } });
  assert.equal(weakChip({ getContext: () => context(uhd) }), true, 'WebGL on UHD');
  assert.equal(weakChip({ getContext: () => context(iris) }), false, 'WebGL on Iris');
  assert.equal(closed, 0, 'the context of the game is never closed');
  assert.equal(weakChip(gpu('intel'), doc(uhd)), true, 'WebGPU on UHD');
  assert.equal(weakChip(gpu('intel'), doc(iris)), false, 'WebGPU on Iris');
  assert.equal(closed, 2, 'the borrowed context is closed again');
  assert.equal(weakChip(gpu('nvidia'), doc(uhd)), false, 'WebGPU on the second, stronger card');
  assert.equal(weakChip(gpu('intel'), { createElement: () => ({ getContext: () => null }) }), false, 'no context');
  assert.equal(weakChip(null), false);
}
console.log('frame-guard ok');
