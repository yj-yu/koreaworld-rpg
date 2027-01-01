// 비눗방울(public/journey/bubble-core.js, city-discovery.js checkBubble,bubbleAct,bubbleCard, quests.js J 카드): 지방 도시 공원 잔디,학교 운동장에서
// 비,눈이 안 오고 바람이 세지 않을 때 '불기'로 방울을 날림. 방울은 날씨 바람을 따라가다 수명,땅,건물,비에 터지고, 도시마다 가장 멀리 간 거리와 처음 20 m 넘긴 XP.
// 실제 three 로 InstancedMesh 1개, 방울이 있는 동안만 메시와 프레임
// Run: node tests/bubble-blowing.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { createBubbles, lifeOf, PUFF, MAX_LIVE, COOL_MS, MOUTH_Y, R_MIN, R_MAX, LIFE_S, WIND_K, GOAL_M, BUBBLE_XP, TOO_WINDY, BUBBLE_COVER, POP_S } = await import('../public/journey/bubble-core.js');
const east = v => ({ wind: () => [v, 0, 0], ground: () => 0, blocked: () => false, wet: false });
const run = (B, env, s = 60) => { const ev = []; for (let t = 0; t < s && B.live.length; t += .1) ev.push(...B.step(.1, env)); return ev; };

