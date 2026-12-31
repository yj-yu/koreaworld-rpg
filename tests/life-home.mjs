// 일정 따라가기: 집에 있을 시간이면 실제 집 안으로 들어가 지내고, 나갈 시간이면 나온다. 문을 못 열면 예전처럼 문 앞에 머문다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nextAtHome, homeDoor, familiarAtHome } from '../public/home/homebody.js';

// 1) 고르기
const all = new Set(['sleep', 'nap', 'sit', 'tv', 'rest', 'read', 'pc', 'console', 'water', 'air', 'plant', 'laundry', 'dishes', 'wash', 'exit', 'cook', 'dress', 'lights']);
const c = (o = {}) => ({ sleeping: false, b: [18, 24, 'home_rest', 'home'], h: 20, age: 40, ...o });
assert.deepEqual(nextAtHome(c({ sleeping: true }), all), { k: 'sleep', s: Infinity });
assert.equal(nextAtHome(c({ b: [7, 8, 'breakfast_local', 'home'] }), all).k, 'sit', 'a meal at home is eaten at the table');
assert.equal(nextAtHome(c({ b: [7, 8, 'breakfast_local', 'home'] }), all, 'sit').k, 'dishes');
const share = (o, k, n = 4000) => { let hit = 0, last; for (let i = 0; i < n; i++) { const q = nextAtHome(c(o), all, last); assert.notEqual(q.k, last); assert.ok(q.s > 0 && Number.isFinite(q.s)); assert.ok(!/exit|cook|dress|lights|nap/.test(q.k), q.k); last = q.k; hit += q.k === k; } return hit / n; };
assert.ok(share({}, 'tv') > share({}, 'read'), 'TV takes the largest part');
assert.ok(share({ age: 75 }, 'tv') > share({ age: 30 }, 'tv'));
assert.equal(share({ h: 23.5 }, 'laundry'), 0, 'no laundry at night');
assert.equal(nextAtHome(c(), new Set(['exit'])), null);
// At home after the third day. These are quiet poses, so there is no
// fabricated meal, call, photo, wage, workout or credit for playing again.
const memory = (action,clock = '20:30',count = 3) => ['2026-12-21','library',0,action,'2026-12-23',clock,'',count];
const habitual = (row, opts = {}, can = all, last, day = '2026-12-24') =>
  familiarAtHome(row,day,c({n:{age:29},...opts}),can,last);
const book = memory('read');
assert.equal(habitual(book).k,'read');
assert.equal(habitual(book,{h:0.5}),undefined);
assert.equal(habitual(memory('read','23:45'),{h:0.5}).k,'read');
assert.equal(habitual(book,{},all,'read'),undefined);
assert.equal(habitual(book,{},all,null,'2026-12-22'),undefined);
assert.equal(habitual(book,{},all,null,'2026-12-23'),undefined);
assert.equal(habitual(memory('read','20:00',2)),undefined);
for (const row of [[],null,memory('flash'),memory('talk'),memory('read','25:60'),memory('cook')])
  assert.equal(habitual(row),undefined);
for (const opt of [{sleeping:true},{meeting:true},{b:[18,24,'work_focus','home']},{b:[18,24,'home_rest','work']}])
  assert.equal(habitual(book,opt),undefined);
const dinner = {b:[19,20,'dinner_local','home']};
assert.equal(habitual(book,dinner),undefined);
assert.equal(habitual(memory('cook'),dinner).k,'cook');
assert.equal(habitual(memory('family'),dinner,all,'sit'),undefined);
assert.equal(habitual(memory('cook'),{...dinner,n:{age:9}}),undefined);
assert.equal(habitual(memory('song')),undefined,'no microphone');
for (const [a,k] of [['song','mic'],['fit','run']]) {
  assert.equal(habitual(memory(a),{},new Set([k])).k,k);
  assert.equal(habitual(memory(a,'22:30'),{h:22.5},new Set([k])),undefined);
}
// 2) 문: 그 시민의 집과 같은 건물이고 가까울 때만
assert.equal(homeDoor({ x: 0, z: 0 }, { x: 0, z: 0 }, { home: { x: 500, z: 0 } }), null, "somebody else's home");
assert.equal(homeDoor({ x: 0, z: 0 }, { x: 0, z: 0 }, {}), null);
assert.equal(homeDoor({ x: 0, z: 0 }, { x: 5, z: 0 }, { home: { x: 10, z: 0 } }).near, true);
assert.equal(homeDoor({ x: 60, z: 0 }, { x: 5, z: 0 }, { home: { x: 10, z: 0 } }).near, false);

// 3) 하루: 들어가기, 지내기, 자기, 나오기
const root = new URL('../public/', import.meta.url).href;
const el = () => {
  const e = { style: {}, classList: { contains: () => false, add() {}, remove() {} }, append() {}, remove() {}, setAttribute() {}, children: [],
    getBoundingClientRect: () => ({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }) };
  Object.defineProperty(e, 'innerHTML', { set() { e.firstChild = el(); e.lastChild = el(); } });
  return e;
};
globalThis.document = { baseURI: root, hidden: false, body: el(), head: el(), createElement: el, getElementById: () => null, addEventListener() {}, removeEventListener() {} };
Object.assign(globalThis, { addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true, innerWidth: 900, innerHeight: 600, __game: { weekday: 3 },
  localStorage: { getItem: () => JSON.stringify({ home: { x: 0, z: 0 } }) },
  getComputedStyle: () => ({ display: 'none' }), CustomEvent: class { constructor(type, o) { Object.assign(this, { type }, o); } } });
