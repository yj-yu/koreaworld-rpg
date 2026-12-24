// 통합환승할인: 내린 지 30분(21~07시 60분) 안 다시 타면 기본운임 차액만, 4번까지 (city-interact.js xferOf)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
import { loadBusReal } from '../public/journey/seoul-transit-core.js';
import { createCityInteract } from '../public/interact/city-interact.js';

const element = () => ({
  ownerDocument: globalThis.document, children: [], classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
  style: {}, dataset: {}, clientWidth: 360, clientHeight: 480, getContext: () => null,
  appendChild(el) { this.children.push(el); el.parentNode = this; }, append() {}, prepend() {},
  remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(e => e !== this); this.parentNode = null; },
  set innerHTML(v) { for (const el of [...this.children]) el.remove(); },
  get firstChild() { return this.children[0]; }, addEventListener() {}, setAttribute(k, v) { (this.attrs ||= {})[k] = v; },
  querySelectorAll(q) { const k = q.slice(1, -1), out = [], walk = e => { for (const c of e.children) { if (c.attrs && k in c.attrs) out.push(c); walk(c); } }; walk(this); return out; },
});
const D = globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, defaultView: globalThis, createElement: element, body: element(), head: element(), getElementById: () => null, addEventListener() {}, removeEventListener() {} };
Object.assign(globalThis, { window: globalThis, location: { search: '' }, addEventListener() {}, dispatchEvent() {}, fetch: async url => new Response(fs.readFileSync(url)), requestAnimationFrame() {}, cancelAnimationFrame() {} });
globalThis.__game = { hour: 12, weekday: 3 };
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
let now = Date.UTC(2026, 11, 9, 3); const realNow = Date.now; Date.now = () => now;
const st = { mode: 'walk', pos: new THREE.Vector3(), camYaw: 0, camPitch: 0, yaw: 0 };
let won = 100000, riding = null, npc = null;
const wallet = { stats: () => ({ won }), addWon(n) { won += n; } };
const tr = { agents: [], get riding() { return riding; }, nearestBus: () => ({ agent: {} }), toggleBusRide: () => { riding = { lineNo: 1 }; return true; } };
const streamer = { nearestRoad: () => null }, coll = { roofAt: () => -Infinity };
const ci = await createCityInteract({ THREE, st, keys: new Set(), camera: new THREE.PerspectiveCamera(), scene: new THREE.Scene(), velVec: new THREE.Vector3(), getPerson: () => new THREE.Group(), heightAt: () => 0, env: { tod: 'noon' }, npc: () => npc, toast() {}, toLL: () => [37.5, 127], quests: async () => wallet, traffic: () => tr, streamer, coll, subway: () => ({ toggleModal() {} }) });
const find = (cls, el = D.body) => el.children.flatMap(e => e.className === cls ? [e] : find(cls, e));
// a priced row is picked first and paid with the confirm button (city-interact.js show): one press here does both
const all = (cls, el = D.body) => {
  const r = find(cls, el);
  if (cls === 'ci-row') for (const b of r) if (b.attrs && 'aria-pressed' in b.attrs && !b.twoStep) { const pick = b.onclick; b.twoStep = true; b.onclick = () => { pick(); return find('ci-confirm').at(-1).onclick(); }; }
  return r;
};
const text = () => all('ci-sub').map(e => e.textContent).join(' | ');
const tick = n => { for (let i = 0; i < n; i++) ci.update(0.2); };
const station = {name:'시청', x:0, z:0};
const gate = async () => {
  const w = won;
  await ci.run({ kind:'subway', s:station, x:0, z:0 });
  const t = text();
  await all('ci-row')[0].onclick();
  assert.equal(won,w,'노선도를 열 때는 결제하지 않는다');
  await ci.metroEnter(station, () => true);
  return t;
};
const bus = async () => { await ci.run({ kind: 'bus', s: { name: '시청앞' }, x: 0, z: 0 }); const t = text(); all('ci-row')[0].onclick(); tick(1); await new Promise(r => setTimeout(r, 0)); tick(3); riding = null; tick(2); return t; };
const paid = async f => { const w0 = won; const t = await f(); return [w0 - won, t]; };

