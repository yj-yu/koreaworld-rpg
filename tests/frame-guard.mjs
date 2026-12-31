// Frame guard (public/lib/frame-guard.js): which step it takes and when it undoes it.
import assert from 'node:assert/strict';
import { frameGuard } from '../public/lib/frame-guard.js';
import { startLow, weakChip } from '../public/lib/weak-chip.js';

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
  const software = 'ANGLE (Google, Vulkan 1.3 (SwiftShader Device (Subzero)), SwiftShader driver)';
  const fallback = gpu('google');
  fallback.backend.device.adapterInfo.isFallbackAdapter = true;
  for (const name of [uhd, iris, software, '']) assert.equal(startLow(name), weakChip({ gpuName: name }), 'WebGL warm-up and the browser menu agree');
  assert.equal(weakChip({ gpuName: software }), false, 'browser default is unchanged');
  assert.equal(weakChip(fallback), false);
  globalThis.__koopApp = 'desktop';
  try {
    for (const name of [uhd, iris, software, '']) assert.equal(startLow(name), weakChip({ gpuName: name }), 'WebGL warm-up and the PC menu agree');
    assert.equal(weakChip({ gpuName: software }), true, 'software GL starts on Low before warm-up');
    assert.equal(weakChip({ getContext: () => context('llvmpipe (LLVM 18.1)') }), true);
    assert.equal(weakChip({ gpuName: 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)' }), true);
    assert.equal(weakChip(fallback), true, 'software WebGPU also opens on Low');
    for (const name of [iris, 'ANGLE (NVIDIA, GeForce RTX 3070)', 'Apple M4', 'AMD Radeon RX 6750 XT'])
      assert.equal(weakChip({ gpuName: name }), false, name);
    assert.equal(weakChip(gpu('nvidia'), doc(software)), false, 'actual WebGPU device takes priority');
  } finally { delete globalThis.__koopApp; }
}
console.log('frame-guard ok');
