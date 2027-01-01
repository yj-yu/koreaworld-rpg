// 지방 도시 시내버스, 도시철도 요금(city-interact.json transitRegion): 교통이 지방 모드면 그 시도 어른 카드 요금
import { xz as toXZ } from '../public/visit/places.js';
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
const camera = new THREE.PerspectiveCamera();
globalThis.__game = { hour: 12, weekday: 3, camera };
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
let now = Date.UTC(2026, 11, 9, 3); const realNow = Date.now; Date.now = () => now;
const st = { mode: 'walk', pos: new THREE.Vector3(), camYaw: 0, camPitch: 0, yaw: 0 };
let won = 100000, sido = '광주', riding = null, npcNow = null;
const wallet = { stats: () => ({ won }), addWon(n) { won += n; } };
const tr = { regional: true, agents: [], get riding() { return riding; }, nearestBus: () => ({ agent: {} }), toggleBusRide: () => { riding = { lineNo: 1 }; return true; } };
const ci = await createCityInteract({ toXZ, THREE, st, keys: new Set(), camera, scene: new THREE.Scene(), velVec: new THREE.Vector3(), getPerson: () => new THREE.Group(), heightAt: () => 0, env: { tod: 'noon' }, npc: () => npcNow, toast() {}, toLL: () => [37.5, 127], quests: async () => wallet, traffic: () => tr, streamer: { nearestRoad: () => null, korea: { detectRegion: () => ({ sido }) } }, subway: () => ({ toggleModal() {} }) });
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