// 1. 규칙
{
  assert.deepEqual([...BUBBLE_COVER].sort(), [2, 4], 'park grass, school yard');
  assert.ok(lifeOf(R_MIN, .5) > lifeOf(R_MAX, .5), 'small bubbles last longer'); assert.ok(Math.abs(lifeOf(R_MIN, .5) - LIFE_S[1]) < 1e-9);
  const sv = {}, B = createBubbles(sv);
  assert.equal(B.blow(null, 0, 0, 0, [1, 0], 0), null, 'needs a city');
  const e = B.blow('부산', 0, 0, 2, [1, 0], 1000); assert.equal(e.n, PUFF); assert.equal(B.live.length, PUFF); assert.equal(sv.bubble.puffs, 1);
  assert.ok(B.live.every(b => b.y === 2 + MOUTH_Y && b.r >= R_MIN && b.r <= R_MAX && b.vx > 0), 'out of the mouth, facing +x');
  assert.equal(B.blow('부산', 0, 0, 2, [1, 0], 1000 + COOL_MS - 1), null, 'cool down');
  // 같은 자리,시각이면 같은 방울
  const B2 = createBubbles({}); B2.blow('부산', 0, 0, 2, [1, 0], 1000); assert.deepEqual(B2.live.map(b => b.r), B.live.map(b => b.r));
  // 바람(동풍 아님, 서풍 6 m/s: +x)으로 날아가 수명에 터짐, 다 터지면 done(가장 먼 거리, 기록)
  const ev = run(B, east(6)), pops = ev.filter(x => x.type === 'pop'), done = ev.find(x => x.type === 'done');
  assert.equal(pops.length, PUFF); assert.ok(pops.every(p => p.why === 'life' && p.b.x > 5), 'carried downwind');
  // 땅 가까운 바람(WIND_K)과 수명으로 거리 범위
  for (const p of pops) assert.ok(p.d < 6 * WIND_K * p.b.life + 4 && p.d > 6 * WIND_K * p.b.life * .6, p.d + ' ' + p.b.life);
  assert.equal(done.best, Math.max(...pops.map(p => p.d))); assert.ok(done.rec); assert.equal(sv.bubble.cities['부산'].d, done.best);
  const g = pops.filter(p => p.goal); assert.ok(done.best >= GOAL_M); assert.equal(g.length, 1, 'first goal once'); assert.ok(g[0].goal.first && g[0].goal.n === 1);
  assert.ok(sv.bubble.cities['부산'].t > 0);
  // 바람 없으면 가라앉아 땅에 터짐(가까움, 비탈 위 땅이 입 바로 아래), 기록 아님
  B.blow('부산', 0, 0, 0, [1, 0], 5000); const e2 = run(B, { ...east(0), ground: () => 1.2 }); const p2 = e2.filter(x => x.type === 'pop'); assert.ok(p2.every(p => p.d < 3) && p2.filter(p => p.why === 'ground').length >= PUFF - 2, 'sink to the ground close by');
  assert.equal(e2.at(-1).rec, false); assert.ok(!e2.some(x => x.goal));
  // 건물: 3 m 앞 벽에 터짐
  B.blow('부산', 0, 0, 0, [1, 0], 9000); const e3 = run(B, { ...east(6), blocked: x => x > 3 }); assert.ok(e3.filter(x => x.type === 'pop').every(p => p.why === 'wall' && p.b.x > 3 && p.b.x < 4.5));
  // 비: 다 터짐
  B.blow('부산', 0, 0, 0, [1, 0], 13000); const e4 = B.step(.1, { ...east(6), wet: true }); assert.equal(e4.filter(x => x.why === 'wet').length, PUFF); assert.equal(e4.at(-1).type, 'done');
  // 개수 한도, 두고 감, 저장 고치기
  for (let i = 0; i < 6; i++) B.blow('부산', 0, 0, 0, [1, 0], 20000 + i * COOL_MS);
  assert.equal(B.live.length, MAX_LIVE); assert.equal(B.clear(), MAX_LIVE); assert.equal(B.live.length, 0); assert.equal(B.step(.1, east(6)).length, 0, 'no done after clear');
  const bad = { bubble: { cities: { a: { d: -1 }, b: { d: 3 }, c: null }, puffs: -3 } }; createBubbles(bad);
  assert.deepEqual(bad.bubble.cities, { b: { d: 3, t: 0 } }); assert.equal(bad.bubble.puffs, 0);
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
const box = els.find(o => o.id === 'journey-bubble'); assert.ok(box);
const walk = (dx, dz) => { G.st.pos = { x: G.st.pos.x + dx, z: G.st.pos.z + dz }; T += 1000; return cd.checkBubble(G.st.pos.x, G.st.pos.z, T); };
const mesh = () => scene.getObjectByName('journey-bubble');
const frames = (n, ms = 100) => { for (let i = 0; i < n && rafQ.length; i++) { T += ms; rafQ.shift()(T); } };
// 콘크리트(0),숲(1),물(3) 땅, 차도, 비,눈, 센 바람, 지붕 밑이면 안 뜸
for (const c of [0, 1, 3]) { cover = c; assert.equal(walk(1, 0), false, 'cover ' + c); assert.ok(!box.classList.contains('on')); }
cover = 2; road = () => true; assert.equal(walk(1, 0), false); road = () => false;
weather.mode = 'rain'; assert.equal(walk(1, 0), false); weather.mode = 'snow'; assert.equal(walk(1, 0), false); weather.mode = 'clear';
weather.liveData.windSpeedMs = TOO_WINDY + 1; assert.equal(walk(1, 0), false); weather.liveData.windSpeedMs = 4;
roof = () => 9; assert.equal(walk(1, 0), false); roof = () => -Infinity;
cover = 4; assert.equal(walk(1, 0), true); cover = 2; assert.equal(walk(1, 0), true);
assert.ok(box.classList.contains('on') && box.innerHTML.includes('data-bubble="blow"') && box.innerHTML.includes('🫧 비눗방울'));
// 불기(동쪽으로 걷는 중): 방울 7개, 메시 1개, 프레임
const x0 = G.st.pos.x;
box.on.click({ target: { dataset: { bubble: 'blow' } } });
assert.equal(cd.bubbles.live.length, PUFF); const m = mesh(); assert.ok(m?.isInstancedMesh); assert.equal(m.count, PUFF); assert.equal(rafQ.length, 1);
assert.ok(m.material.transparent && m.material.depthWrite === false);
assert.ok(cd.bubbles.live.every(b => Math.abs(b.y - (2 + MOUTH_Y)) < 1e-9 && b.x > x0));
assert.equal(cd.bubbleAct('blow', T + 10), null, 'cool down');
const pos = i => { const M = new THREE.Matrix4(); m.getMatrixAt(i, M); return new THREE.Vector3().setFromMatrixPosition(M); };
const p0 = pos(0); frames(10); const p1 = pos(0); assert.ok(p1.x - p0.x > 1, 'carried by the weather wind (+x)');
walk(0, 0); assert.ok(box.innerHTML.includes(`🫧 비눗방울 ${PUFF}개 날아가는 중`) && box.innerHTML.includes('🫧 더 불기'));
// 끝까지: 다 터지면 메시,프레임 없음, 메시지, 처음 20 m 넘기면 XP
frames(400);
assert.equal(cd.bubbles.live.length, 0); assert.equal(rafQ.length, 0, 'no frames after'); assert.equal(mesh(), undefined, 'mesh disposed');
const best = cd.bubbles.saved.cities['부산'].d; assert.ok(best >= GOAL_M, String(best));
assert.equal(all.length, 1); assert.ok(/^🫧 부산 비눗방울 [\d.]+ m 날리기 \+10 XP$/.test(all[0]), all[0]); assert.deepEqual(paid, [[BUBBLE_XP, 0]]);
assert.ok(box.innerHTML.includes('🫧 방울이 다 터졌어요') && box.innerHTML.includes(`가장 멀리 간 방울 ${best} m`) && box.innerHTML.includes('이 도시 가장 먼 비눗방울') && box.innerHTML.includes('🫧 다시 불기'));
assert.ok(JSON.parse([...mem.values()].find(v => v.includes('"bubble"'))).bubble.cities['부산'].d === best, 'saved');
// 터지는 순간이 잠깐 보임: 건물 벽 2 m 앞
T += 6000; walk(0, 0); roof = x => (x > G.st.pos.x + 2 ? 20 : -Infinity);
cd.bubbleAct('blow'); frames(15, 50);
assert.ok(cd.bubbles.live.length < PUFF, 'popped on the wall'); assert.ok(cd.bubbles.live.every(b => b.x <= G.st.pos.x + 2.2));
frames(400); assert.equal(rafQ.length, 0); assert.equal(mesh(), undefined); assert.equal(all.length, 1, 'goal toast once');
assert.ok(!box.innerHTML.includes('이 도시 가장 먼'), 'not a record'); roof = () => -Infinity;
// 날리는 중 비가 오면 다 터짐
T += 6000; walk(0, 0); cd.bubbleAct('blow'); frames(2); weather.mode = 'rain'; frames(3); assert.equal(cd.bubbles.live.length, 0); frames(10); assert.equal(rafQ.length, 0); weather.mode = 'clear';
// 날씨 모듈이 아직 없으면 기본 바람(285도: 서풍 쪽에서 불어 +x 로)
G.weather = undefined; T += 6000; walk(0, 0); cd.bubbleAct('blow'); const q0 = pos2(); frames(10); assert.ok(pos2() - q0 > .5, 'default wind'); G.weather = weather;
function pos2() { const M = new THREE.Matrix4(); mesh().getMatrixAt(0, M); return new THREE.Vector3().setFromMatrixPosition(M).x; }
// 차 타면 두고 옴(거리 안 잼)
G.traffic.riding = { id: 1 }; walk(0, 0); assert.equal(cd.bubbles.live.length, 0); assert.equal(mesh(), undefined); assert.ok(!box.classList.contains('on')); G.traffic.riding = null;
// 멀리 가면 두고 옴
T += 6000; walk(0, 0); cd.bubbleAct('blow'); G.st.pos = { x: G.st.pos.x + 260, z: G.st.pos.z }; walk(0, 0); assert.equal(cd.bubbles.live.length, 0); assert.equal(rafQ.length, 0);
// 서울에서는 안 됨
G.st.pos = { x: 0, z: 0 }; assert.equal(walk(1, 0), false);
const card = cd.bubbleCard(); assert.equal(card.title, '🫧 비눗방울 (도시 1곳)'); assert.ok(card.desc.includes(`<span>부산</span> <small>${best} m</small>`));

// 3. 연결
const cdSrc = rd('public/journey/city-discovery.js'), qs = rd('public/quests/quests.js');
assert.ok(cdSrc.includes('safe.checkPuddle(G.st.pos.x, G.st.pos.z); safe.checkBubble(G.st.pos.x, G.st.pos.z);'));
assert.ok(qs.includes('if (cd.bubbleCard) { const v = cd.bubbleCard(); addCard(v.got, v.title, v.desc, []); }'));
for (const s of [rd('public/journey/bubble-core.js'), cdSrc, qs]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

// 4. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const w2 = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const vctx = vm.createContext({ window: w2, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => w2.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), vctx);
await w2.__i18n.enable();
const tr = s => w2.__i18n.tr(s);
assert.ok(/^🫧 Bubble flown [\d.]+ m in .+ \+10 XP$/.test(tr(all[0])) && !/[가-힣]/.test(tr(all[0])), tr(all[0]));
for (const s of [`🫧 비눗방울 ${PUFF}개 날아가는 중`, '지금 가장 멀리 3.2 m', '🫧 더 불기', '🫧 방울이 다 터졌어요', '가장 멀리 간 방울 21.5 m', '이 도시 가장 먼 비눗방울', '🫧 다시 불기', '🫧 비눗방울', `바람을 따라 날아가요. ${GOAL_M} m 넘게 날려 보세요`, '🫧 불기', card.title,
  '지방 도시 공원 잔디나 학교 운동장에서 비가 안 올 때 불어요', `(${GOAL_M} m 넘게 날리면 도시 도장)`]) assert.ok(!/[가-힣]/.test(tr(s)), s + ' -> ' + tr(s));

console.log(`[PASS] bubble blowing: on regional park grass and school yards (not road, water, roofs, rain, snow or wind over ${TOO_WINDY} m/s), a button blows ${PUFF} bubbles that ride the weather wind (x${WIND_K} near the ground, default wind before the weather module loads), sink and wobble, and pop at their life end, on the ground, on buildings or in rain (a short pop flash); farthest bubble per city kept, first over ${GOAL_M} m per city +${BUBBLE_XP} XP; one InstancedMesh, mesh and frames only while bubbles fly; dropped in a vehicle or 250 m away; J card; English`);
process.exit(0);