// 1. 첫 승차는 제값, 내린 지 10분 뒤 버스는 기본운임이 더 싸서 0원, 안내가 뜬다
let [n, t] = await paid(gate); assert.equal(n, J.fare.subway); assert.ok(!t.includes('환승'));
now += 10 * 6e4; [n, t] = await paid(bus); assert.equal(n, 0, '지하철 뒤 버스 환승 0원'); assert.match(t, /환승 할인 \(1번째 환승, 내린 지 10분\)/);
// 2. 버스에서 내린 뒤 20분 안 다시 지하철도 0원 (2번째)
now += 20 * 6e4; [n, t] = await paid(gate); assert.equal(n, 0); assert.match(t, /2번째/);
// 3. 31분 지나면(낮) 제값
now += 31 * 6e4; [n] = await paid(gate); assert.equal(n, J.fare.subway, '30분 넘으면 새로 냄');
// 4. 밤(21~07시)은 60분, 더 비싼 심야버스는 차액만
globalThis.__game.hour = 2; now += 45 * 6e4; [n, t] = await paid(bus); assert.equal(n, J.fare.busNight - J.fare.subway, '심야버스 차액'); assert.match(t, /1번째/);
now += 61 * 6e4; [n] = await paid(bus); assert.equal(n, J.fare.busNight, '밤에도 60분 넘으면 제값');
// 5. 4번 환승 뒤 5번째는 제값
globalThis.__game.hour = 12;
now += 120 * 6e4; [n] = await paid(gate); assert.equal(n, J.fare.subway); for (let i = 1; i <= 4; i++) { now += 6e4; [n] = await paid(i % 2 ? bus : gate); assert.equal(n, 0, `환승 ${i}`); }
now += 6e4; [n] = await paid(gate); assert.equal(n, J.fare.subway, '5번째 환승은 없음');
// 6. 정류장 도착 안내: 다가오는 버스만, 노선마다 가장 가까운 한 대 (지나간 버스는 빼고, 30 m 안은 정차 중)
const bus0 = (no, x, z, tx, tz) => ({ active: true, isBus: true, lineNo: no, showNo: no, showName: '시청', motion: [0, 0, 0, 0, x, 0, z, tx, tz] });
tr.agents = [bus0('101', -300, 0, 1, 0), bus0('101', -100, 0, 1, 0), bus0('202', 200, 0, 1, 0), bus0('303', 20, 0, 1, 0), bus0('404', 0, 600, 0, -1)];
await ci.run({ kind: 'bus', s: { name: '시청앞' }, x: 0, z: 0 });
const eta = text();
assert.match(eta, /101번/); assert.match(eta, /303번/); assert.match(eta, /404번/); assert.doesNotMatch(eta, /202번/, '지나간 버스');
assert.equal((eta.match(/101번/g) || []).length, 1, '노선마다 한 줄'); assert.match(eta, /101번[^|]*\(100m\)/, '가장 가까운 101번(100 m)');
// A nearby bus can lack a matching route. Never show a bare 번 or reuse a hidden number.
{
  const panel = async () => {
    await ci.run({ kind: 'bus', s: { name: '시청앞' }, x: 0, z: 0 });
    const rows = all('ci-sub').map(e => e.textContent);
    ci.close();
    return rows;
  };
  // The visible regional label can differ from the data ID at night.
  tr.agents = [{ ...bus0('심야 추정 2', 5, 0, 1, 0), showNo: 'N2', lineName: '서면 (추정)', showName: '심야 서면' }];
  assert.ok((await panel()).includes('N2번 심야 서면, 약 1분 뒤 도착 (5m)'));
  const unknown = { ...bus0('5515', 5, 0, 1, 0), showNo: '', showName: '시내버스 (노선 추정)' };
  tr.agents = [unknown, { ...bus0(0, 10, 0, 1, 0), showName: '지선' }, { ...bus0('종로01', 15, 0, 1, 0), showName: '마을' }];
  assert.deepEqual((await panel()).slice(-3), [
    '시내버스 (노선 추정), 약 1분 뒤 도착 (5m)', '0번 지선, 약 1분 뒤 도착 (10m)', '종로01번 마을, 약 1분 뒤 도착 (15m)',
  ]);
  const prior = globalThis.__i18n, win = {};
  const english = file => fs.readFileSync(new URL('../public/i18n/' + file, import.meta.url), 'utf8');
  vm.runInNewContext(english('i18n.js'), {
    window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: D.baseURI },
    MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } },
    URL, fetch: async () => ({ ok: true, json: async () => JSON.parse(english('en.json')) }),
  });
  await win.__i18n.enable();
  try {
    globalThis.__i18n = win.__i18n;
    assert.deepEqual((await panel()).slice(-3), [
      'Local bus (route estimate), arriving in about 1 min (5m)',
      'Bus 0 (branch), arriving in about 1 min (10m)',
      'Bus Jongno 01 (Village), arriving in about 1 min (15m)',
    ]);
    const codes = ['110A고려대', '110B국민대', '5522A난곡', '5522B호암'];
    tr.agents = codes.map((no, i) => bus0(no, 5 + i, 0, 1, 0));
    const arrivals = (await panel()).slice(-4);
    for (const [i, no] of ['110A Korea Univ.', '110B Kookmin Univ.', '5522A Nangok', '5522B Hoam'].entries())
      assert.ok(arrivals[i].startsWith('Bus ' + no + ' ('), arrivals[i]);
  } finally { globalThis.__i18n = prior; }
  tr.agents = [{ ...unknown, showNo: '  ', showName: '' }, { ...bus0(null, 20, 0, 1, 0), showName: '지선' }];
  const grouped = await panel();
  assert.ok(grouped.includes('시내버스 (노선 추정), 약 1분 뒤 도착 (5m)'));
  assert.ok(!grouped.some(row => row.includes('(20m)')));
}
tr.agents = [];
// 7. 지하철 거리 추가운임(J.fare.dist): 나갈 때 탄 곳과의 직선거리 x 1.25가 운임 거리
const ride = async (dx, steps = 1) => {
  now += 120 * 6e4;
  st.pos.set(0, 0, 0);
  const w0 = won;
  const ticket = await ci.metroEnter(station, () => true);
  const dest = {x:dx,z:0};
  if (steps === 1) {
    assert.ok(await ci.metroExit(ticket,dest,() => true));
    assert.ok(await ci.metroExit(ticket,dest,() => true),'같은 거리 추가운임 중복 결제 방지');
  }
  for (let i = 1; i <= steps; i++) { st.pos.set(dx * i / steps, 0, 0); tick(1); }
  await new Promise(r => setTimeout(r, 0));
  return w0 - won - J.fare.subway;
};
assert.equal(await ride(6000), 0, '7.5 km: 기본 거리 안');
assert.equal(await ride(24000), 400, '30 km: 5 km마다 100원 x 4');
assert.equal(await ride(48000), 1000, '60 km: 50 km까지 800원 + 8 km마다 200원');
assert.equal(await ride(24000, 40), 0, '걸어서 옮겨 간 것은 타고 간 것이 아님');
st.pos.set(0, 0, 0);
// 8. 서울 버스 종류별 요금(J.fare.busKind): 온 버스가 광역(9xxx)이면 3,000원, 마을버스(종로01)면 1,200원, 간선은 1,500원. 환승이면 차액
const busNo = async no => { tr.nearestBus = () => ({ agent: {}, showNo: no, lineNo: no }); now += 180 * 6e4; return (await paid(bus))[0]; };
assert.equal(await busNo('9401'), J.fare.busKind.metro); assert.equal(await busNo('종로01'), J.fare.busKind.village); assert.equal(await busNo('472'), J.fare.bus);
now += 180 * 6e4; await paid(gate); now += 5 * 6e4; tr.nearestBus = () => ({ agent: {}, showNo: '9401' }); assert.equal((await paid(bus))[0], J.fare.busKind.metro - J.fare.subway, '지하철 뒤 광역버스 환승은 차액');
assert.deepEqual([J.fare.busKind.metro, J.fare.busKind.village], [3000, 1200]);
tr.nearestBus = () => ({ agent: {} });
// 9. 모전교 물가와 다리 위에서 도로까지 수평 거리는 같아도 승차 가능 여부는 다르다.
ci.close();
const road = { x:114.64, z:-299.02 };
streamer.nearestRoad = (x, z, r) => Math.hypot(x-road.x, z-road.z)<r ? road : null;
const hail = (y, x=109.05) => { st.pos.set(x,y,-299.34); tick(1); return ci.current?.kind === 'taxi'; };
coll.roadAt = () => -Infinity;
assert.ok(hail(35.4), '도로 높이가 없는 청크에서 기존 동작 보존');
let level;
coll.roadAt = (x,z,maxY,refY) => { level = [x,z,maxY,refY]; return 40.05; };
assert.equal(hail(35.4),false,'다리 아래');
assert.deepEqual(level,[road.x,road.z,Infinity,35.4]);
assert.equal(hail(45),false,'도로 위 다른 층');
assert.equal(hail(40,99),false,'9m 밖');
assert.ok(hail(38.8),'완만한 경사');
assert.ok(hail(40.05),'같은 도로');
st.pos.y = 35.4;
assert.ok(ci.use());
assert.equal(ci.open,false,'다음 스캔 전에 층이 바뀐 경우');
coll.roadAt = (x,z,maxY,refY) => refY < 38 ? 35.45 : 40.05;
assert.ok(hail(35.4),'고가 아래 실제 도로도 있는 경우');
// The phone follows the advancing game clock. The stop must use its minute
// even in free exploration, when there is no possessed citizen or debug hour.
const network = await loadBusReal(new URL('../public/data/seoul-bus-real.json', import.meta.url));
const hub = network.stops.find(s => s.ars === '02006');
assert.ok(hub);
for (const minute of [480, 817]) {
  globalThis.__game = { weekday: 3, clockH: () => (minute + .1) / 60 };
  await ci.run({ kind: 'bus', s: hub, x: hub.x, z: hub.z });
  const scheduled = network.arrivals(hub, minute).filter(row => row.wait != null).slice(0, 4);
  assert.equal(scheduled.length, 4);
  const info = text();
  assert.ok(info.includes(hub.ars) && info.includes(J.t.busScheduleOnly));
  assert.ok(!info.includes(J.t.busNone));
  for (const { route, next, wait } of scheduled) {
    const template = wait ? J.t.busScheduleLine : J.t.busScheduleSoon;
    const row = template.replace('{no}', route.no).replace('{next}', next.name).replace('{m}', String(wait));
    assert.ok(info.includes(row), 'Phone and stop at minute ' + minute + ' should both show ' + row);
  }
  ci.close();
}
// A stop can be in reach of the opposite platform and a storefront at once.
// Walking to either one must change the prompt. Small steps at the midpoint must not.
{
  const previous = st.pos.clone();
  const stop = { x: hub.x, z: hub.z, name: hub.name };
  const other = { ...stop, z: hub.z + 7, name: '건너편' };
  const same = { ...stop, z: hub.z - 7 };
  tr.graph = { busStops: [stop, other, same] };
  const walk = (z, x = 0) => {
    st.pos.set(hub.x + x, 0, hub.z + z);
    tick(1);
    return ci.current;
  };
  assert.equal(walk(7).s, other);
  assert.equal(walk(3.4).s, other);
  assert.equal(walk(0).s, stop);
  assert.equal(walk(-3.6).s, stop);
  assert.equal(walk(-7).s, same);
  assert.equal(walk(-3.4).s, same);
  assert.equal(walk(0).s, stop);
  const signInfo = [[hub.x + 4, hub.z, 3, '상점', 0, -1, 0, 1]];
  streamer.root = { children: [{ children: [{ userData: { signInfo } }] }] };
  assert.equal(walk(0, 3.5).kind, 'shop');
  assert.equal(walk(0, 1.9).kind, 'shop');
  assert.equal(walk(0).s, stop);
  assert.ok(ci.use());
  assert.ok(text().includes(hub.ars));
  ci.close();
  delete tr.graph;
  delete streamer.root;
  st.pos.copy(previous);
}
now+=120*6e4;
globalThis.__game = { weekday: 3, hour: 12 };
const tripTicket=await ci.metroEnter(station,()=>true);
tripTicket.metres=12000;
const beforeExit=won;
await ci.metroExit(tripTicket,station,()=>true);
assert.equal(beforeExit-won,100,'a loop back to the origin uses travelled track length');
assert.equal((await paid(gate))[0],J.fare.subway,'re-entry is a new subway ticket');
const mainline={...station,intercity:true};
const beforeRail=won;
assert.equal(ci.metroQuote(mainline).sf,2600);
assert.equal(await ci.metroEnter(mainline,()=>false),null);
assert.equal(won,beforeRail);
const pass=await ci.metroEnter(mainline,()=>true);
pass.metres=431000;
assert.ok(await ci.metroExit(pass,mainline,()=>true));
assert.equal(beforeRail-won,2600,'one rail ticket, no urban transfer discount or distance surcharge');

