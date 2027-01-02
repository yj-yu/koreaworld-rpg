// Replay the menu's 2 second samples without needing a GPU.
import assert from 'node:assert/strict';
import { adaptiveDpr } from '../src/environment.js';

function rig(initial) {
  let ratio = initial;
  const changes = [];
  const control = adaptiveDpr({
    getPixelRatio: () => ratio,
    setPixelRatio(value) { changes.push(ratio = value); },
  });
  return { ...control, changes, get ratio() { return ratio; } };
}

for (const start of [1, 1.15, 1.5, 2]) {
  const r = rig(start);
  for (const f of [22, 27, 20, 0, 17, undefined, 25, 26]) assert.equal(r.sample(f), false);
  assert.deepEqual(r.changes, []);
  assert.equal(r.sample(24), false);
  assert.equal(r.sample(25), false);
  assert.equal(r.ratio, start * .85);
  const pixels = d => Math.floor(1920 * d) * Math.floor(1080 * d);
  assert.ok(pixels(r.ratio) <= pixels(start) * .725);
  for (const f of [42, 60, 42, 60, 41, 60, 60, 60, 60, 0, 60, 60, 60, 60]) r.sample(f);
  assert.equal(r.changes.length, 1, 'short recovery or background time does not trigger a resize');
  r.sample(42);
  assert.equal(r.ratio, start);
  for (let n = 0; n < 60; n++) r.sample(60);
  assert.equal(r.changes.length, 2);
}

globalThis.__koopLite = { plain: true };
const lite = rig(.85);
lite.set(.85, false);
assert.deepEqual(lite.changes, [], 'applying Lite twice does not clear the drawing buffer');
lite.set(.7, false);
assert.deepEqual(lite.changes, [.7], 'a real change still resizes the picture');
delete globalThis.__koopLite;

const r = rig(1);
r.sample(20); r.sample(20);
assert.equal(r.sample(19), false);
assert.equal(r.sample(19), true, 'persistent load still permits lowering preset');
r.set(1, true);
assert.deepEqual(r.changes, [.85], 'preset fallback cannot increase resolution under load');
for (let n = 0; n < 5; n++) r.sample(50);
assert.equal(r.ratio, 1);
r.sample(21); r.sample(21);
r.set(1.15);
for (let n = 0; n < 6; n++) r.sample(60);
assert.equal(r.ratio, 1.15, 'manual choice cancels pending restoration');

// A canvas already capped outside this controller must not become
// bigger when a slow frame lowers the preset. A deliberate choice may.
for (const cap of [.25, .72, .85]) {
  const view = rig(cap);
  for (const preset of [1.15, .85]) {
    assert.equal(view.sample(13), false);
    assert.equal(view.sample(13), true);
    view.set(preset, true);
    assert.equal(view.ratio, cap, 'lowering quality enlarged a capped canvas');
  }
  for (let i = 0; i < 6; i++) view.sample(60);
  assert.deepEqual(view.changes, [], 'the controller did not own the original cap');
  view.set(1.15);
  assert.deepEqual(view.changes, [1.15]);
}
const limited = rig(.9);
limited.sample(15); limited.sample(16);
limited.set(1.15, true);
assert.equal(limited.ratio, .85);
for (let i = 0; i < 5; i++) limited.sample(45);
assert.equal(limited.ratio, .9, 'restore at most the ratio before the slowdown');

for (const start of [.72, .85, .9]) {
  const low = rig(start);
  for (let i = 0; i < 120; i++) low.sample(12);
  assert.equal(low.ratio, Math.min(start, .85));
  assert.ok(low.changes.length <= 1);
}
console.log('ok: stable DPR, burst filtering, overload, restoration, preset and low-resolution limits');

