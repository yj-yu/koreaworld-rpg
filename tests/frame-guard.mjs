// Frame guard (public/lib/frame-guard.js): which step it takes and when it undoes it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { frameGuard } from '../public/lib/frame-guard.js';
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
  go(560); win = true; go(30);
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
// The menu tells the guard what it needs for this: the fastest rate the screen showed lately and the frames really shown,
// and lets a run go as low as a chip that is far behind.
{
  const menu = readFileSync(new URL('../public/ui/menu.js', import.meta.url), 'utf8');
  assert.match(menu, /const span = gaps\.reduce\(\(a, b\) => a \+ b, 0\), mean = span > 0 \? gaps\.length \* 1000 \/ span : 0;\n\s*const gap = med\(gaps\), work = med\(works\), quick = gaps\[1\] > 0 \? 1000 \/ gaps\[1\] : 0; gaps\.length = works\.length = 0;/, 'the mean before the gaps are sorted away, the second shortest gap after');
  assert.match(menu, /if \(quick >= peak \|\| performance\.now\(\) - peakAt > 18e4\) \{ peak = quick; peakAt = performance\.now\(\); \}/, 'a peak is forgotten after three minutes');
  assert.match(menu, /guard\.sample\(fps, work, st\.fpsCap \|\| 0, peak, fps && mean\);/, 'no mean where no frames count (hidden, away, behind the map)');
  assert.equal(menu.split('guard.far || guard.half ? .6 : .75').length, 3, 'both resolution actions, the world targets and the canvas');
  assert.match(menu, /dpr\(f\) \{\n\s*const r = G\(\)\?\.renderer; if \(s\.q && !lite && !touch \|\| !r\) return null;/, 'a preset the player chose is still never blurred');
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
