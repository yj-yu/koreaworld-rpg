// node tests/sights-range.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getEventListeners } from 'node:events';
import * as THREE from 'three';
import { picnicBanks } from '../scripts/han-picnic-banks.mjs';
import { createSights, inRange, SIGHTS, banks } from '../public/sights/index.js';
import { lawns, lawnAt, FAR, SETS, DEPOSIT } from '../public/sights/picnic-core.js';
import { frame, STEP, WATER, DECK, PRICE } from '../public/sights/pedalo-core.js';
import { solidsOf } from '../public/traffic-ext/moving-solids.js';
import { createHands } from '../public/interact/hands.js';
import { movers } from '../public/app-ext/scene-movers.js';

const root = new URL('../public/', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path, root)));
const manifest = json('chunks/manifest.json'), O = manifest.origin;
const xz = (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
const parks = lawns(json('data/han-parks.json').parks, xz);
const { shops, zones } = json('data/sights/picnic.json'), { places } = json('data/sights/pedalo.json');
const sight = id => ({ id, R: SIGHTS[id][2] }), picnic = sight('picnic'), pedalo = sight('pedalo');

assert.deepEqual(banks, picnicBanks());
assert.equal(banks.margin, picnic.R);
for (const [x, z] of [[-4600, 4700], [-4200, 5000], [0, 0]]) assert(!inRange(picnic, { x, z }));
// Cover every edge, including the parts crossing a strip boundary between two park vertices.
// A mat at the park boundary may restore after a reload anywhere within FAR.
let samples = 0;
function check(x, z, radius) {
  for (const dx of [-radius, 0, radius]) for (const dz of [-radius, 0, radius]) {
    samples++; assert(inRange(picnic, { x: x + dx, z: z + dz }), 'picnic at ' + [x, z, dx, dz]);
  }
}
for (const park of parks) for (const r of park.o) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
  const dx = r[j] - r[i], dz = r[j + 1] - r[i + 1], n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 10));
  for (let k = 0; k < n; k++) check(r[i] + dx * k / n, r[i + 1] + dz * k / n, FAR);
}
for (const q of [...shops, ...zones]) {
  if (q.x == null) [q.x, q.z] = xz(q.lat, q.lon);
  check(q.x, q.z, FAR);
}
for (const p of places) {
  const f = frame(p), [l, r, b, t] = p.area;
  for (const u of [l, r]) for (const v of [b, t]) assert(inRange(pedalo, f.out(u, v)));
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16, at = d => ({ x: f.x + Math.cos(a) * d, z: f.z + Math.sin(a) * d });
    assert(inRange(pedalo, at(260))); assert(!inRange(pedalo, at(400), 40));
  }
}
for (const [id, [lat, lon, R]] of Object.entries(SIGHTS)) {
  if (id === 'picnic' || id === 'pedalo') continue;
  const [x, z] = xz(lat, lon), s = { id, R, x, z }, at = d => ({ x: x + d, z });
  assert(inRange(s, at(R - 1))); assert(!inRange(s, at(R + 1)));
  assert(inRange(s, at(R + 39), 40)); assert(!inRange(s, at(R + 41), 40));
}
console.log('river edges and facilities:', samples, 'checks,', places.length, 'docks');