// Run the actual menu callback. No frame statistics or sorted percentile buffers are needed.
const el = { addEventListener() {}, querySelectorAll: () => [], classList: { toggle() {}, contains: () => false }, style: { setProperty() {} } };
let poll, onNetworkChange, menuKey, suggest;
const network = {}, sky = { querySelectorAll: () => [] };
const suggestion = { addEventListener(type, fn) { this[type] = fn; }, blur() {}, hidden: true };
Object.assign(globalThis, {
  document: { body: el, getElementById: id => id === 'net-btn' ? network : id === 'ui-sky' ? sky : id === 'key-suggestion' ? suggestion : el },
  window: { __fps: 20 },
  MutationObserver: class {
    constructor(callback) { this.callback = callback; }
    observe(target, options) { if (target === network && options.childList) onNetworkChange = this.callback; }
  },
  addEventListener(type, fn, capture) { if (type === 'keydown' && capture === true) menuKey = fn; },
  setInterval(fn, ms) { if (ms === 1000) poll ??= fn; if (ms === 400) suggest ??= fn; },
  requestAnimationFrame(fn) { raf = fn; },
});
let raf, clock = 0;
// One second of frames at window.__fps, each with __game.workMs of main-thread work, then the guard's sample.
// In play every one of them is a world frame the game drew: that count is what the menu reads as pictures (frameMeter).
const second = (hitches = 0) => {
  const n = Math.max(1, Math.round(window.__fps));
  for (let i = 0; i < n; i++) {
    clock += i < hitches ? 600 : 1000 / window.__fps; window.__game.workLast = i < hitches ? 590 : window.__game.workMs;
    if (window.__game.worldFrames) window.__game.worldFrames++;
    raf?.(clock);
  }
  poll();
};
const { createUi } = await import('../public/ui/menu.js');
const gpu = rig(1.5), st = {}, presets = [];
const env = {
  sampleFps: gpu.sample, quality: 'high',
  get perf() { throw Error('unexpected percentile sort'); },
  setQuality(q, automatic) { presets.push(q + (automatic ? '' : '!')); env.quality = q; gpu.set(1.15, automatic); },
};
const ui = createUi({ env, st, map: {}, toast() {} });
// The frame guard (public/lib/frame-guard.js) reads the frame rate and the main thread's work each second.
let ratio = 1.5;
const sizes = [];
window.__game = { workMs: 6, renderer: { getPixelRatio: () => ratio, setPixelRatio(v) { sizes.push(ratio = v); } } };
window.__game.worldFrames = 0;
for (let n = 0; n < 45; n++) second();
assert.deepEqual(sizes, [], 'a slow start screen must not lower the city resolution');
assert.deepEqual(window.__game.frameGuard.steps, []);
window.__game.worldFrames = 1;
for (let n = 0; n < 20; n++) second(); // loading grace
assert.equal(globalThis.__koopReflectSlow, undefined);
for (const [obj, key, value] of [[document, 'hidden', true], [ui.settings, 'q', 'high']]) {
  second(); obj[key] = value; for (let n = 0; n < 6; n++) second(); obj[key] = 0;
}
assert.deepEqual(sizes, [], 'hidden tab and a chosen preset keep the resolution');
assert.deepEqual(presets, [], 'and the preset');
assert.equal(globalThis.__koopReflectSlow, 3, 'a chosen preset still lets window reflections update less often');
assert.equal(window.__game.frameGuard.steps.length, 1);
for (let n = 0; n < 40; n++) second();
assert.deepEqual(sizes.map(v => +v.toFixed(3)), [1.32, 1.162], 'GPU bound: resolution first, two small steps');
assert.deepEqual(presets, [], 'a desktop never steps its preset by itself (stalls, picture loss, no gain when CPU bound)');
assert.deepEqual(window.__game.frameGuard.steps.map(s => s[0]), ['reflect', 'dpr', 'dpr']);
// Clear headroom for a while undoes the steps in reverse order, calmly.
window.__fps = 60; window.__game.workMs = 4;
for (let n = 0; n < 19; n++) second();
assert.deepEqual(sizes.length, 2, 'no step back up within the first 20 seconds');
second();
assert.equal(sizes.length, 3);
for (let n = 0; n < 200; n++) second();
assert.deepEqual(presets, []);
assert.equal(+ratio.toFixed(3), 1.5);
assert.equal(globalThis.__koopReflectSlow, 1);
assert.equal(window.__game.frameGuard.steps.length, 0);
// Drawing into its own targets, the world gets smaller and the canvas stays: resizing it stops the graphics process.
{
  const R = window.__game.renderer, before = sizes.length;
  R.worldPass = true; window.__fps = 20; window.__game.workMs = 6;
  for (let n = 0; n < 60; n++) second();
  assert.equal(+R.viewScale.toFixed(4), .7744);
  window.__fps = 60; window.__game.workMs = 4;
  for (let n = 0; n < 900; n++) second();
  assert.equal(R.viewScale, 1);
  assert.equal(sizes.length, before, 'the canvas was resized');
  assert.equal(window.__game.frameGuard.steps.length, 0);
  R.worldPass = false;
}
// The browser calls back 60 times a second while the game, waiting for the graphics card, draws with every second call:
// 30 pictures on a 60 Hz screen. The menu counts the pictures (world frames), so the run for the screen's rate begins.
// Counted by the callbacks this was 60 a second and nothing was done.
{
  const R = window.__game.renderer, before = sizes.length;
  R.worldPass = true; window.__game.workMs = 6;
  const half = () => { for (let i = 0; i < 60; i++) { clock += 1000 / 60; window.__game.workLast = 6; if (i % 2 === 0) window.__game.worldFrames++; raf?.(clock); } poll(); };
  for (let n = 0; n < 6; n++) half();
  assert.ok(window.__game.frameGuard.half, 'a picture with every second refresh starts a run');
  assert.ok(R.viewScale < 1, 'and the world gets smaller: ' + R.viewScale);
  // The same callbacks with a picture for each: the rate is back, and the steps are given back one at a time.
  window.__fps = 60; window.__game.workMs = 4;
  for (let n = 0; n < 900; n++) second();
  assert.equal(R.viewScale, 1);
  assert.deepEqual([window.__game.frameGuard.steps.length, window.__game.frameGuard.half, sizes.length], [0, false, before]);
  // Nothing drawn at all for a while (a scene that stands still): no picture, nothing to judge.
  for (let n = 0; n < 30; n++) { for (let i = 0; i < 60; i++) raf?.(clock += 1000 / 60); poll(); }
  assert.equal(window.__game.frameGuard.steps.length, 0);
  R.worldPass = false;
}
// A few long loading or streaming hitches in otherwise smooth seconds are not a slow device.
for (let n = 0; n < 60; n++) second(n % 2 ? 4 : 0);
assert.equal(window.__game.frameGuard.steps.length, 0);
console.log('ok: frame guard steps down by bottleneck and back up calmly');

