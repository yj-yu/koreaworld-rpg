// A phone keeps the picture quality its player picked (public/mobile/mobile.js). No browser. node tests/phone-quality.mjs
import assert from 'node:assert/strict';

class Element extends EventTarget {
  dataset = {}; style = { setProperty() {} }; classList = { toggle() {}, add() {}, remove() {}, contains: () => false };
  append() {} prepend() {} remove() {} setAttribute() {} getAttribute() { return null; } removeAttribute() {}
}
const page = new EventTarget(), store = new Map();
Object.assign(globalThis, {
  document: Object.assign(new EventTarget(), { body: new Element(), querySelectorAll: () => [], createElement: () => new Element(), getElementById: () => null }),
  location: { search: '?touch=1' }, innerWidth: 390, innerHeight: 844, devicePixelRatio: 3, window: globalThis,
  addEventListener: page.addEventListener.bind(page), removeEventListener: page.removeEventListener.bind(page),
  localStorage: { getItem: k => store.get(k) ?? null },
});
const { createMobileTouch } = await import('../public/mobile/mobile.js');
const pick = q => store.set('seoulworld.ui.v1', JSON.stringify({ q }));
const phone = q => {
  pick(q);
  const env = { quality: 'high', setQuality(v) { this.quality = v; } };
  const renderer = { ratio: 2, shadowMap: { enabled: true }, setPixelRatio(v) { this.ratio = v; }, getPixelRatio() { return this.ratio; } };
  const st = { mode: 'walk', pos: { x: 0, z: 0 }, camDist: 20, camYaw: 0, camPitch: 0 };
  return { env, renderer, ui: createMobileTouch({ st, keys: new Set(), vehicles: { isAircraft: false }, env, renderer }) };
};
const seen = ({ env, renderer, ui }) => [env.quality, ui.lowSpecActive, renderer.ratio];
for (const [q, want] of [['', ['low', true, 1]], ['low', ['low', true, 1]], ['med', ['med', true, 2]], ['high', ['high', false, 2]]]) {
  const p = phone(q); p.ui.update(1 / 60, 1 / 60);
  assert.deepEqual(seen(p), want, `a phone with "${q}" picked`);
  if (q === 'high') { for (let i = 0; i < 5; i++) p.ui.evaluateFpsSample(20); assert.deepEqual(seen(p), want, 'a slow minute throws the pick away'); }
  p.ui.dispose();
}
const p = phone(''); pick('high'); p.ui.followPick(); assert.equal(p.ui.lowSpecActive, false); assert.equal(p.env.quality, 'high');
pick('low'); p.ui.followPick(); assert.equal(p.ui.lowSpecActive, true); assert.equal(p.renderer.ratio, 1);
p.renderer.setPixelRatio = () => assert.fail('touch reapplied an unchanged pixel ratio');
p.env.setQuality = () => assert.fail('touch reapplied Low');
p.ui.applyLowSpecSafeguard('touch-device', true);
p.ui.dispose();

// The settings menu already applied the preset. Touch only needs to follow its ranges.
const menu = phone('high');
const changes = [];
menu.env.setQuality = q => {
  changes.push(q);
  menu.env.quality = q;
  menu.renderer.setPixelRatio({ low: .85, med: 1.15, high: 1.5 }[q]);
};
const sizes = [];
menu.renderer.setPixelRatio = v => sizes.push(menu.renderer.ratio = v);
for (const [q, ratio] of [['low', .85], ['med', 1.15], ['high', 1.5]]) {
  pick(q);
  menu.env.setQuality(q);
  menu.ui.followPick(q);
  menu.ui.update(1 / 60);
  assert.deepEqual(changes.splice(0), [q], 'one quality change per menu pick');
  assert.deepEqual(sizes.splice(0), [ratio], 'no intermediate canvas size');
  assert.deepEqual(seen(menu), [q, q !== 'high', ratio]);
}
menu.ui.dispose();

// Enabling touch on Lite must not reallocate the canvas or undo a frame guard step.
globalThis.__koopLite = { cap: () => .85 };
const lite = phone('lite');
assert.deepEqual(seen(lite), ['low', true, .85]);
lite.renderer.setPixelRatio = () => assert.fail('redundant canvas resize');
lite.env.setQuality = () => assert.fail('redundant quality change');
lite.ui.applyLowSpecSafeguard('touch-device', true);
lite.renderer.ratio = .68;
lite.ui.applyLowSpecSafeguard('touch-device', true);
assert.equal(lite.renderer.ratio, .68);
lite.ui.dispose();
delete globalThis.__koopLite;
console.log('[PASS] a phone keeps the quality its player picked, and its own small one without a pick');
