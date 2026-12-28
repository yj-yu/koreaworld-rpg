import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { firstFrames } from '../src/startup.js';
import { frameLimit } from '../public/lib/frame-pacer.js';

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
    worldFrames: 0, unseen: true, contextLost: false, pacer: null, toastCur: false, frameDue: frameLimit(),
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
console.log('Loading updates keep their turn, only drawn pictures use GPU fences');