// Joining a room must clear the solo override without changing the DPR or quality preset.
let state = 'connecting';
const presetsBefore = presets.slice(), changesBefore = gpu.changes.slice();
window.__game = { online: { status: () => ({ state }) } };
env.pinnedTod = 'night';
env.pinTod = id => { env.pinnedTod = id; };
onNetworkChange();
assert.equal(sky.hidden, true);
assert.equal(env.pinnedTod, '');
state = 'offline';
onNetworkChange();
assert.equal(sky.hidden, false);
assert.equal(env.pinnedTod, '');
assert.deepEqual(presets, presetsBefore);
assert.deepEqual(gpu.changes, changesBefore);
console.log('ok: network transitions release the sky override and preserve display quality');

// The collapsed keyboard bar must still offer one action after onboarding.
const keys = { dataset: { mode: 'walk' } }, station = { style: {} }, npc = { dataset: {} };
const controls = { keys, 'seoul-metro-prompt': station, 'use-action': npc };
document.getElementById = id => controls[id] || el;
el.classList.contains = () => false;
el.matches = () => false;
ui.settings.guide = 1;
for (const [mode, near, talk, key] of [
  ['walk',false,false,'C'], ['walk',false,true,'F'], ['walk',true,true,'U'],
  ['drive',true,false,'C'], ['fly',false,false,'V'], ['ride',false,false,'M'], ['air',false,false,'M'],
]) {
  keys.dataset.mode = mode;
  station.style.display = near ? 'block' : 'none';
  npc.dataset.action = talk ? 'npc' : '';
  suggest();
  assert.equal(suggestion.hidden, false);
  assert.ok(suggestion.innerHTML.includes('<b>'+key+'</b>'), mode+' '+key);
}
keys.dataset.mode = 'drive';
suggest();
st.car = { raceMode: true };
suggestion.click(); // A stale recommendation must not send Z after the race starts.
suggest();
assert.equal(suggestion.hidden, true);
st.car.raceMode = false;
for (const cls of ['.mb-touch', '.hm-in', '.ci-inside']) {
  el.matches = selector => selector.split(',').includes(cls);
  suggest();
  assert.equal(suggestion.hidden, true, cls);
}
el.matches = () => false;
suggest();
assert.equal(suggestion.hidden, false);
ui.settings.tips = 0;
suggest();
assert.equal(suggestion.hidden, true);
console.log('ok: contextual keyboard action and opt-out');

// The window capture handler runs before a modal dialog can stop propagation.
document.getElementById = id => id === 'crossing' ? { open: true } : null;
el.classList.contains = () => false;
for (const code of ['Escape', 'F1', 'F2', 'F4']) {
  const intercept = () => assert.fail('Menu intercepted ' + code + ' while crossing');
  menuKey({ code, stopImmediatePropagation: intercept, preventDefault: intercept });
  assert.equal(ui.isOpen, false);
}
console.log('ok: the crossing dialog owns its keys');

// The focused overwrite button is not a text input. It still belongs to the dialog.
document.getElementById = () => null;
for (const code of ['Escape', 'F1', 'F2', 'F4']) {
  const target = { tagName: 'BUTTON', closest: selector => selector === '#journey-code' };
  const intercept = () => assert.fail('Menu intercepted ' + code + ' inside a journey import');
  menuKey({ code, target, stopImmediatePropagation: intercept, preventDefault: intercept });
  assert.equal(ui.isOpen, false);
}

// Cinematic requires an explicit choice on a non-touch device.
document.getElementById = () => el;
for (const [device, expected] of [
  ['web', ['high', 'med', 'low', 'cinematic']],
  ['desktop', ['high', 'med', 'low', 'ultra', 'cinematic']],
  ['touch', ['high', 'med', 'low']],
]) {
  window.__koopApp = device;
  el.classList.contains = name => name === 'mb-touch' && device === 'touch';
  let saved = { q: 'cinematic' }, applied = '';
  globalThis.localStorage = {
    getItem: () => JSON.stringify(saved),
    setItem: (_, value) => { saved = JSON.parse(value); },
  };
  const menu = createUi({ st: {}, env: {
    setQuality(q) { applied = q; },
    cycleQuality(levels) { assert.deepEqual(levels, expected); return 'med'; },
  } });
  assert.equal(applied, device === 'touch' ? '' : 'cinematic');
  assert.equal(menu.settings.q, applied);
  menu.cycleQuality();
  assert.equal(saved.q, 'med');
}
console.log('ok: cinematic preference and quality shortcut respect device support');
