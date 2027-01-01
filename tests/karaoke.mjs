// 실제 실내 충돌, 입장 버튼, 지갑, 리듬게임을 한 경로로 검사한다.
import { xz as toXZ } from '../public/visit/places.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createCityInteract } from '../public/interact/city-interact.js';

// 공휴일에는 사진관이 쉬므로 평일 낮(2026-12-23 수요일 정오)부터 흐르는 시계로 검사한다.
// Shops close on public holidays, so the clock runs from an ordinary Wednesday noon.
const realNow = Date.now, startedAt = realNow();
Date.now = () => Date.UTC(2026, 11, 23, 3) + realNow() - startedAt;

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
const toasts = [];
let singer = { n:{ uuid:'singer',age:27 } }, finished = 0;
const signInfo = [[9,0,17,'옥상노래방'],[25,0,2,'서울노래방'],[14,0,3,'동네노래연습장'],
  [2,0,2,'식당'],[11,0,2,'동네헬스장'],[800.1,0,2,'먼노래방']];
const wallet = { stats: () => ({ won }), addWon(n) { won += n; charges++; } };
const ci = await createCityInteract({
  THREE, st, keys, camera: new THREE.PerspectiveCamera(), scene: new THREE.Scene(), velVec: new THREE.Vector3(),
  streamer:{root:{children:[{children:[{userData:{signInfo}}]}]}},
  toXZ,
  getPerson: () => person, heightAt: () => 0, env: { tod: 'noon' }, npc: () => ({life:singer}), toast: t => toasts.push(t), toLL: () => [37, 127], quests: async () => wallet,
});
globalThis.__game = { life:{ sang:() => finished++ } };
assert.equal(ci.findOpenShop('kara')?.name,'동네노래연습장');
assert.equal(ci.findOpenShop('gym')?.name,'동네헬스장');
signInfo.splice(1,4);
assert.equal(ci.findOpenShop('kara'),undefined,'only on the roof or out of range');
signInfo.length = 0;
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
    assert.equal(finished,0,'leaving early is not a finished song');
  } else {
    const pad = all('ci-game ci-kara')[0].children.find(el => typeof el.onpointerdown === 'function');
    now += 2000;
    [...frames][0]();
    if (i !== 1) pad.onpointerdown();
    if (i === 2) singer = {n:{uuid:'other',age:32}};
    now += 120000;
    [...frames][0]();
    assert.equal(finished,i === 3 ? 1 : 0,'must play and finish as the same citizen');
  }
  ci.exitRoom();
}
globalThis.performance = clock;
await enter();
assert.equal(rows().length, 4);
ci.exitRoom();
console.log('[PASS] Karaoke entry, aisle, song selection, payment, cancellation, playback and four-song pass');

// Search, a phone taxi or a random trip can move the player while indoors. The visit ends there, seated or not.
for (const seated of [false, true]) {
  const door = [7, 0, 9], trip = [900 + seated, 2, -400];
  pos.set(...door); st.tpFrom = null;
  await ci.run({ kind: 'shop', sk: 'cafe', name: '카페', icon: '☕', x: 7, z: 9 });
  step(2);
  assert.ok(ci.inside);
  if (seated) {
    const [x, z, yaw, seatHeight] = ci.floor.seats[0], o = ci.floor.group.position;
    ci.run({ kind: 'seat', x: o.x + x, y: o.y, z: o.z + z, yaw, seatHeight });
    step(2);
    assert.ok(ci.inside);
  }
  st.tpFrom = [...door, 'travel'];
  pos.set(...trip);
  for (let i = 0; i < 3; i++) st.seat?.(1 / 60);
  assert.ok(!ci.inside && !st.seat, 'a trip leaves the shop');
  assert.deepEqual(pos.toArray(), trip, 'a trip must not end back at the shop door');
}
// Every spot in a room has a name and an answer.
{
  const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
  const { buildInterior } = await import('../public/interact/interiors.js');
  for (const [sk, kind] of Object.entries(J.rooms)) for (const name of ['가게', '요가', '필라테스', '크로스핏'])
    for (const spot of buildInterior(THREE, kind, name, J.menu[kind], sk).spots) assert.ok(J.t['sp_' + spot[2]], 'unnamed spot ' + spot[2]);
}
// At the door of a small studio the way out wins over the counter used a moment ago.
{
  pos.set(0, 0, 0);
  await ci.run({ kind: 'shop', sk: 'photo', name: '사진관', icon: '📸', x: 0, z: 0 });
  const { counter, door, group } = ci.floor, at = (x, z) => { const o = []; for (let i = 0; i < 900 && Math.hypot(pos.x - group.position.x - x, pos.z - group.position.z - z) > .12; i++) { st.camYaw = Math.atan2(x - pos.x + group.position.x, z - pos.z + group.position.z) + Math.PI; keys.add('KeyW'); step(1); } keys.clear(); step(20); };
  at(counter[0], counter[1]); assert.equal(ci.current?.sk, 'photo');
  at(door[0], door[1] - .1); assert.equal(ci.current?.kind, 'exit', 'E at the door leaves');
  ci.exitRoom();
}
// A novel, a rose or a plaster from the shelf is not eaten.
{
  const T = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url))).t;
  for (const [sk, fx] of [['book', 'read'], ['flower', 'gift'], ['pharm', 'heal'], ['bakery', 'eat']]) {
    won = 1e5; toasts.length = 0; pos.set(0, 0, 0);
    const shop = { kind: 'shop', sk, name: '가게', icon: '🧺', x: 0, z: 0 };
    await ci.run(shop);
    ci.run({ kind: 'spot', sk: 'shelf', si: 0 });
    await choose(0).onclick();
    ci.run({ ...shop, inRoom: 1 });
    await choose(0).onclick();
    await new Promise(r => setTimeout(r, 1600));
    assert.ok(toasts.includes(T[fx]), sk + ': ' + toasts);
    ci.exitRoom();
  }
}
console.log('[PASS] Trips end a visit, room spots are named, the door wins at the door');