// Real sight modules, scene and solid registry. Only the game, UI and time are simulated.
let serial = 0, now = 0, won = 200000, gate = null, waiting = null;
const intervals = new Map(), frames = new Map(), timeouts = new Map(), bus = new EventTarget();
const requests = [], messages = [], carries = [], storage = new Map(), chips = new Set();
function node() {
  return { style: { setProperty() {} }, classList: { add() {}, remove() {} }, appendChild() {}, append(el) { chips.add(el); },
    setAttribute() {}, querySelector: node, addEventListener() {}, isConnected: true, remove() { chips.delete(this); this.isConnected = false; } };
}
let dialog = null;
const doc = { baseURI: root.href, head: node(), body: node(), getElementById: () => null, createElement: node };
doc.body.appendChild = el => { if (el.id === "god-vg") dialog = el; };
const defer = () => { let resolve; const ready = new Promise(done => { resolve = done; }); return { ready, resolve }; };
const queued = () => getEventListeners(bus, 'koop:act').length;
const poll = () => { now += 500; scene.userData.nearby?.step(.5, P); };
const flush = () => { now += 50; scene.userData.nearby?.step(.05, P); for (const [i, cb] of [...frames]) { frames.delete(i); cb(now); } };
const pause = async test => {
  const end = Date.now() + 3000;
  while (!test()) { assert(Date.now() < end); await new Promise(setImmediate); }
};
Object.assign(globalThis, {
  document: doc, addEventListener: bus.addEventListener.bind(bus), removeEventListener: (k, cb, opts) => bus.removeEventListener(k, cb, opts === true ? { capture: true } : opts), dispatchEvent: bus.dispatchEvent.bind(bus),
  requestAnimationFrame: fn => (frames.set(++serial, fn), serial), cancelAnimationFrame: i => frames.delete(i),
  setInterval(fn, ms) { assert.equal(ms, 500); intervals.set(++serial, fn); return serial; }, clearInterval: i => intervals.delete(i),
  setTimeout(fn, ms) { timeouts.set(++serial, { fn, ms }); return serial; }, clearTimeout: i => timeouts.delete(i),
  async fetch(url, opts) {
    requests.push({ url, signal: opts.signal });
    if (gate) await gate.ready; // a response may arrive even after cancellation
    return { json: () => json(url) };
  },
});
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
  setItem: (k, v) => storage.set(k, v), getItem: k => storage.get(k), removeItem: k => storage.delete(k),
} });
performance.now = () => now;
const P = new THREE.Vector3(), scene = new THREE.Scene(), x = 8617, z = 5240;
const st = { pos: P, mode: 'walk', yaw: 0, walkPhase: 0, camDist: 5, camYaw: 0, camPitch: .3, seat: null };
const collider = () => ({ hits: () => false, kindAt: () => 0 });
const service = () => ({ providers: [], register(p) { this.providers.push(p); } });
const wallet = { stats: () => ({ won }), addWon(n) { won += n; return true; } };
const g = globalThis.__game = {
  st, manifest, THREE, scene, hour: 14, streamer: { collider: collider(), roadWaysAround: () => [] }, keys: new Set(),
  interact: service(), npc: { guests: [], life: { n: { uuid: 'walker' } } }, heightAt: () => 5, coverAt: () => 1,
  hands: { busy: false, carry: k => carries.push(k), do: async () => true, react() {}, look() {} },
  ensureQuests: async () => { if (waiting) await waiting.ready; return wallet; }, toast: s => messages.push(s),
};
globalThis.__god = { s: {} };
let api = createSights(scene);
const entry = id => api.all.find(s => s.id === id);
const ready = async () => { poll(); await Promise.all(api.all.map(s => s.wait)); poll(); };
const candidates = (service = g.interact) => {
  const out = []; for (const p of service.providers) p.near(P.x, P.z, out); return out;
};
const get = pattern => { const c = candidates().find(c => pattern.test(c.label)); assert(c, String(pattern)); return c; };
const far = () => { P.set(0, 5, 0); poll(); };
const idle = () => {
  assert(!api.all.some(s => s.on || s.wait || s.visit || s.made));
  assert.equal(scene.children.length, 0);
  for (const k of ['childadded', 'childremoved']) assert.equal(scene._listeners?.[k]?.length || 0, 0);
  assert.equal(queued(), 0); assert.equal(frames.size, 0); assert.equal(candidates().length, 0);
};
for (let i = 0; i < 120; i++) far();
idle(); assert.equal(requests.length, 0); assert.equal(intervals.size, 0); assert.equal(g.interact.providers.length, 0);

