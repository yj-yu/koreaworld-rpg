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
  setInterval(fn, ms) { if (ms === 2000) poll ??= fn; if (ms === 400) suggest ??= fn; },
});
const { createUi } = await import('../public/ui/menu.js');
const gpu = rig(1.5), st = {}, presets = [];
const env = {
  sampleFps: gpu.sample, quality: 'high',
  get perf() { throw Error('unexpected percentile sort'); },
  setQuality(q, automatic) { assert.equal(automatic, true); presets.push(q); gpu.set(1.15, automatic); },
};
const ui = createUi({ env, st, map: {}, toast() {} });
for (const [obj, key, value] of [[document, 'hidden', true], [ui.settings, 'q', 'high'], [st, 'fpsCap', 30]]) {
  poll(); obj[key] = value; poll(); poll(); obj[key] = 0;
}
assert.deepEqual(gpu.changes, []);
poll(); poll();
assert.deepEqual(gpu.changes, [1.5 * .85]);
assert.deepEqual(presets, []);
poll(); poll();
assert.deepEqual(presets, ['med']);
console.log('ok: automatic mode only, no extra statistics sampling');

// Joining a room must clear the solo override without changing the DPR or quality preset.
let state = 'connecting';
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
assert.deepEqual(presets, ['med']);
assert.deepEqual(gpu.changes, [1.5 * .85, 1.15]);
console.log('ok: network transitions release the sky override and preserve display quality');

// The collapsed keyboard bar must still offer one action after onboarding.
const keys = { dataset: { mode: 'walk' } }, station = { style: {} }, npc = { dataset: {} };
const controls = { keys, 'seoul-metro-prompt': station, 'use-action': npc };
document.getElementById = id => controls[id] || el;
el.classList.contains = () => false;
el.matches = () => false;
ui.settings.guide = 1;
for (const [mode, near, talk, key] of [
  ['walk',false,false,'/'], ['walk',false,true,'F'], ['walk',true,true,'U'],
  ['drive',true,false,'Z'], ['fly',false,false,'Z'], ['ride',false,false,'M'], ['air',false,false,'M'],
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
