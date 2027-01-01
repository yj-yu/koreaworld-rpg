import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createHands } from '../public/interact/hands.js';
import { createSights } from '../public/sights/index.js';
import { create as house } from '../public/sights/insecthouse.js';
import { create as mall, COFFEE } from '../public/sights/hyundai-seoul.js';
import { CAFE } from '../public/sights/hyundai-seoul-room.js';
import { GARDEN } from '../public/nature/insecthouse.js';

// 실제 모형과 조작판을 쓰고 시계, 화면, 지갑만 흉내 낸다.
Date.now = () => Date.UTC(2026, 5, 10, 3);
let stamp = 0, slice = 0, id = 0, observers = 0, listeners = 0;
const timers = new Map(), elements = new Set();
globalThis.performance = { now: () => stamp += slice };
globalThis.setTimeout = (fn, ms) => { timers.set(++id, { fn, ms }); return id; };
globalThis.clearTimeout = key => timers.delete(key);
globalThis.cancelAnimationFrame = () => {};
globalThis.location = { search: '' };
globalThis.addEventListener = (key, fn, options) => {
  listeners++;
  options?.signal?.addEventListener('abort', () => listeners--, { once: true });
};
globalThis.ResizeObserver = class { observe() { observers++; } disconnect() { observers--; } };
const canvas = new Proxy({}, { get: (o, k) => o[k] ?? (() => {}) });
const classes = new Set();
function element() {
  const flags = new Set();
  return {
    dataset: {}, style: {}, ownerDocument: document, setAttribute() {}, addEventListener() {}, prepend() {},
    classList: { contains: k => flags.has(k), toggle() {}, add: k => flags.add(k), remove: k => flags.delete(k) },
    append(...a) { for (const e of a) elements.add(e); }, appendChild(e) { elements.add(e); },
    remove() { elements.delete(this); }, getContext: () => canvas,
  };
}
globalThis.document = { defaultView: globalThis, createElement: element, getElementById: id => [...elements].find(e => e.id === id) };
document.head = element(); document.body = element();
document.body.classList = { add: (...a) => a.forEach(k => classes.add(k)), remove: (...a) => a.forEach(k => classes.delete(k)), contains: k => classes.has(k) };
async function run(ms) {
  for (const [k,t] of [...timers]) if (t.ms === ms && timers.delete(k)) t.fn();
  await new Promise(r => setImmediate(r));
}
const st = { pos: new THREE.Vector3(), mode: 'walk', camDist: 9, camYaw: 1, camPitch: .2 };
const clerk = { uuid: 9, age: 32 }, npc = { life: { n: { uuid: 1 } }, citizens: [clerk], pool: () => [clerk] };
const scene = new THREE.Scene(), render = () => {}, renderer = { render }, camera = new THREE.PerspectiveCamera();
const wallet = { won: 30000, stats() { return this; }, addWon(n) { this.won += n; } };
const g = globalThis.__game = { st, scene, npc, camera, renderer, THREE, weekday: 3, hour: 12, keys: new Set(), velVec: new THREE.Vector3(),
  mobile: { lowSpecActive: true }, manifest: { origin: { lat: 37.5665, lon: 126.978, kz: 110950, kx: 88237 } },
  heightAt: () => 5, ensureQuests: async () => wallet };