// A slow first visit finishes after a fresh visit has already started.
gate = defer(); P.set(x, 5, z); poll();
const late = api.all.map(s => s.wait); await pause(() => requests.length === 3);
assert.equal(api.destination('pedalo'), null, 'the previous pier cannot survive a pending import');
far(); idle(); assert(requests.every(r => r.signal.aborted));
const delayed = gate; gate = null; P.set(x + 180, 5, z); await ready();
const boat = entry('pedalo').made; boat.force({ month: 7, hour: 14 }); poll();
assert.equal(boat.animate, false, 'moored beyond the 60 m bobbing range');
assert.equal(frames.size, 0);
delayed.resolve(); await Promise.all(late); assert.equal(entry('pedalo').made, boat);
assert.equal(scene.children.length, 2); assert.equal(queued(), 0); assert.equal(carries.length, 0);
const old = g.interact, p = frame(places.find(p => p.id === 'jamsil')).out(...STEP.duck);
const board = () => { P.set(p.x, WATER + DECK.top, p.z); poll(); return get(/오리배 타기/); };
// Keep the 60 m shadow limit without inspecting unrelated scene children.
let walks = 0, mats = 0;
scene.children[0].material.addEventListener('dispose', () => mats++);
const other = new THREE.Object3D();
Object.defineProperty(other, 'isMesh', { get() { walks++; return false; } });
scene.add(other); walks = 0;
const shadow = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
shadow.geometry.computeBoundingSphere(); shadow.name = 'sight-test'; shadow.castShadow = true;
shadow.position.copy(P); scene.add(shadow);
poll(); assert.equal(shadow.castShadow, true);
shadow.position.x += 65; poll(); assert.equal(shadow.castShadow, false);
shadow.position.x -= 65; poll(); assert.equal(shadow.castShadow, true);
shadow.removeFromParent(); shadow.position.x += 65; poll(); assert.equal(shadow.castShadow, true);
shadow.geometry.dispose(); shadow.material.dispose();
assert.equal(walks, 0); other.removeFromParent();
const first = board(); assert.equal(boat.animate, true); assert.equal(frames.size, 0);
const target = ({ x, z, r, label }) => ({ x, z, r, label });
assert.deepEqual(api.destination('pedalo'), target(first));
g.interact = service(); poll(); assert.equal(candidates(old).length, 0); assert.equal(g.interact.providers.length, 1);
waiting = defer(); const paying = first.run(); P.x += 10; waiting.resolve(); await paying;
assert.equal(won, 200000); assert.equal(st.seat, null);
waiting = defer(); const changed = board().run(); g.npc.life.n.uuid = 'another'; waiting.resolve(); await changed;
assert.equal(won, 200000); assert.equal(st.seat, null);
waiting = null; const m = movers(), update = m.update, body = solidsOf(); assert.equal(body.list.length, 1);
const c = board(); await Promise.all([c.run(), c.run()]); assert.equal(won, 200000 - PRICE.duck);
const ctl = st.seat; for (let i = 0; i < 120; i++) { ctl(.05); flush(); }
assert.equal(api.destination('pedalo'), null); assert.equal(boat.ride.phase, 'free'); assert.equal(chips.size, 1);
m.update(now, P); assert.equal(m.out.boats.filter(b => b.kind === 'pedalo').length, 1);
const later = get(/내리기|구조정/), previous = m.update;
g.streamer.collider = collider(); st.seat = () => true; const another = st.seat;
far(); idle(); assert.equal(mats, 1); assert.equal(st.seat, another); assert.equal(body.list.length, 0); assert.equal(chips.size, 0);
assert.equal(m.update, update); assert(!previous(now, P).boats.some(b => b.kind === 'pedalo'));
await later.run(); await c.run(); assert(!ctl(.05)); assert.equal(st.seat, another); st.seat = null;
assert.equal(won, 200000 - PRICE.duck); assert.equal(carries.length, 0);

