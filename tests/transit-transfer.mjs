// 통합환승할인: 내린 지 30분(21~07시 60분) 안 다시 타면 기본운임 차액만, 4번까지 (city-interact.js xferOf)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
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
let won = 100000, riding = null;
const wallet = { stats: () => ({ won }), addWon(n) { won += n; } };
const tr = { agents: [], get riding() { return riding; }, nearestBus: () => ({ agent: {} }), toggleBusRide: () => { riding = { lineNo: 1 }; return true; } };
const streamer = { nearestRoad: () => null }, coll = { roofAt: () => -Infinity };
// This test track begins at the mock toLL(0, 0) below. Stay clear of the downtown street scenes.
const { origin: { kx, kz } } = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const toXZ = (lat, lon) => [(lon - 127) * kx, (37.5 - lat) * kz];
const ci = await createCityInteract({ toXZ, THREE, st, keys: new Set(), camera: new THREE.PerspectiveCamera(), scene: new THREE.Scene(), velVec: new THREE.Vector3(), getPerson: () => new THREE.Group(), heightAt: () => 0, env: { tod: 'noon' }, npc: () => null, toast() {}, toLL: () => [37.5, 127], quests: async () => wallet, traffic: () => tr, streamer, coll, subway: () => ({ toggleModal() {} }) });
const { SITES } = await import('../public/sites/index.js');
const sites = globalThis.__game.sites?.list;
assert.equal(sites?.length, SITES.length, '모든 장소의 상호작용 모듈을 초기화한다');
assert.ok(sites.every(s => s.at.every(Number.isFinite)), '잘못된 장소 좌표');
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
Date.now = realNow;
now+=120*6e4;
globalThis.__game.hour=12;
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
assert.equal(await ci.metroExit(pass,mainline,()=>true),true);
assert.equal(beforeRail-won,2600,'no train taken: only the entry fare, no urban distance surcharge');
// 서울에서 부산까지 KTX: 내리는 역에서 나머지를 한 번만 낸다. 못 나가면 그대로, 돈이 모자라면 있는 만큼만
pass.rides=[['K1',0,9]];
assert.equal(await ci.metroExit(pass,mainline,()=>false),false);
assert.equal(beforeRail-won,2600);
for(let i=0;i<2;i++) assert.equal(await ci.metroExit(pass,mainline,()=>true),true);
assert.equal(beforeRail-won,54400,'the KTX fare, entry payment included');
{ const keep=won; won=10000;
  const poor=await ci.metroEnter(mainline,()=>true); poor.rides=[['K1',0,9]];
  assert.equal(await ci.metroExit(poor,mainline,()=>true),true,'a short wallet does not lock the rider in');
  assert.equal(won,0); won=keep+54400; }
 // 근무 중에는 KTX 구간만 면제된다. 다른 열차 운임은 나가는 개찰구에서 받는다.
{
  const saved = won, duty = globalThis.__koopDuty;
  const daejeon = { ...mainline, name: '대전' }, busan = { ...mainline, name: '부산' };
  try {
    globalThis.__koopDuty = { role: 'ktx' };
    won = 0;
    assert.equal(ci.metroQuote(daejeon).sf, 0, '근무 중인 기관사는 잔액이 없어도 입장');
    assert.equal(await ci.metroEnter(daejeon, () => false), null);
    const free = await ci.metroEnter(daejeon, () => true);
    assert.equal(free.paidExtra, 0);
    free.rides = [['K1', 4, 9]];
    assert.equal(await ci.metroExit(free, busan, () => true), true);
    assert.equal(won, 0);

    for (const [rides, fare] of [
      [[['S1', 5, 10]], 32800],
      [[['M1', 11, 28]], 17800],
      [[['K1', 4, 6], ['M1', 19, 28]], 5200],
    ]) {
      won = 50000;
      const paidTrip = await ci.metroEnter(daejeon, () => true);
      paidTrip.rides = rides;
      assert.equal(won, 50000);
      assert.equal(await ci.metroExit(paidTrip, busan, () => false), false);
      assert.equal(won, 50000);
      for (let i = 0; i < 2; i++) assert.ok(await ci.metroExit(paidTrip, busan, () => true));
      assert.equal(50000 - won, fare, JSON.stringify(rides));
    }
    globalThis.__koopDuty = null;
    assert.equal(ci.metroQuote(daejeon).sf, 2600);
  } finally {
    won = saved;
    if (duty === undefined) delete globalThis.__koopDuty;
    else globalThis.__koopDuty = duty;
  }
}

// 10. 환승 시간은 지하철에서 내린 때부터 잰다: 40분 타고 내려 10분 뒤 버스는 환승, 31분 뒤는 제값
globalThis.__game.hour=12;
const longRide=async wait=>{
  now+=120*6e4;
  const ticket=await ci.metroEnter(station,()=>true);
  now+=40*6e4;
  assert.equal(await ci.metroExit(ticket,station,()=>false),false,'개찰구를 못 나가면 그대로');
  assert.ok(await ci.metroExit(ticket,station,()=>true));
  now+=wait*6e4;
  return paid(bus);
};
Date.now=()=>now;
[n,t]=await longRide(10); assert.equal(n,0,'오래 탄 지하철 뒤 환승'); assert.match(t,/내린 지 10분/);
[n]=await longRide(31); assert.equal(n,J.fare.bus,'내린 지 31분이면 제값');
// 11. 같은 번호 버스로 바로 다시 타면 할인이 없고, 다른 번호는 있다. 사이에 다른 버스를 타면 서울은 다시 할인
const line=async no=>{tr.nearestBus=()=>({agent:{},showNo:no});now+=5*6e4;return (await paid(bus))[0];};
now+=120*6e4;
assert.equal(await line('472'),J.fare.bus); assert.equal(await line('472'),J.fare.bus,'같은 번호는 제값');
assert.equal(await line('143'),0,'다른 번호는 환승'); assert.equal(await line('472'),0,'472, 143, 472');
// 문 안 단말기(busEnter)도 같은 규칙
now+=120*6e4;
const board=async no=>{const w=won;now+=5*6e4;assert.ok(await ci.busEnter(no,()=>true,0));riding={};tick(2);riding=null;tick(2);return w-won;};
assert.equal(await board('472'),J.fare.bus); assert.equal(await board('472'),J.fare.bus); assert.equal(await board('143'),0);
// 고속, 시외버스(coachQuote의 { n, night }): 그 값만 내고, 만 6세 미만의 0원이 시내버스 요금으로 바뀌지 않는다
now+=120*6e4;
for(const q of [{n:39600,night:true},{n:6500,night:false},{n:0,night:false}]){const w=won;assert.ok(await ci.busEnter('부산 방면',()=>true,q));assert.equal(w-won,q.n);}
Date.now=realNow;
console.log('transit-transfer OK');
