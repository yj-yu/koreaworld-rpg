// 종이비행기(public/journey/plane-core.js, city-discovery.js checkPlane,planeAct,planeCard, quests.js J 카드): 지방 도시 공원 잔디, 학교 운동장, 모래사장에서
// 비, 눈이 안 오고 바람이 세지 않을 때 '살짝'/'세게'로 던짐. 활공(양력, 항력, 출렁임 줄어듦, 실속), 접은 솜씨(활공비, 활공 속도, 휨), 날씨 바람을 따라 날다
// 땅, 건물, 물, 비, 시간에 끝. 도시마다 가장 멀리 난 거리와 처음 GOAL_M 넘긴 도시 XP. 실제 three 로 메시 1개, 나는 동안과 내려앉은 뒤 잠깐만 메시와 프레임
// Run: node tests/paper-planes.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { createPlanes, THROWS, TRIM_V, LD, HAND_Y, MAX_S, WIND_K, GOAL_M, PLANE_XP, TOO_WINDY, PLANE_COVER, COOL_MS, REST_S, STALL_V } = await import('../public/journey/plane-core.js');
const flat = (v = 0) => ({ wind: () => [v, 0, 0], ground: () => 0, blocked: () => false, water: () => false, wet: false });
const fly = (P, env, s = 60) => { const ev = []; for (let t = 0; t < s && P.plane; t += .05) ev.push(...P.step(.05, env)); return ev; };
const many = (kind, env, n = 30, gy = 0) => {
  const ds = [];
  for (let i = 0; i < n; i++) { const P = createPlanes({}); P.toss('부산', 0, 0, gy, [1, 0], kind, 1e6 + i * 7919); const l = fly(P, env).find(e => e.type === 'land'); ds.push(l.d); }
  return ds.sort((a, b) => a - b);
};
const med = a => a[a.length >> 1];