const R = J.transitRegion;
// 1. 표 키는 지도 시도 이름, 값 범위
const A = JSON.parse(fs.readFileSync(new URL('../public/data/korea-atlas.json', import.meta.url))), sidos = new Set(A.regions.map(r => r[0]));
for (const [k, v] of Object.entries(R)) if (k !== 'note') { assert.ok(sidos.has(k), k); for (const x of Object.values(v)) assert.ok(x >= 1000 && x <= 2000, `${k} ${x}`); }
assert.equal(R['서울'], undefined, '서울은 J.fare');
// 2. 광주 버스, 지하철은 1,250원 (환승 안 되게 2시간씩 띄움)
let [n, t] = await paid(bus); assert.equal(n, 1250, '광주 버스');
now += 120 * 6e4; [n] = await paid(gate); assert.equal(n, 1250, '광주 지하철');
// 3. 부산 버스 1,550, 지하철 1,600, 환승은 차액 50원
sido = '부산'; now += 120 * 6e4; [n] = await paid(bus); assert.equal(n, 1550);
now += 10 * 6e4; [n, t] = await paid(gate); assert.equal(n, 50, '버스 뒤 지하철 차액'); assert.match(t, /환승/);
// 4. 지방에는 서울 심야 N버스, 조조할인이 없다
globalThis.__game.hour = 2; now += 120 * 6e4; [n] = await paid(bus); assert.equal(n, 1550, '새벽 2시도 같은 요금');
globalThis.__game.hour = 6; now += 120 * 6e4; [n] = await paid(bus); assert.equal(n, 1550, '조조할인 없음');
now += 120 * 6e4; [n] = await paid(gate); assert.equal(n, 1600, '지하철 조조할인 없음');
globalThis.__game.hour = 12;
// 5. 경기는 버스만 표에 있고 지하철은 서울 값
sido = '경기'; now += 120 * 6e4; [n] = await paid(bus); assert.equal(n, 1650);
now += 120 * 6e4; [n] = await paid(gate); assert.equal(n, J.fare.subway);
// 표에 없는 비수도권 도는 생활 경제 모형(kr-life-economy REGIONS, 휴대폰과 같은 값)
const { REGIONS } = await import('../public/lib/kr-life-economy.js');
sido = '강원'; now += 120 * 6e4; [n] = await paid(bus); assert.equal(n, REGIONS.gangwon.transit.bus, '강원 버스');
sido = '제주'; now += 120 * 6e4; [n] = await paid(bus); assert.equal(n, REGIONS.jeju.transit.bus, '제주 버스');
// 6. 서울 모드(지방 모드 꺼짐)는 서울 요금
tr.regional = false; sido = '부산'; now += 120 * 6e4; [n] = await paid(bus); assert.equal(n, J.fare.bus);
// 7. 지방 도시철도 개찰 시간(J.subwayHKr): 평일 0시 30분(서울은 1시 막차라 열림)에도 닫힘, 5시 반부터 열림
tr.regional = true; sido = '대구';
const gateText = async h => { globalThis.__game.hour = h; await ci.run({ kind: 'subway', s: { name: '반월당' }, x: 0, z: 0 }); return text(); };
assert.deepEqual(J.subwayHKr.h, [5.5, 24]);
assert.match(await gateText(0.5), /05:30/, '대구 0시 30분은 막차 뒤');
assert.doesNotMatch(await gateText(6), /05:30/, '6시는 열림');
tr.regional = false; assert.doesNotMatch(await gateText(0.5), /05:30/, '서울 평일 0시 30분은 열림');
globalThis.__game.hour = 12;
// 8. 대구 어르신 무임 나이(조례: 2026년 버스 72세, 도시철도 68세; 2028년 둘 다 70세). 서울과 다른 지방은 도시철도 65세, 버스 유료
tr.regional = true; sido = '대구'; const age = a => { npcNow = { life: { n: { age: a } } }; };
age(67); now += 120 * 6e4; [n] = await paid(gate); assert.equal(n, 1500, '대구 2026 67세 도시철도 유료(68세부터)');
age(69); now += 120 * 6e4; [n] = await paid(bus); assert.equal(n, 1500, '대구 69세 버스 유료');
age(73); now += 120 * 6e4; [n] = await paid(bus); assert.equal(n, 0, '대구 73세 버스 무임');
now += 120 * 6e4; [n] = await paid(gate); assert.equal(n, 0, '대구 73세 도시철도 무임');
sido = '부산'; age(66); now += 120 * 6e4; [n] = await paid(gate); assert.equal(n, 0, '부산 66세 도시철도 무임');
now += 120 * 6e4; [n] = await paid(bus); assert.ok(n > 0, '부산 66세 버스 유료');
sido = '대구'; age(69); const n0 = now; now = Date.UTC(2028, 2, 2, 3); [n] = await paid(gate); assert.ok(n > 0, '2028 69세 도시철도 유료');
age(70); now += 120 * 6e4; [n] = await paid(bus); assert.equal(n, 0, '2028 70세 버스 무임'); now = n0 + 600 * 6e4;
// 9. 어린이(6~12세) 무료: 부산 버스, 도시철도, 울산 버스. 대구 어린이는 어린이 요금
age(9); sido = '부산'; now += 120 * 6e4; [n] = await paid(bus); assert.equal(n, 0, '부산 어린이 버스');
now += 120 * 6e4; [n] = await paid(gate); assert.equal(n, 0, '부산 어린이 도시철도');
sido = '울산'; now += 120 * 6e4; [n] = await paid(bus); assert.equal(n, 0, '울산 어린이 버스');
sido = '대구'; now += 120 * 6e4; [n] = await paid(bus); assert.equal(n, J.fare.age.bus.child, '대구 어린이 요금');
age(13); sido = '부산'; now += 120 * 6e4; [n] = await paid(bus); assert.ok(n > 0, '부산 청소년 유료'); npcNow = null;
// 10. 부산 도시철도 2구간(J.fare.distRegion): 탄 곳에서 운임 거리 10 km 넘으면 탈 때 200원 더. 대구는 단일 요금
{
  const ride = async (sd, dx) => {
    sido = sd;
    now += 120 * 6e4;
    const w0 = won;
    const ticket = await ci.metroEnter(station, () => true);
    assert.ok(await ci.metroExit(ticket,{x:dx,z:0},() => true));
    return w0 - won;
  };
  tr.regional = true; npcNow = null;
  assert.equal(await ride('부산', 6000), 1600, '부산 7.5 km 1구간');
  assert.equal(await ride('부산', 12000), 1800, '부산 15 km 2구간');
  assert.equal(await ride('대구', 12000), 1500, '대구 단일 요금');
  npcNow = { life: { n: { age: 9 } } }; assert.equal(await ride('부산', 12000), 0, '부산 어린이 무료'); npcNow = null;
}
// 11. 서울 심야 N버스 나이 요금(2023-08-12 요금표): 청소년 1,600, 어린이 1,400
tr.regional = false; globalThis.__game.hour = 2;
npcNow = { life: { n: { age: 15 } } }; now += 120 * 6e4; [n] = await paid(bus); assert.equal(n, 1600, 'N버스 청소년');
npcNow = { life: { n: { age: 9 } } }; now += 120 * 6e4; [n] = await paid(bus); assert.equal(n, 1400, 'N버스 어린이');
npcNow = null; globalThis.__game.hour = 12;
// 12. 지방 개인서비스 값(J.svcRegion): 미용실 커트는 서울 값 x 외식 물가 비, 약국은 그대로
{
  const { REGIONS } = await import('../public/lib/kr-life-economy.js');
  const price = async (sd, sk, name) => { tr.regional = sd !== '서울'; sido = sd; await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk, name, cat: 4, icon: '✂️', inRoom: true }); return all('ci-row').map(r => r.children[1]?.textContent).filter(Boolean); };
  // 시도 표(참가격 개인서비스요금 2026-07): 남자 커트는 이용료 비(전남 15,556 / 서울 13,231), 세종은 표에 없어 외식 물가 비
  const cut = J.menu.hair[0][1], B = J.svcRegion.by, r = B['전남'][2] / B['서울'][2]; assert.match(J.menu.hair[0][0], /남자/); assert.ok(r > 1.1, '전남 이발은 서울보다 비쌈');
  const { svcRatio } = await import('../public/interact/city-interact.js');
  assert.equal(svcRatio(B, '전남', 'hair', '여자 커트'), B['전남'][3] / B['서울'][3]); assert.equal(svcRatio(B, '제주', 'laundry'), 13500 / 11692); assert.equal(svcRatio(B, '부산', 'stay'), 56000 / 53000);
  assert.equal(svcRatio(B, '경기', 'jjim'), 10552 / 11000); assert.ok(J.svcRegion.kinds.includes('jjim'));
  assert.equal(svcRatio(B, '세종', 'hair'), null); assert.equal(svcRatio(B, '서울', 'bath'), null); assert.ok(Math.abs(svcRatio(B, '광주', 'kara') - Math.exp((Math.log(9200 / 11692) + Math.log(15200 / 13231) + Math.log(17800 / 24462) + Math.log(8100 / 11000)) / 4)) < 1e-12);
  const sp = await price('서울', 'hair', 'OO헤어'); assert.ok(sp[0].includes(cut.toLocaleString()), sp[0]);
  const jn = await price('전남', 'hair', 'OO헤어'); assert.ok(jn[0].includes((Math.round(cut * r / 100) * 100).toLocaleString()), jn[0] + ' ' + r);
  // 종량제 봉투 20 L 10장: 시도 값(참가격 공공요금 2026-07) x 10, 외식이나 개인서비스 비는 안 곱함
  assert.ok((await price('전남', 'conv', 'OO편의점')).some(t => t.includes('3,580')), '전남 358 x 10'); assert.ok((await price('부산', 'conv', 'OO편의점')).some(t => t.includes('7,730')));
  assert.ok((await price('서울', 'conv', 'OO편의점')).some(t => t.includes('4,900'))); assert.equal(Object.keys(J.bagRegion.by).length, 17);
  // 여관 간판은 참가격 여관 값(서울 53,000, 전남 46,111 -> 46,100), 다른 숙박은 70,000 어림
  assert.ok((await price('서울', 'stay', 'OO여관'))[0].includes('53,000')); assert.ok((await price('전남', 'stay', '행복여인숙'))[0].includes('46,100'));
  assert.ok((await price('서울', 'stay', 'OO모텔'))[0].includes('70,000'));
  const ph = await price('전남', 'pharm', 'OO약국'); assert.ok(ph[0].includes(J.menu.pharm[0][1].toLocaleString()), '약 값은 전국 같음 ' + ph[0]);
  tr.regional = false;
}
// 13. 시도 환승 규칙(J.fare.xfer.region): 시간, 횟수, 밤 연장, 이미 탄 번호
{
  const X = J.fare.xfer.region; for (const k of Object.keys(X)) if (k !== 'note') assert.ok(sidos.has(k), k);
  tr.regional = true; npcNow = null;
  const line = async (no, wait = 5) => { tr.nearestBus = () => ({ agent: {}, showNo: no }); now += wait * 6e4; return (await paid(bus))[0]; };
  const chain = async (sd, nos, hour = 12, wait = 5) => { sido = sd; globalThis.__game.hour = hour; now += 180 * 6e4; const r = []; for (const no of nos) r.push(await line(no, wait) === 0); return r.slice(1); };
  const seven = ['1', '2', '3', '4', '5', '6', '7'];
  assert.deepEqual(await chain('부산', seven.slice(0, 4)), [true, true, false], '부산 2번까지');
  assert.deepEqual(await chain('대구', seven.slice(0, 4)), [true, true, false], '대구 2번까지');
  assert.deepEqual(await chain('대전', seven.slice(0, 5)), [true, true, true, false], '대전 3번까지');
  assert.deepEqual(await chain('제주', seven.slice(0, 4)), [true, true, false], '제주 2번까지');
  assert.deepEqual(await chain('광주', seven), Array(6).fill(true), '광주 제한 없음');
  assert.deepEqual(await chain('인천', seven.slice(0, 6)), [true, true, true, true, false], '인천은 수도권 규칙');
  assert.deepEqual(await chain('울산', ['1', '2'], 12, 39), [true]); assert.deepEqual(await chain('울산', ['1', '2'], 12, 41), [false]);
  assert.deepEqual(await chain('대구', ['1', '2'], 22, 45), [false], '대구는 밤 연장 없음'); assert.deepEqual(await chain('인천', ['1', '2'], 22, 45), [true], '수도권 밤 60분');
  assert.deepEqual(await chain('부산', ['86', '10', '86']), [true, false], '부산은 탔던 번호면 사이에 다른 버스를 타도 제값');
  assert.deepEqual(await chain('대구', ['86', '10', '86']), [true, true]); assert.deepEqual(await chain('대구', ['86', '86']), [false]);
  tr.regional = false; globalThis.__game.hour = 12;
}
Date.now = realNow;
console.log('transit-region-fares OK');