globalThis.fetch = async () => ({ ok: false, json: async () => { throw Error('offline'); } });
const { create } = await import('../public/npc/npc-life.js');
const rest = () => new Promise(r => setTimeout(r, 0));
function world(opens) {
  const uses = [], st = { mode: 'walk', onGround: true, yaw: 0, camYaw: 0, pos: { x: 0, y: 0, z: 0 } }, log = { enter: 0, exit: 0, walks: 0 };
  const g = { st, keys: new Set(), heightAt: () => 0, manifest: { origin: { lat: 37.5, lon: 127, kx: 88000, kz: 111000 } }, life: { state: { n: { hun: 90, ene: 90, fun: 90, soc: 90, hyg: 90 } } },
    streamer: { collider: { push: () => false, kindAt: () => 2, sidewalkAt: () => 0 }, root: { children: [] }, nearestRoad: () => ({ x: st.pos.x, z: 8 }) } };
  const H = { active: false, uses: () => all, stopAuto() {}, settle: async k => { uses.push(k); return true; }, exit() { H.active = false; st.seat = null; log.exit++; } };
  g.enterHome = async () => { if (!opens) return false; log.enter++; g.home = H; H.active = true; st.seat = () => true; return true; };
  const nav = { walker: () => ({ on: false, job: null, stop() {}, step() {}, run() {}, go: async () => { log.walks++; return 'arrived'; } }) };
  const n = { uuid: 'home', displayName: '진', age: 40, anchors: { home: { lat: 37.5, lon: 127, label: '집' } }, plan: [[0, 18, 'home_rest', 'home'], [18, 24, 'commute_transit', 'work']] };
  let button; document.body.append = e => { button = e; };
  const lx = create({ g, nav, data: JSON.parse(readFileSync(new URL('../public/data/npc/life.json', import.meta.url))), ui: { ak: {} }, active: () => [], find: () => null });
  const ctx = { ff: 0, n, b: n.plan[0], an: n.anchors.home, tx: 0, tz: 0, d: 0, h: 14, done: true, fin() {}, adv() {}, orders: null };
  const run = async (s, o = {}) => { for (let t = 0; t < s; t += .1) { lx.step(.1, { ...ctx, ...o }); await rest(); } };
  return { g, H, st, uses, log, lx, n, run, start: async () => { lx.step(.1, ctx); button.onclick(); }, press: () => button.onclick() };
}
{
  const w = world(true);
  const row = memory('read','14:15');
  w.g.life.state.afterWish = row;
  const before = JSON.stringify(w.g.life.state);
  await w.start();
  await w.run(4);
  assert.equal(w.uses[0],'read','a familiar book at the same hour');
  assert.equal(JSON.stringify(w.g.life.state),before,'a quiet pose never counts as a real activity');
}
{
  // Four long, alternating activities (e.g. PC, TV, PC, TV) can fill
  // 400 seconds by chance. Replay a fixed afternoon in this integration
  // case only. The 4,000-draw distribution checks above stay independent.
  const w = world(true);
  const random = Math.random;
  let seed = 42;
  try {
    Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    await w.start();
    await w.run(400);
  } finally {
    Math.random = random;
  }
  assert.ok(w.uses.every((k, i) => !i || k !== w.uses[i - 1]), 'no consecutive repeats');
  assert.equal(w.log.enter, 1, 'goes in once'); assert.ok(w.H.active); assert.ok(w.lx.on);
  assert.ok(new Set(w.uses).size > 2, 'and does several things: ' + w.uses);
  const n0 = w.uses.length;
  await w.run(200, { sleeping: true });
  assert.deepEqual(w.uses.slice(n0), ['sleep'], 'sleeps through without getting up');
  await w.run(5, { sleeping: false }); assert.notEqual(w.uses.at(-1), 'sleep', 'gets up in the morning');
  await w.run(5, { b: w.n.plan[1], h: 18.1, done: false });
  assert.equal(w.log.exit, 1, 'and leaves for work'); assert.ok(!w.H.active);
}
{ // 사람이 직접 나가면 같은 일과 동안 다시 끌고 들어가지 않는다
  const w = world(true); await w.start(); await w.run(20); w.H.exit(); await w.run(60);
  assert.equal(w.log.enter, 1); assert.ok(w.lx.on);
}
{ // 끄면 집 안에 그대로 있고 더 시키지 않는다
  const w = world(true); await w.start(); await w.run(20); w.press(); const k = w.uses.length; await w.run(200);
  assert.equal(w.uses.length, k); assert.ok(w.H.active);
}
{ // 문을 못 열면 문 앞에 머문다
  const w = world(false); await w.start(); await w.run(60);
  assert.equal(w.log.enter, 0); assert.ok(w.log.walks <= 3, 'only the walk to the door itself'); assert.ok(w.lx.on);
}
{ // 다른 일과 중에 씻으러 들르면 씻고 바로 나온다
  const w = world(true); w.g.life.state.n.hyg = 5; await w.start();
  globalThis.dispatchEvent = e => { if (e.detail?.fx === 'wash') w.g.life.state.n.hyg = 95; return true; };
  await w.run(60, { b: [12, 18, 'errand_shop', 'leisure'], h: 13 });
  assert.ok(w.log.enter >= 1, 'goes home to wash'); assert.ok(w.uses.every(k => k === 'wash'), String(w.uses));
  assert.ok(w.log.exit >= 1 && w.log.exit >= w.log.enter - 1, 'and comes out again');
}
console.log('life-home ok');