// 1. 규칙과 날기
{
  assert.deepEqual([...PLANE_COVER].sort(), [2, 4, 8], 'park grass, school yard, sand');
  const sv = {}, P = createPlanes(sv);
  assert.equal(P.toss(null, 0, 0, 0, [1, 0], 'soft', 0), null, 'needs a city');
  assert.equal(P.toss('부산', 0, 0, 0, [1, 0], 'loop', 0), null, 'known throws only');
  const p = P.toss('부산', 0, 0, 2, [1, 0], 'soft', 1000);
  assert.ok(p && Math.abs(p.y - (2 + HAND_Y)) < 1e-9 && p.x > 0 && p.tv >= TRIM_V[0] && p.tv <= TRIM_V[1] && p.ld >= LD[0] && p.ld <= LD[1]); assert.equal(sv.plane.throws, 1);
  assert.equal(P.toss('부산', 0, 0, 2, [1, 0], 'soft', 5000), null, 'one plane at a time');
  // 같은 자리, 시각이면 같은 접기
  const Q = createPlanes({}); assert.deepEqual(Q.toss('부산', 0, 0, 2, [1, 0], 'soft', 1000), { ...p, x: Q.plane.x, id: Q.plane.id });
  const ev = fly(P, { ...flat(), ground: () => 2 }), l = ev.at(-1);
  assert.equal(ev.length, 1); assert.equal(l.type, 'land'); assert.equal(l.why, 'ground'); assert.ok(l.rec); assert.equal(P.plane, null);
  assert.equal(sv.plane.cities['부산'].d, l.d); assert.equal(sv.plane.cities['부산'].t, 0, 'short: no goal');
  assert.equal(P.toss('부산', 0, 0, 2, [1, 0], 'soft', 1000 + COOL_MS - 1), null, 'cool down');
  // 거리: 잔잔하면 살짝 7..15 m, 세게 대략 두 배(목표 넘기는 것은 반쯤), 뒷바람은 멀리, 맞바람은 가까이, 높은 데서는 더 멀리
  const s0 = many('soft', flat()), h0 = many('hard', flat()), s4 = many('soft', flat(4)), sm = many('soft', flat(-4)), up = many('soft', flat(), 30, 0), hi = many('soft', { ...flat(), ground: () => -6 });
  assert.ok(s0[0] > 5 && s0.at(-1) < 16, 'soft ' + s0); assert.ok(med(h0) > med(s0) * 1.8 && h0[0] < GOAL_M && h0.at(-1) > GOAL_M, 'hard ' + h0);
  assert.ok(med(s4) > med(s0) * 1.3 && med(sm) < med(s0) * .7, 'wind'); assert.ok(med(hi) > med(up) * 2, 'thrown from 6 m up ' + med(hi));
  // 세게는 옆으로 더 휨
  const side = kind => { const z = []; for (let i = 0; i < 30; i++) { const R = createPlanes({}); R.toss('부산', 0, 0, 0, [1, 0], kind, 1e6 + i * 7919); let m = 0; while (R.plane) { R.step(.05, flat()); if (R.plane) m = Math.max(m, Math.abs(R.plane.z / Math.max(1, R.plane.x))); } z.push(m); } return z.reduce((a, b) => a + b) / z.length; };
  assert.ok(side('hard') > side('soft') * 1.5, 'hard throws wobble off course');
  // 세게 던지면 솟았다 출렁이고 잦아들어 활공(마지막 길 각은 활공비 각 가까이), 실속하면 앞이 숙여짐
  const H = createPlanes({}); const f = H.toss('부산', 0, 0, 30, [1, 0], 'hard', 2e6); let top = 0, gs = [];
  while (H.plane) { H.step(.05, flat()); if (H.plane) { top = Math.max(top, H.plane.y); gs.push(H.plane.g); } }
  assert.ok(top > 30 + HAND_Y + .8, 'climbs ' + top); const gEnd = gs.slice(-20).reduce((a, b) => a + b) / 20; assert.ok(Math.abs(gEnd + Math.atan(1 / f.ld)) < .12, 'settles into the glide ' + gEnd);
  const St = createPlanes({}); St.toss('부산', 0, 0, 30, [1, 0], 'soft', 3e6); St.plane.v = .5; St.plane.g = .8; St.step(.02, flat()); assert.ok(St.plane.v >= STALL_V && St.plane.g < -1, 'stall: nose drops');
  // 건물, 물, 비, 시간
  const W = createPlanes({}); W.toss('부산', 0, 0, 0, [1, 0], 'hard', 4e6); const ew = fly(W, { ...flat(), blocked: x => x > 4 }).at(-1); assert.ok(ew.why === 'wall' && ew.d > 4 && ew.d < 5.5);
  const A = createPlanes({}); A.toss('부산', 0, 0, 0, [1, 0], 'soft', 5e6); assert.equal(fly(A, { ...flat(), water: () => true }).at(-1).why, 'water');
  const R = createPlanes({}); R.toss('부산', 0, 0, 0, [1, 0], 'soft', 6e6); const er = R.step(.1, { ...flat(), wet: true }); assert.equal(er.length, 1); assert.equal(er[0].why, 'wet');
  const U = createPlanes({}); U.toss('부산', 0, 0, 0, [1, 0], 'soft', 7e6); const eu = fly(U, { ...flat(), ground: () => -1e4, wind: () => [0, 3, 0] }, MAX_S + 5).at(-1); assert.equal(eu.why, 'time'); assert.ok(eu.p.age >= MAX_S - 1e-6);
  // 처음 목표 넘기면 goal 한 번
  const B = createPlanes({}); B.toss('부산', 0, 0, 0, [1, 0], 'hard', 8e6); const g1 = fly(B, flat(5)).at(-1); assert.ok(g1.d >= GOAL_M && g1.goal?.first && g1.goal.n === 1, JSON.stringify(g1.d));
  B.toss('부산', 0, 0, 0, [1, 0], 'hard', 9e6); assert.ok(!fly(B, flat(5)).at(-1).goal, 'once per city');
  // 두고 감, 저장 고치기
  B.toss('부산', 0, 0, 0, [1, 0], 'soft', 1e7); assert.equal(B.clear(), true); assert.equal(B.plane, null); assert.equal(B.step(.1, flat()).length, 0);
  const bad = { plane: { cities: { a: { d: -1 }, b: { d: 3 }, c: null }, throws: -3 } }; createPlanes(bad);
  assert.deepEqual(bad.plane.cities, { b: { d: 3, t: 0 } }); assert.equal(bad.plane.throws, 0);
}