// A cart at Ichon, away from the other eleven sights. The rental can leave the preload strip.
const shop = shops.find(s => s.p === '이촌'), goShop = async () => {
  P.set(shop.x, 5, shop.z); await ready(); const d = entry('picnic').made.debug;
  P.set(d.shop.rx, 5, d.shop.rz); now += 2000; return d;
};
const choose = async n => {
  await pause(() => dialog?.isConnected); flush();
  const e = new Event('keydown', { cancelable: true }); e.code = 'Digit' + n; bus.dispatchEvent(e);
};
let d = await goShop();
const rent = get(/빌리기/), open = rent.run();
await pause(() => dialog?.isConnected); flush(); far(); await open; idle();
assert(![...timeouts.values()].some(t => t.ms === 20500), 'no picnic timeout after leaving');
assert.equal(dialog.isConnected, false);
// visit.js versions without AbortSignal finish their own card timeout later.
for (const [i, t] of timeouts) { timeouts.delete(i); t.fn(); }
assert.equal(getEventListeners(bus, 'keydown').length, 0);
d = await goShop();
const before = won; await rent.run(); assert.equal(won, before); assert.equal(d.set, null);
const lateCard = get(/빌리기/).run(); await choose(1); await lateCard;
assert.equal(won, before - SETS.table.won - DEPOSIT); assert.equal(d.hold, 'set');
now += 2000;
assert.deepEqual(api.destination('picnic'), target(get(/반납/)));
P.set(shop.x, 5, shop.z - 900); assert(!inRange(picnic, P, 40));
st.metro = {}; scene.userData.nearby.below(P);
assert.equal(d.hold, 'set'); assert.equal(candidates().length, 0); assert(!api.ctx.foot);
assert.equal(won, before - SETS.table.won - DEPOSIT);
st.metro = null; poll(); flush();
assert(entry('picnic').on && d.hold === 'set'); assert.equal(queued(), 0);
now += 2000; st.yaw = 0; P.set(shop.x, 5, shop.z); poll(); assert(lawnAt(parks, P.x, P.z + 1.7)); await get(/펴기/).run();
for (let i = 0; i < 42; i++) flush();
assert.equal(queued(), 1); assert.equal(frames.size, 0); assert(storage.has('koop.picnic'));
const mat = d.set.at; P.set(mat.x, 5, mat.z);
assert.deepEqual(api.destination('picnic'), target(get(/앉기/))); await get(/앉기/).run();
// 가까운 곳으로 이동하거나 같은 자리에서 몸이 바뀌어도 옛 좌석이 조작을 가져가지 않는다.
const seated = st.seat; P.x += 1.4; st.tpFrom = [mat.x, mat.z, now, 'travel']; st.camDist = 8;
const destination = P.clone(); assert.equal(seated(.05), false);
assert.equal(st.seat, null); assert(P.equals(destination)); assert.equal(st.camDist, 8);
P.copy(destination); P.x -= 1.4; await get(/앉기/).run();
g.npc.life.n.uuid = 'next'; poll(); assert.equal(st.seat, null); await get(/앉기/).run();
const oldSeat = st.seat; P.x += 5; oldSeat(.05); P.x -= 5; await get(/앉기/).run();
const activeSeat = st.seat; oldSeat(.05); assert.equal(st.seat, activeSeat);
const meal = get(/배달 시키기/).run(); await pause(() => dialog?.isConnected); flush();
const balance = won; P.x += 5; activeSeat(.05); await meal; assert.equal(won, balance); assert.equal(d.order, null);
now += 2000; P.set(mat.x, 5, mat.z); await get(/앉기/).run();
const nextMeal = get(/배달 시키기/).run(); await choose(1); await nextMeal;
assert(d.order); poll(); for (let i = 0; d.order.phase !== 'wait' && i < 3000; i++) flush();
assert.equal(d.order.phase, 'wait'); assert.equal(g.npc.guests.length, 1);
const host = g.npc; g.npc = { guests: ['other'], life: host.life };
const last = worn => messages.filter(s => s.includes(worn)).length, lost = last('보증금');
far(); far(); idle(); assert.equal(last('보증금'), lost + 1); assert(!storage.has('koop.picnic'));
assert.equal(st.seat, null); assert.equal(host.guests.length, 0); assert.deepEqual(g.npc.guests, ['other']);
// The real hands temporarily take the seat while handing a rental back.
// An interrupted handoff keeps the item, and a completed one refunds the deposit exactly once.
g.hands = createHands({ st, keys: g.keys, velVec: new THREE.Vector3(), coll: g.streamer.collider }); st.onGround = true;
const rental = async () => {
  const d = await goShop(), buy = get(/빌리기/).run(); await choose(1); await buy;
  assert.equal(d.hold, 'set'); P.x += .8; now += 2000; return d;
};
d = await rental(); const paid = won, back = get(/반납/), attempt = back.run();
assert(g.hands.busy); g.keys.add('KeyW'); st.seat(.05); g.keys.clear(); await attempt;
assert.equal(d.hold, 'set'); assert.equal(won, paid);
const returned = get(/반납/).run(); assert(g.hands.busy);
for (let i = 0; g.hands.busy && i < 120; i++) { if (i % 10 === 0) poll(); st.seat(.05); flush(); }
assert(!g.hands.busy); await returned; await back.run(); assert.equal(won, paid + DEPOSIT); assert.equal(d.set, null);
d = await rental(); const leave = get(/반납/).run(), beforeLeave = won;
assert(g.hands.busy); far(); await leave; idle(); assert.equal(won, beforeLeave); assert(!g.hands.busy); assert.equal(st.seat, null);
// 손이 뻗는 도중 다른 조작이 먼저 좌석을 가져간 경우에도 이전 손동작을 끝낸다.
await rental(); const interrupted = get(/반납/).run(), replacement = st.seat = () => true;
assert(g.hands.busy); far(); await new Promise(setImmediate);
assert.equal(st.seat, replacement); assert(!g.hands.busy); await interrupted; idle();
st.seat = null;
// 반납이 끝난 직후 같은 손으로 시작한 새 동작은 살려 둔다.
await rental(); const previousTouch = get(/반납/).run(); g.hands.stop();
const newTouch = g.hands.do('use_at', P, {}); assert(g.hands.busy);
far(); await previousTouch; assert(g.hands.busy);
g.hands.stop(); await newTouch; idle();
for (let i = 0; i < 4; i++) { await goShop(); assert.equal(candidates().length, 1); far(); idle(); }
assert.equal(g.interact.providers.length, 1); api.dispose(); api.dispose();
assert.equal(scene.userData.sights, undefined); assert.equal(intervals.size, 0);
api = createSights(scene); await goShop(); assert.equal(g.interact.providers.length, 1);
// The former shared Yeouido pin could not even load the pier. Start on dry land,
// then follow the live target on foot. Neither rendering a guide nor asking about
// a closed winter rental may charge a visitor.
const move = (lat, lon) => { const [x, z] = xz(lat, lon); P.set(x, 5, z); };
move(37.5283, 126.9330); assert(!inRange(pedalo, P));
const saved = won;
const shortcut = () => candidates().find(c => c.quick);
function arrive(id) {
  const { x, z } = P;
  return st.activityTrip = { id, close: () => Math.hypot(P.x - x, P.z - z) <= 24 };
}
async function quickStart(id, cost, price) {
  const before = won, pin = P.clone();
  assert(!shortcut()); arrive('other'); assert(!shortcut());
  const trip = arrive(id);
  P.x += 25; assert(!shortcut()); P.copy(pin);
  P.y += 10; assert(!shortcut()); P.copy(pin);
  g.swim = { on: true }; assert(!shortcut()); g.swim = null;
  for (const change of ['cancel', 'person', 'walk', 'closed']) {
    const q = shortcut(); assert(q && q.d === 0 && q.r === 1 && q.low === -4);
    assert.match(q.label, price); assert.equal(won, before);
    waiting = defer(); const pay = q.run();
    if (change === 'cancel') arrive(id);
    if (change === 'person') g.npc.life.n.uuid = 'someone-else';
    if (change === 'walk') P.x += 2;
    if (change === 'closed') g.hour = 3;
    waiting.resolve(); await pay; waiting = null;
    assert.equal(won, before); assert.equal(st.seat, null);
    st.activityTrip = trip; g.npc.life.n.uuid = 'next'; P.copy(pin); g.hour = 14;
  }
  P.x += 2;
  const q = shortcut();
  await Promise.all([q.run(), q.run()]); st.activityTrip = null;
  assert.equal(won, before - cost);
}