globalThis.__god = { s: {} };
const manager = createSights(scene);
async function create(make) {
  const a = new AbortController(), ctx = Object.assign(Object.create(manager.ctx), { signal: a.signal });
  const room = await make(ctx), door = room.door || room.doors[0];
  const at = () => st.pos.set(door.x, 5, door.z);
  function offer() {
    const out = []; room.near(door.x, door.z, out);
    assert.ok(out[0]); return out[0].run;
  }
  at();
  return { room, at, offer, stop() { a.abort(); room.dispose(); } };
}
async function open(place) {
  const p = place.offer()();
  await run(320); await p;
  const c = place.room.visit;
  assert.ok(c && st.home === c.home && st.seat === place.room.control);
  return c;
}
function clean(place) {
  assert.equal(place.room.visit, null);
  assert.equal(renderer.render, render);
  assert.equal(listeners + observers + timers.size, 0);
  assert.ok(![...elements].some(el => /^(ih|hs)-ui$/.test(el.id)));
}
function countDrops(room) {
  const drops = [];
  const { solid, glass } = room.B;
  for (const a of [solid.geometry, solid.material, solid.material.map, glass.geometry, glass.material])
    a.addEventListener('dispose', () => drops.push(a));
  return drops;
}
function order(room) {
  room.act.to(4, CAFE.x - CAFE.w/2 - .25, CAFE.z);
  const list = []; room.act.inner(list);
  return list.find(x => x.icon === '☕').run;
}
for (const make of [house, mall]) {
  const stale = await create(make), ask = stale.offer();
  npc.life.n.uuid++;
  await ask();
  assert.equal(timers.size, 0);
  const moved = stale.offer(); st.pos.x += 8;
  await moved(); assert.equal(timers.size, 0); stale.at();
  slice = 12;
  const task = stale.offer()();
  assert.ok(timers.size);
  stale.stop(); slice = 0;
  await task; clean(stale);
  await ask();
  assert.equal(timers.size, 0);

  const pending = await create(make);
  const late = pending.offer()();
  pending.stop(); await late;
  clean(pending);
  const p = await create(make);
  const movement = p.offer()();
  st.tpFrom = {};
  await run(320); await movement; clean(p);
  const c = await open(p);
  assert.equal(listeners, 2); assert.equal(observers, 1);
  assert.equal(npc.guests, c.guests);
  const drops = countDrops(c);
  p.room.act.photo(0);
  await run(make === house ? 2400 : 2200);
  assert.equal(manager.ctx.save(make === house ? 'insecthouse' : 'hyundai-seoul').photos, 1);
  const exit = st.home.exit, from = c.from;
  exit();
  assert.deepEqual(st.pos.toArray(), [from.x,from.y,from.z]);
  assert.deepEqual([st.seat, st.home, st.camDist, drops.length], [null, null, 9, 5]);
  assert.ok(!classes.has('hm-in'));
  const fresh = await open(p);
  exit();
  assert.equal(p.room.visit, fresh);
  renderer.render(scene, camera);
  assert.ok(p.room.control(.016));
  const more = countDrops(fresh);
  p.room.act.photo(0);
  assert.ok(timers.size > 0);
  const replacement = {}, home = { active: true }, guests = [{ id: 'later' }];
  st.pos.set(900,51,650); st.camDist = 19; camera.near = 1.7; g.velVec.set(1,2,3);
  st.home = home; st.seat = replacement; npc.guests = guests;
  p.stop(); p.stop();
  assert.equal(st.home, home); assert.equal(st.seat, replacement);
  assert.equal(npc.guests, guests); assert.ok(classes.has('hm-in'));
  assert.deepEqual(st.pos.toArray(), [900,51,650]);
  assert.deepEqual([st.camDist, camera.near, ...g.velVec.toArray()], [19,1.7,1,2,3]);
  assert.equal(more.length, 5); clean(p);
  st.home = st.seat = null; classes.clear(); npc.guests = []; npc.guestOnly = false;
  st.camDist = 9; camera.near = .1;
  const switched = await create(make);
  await open(switched);
  const other = { life: { n: { uuid: 10 } }, guests: [] };
  g.npc = other;
  renderer.render(scene, camera);
  assert.equal(npc.guestOnly, false);
  assert.equal(other.guestOnly, undefined);
  clean(switched); switched.stop(); g.npc = npc;
}
{
  const p = await create(mall);
  await open(p);
  const pay = order(p.room);
  let resolve;
  g.ensureQuests = () => new Promise(r => { resolve = r; });
  const pending = pay();
  p.stop(); clean(p);
  const q = await create(mall);
  const fresh = await open(q);
  resolve(wallet); await pending;
  assert.equal(wallet.won, 30000); assert.equal(fresh.cup, 0);
  g.ensureQuests = async () => wallet;
  await pay(); assert.equal(wallet.won, 30000);
  const buy = order(q.room);
  await Promise.all([buy(),buy()]);
  assert.equal(wallet.won, 30000 - COFFEE); assert.equal(fresh.cup, 180);
  q.stop(); clean(q);
}
{
  const p = await create(house);
  st.pos.set(GARDEN.x,5,GARDEN.z); st.onGround = true;
  let drops = 0;
  g.hands = createHands({ st, keys: g.keys, velVec: g.velVec });
  p.room.tick(1,st.pos);
  const { mesh } = p.room.F;
  assert.ok(mesh.parent === scene);
  mesh.geometry.addEventListener('dispose', () => drops++);
  p.room.act.invite();
  assert.ok(p.room.F.hold && g.hands.busy);
  const replacement = st.seat = () => {};
  p.stop(); p.stop();
  assert.equal(g.hands.busy, false); assert.equal(st.seat, replacement); st.seat = null;
  assert.equal(drops, 1); assert.equal(mesh.parent, null);
  assert.equal(p.room.F.hold, false); clean(p);
}
// 실내를 그리기 전에 지형을 얻지 못해도 완성한 두 메시와 그림을 버린다.
{
  const p = await create(house), original = g.heightAt, warn = console.warn;
  const fail = new Error('terrain unavailable');
  let count = 0, problem;
  const track = Type => class extends Type {
    constructor(...args) { super(...args); this.addEventListener('dispose', () => count++); }
  };
  try {
    g.THREE = { ...THREE, BufferGeometry: track(THREE.BufferGeometry), MeshBasicMaterial: track(THREE.MeshBasicMaterial), CanvasTexture: track(THREE.CanvasTexture) };
    console.warn = (source, error) => { problem = error; };
    g.heightAt = () => { throw fail; };
    const pending = p.offer()(); await run(320); await pending;
  } finally { console.warn = warn; g.heightAt = original; g.THREE = THREE; }
  assert.equal(problem, fail); assert.equal(count, 5); clean(p); p.stop();
}
manager.dispose();
console.log('실내 두 곳에서 입장 취소, 재방문, 사진, 커피, 나비, 화면과 자원 정리를 확인했습니다.');