// 2. 게임: 부산 해운대 근처 공원, 실제 three
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const [bx, bz] = toXZ(35.1631, 129.1636);
let T = Date.parse('2026-12-14T11:00:00+09:00'); Date.now = () => T;
const els = [];
const el = () => { const o = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle() {}, contains(c) { return this.s.has(c); } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {}, addEventListener(t, f) { (o.on ||= {})[t] = f; } }; els.push(o); return o; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, activeElement: null };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} }); globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
const rafQ = []; globalThis.requestAnimationFrame = f => (rafQ.push(f), rafQ.length); globalThis.cancelAnimationFrame = () => { rafQ.length = 0; };
const scene = new THREE.Scene();
let road = () => false, cover = 2, roof = () => -Infinity;
const weather = { mode: 'clear', liveData: { windSpeedMs: 4 }, getWindVector: (x, y, z, o) => { o.x = 6; o.y = 0; o.z = 0; return o; } };
const G = { THREE, scene, st: { pos: { x: bx, z: bz }, mode: 'walk' }, env: { tod: 'noon' }, weather, heightAt: () => 2, coverAt: () => cover, streamer: { collider: { kindAt: (x, z) => (road(x, z) ? 1 : 0), roofAt: (x, z) => roof(x, z) } }, traffic: { riding: null, agents: [] } };
const all = [], paid = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: () => {} });
const box = els.find(o => o.id === 'journey-plane'); assert.ok(box);
const walk = (dx, dz) => { G.st.pos = { x: G.st.pos.x + dx, z: G.st.pos.z + dz }; T += 1000; return cd.checkPlane(G.st.pos.x, G.st.pos.z, T); };
const mesh = () => scene.getObjectByName('journey-plane');
const frames = (n, ms = 100) => { for (let i = 0; i < n && rafQ.length; i++) { T += ms; rafQ.shift()(T); } };
// 콘크리트(0), 숲(1), 물(3) 땅, 차도, 비, 눈, 센 바람, 지붕 밑이면 안 뜸
for (const c of [0, 1, 3]) { cover = c; assert.equal(walk(1, 0), false, 'cover ' + c); assert.ok(!box.classList.contains('on')); }
cover = 2; road = () => true; assert.equal(walk(1, 0), false); road = () => false;
weather.mode = 'rain'; assert.equal(walk(1, 0), false); weather.mode = 'snow'; assert.equal(walk(1, 0), false); weather.mode = 'clear';
weather.liveData.windSpeedMs = TOO_WINDY + 1; assert.equal(walk(1, 0), false); weather.liveData.windSpeedMs = 4;
roof = () => 9; assert.equal(walk(1, 0), false); roof = () => -Infinity;
cover = 8; assert.equal(walk(1, 0), true); cover = 4; assert.equal(walk(1, 0), true); cover = 2; assert.equal(walk(1, 0), true);
assert.ok(box.classList.contains('on') && box.innerHTML.includes('data-plane="soft"') && box.innerHTML.includes('data-plane="hard"') && box.innerHTML.includes('✈️ 종이비행기'));
// 세게 던지기(동쪽으로 걷는 중, 뒷바람): 메시 1개, 프레임, 날아가는 중 칸
const x0 = G.st.pos.x;
box.on.click({ target: { dataset: { plane: 'hard' } } });
const f = cd.planes.plane; assert.ok(f && f.kind === 'hard' && Math.abs(f.y - (2 + HAND_Y)) < 1e-9 && f.x > x0);
const m = mesh(); assert.ok(m?.isMesh && m.material.side === THREE.DoubleSide); assert.equal(rafQ.length, 1);
assert.equal(cd.planeAct('soft', T + 10), null, 'one at a time');
frames(10); assert.ok(mesh().position.x - x0 > 3, 'flies ahead');
walk(0, 0); assert.ok(box.innerHTML.includes('✈️ 날아가는 중') && !box.innerHTML.includes('data-plane'));
// 내려앉음: 칸에 거리, 이유, 기록, 처음 목표면 XP. 메시는 REST_S 초 남았다 사라지고 프레임도 멈춤
for (let i = 0; i < 600 && cd.planes.plane; i++) frames(1);
assert.equal(cd.planes.plane, null); const best = cd.planes.saved.cities['부산'].d; assert.ok(best >= GOAL_M, String(best));
assert.ok(mesh(), 'rests on the ground'); assert.ok(Math.abs(mesh().rotation.z) < 1e-9);
assert.equal(all.length, 1); assert.ok(/^✈️ 부산 종이비행기 [\d.]+ m 날리기 \+10 XP$/.test(all[0]), all[0]); assert.deepEqual(paid, [[PLANE_XP, 0]]);
assert.ok(box.innerHTML.includes(`✈️ ${best} m`) && box.innerHTML.includes('땅에 내려앉았어요') && box.innerHTML.includes('이 도시 가장 멀리 난 종이비행기') && box.innerHTML.includes('data-plane="soft"'));
frames(REST_S * 10 + 5); assert.equal(mesh(), undefined, 'mesh disposed'); assert.equal(rafQ.length, 0, 'no frames after');
assert.ok(JSON.parse([...mem.values()].find(v => v.includes('"plane"'))).plane.cities['부산'].d === best, 'saved');
// 건물 3 m 앞: 부딪힘, 기록 아님, XP 한 번
T += 7000; walk(0, 0); roof = x => (x > G.st.pos.x + 3 ? 20 : -Infinity);
cd.planeAct('soft'); frames(100); assert.ok(box.innerHTML.includes('건물에 부딪혔어요') && !box.innerHTML.includes('이 도시 가장 멀리')); assert.equal(all.length, 1); roof = () => -Infinity;
frames(100);
// 언덕 위(발 높이 st.pos.y 가 땅보다 높음)에서 던지면 그 높이에서
T += 7000; walk(0, 0); G.st.pos.y = 9; cd.planeAct('soft'); assert.ok(Math.abs(cd.planes.plane.y - (9 + HAND_Y)) < 1e-9); frames(400); frames(100); G.st.pos = { x: G.st.pos.x, z: G.st.pos.z };
// 나는 중 비가 오면 젖어 끝
T += 7000; walk(0, 0); cd.planeAct('soft'); frames(2); weather.mode = 'rain'; frames(2); assert.equal(cd.planes.plane, null); assert.ok(box.innerHTML.includes('비에 젖었어요')); weather.mode = 'clear'; frames(100);
// 날씨 모듈이 아직 없으면 기본 바람(285도: +x 쪽으로), 북쪽(-z)으로 던져도 +x 로 밀림
G.weather = undefined; T += 7000; walk(0, -1); cd.planeAct('soft'); frames(15); assert.ok(cd.planes.plane ? cd.planes.plane.x - cd.planes.plane.x0 > .5 : true); frames(400); frames(100); G.weather = weather;
// 차 타면 두고 옴(거리 안 잼)
T += 7000; walk(1, 0); cd.planeAct('soft'); G.traffic.riding = { id: 1 }; walk(0, 0); assert.equal(cd.planes.plane, null); assert.equal(mesh(), undefined); assert.ok(!box.classList.contains('on')); G.traffic.riding = null;
// 멀리 가면 두고 옴
T += 7000; walk(1, 0); cd.planeAct('soft'); G.st.pos = { x: G.st.pos.x + 260, z: G.st.pos.z }; walk(0, 0); assert.equal(cd.planes.plane, null); assert.equal(rafQ.length, 0);
// 서울에서는 안 됨
G.st.pos = { x: 0, z: 0 }; assert.equal(walk(1, 0), false);
const card = cd.planeCard(); assert.equal(card.title, '✈️ 종이비행기 (도시 1곳)'); const top = cd.planes.saved.cities['부산'].d; assert.ok(top >= best && card.desc.includes(`<span>부산</span> <small>${top} m</small>`));