// A cancelled intercity entry must not consume a recent bus transfer. A
// paid intercity journey ends it, even if game time runs faster than Date.now.
const saved = new Map(), passKey = 'seoulworld-rpg.kpass.v1';
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value),
} });
now += 120 * 6e4;
assert.equal((await paid(bus))[0], J.fare.bus);
const busPass = saved.get(passKey);
assert.ok(busPass, 'the bus fare is recorded');
now += 5 * 6e4;
const due = J.fare.subway - J.fare.bus, funds = won;
assert.equal(ci.metroQuote(station).sf, due);
assert.equal(await ci.metroEnter(mainline, () => false), null);
assert.equal(ci.metroQuote(station).sf, due);
assert.equal(won, funds);
won = 2599;
assert.equal(await ci.metroEnter(mainline, () => true), null);
assert.equal(won, 2599);
assert.equal(ci.metroQuote(station).sf, due);
won = funds;
const express = await ci.metroEnter(mainline, () => true);
express.metres = 431000;
assert.ok(await ci.metroExit(express, mainline, () => true));
assert.equal(funds - won, 2600);
assert.equal(saved.get(passKey), busPass, 'intercity fare does not earn K-Pass credit');
now += 5 * 6e4;
tr.regional = true;
streamer.korea = { detectRegion: () => ({ sido: '부산' }) };
const busan = { ...station, name: '부산', regional: true };
const cityFare = J.transitRegion['부산'].subway;
assert.equal(ci.metroQuote(busan).sf, cityFare, 'the earlier Seoul bus cannot discount the Busan fare');
const atBusan = won;
assert.ok(await ci.metroEnter(busan, () => true));
assert.equal(atBusan - won, cityFare);
assert.notEqual(saved.get(passKey), busPass);

