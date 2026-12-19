// 통합환승할인: 내린 지 30분(21~07시 60분) 안 다시 타면 기본운임 차액만, 4번까지 (city-interact.js xferOf)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createCityInteract } from '../public/interact/city-interact.js';

const element = () => ({
  ownerDocument: globalThis.document, children: [], classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
  style: {}, dataset: {}, clientWidth: 360, clientHeight: 480, getContext: () => null,
  appendChild(el) { this.children.push(el); el.parentNode = this; }, append(...els) { for (const e of els) { e.remove?.(); this.appendChild(e); } }, prepend() {},
  querySelectorAll(s) { const m = /^\[([\w-]+)\]$/.exec(s), out = [], walk = e => { for (const c of e.children || []) { if (m && c.attrs?.[m[1]] != null) out.push(c); walk(c); } }; walk(this); return out; },
  // 값이 있는 줄은 고르고 나서 결제 단추로 낸다(city-interact show). 줄을 누르면 그 단추까지 누른 것으로 친다.
  set onclick(f) { this._on = f; }, get onclick() { const f = this._on; if (!f || this.className !== 'ci-row') return f; return async (...a) => { const r = await f(...a), card = this.parentNode?.parentNode, c = card && [...card.children, ...card.children.flatMap(x => x.children || [])].find(x => x.className === 'ci-confirm'); return c && !c.hidden && c.onclick ? c.onclick() : r; }; },
  remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(e => e !== this); this.parentNode = null; },
  set innerHTML(v) { for (const el of [...this.children]) el.remove(); },
  get firstChild() { return this.children[0]; }, addEventListener() {}, setAttribute(k, v) { (this.attrs ||= {})[k] = String(v); }, getAttribute(k) { return this.attrs?.[k] ?? null; },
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
const ci = await createCityInteract({ THREE, st, keys: new Set(), camera: new THREE.PerspectiveCamera(), scene: new THREE.Scene(), velVec: new THREE.Vector3(), getPerson: () => new THREE.Group(), heightAt: () => 0, env: { tod: 'noon' }, npc: () => null, toast() {}, toLL: () => [37.5, 127], quests: async () => wallet, traffic: () => tr, streamer, coll, subway: () => ({ toggleModal() {} }) });
const all = (cls, el = D.body) => el.children.flatMap(e => e.className === cls ? [e] : all(cls, e));
const text = () => all('ci-sub').map(e => e.textContent).join(' | ');
const tick = n => { for (let i = 0; i < n; i++) ci.update(0.2); };
const gate = async () => { await ci.run({ kind: 'subway', s: { name: '시청' }, x: 0, z: 0 }); const t = text(); await all('ci-row')[0].onclick(); return t; };
const bus = async () => { await ci.run({ kind: 'bus', s: { name: '시청앞' }, x: 0, z: 0 }); const t = text(); all('ci-row')[0].onclick(); tick(1); await new Promise(r => setTimeout(r, 0)); tick(3); riding = null; tick(2); return t; };
{ // 값이 있는 줄은 누르기만 해서는 돈이 나가지 않고, 결제 단추를 눌러야 나간다
  await ci.run({ kind: 'subway', s: { name: '시청' }, x: 0, z: 0 }); const w0 = won, row = all('ci-row')[0]; await row._on();
  const c = all('ci-confirm')[0]; assert.equal(won, w0, 'choosing a fare does not pay yet'); assert.ok(c && !c.hidden && /결제/.test(c.textContent), 'confirm button shows the price');
  await c.onclick(); assert.ok(won < w0, 'confirm pays'); now += 120 * 6e4; tick(1);
}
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
// 7. 지하철 거리 추가운임(J.fare.dist): 내린 역으로 옮겨지면(한 번에 1 km 넘게) 탄 곳과의 직선거리 x 1.25가 운임 거리
const ride = async (dx, steps = 1) => { now += 120 * 6e4; st.pos.set(0, 0, 0); tick(1); const w0 = won; await gate(); tick(1); for (let i = 1; i <= steps; i++) { st.pos.set(dx * i / steps, 0, 0); tick(1); } await new Promise(r => setTimeout(r, 0)); await new Promise(r => setTimeout(r, 0)); return w0 - won - J.fare.subway; };
assert.equal(await ride(6000), 0, '7.5 km: 기본 거리 안');
assert.equal(await ride(24000), 400, '30 km: 5 km마다 100원 x 4');
assert.equal(await ride(48000), 1000, '60 km: 50 km까지 800원 + 8 km마다 200원');
assert.equal(await ride(3000, 40), 0, '걸어서 옮겨 간 것은 타고 간 것이 아님');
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
console.log('transit-transfer OK');