// 3. 연결
const cdSrc = rd('public/journey/city-discovery.js'), qs = rd('public/quests/quests.js');
assert.ok(cdSrc.includes('safe.checkBubble(G.st.pos.x, G.st.pos.z); safe.checkPlane(G.st.pos.x, G.st.pos.z);'));
assert.ok(qs.includes('if (cd.planeCard) { const v = cd.planeCard(); addCard(v.got, v.title, v.desc, []); }'));
for (const s of [rd('public/journey/plane-core.js'), cdSrc, qs]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

// 4. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const w2 = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const vctx = vm.createContext({ window: w2, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => w2.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), vctx);
await w2.__i18n.enable();
const tr = s => w2.__i18n.tr(s);
assert.ok(/^✈️ Paper plane flown [\d.]+ m in .+ \+10 XP$/.test(tr(all[0])) && !/[가-힣]/.test(tr(all[0])), tr(all[0]));
for (const s of ['✈️ 날아가는 중', '✈️ 살짝', '💨 세게', '✈️ 종이비행기', `세게 던지면 멀리 가지만 잘 휘어요. ${GOAL_M} m 넘게 날려 보세요`, '땅에 내려앉았어요', '건물에 부딪혔어요', '물에 떨어졌어요', '멀리 날아가 버렸어요', '비에 젖었어요',
  '이 도시 가장 멀리 난 종이비행기', card.title, '지방 도시 공원 잔디, 학교 운동장, 모래사장에서 비가 안 올 때 던져요', `(${GOAL_M} m 넘게 날리면 도시 도장, 언덕에서 던지면 더 멀리)`]) assert.ok(!/[가-힣]/.test(tr(s)), s + ' -> ' + tr(s));

console.log(`[PASS] paper planes: on regional park grass, school yards and sand (not road, water, roofs, rain, snow or wind over ${TOO_WINDY} m/s), soft (${THROWS.soft.v} m/s) or hard (${THROWS.hard.v} m/s, ${THROWS.hard.up} deg up) throws glide (lift, drag, damped phugoid, stall nose drop; fold varies glide ratio, trim speed and turn) and drift with the weather wind (x${WIND_K}); soft ${s0med()} m, hard about twice but wobbles more; lands on the ground, hits buildings, falls in water, gets wet in rain; farthest per city kept, first over ${GOAL_M} m per city +${PLANE_XP} XP; one mesh, frames only while flying and ${REST_S} s after; dropped in a vehicle or 250 m away; J card; English`);
function s0med() { return med(many('soft', flat())); }
process.exit(0);