for (const month of [1, 7]) {
  move(37.525220, 126.938164); await ready();
  const current = entry('pedalo').made; current.force({ month, hour: 14 }); poll();
  if (month === 1) { arrive('pedalo'); assert(!shortcut()); st.activityTrip = null; }
  const aim = scene.userData.sights.destination('pedalo');
  assert(aim && Math.hypot(P.x - aim.x, P.z - aim.z) > 18);
  assert.deepEqual(aim, { ...frame(places.find(p => p.id === 'yeouido')).out(...STEP.duck), r: 2.2, label: aim.label });
  P.set(aim.x, WATER + DECK.top, aim.z); poll();
  const action = get(month === 1 ? /겨울 휴장/ : /오리배 타기/);
  assert.deepEqual(aim, target(action)); if (month === 1) await action.run();
  assert.equal(won, saved); assert.equal(st.seat, null);
  far(); assert.equal(api.destination('pedalo'), null);
}
move(37.529120, 126.933379); await ready();
const rack = api.destination('picnic');
assert(rack && Math.hypot(P.x - rack.x, P.z - rack.z) < 23);
P.set(rack.x, 5, rack.z); poll();
assert.deepEqual(rack, target(get(/빌리기/)));
g.hour = 8; arrive('picnic'); assert(!shortcut()); st.activityTrip = null; api.ctx.save('picnic').kite = 1; assert.match(api.destination('picnic').label, /시부터/);
await get(/시부터/).run(); assert.equal(won, saved);
st.metro = {}; assert.equal(api.destination('picnic'), null); st.metro = null;
g.hour = 14; move(37.525220, 126.938164); await ready();
const jetty = entry('pedalo').made; jetty.force({ month: 7 }); poll();
await quickStart('pedalo', PRICE.duck, /25,000/);
assert.equal(st.seat, jetty.ride.ctl); assert.equal(P.y, WATER + DECK.top);
for (let i = 0; i < 120; i++) { st.seat(.05); flush(); }
assert.equal(jetty.ride.phase, 'free'); far(); assert.equal(st.seat, null);
move(37.529120, 126.933379); await ready();
await quickStart('picnic', SETS.table.won + DEPOSIT, /22,000.*10,000/);
assert.equal(entry('picnic').made.debug.hold, 'set');
assert.equal(entry('picnic').made.debug.set.kind, 'table');
api.dispose(); idle(); assert.equal(intervals.size, 0);
assert.equal(api.destination('picnic'), null);
console.log('sights-range ok');