// The stop can still be waiting when a shortcut boards the bus. A late
// wallet response must not call the same toggle again and eject the rider.
{
  const board = tr.toggleBusRide, nearest = tr.nearestBus;
  const settle = () => new Promise(r => setTimeout(r, 0));
  const wait = async () => {
    await ci.run({ kind: 'bus', s: { name: '시청앞' }, x: 0, z: 0 });
    all('ci-row')[0].onclick();
  };
  now += 180 * 6e4;
  tr.regional = false;
  delete streamer.korea;
  const start = won, ledger = new Map(saved);
  let attempts = 0;
  tr.toggleBusRide = () => { attempts++; riding = null; return false; };
  for (const pending of [false, true]) {
    await wait();
    if (pending) tick(1);
    riding = { lineNo: 172 };
    tick(1);
    await settle();
    assert.equal(riding?.lineNo, 172, 'keep a manual boarding');
    assert.equal(attempts, 0);
    riding = null;
    tick(2);
  }
  await wait();
  tick(1);
  st.pos.x += 5;
  await settle();
  st.pos.x -= 5;
  assert.equal(attempts, 0, 'walked away while loading the wallet');
  await wait();
  tick(3);
  await settle();
  assert.equal(attempts, 1, 'only one pending boarding');
  assert.equal(won, start, 'no fare when the bus refused boarding');
  assert.deepEqual(saved, ledger, 'no spending log or K-Pass credit');
  won = J.fare.bus - 1;
  await wait();
  tick(1);
  await settle();
  assert.equal(attempts, 1, 'check funds before boarding');
  assert.equal(won, J.fare.bus - 1);
  won = start;
  const debit = wallet.addWon;
  wallet.addWon = () => false;
  tr.toggleBusRide = forceOff => {
    if (!forceOff) return board();
    riding = null;
    return false;
  };
  await wait();
  tick(1);
  await settle();
  assert.equal(riding, null, 'a rejected debit releases the seat');
  assert.deepEqual(saved, ledger);
  wallet.addWon = debit;
  tr.toggleBusRide = board;

  // A bus that just left cannot take a ticket. Recheck the vehicle that
  // actually stops next and charge its fare only once.
  await wait();
  tick(1);
  tr.nearestBus = () => null;
  await settle();
  assert.equal(riding, null);
  assert.equal(won, start);
  tr.nearestBus = (_, radius) => ({ agent: {}, showNo: '9401', dist: radius > 16 ? 21 : 9 });
  tick(1);
  await settle();
  assert.equal(riding, null, 'the bus holding for a wave is still out of reach');
  assert.equal(won, start);
  tr.nearestBus = () => ({ agent: {}, showNo: '9401', dist: 9 });
  tick(3);
  await settle();
  assert.ok(riding);
  assert.equal(start - won, J.fare.busKind.metro);
  const beforePass = JSON.parse(ledger.get(passKey)), afterPass = JSON.parse(saved.get(passKey));
  assert.equal(afterPass.trips.length, beforePass.trips.length + 1);
  assert.equal(afterPass.won - beforePass.won, J.fare.busKind.metro);
  riding = null;
  tr.nearestBus = nearest;
  tick(2);
  assert.equal(ci.metroQuote(station).sf, 0, 'keep the transfer even when alighting before the next scan');

  // The door module can arrive before the click, during the initial
  // search or after the wallet request. The reader owns the only debit.
  now += 120 * 6e4;
  const balance = won, journal = new Map(saved);
  for (const when of ['ready', 'search', 'wallet', 'walking']) {
    let requests = 0;
    const doors = { stepping: when === 'walking', wait() { requests++; } };
    if (when === 'ready') tr.boarding = doors;
    await wait();
    if (when === 'wallet' || when === 'walking') tick(1);
    tr.boarding = doors;
    if (when === 'wallet') await settle();
    tick(3);
    await settle();
    assert.equal(requests, Number(when !== 'walking'), when);
    assert.equal(won, balance);
    assert.deepEqual(saved, journal);
    assert.equal(riding, null);
    delete tr.boarding;
  }
  let present = true;
  const pending = ci.busEnter('9401', () => present);
  present = false;
  assert.equal(await pending, false);
  assert.equal(won, balance);
  assert.deepEqual(saved, journal);
  globalThis.__game.clockH = () => 26;
  assert.equal(ci.busQuote('9401').fare, J.fare.busNight, 'the reader uses the running clock');
  delete globalThis.__game.clockH;
  assert.equal(await ci.busEnter('9401', () => true), true);
  assert.equal(balance - won, J.fare.busKind.metro);
  assert.equal(JSON.parse(saved.get(passKey)).trips.length, JSON.parse(journal.get(passKey)).trips.length + 1);
  tick(2);
  assert.equal(ci.metroQuote(station).sf, 0, 'a door boarding can end between proximity scans');

  // Use a full wallet and let each transfer expire. A missed boarding or
  // a transfer discount must not look like a free ride for a five-year-old.
  tr.nearestBus = () => ({ agent: {}, showNo: '472', dist: 9 });
  for (const [age, fare] of [[5, 0], [6, 550], [13, 900], [19, 1500]]) {
    npc = { life: { n: { age, uuid: 'rider-' + age } } };
    now += 120 * 6e4;
    assert.equal(ci.busQuote('472').fare, fare);
    const before = won;
    await wait();
    tick(1);
    await settle();
    assert.ok(riding, 'the waiting passenger boarded');
    assert.equal(before - won, fare, 'waiting fare at age ' + age);
    riding = null;
    tick(2);

    now += 120 * 6e4;
    const atDoor = won;
    assert.equal(await ci.busEnter('472', () => true), true);
    assert.equal(atDoor - won, fare, 'door fare at age ' + age);
    tick(2);
  }
  tr.nearestBus = nearest;
  npc = null;
}
Date.now = realNow;
console.log('transit-transfer OK');
