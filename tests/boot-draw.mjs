import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { firstFrames } from '../src/startup.js';
import { awayCap, frameLimit } from '../public/lib/frame-pacer.js';

// Run the actual loop against a GPU that finishes a picture only when
// told. The scene managers count updates. None is a substitute for a draw.
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const src = main.slice(main.indexOf('let hidAt'), main.indexOf('const tick = (n'));
function city() {
  let now = 0, done = 0, next;
  const data = { frames: 0, pictures: 0, fences: 0, lead: 0, steps: 0 };
  const gl = {
    isContextLost: () => false, TIMEOUT_EXPIRED: 1,
    fenceSync: () => ++data.fences, deleteSync() {},
    clientWaitSync(id, flags, ms) { assert.deepEqual([flags, ms], [0, 0]); return +(id > done); },
  };
  const canvas = { width: 640, height: 360 }, idle = () => {};
  const ctx = {
    renderer: { domElement: canvas }, D: {}, G: {}, st: {}, window: {}, ldEl: { style: {} }, streamer: {},
    worldFrames: 0, unseen: true, contextLost: false, pacer: null, toastCur: false, frameDue: frameLimit(), focusCap: awayCap(), panelHides: () => false,
    frames: 0, fpsT: 0, exploration: null, Mn: Math.min, Mx: Math.max, performance: { now: () => now },
    clock: { getDelta: () => .016 }, requestAnimationFrame(cb) { next = cb; },
    lead: { later: () => false, reset: idle, beforeDraw: idle, submitted() { data.lead++; } },
    warmFrames: firstFrames(gl), zeroHitch: { beginFrame: idle }, frameWork: { pump: idle },
    stepWorld() { data.steps++; }, keepBody: idle, updateHud: idle, stepMini: idle,
    piece: (_, f) => f(), env: { recordFrame: idle }, drawWorld() { data.pictures++; },
  };
  next = runInNewContext(src + '\nthis.request = requestPicture; loop', ctx);
  return { data, ctx, canvas, finish() { done = data.fences; },
    frame(ms = 16) { now += ms; const f = next; next = null; f(now); data.frames = ctx.worldFrames; } };
}
const { data, ctx, frame, finish, canvas } = city();
ctx.unseen = false; frame(); ctx.unseen = true;
for (let i = 0; i < 20; i++) frame();
assert.equal(data.pictures, 1, 'the GPU still owes the first picture');
assert.equal(data.steps, 21, 'street work can proceed under cover');
finish();
frame();
assert.equal(data.pictures, 1, 'the cooldown includes the GPU');
assert.equal(data.fences, 1);
assert.equal(data.lead, 0);
ctx.request();
frame();
assert.equal(data.pictures, 2, 'after the final model, draw without waiting for a timer');
finish(); canvas.width++;
frame();
assert.equal(data.pictures, 3, 'a resize must paint the cleared canvas');
ctx.unseen = false;
frame();
assert.equal(data.pictures, 3, 'in play a busy GPU still gates the frame');
assert.equal(data.steps, 24);
for (let i = 3; i < 12; i++) { finish(); frame(); }
assert.equal(data.fences, 12);
assert.equal(data.pictures, 12);
assert.equal(data.lead, 0);
finish(); frame();
assert.equal(data.lead, 1);
ctx.D.hidden = true;
frame();
assert.equal(data.pictures, 13, 'no drawing in a hidden tab');
// Another window takes the keyboard (public/lib/frame-pacer.js awayCap). In play the loop then draws 30 pictures a second, and
// 60 again with the first frame after focus is back. Behind the loading screen it keeps every frame: they build the city.
{
  const { data, ctx, frame, finish } = city();
  ctx.st.fpsCap = 60; ctx.unseen = false;
  const second = () => { const before = data.steps; for (let i = 0; i < 60; i++) { finish(); frame(1000 / 60); } return data.steps - before; };
  for (let i = 0; i < 3; i++) second();
  assert.equal(second(), 60, 'focused: every frame');
  assert.equal(ctx.st.away, false);
  ctx.focusCap.blur(ctx.performance.now());
  for (let i = 0; i < 4; i++) assert.equal(second(), 60, 'the first five seconds without focus change nothing');
  second();
  assert.equal(second(), 30, 'then half the frames');
  assert.equal(ctx.st.away, true, 'and what learns from frame times is told');
  ctx.unseen = true;
  assert.equal(second(), 60, 'but every frame behind the loading screen');
  assert.equal(ctx.st.away, false);
  ctx.unseen = false;
  assert.equal(second(), 30);
  ctx.focusCap.focus();
  assert.equal(second(), 60, 'all of them again once the window is used');
  assert.equal(ctx.st.away, false);
  // A chosen cap of 30 stays 30, and is not reported as held.
  ctx.st.fpsCap = 30; ctx.focusCap.blur(ctx.performance.now());
  for (let i = 0; i < 6; i++) second();
  assert.equal(second(), 30);
  assert.equal(ctx.st.away, false);
}
// The big map or the place search covers the whole window (public/lib/panel-cover.js). The street goes on at every frame, but
// the picture nobody sees is drawn only now and then, as behind the loading screen, and again at once when the panel closes.
{
  const { data, ctx, frame, finish } = city();
  ctx.st.fpsCap = 60; ctx.unseen = false;
  const second = () => { const before = [data.steps, data.pictures]; for (let i = 0; i < 60; i++) { finish(); frame(1000 / 60); } return [data.steps - before[0], data.pictures - before[1]]; };
  for (let i = 0; i < 3; i++) second();
  assert.deepEqual(second(), [60, 60], 'in play every frame is a picture');
  assert.equal(ctx.st.covered, false);
  ctx.panelHides = () => true;
  second();
  const [steps, pictures] = second();
  assert.equal(steps, 60, 'the street goes on behind the map');
  assert.ok(pictures >= 1 && pictures <= 2, 'about one picture a second behind the map, got ' + pictures);
  assert.equal(ctx.st.covered, true, 'and what judges the device by its frames is told');
  ctx.request();
  const before = data.pictures; finish(); frame(1000 / 60);
  assert.equal(data.pictures, before + 1, 'a picture that was asked for is drawn');
  ctx.panelHides = () => false;
  finish(); frame(1000 / 60);
  assert.equal(data.pictures, before + 2, 'the first frame after the panel closes draws');
  assert.deepEqual(second(), [60, 60]);
  // The loading screen keeps its own rule and is not reported as a panel.
  ctx.unseen = true; ctx.panelHides = () => { throw Error('not asked behind the loading screen'); };
  second();
  assert.equal(ctx.st.covered, false);
}
console.log('Loading updates keep their turn, only drawn pictures use GPU fences');
