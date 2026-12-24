// 실제 실내 충돌, 입장 버튼, 지갑, 리듬게임을 한 경로로 검사한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createCityInteract } from '../public/interact/city-interact.js';

const ctx = new Proxy({ measureText: () => ({ width: 30 }), createLinearGradient: () => ({ addColorStop() {} }) },
  { get: (o, k) => o[k] ?? (() => {}) });
const element = () => ({
  ownerDocument: globalThis.document, children: [], classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
  style: {}, dataset: {}, clientWidth: 360, clientHeight: 480, getContext: () => ctx,
  appendChild(el) { el.remove(); this.children.push(el); el.parentNode = this; },
  append(...els) { for (const el of els) this.appendChild(el); }, prepend() {},
  remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(e => e !== this); this.parentNode = null; },
  set innerHTML(v) { for (const el of [...this.children]) el.remove(); },
  get firstChild() { return this.children[0]; },
  addEventListener() {}, attributes: {},
  setAttribute(key, value) { this.attributes[key] = value; },
  querySelectorAll(selector) {
    assert.equal(selector, '[aria-pressed]');
    return this.children.filter(el => 'aria-pressed' in el.attributes);
  },
});
const D = globalThis.document = {
  baseURI: new URL('../public/', import.meta.url).href, defaultView: globalThis, createElement: element,
  body: element(), head: element(), getElementById: () => null, addEventListener() {}, removeEventListener() {},
};
const frames = new Set(), resizes = new Map();
Object.assign(globalThis, {
  window: globalThis, location: { search: '?lowspec=1' }, addEventListener() {}, dispatchEvent() {},
  ResizeObserver: class {
    constructor(fn) { this.fn = fn; }
    observe(el) { this.el = el; resizes.set(el, this.fn); }
    disconnect() { resizes.delete(this.el); }
  }, fetch: async url => new Response(fs.readFileSync(url)),
  requestAnimationFrame(fn) { frames.add(fn); return fn; }, cancelAnimationFrame(fn) { frames.delete(fn); },
});
const person = new THREE.Group(), keys = new Set(), pos = new THREE.Vector3();
const st = { mode: 'walk', pos, camYaw: 0, camPitch: 0.2, yaw: 0 };
let won = 0, charges = 0;
const wallet = { stats: () => ({ won }), addWon(n) { won += n; charges++; } };
const ci = await createCityInteract({
  THREE, st, keys, camera: new THREE.PerspectiveCamera(), scene: new THREE.Scene(), velVec: new THREE.Vector3(),
  getPerson: () => person, heightAt: () => 0, env: { tod: 'noon' }, npc: () => null, toast() {}, toLL: () => [37, 127], quests: async () => wallet,
});
const enter = () => ci.run({ kind: 'shop', sk: 'kara', name: '노래방', icon: '🎤', x: 0, z: 0 });
const all = (cls, el = D.body) => el.children.flatMap(e => e.className === cls ? [e] : all(cls, e));
const rows = () => all('ci-row');
const choose = index => {
  const button = rows()[index], confirm = all('ci-confirm')[0], before = charges;
  assert.ok(confirm.hidden);
  button.onclick();
  assert.equal(charges, before, 'selecting a song must not charge the wallet');
  assert.equal(button.attributes['aria-pressed'], 'true');
  assert.equal(confirm.hidden, false);
  return confirm;
};
const step = n => { for (let i = 0; i < n; i++) { st.seat(1 / 60); ci.update(1 / 60); } };

await enter();
assert.ok(ci.inside && ci.open && rows().length === 4);
assert.equal(charges, 0);
ci.close();
step(2);
const z = pos.z;
keys.add('KeyW');
step(100); // from the doorway, around the corner of the table and on
keys.clear();
assert.ok(z - pos.z > 2.5, 'walk past the central table');
assert.equal(ci.current?.sk, 'kara');
ci.use();
await choose(0).onclick();
assert.ok(ci.open && !frames.size && !charges, 'not enough money');

won = 2500;
const pending = choose(0).onclick();
ci.close();
await pending;
assert.ok(!ci.open && !charges && !frames.size, 'closing before the wallet resolves cancels payment');
step(10);
ci.use();
const confirm = choose(1);
rows()[0].onclick();
assert.equal(rows()[1].attributes['aria-pressed'], 'false');
assert.equal(rows()[0].attributes['aria-pressed'], 'true');
await Promise.all([confirm.onclick(), confirm.onclick()]);
assert.equal(won, 2000);
assert.equal(charges, 1);
assert.equal(frames.size, 1);
assert.equal(all('ci-game ci-kara').length, 1);
[...frames][0]();
assert.ok(all('ci-game-hud')[0].textContent.includes('서울의 밤'));
const firstPad = all('ci-game ci-kara')[0].children.find(el => typeof el.onpointerdown === 'function');
ci.exitRoom();
assert.ok(!ci.inside && !frames.size && !all('ci-game ci-kara').length);
assert.ok(!resizes.has(firstPad) && !firstPad.onpointerdown);
const clock = globalThis.performance;
let now = 0;
globalThis.performance = { now: () => now };
for (let i = 0; i < 4; i++) {
  await enter();
  if (i) assert.equal(rows().length, 3);
  if (i) await rows()[0].onclick();
  else await choose(3).onclick();
  assert.equal(won, 0);
  assert.equal(charges, 2);
  assert.equal(frames.size, 1);
  if (i === 0) {
    const game = all('ci-game ci-kara')[0];
    const pad = game.children.find(el => typeof el.onpointerdown === 'function');
    const quit = all('ci-x', game)[0];
    assert.ok(pad && quit && pad !== quit, 'separate tap and close controls');
    now += 2000; // 첫 음표가 판정선에 도착한다.
    [...frames][0]();
    pad.onpointerdown();
    assert.deepEqual([pad.width, pad.height], [360, 480]);
    let line, note;
    ctx.fillRect = (x, y, w, h) => {
      if (w === 4) line = x + w / 2;
      if (h === 18 && ctx.fillStyle === '#f0abfc') note ??= x;
    };
    pad.clientWidth = 620; pad.clientHeight = 220;
    resizes.get(pad)();
    now += 500; // 세 곡의 둘째 음표가 모두 판정 범위 안에 있다.
    [...frames][0]();
    assert.deepEqual([pad.width, pad.height], [620, 220]);
    assert.equal(line, pad.width * 0.22);
    assert.ok(Math.abs(note - line) < pad.width * 0.03, 'next note moves with the resized target');
    pad.onpointerdown();
    quit.onclick();
    assert.ok(Number(all('ci-game-hud', game)[0].textContent.match(/(\d+)점/)?.[1]) >= 48, 'both taps earned points');
    assert.ok(!resizes.has(pad) && !pad.onpointerdown);
    assert.equal(charges, 2);
    assert.equal(frames.size, 0);
  }
  ci.exitRoom();
}
globalThis.performance = clock;
await enter();
assert.equal(rows().length, 4);
ci.exitRoom();
console.log('[PASS] Karaoke entry, aisle, song selection, payment, cancellation, playback and four-song pass');
