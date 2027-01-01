// 투호(public/journey/tuho-core.js, city-discovery.js checkTuho,tuhoAct,tuhoCard, quests.js J 카드): 지방 도시 명소 마당에서 낮에 비,눈이 아니면
// 보는 쪽 POT_D m 에 항아리를 놓고 화살 ARROWS 개. 힘 막대(시각으로 정함)를 누른 순간 세기로 ANG 도로 던지면 중력과 바람에 대한 공기 저항으로 날아
// 입(1점),귀(2점)에 들어감. 도시마다 가장 높은 점수, 처음 GOAL 점 넘긴 도시 XP. 실제 three 로 메시 3개, 놀이 중과 끝난 뒤 잠깐만 메시와 프레임.
// Run: node tests/tuho.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const C = await import('../public/journey/tuho-core.js');
const { createTuho, fly, meterAt, speedOf, POT_D, POT_H, MOUTH_R, EAR_OFF, HAND_H, ANG, V_MIN, V_MAX, PERIOD_MS, ARROWS, GOAL, TH_XP, TH_R, LEAVE_M } = C;
const { handWind } = await import('../public/journey/pinwheel-core.js');
// 앞(+z) 3 m 항아리, 손은 0.3 m 앞 HAND_H
const pot0 = { x: 0, y: 0, z: POT_D, ex: -1, ez: 0 }, hand0 = [0, HAND_H, .3];
const window = (w, dir = [0, 1], kind = 'mouth') => { const V = []; for (let v = V_MIN; v <= V_MAX; v += .001) if (fly(hand0, dir, v, w, pot0).hit === kind) V.push(v); return V; };

// 1. 코어
{
  // 힘 막대: PERIOD_MS 마다 0 -> 1 -> 0, 세기 V_MIN..V_MAX
  assert.equal(meterAt(1000, 1000), 0); assert.ok(Math.abs(meterAt(1000 + PERIOD_MS / 2, 1000) - 1) < 1e-12); assert.equal(speedOf(0), V_MIN); assert.equal(speedOf(1), V_MAX);
  // 바람 없으면: 빠르기 창 안에서만 입, 진공 포물선보다 조금 더 세게(공기 저항), 짧으면 short, 길면 long > 0
  const calm = window([0, 0]); assert.ok(calm.length > 50 && calm.length < 400, String(calm.length));
  const a = ANG * Math.PI / 180, dx = POT_D - .3, dy = HAND_H - POT_H, vac = Math.sqrt(9.81 * dx * dx / (2 * Math.cos(a) ** 2 * (dx * Math.tan(a) + dy)));
  const mid = (calm[0] + calm.at(-1)) / 2; assert.ok(mid > vac && mid < vac * 1.06, `${mid} vs vacuum ${vac}`);
  const hit = fly(hand0, [0, 1], mid, [0, 0], pot0); assert.ok(hit.hit === 'mouth' && hit.pts === 1 && Math.abs(hit.at[1] - POT_H) < 1e-9 && Math.hypot(hit.at[0], hit.at[2] - POT_D) < MOUTH_R);
  const lo = fly(hand0, [0, 1], V_MIN, [0, 0], pot0), hi = fly(hand0, [0, 1], V_MAX, [0, 0], pot0);
  assert.ok(lo.hit === null && lo.long < 0 && hi.hit === null && hi.long > 0, `${lo.long} ${hi.long}`);
  assert.ok(hit.path.length > 20 && hit.path.every(p => p.length === 3));
  // 맞바람은 더 세게, 뒷바람은 덜 세게. 옆바람(오른쪽 = -x)은 똑바로는 안 들어가고 바람 반대(왼쪽 = +x)로 겨누면 들어감
  const head = window([0, -3]), tail = window([0, 3]);
  assert.ok(head[0] > calm[0] && tail[0] < calm[0], `${head[0]} ${calm[0]} ${tail[0]}`);
  assert.equal(window([-3, 0]).length, 0, 'crosswind straight misses');
  const drift = fly(hand0, [0, 1], mid, [-3, 0], pot0); assert.ok(drift.side > .04, 'drifts right ' + drift.side);
  let up = 0; for (let deg = .2; deg <= 4 && !up; deg += .1) { const t = deg * Math.PI / 180; up = window([-3, 0], [Math.sin(t), Math.cos(t)]).length; } assert.ok(up > 0, 'aiming upwind hits');
  // 귀: 입 옆 EAR_OFF 쪽으로 겨누면 2점
  let ear = null; for (let deg = 1; deg <= 4 && !ear; deg += .05) { const t = deg * Math.PI / 180; for (let v = V_MIN; v <= V_MAX && !ear; v += .002) { const r = fly(hand0, [Math.sin(t), Math.cos(t)], v, [0, 0], pot0); if (r.hit === 'ear') ear = r; } }
  assert.ok(ear && ear.pts === 2 && Math.abs(Math.abs(ear.at[0]) - EAR_OFF) < .04, JSON.stringify(ear?.at));
  // 놀이: 한 번에 하나, 화살 ARROWS 개, 다 던지면 끝, GOAL 점 넘긴 첫 놀이만 도장
  const Y = createTuho({}); assert.equal(Y.start(null, pot0, [0, 1], 0), null);
  const g = Y.start('강릉', pot0, [0, 1], 0); assert.ok(g && g.left === ARROWS && g.pot.ex === -1 && g.pot.ez === 0); assert.equal(Y.start('강릉', pot0, [0, 1], 1), null);
  const tHit = (() => { for (let t = 0; t < PERIOD_MS; t++) if (fly(hand0, [0, 1], speedOf(meterAt(t, 0)), [0, 0], pot0).hit === 'mouth') return t; })();
  let r; for (let i = 0; i < ARROWS; i++) r = Y.throw(hand0, [0, 1], [0, 0], i < GOAL ? tHit + i * PERIOD_MS : 1);
  assert.equal(Y.game, null); assert.deepEqual(r.end, { pts: GOAL, rec: true, goal: { first: true, n: 1 }, city: '강릉' }); assert.equal(Y.throw(hand0, [0, 1], [0, 0], 5), null);
  Y.start('강릉', pot0, [0, 1], 0); for (let i = 0; i < ARROWS; i++) r = Y.throw(hand0, [0, 1], [0, 0], i < GOAL + 1 ? tHit + i * PERIOD_MS : 1);
  assert.deepEqual(r.end.goal, { first: false, n: 1 }); assert.ok(r.end.rec && Y.saved.cities['강릉'].s === GOAL + 1);
  Y.start('강릉', pot0, [0, 1], 0); assert.equal(Y.clear(), true); assert.equal(Y.clear(), false); assert.equal(Y.saved.cities['강릉'].s, GOAL + 1); assert.equal(Y.saved.games, 3);
  const bad = { tuho: { cities: { a: { s: -1 }, b: { s: 3, t: 'x' }, c: null, d: { s: 1.5 } }, games: -2 } }; createTuho(bad);
  assert.deepEqual(bad.tuho.cities, { b: { s: 3, t: 0 } }); assert.equal(bad.tuho.games, 0);
}

// 2. 게임: 강릉 경포대(명소) 마당, 포장(coverAt 0), 땅 높이 10 m, 실제 three
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { CITY_DATA } = await import('../public/journey/city-data.js');
const spot = CITY_DATA.cities.flatMap(c => c.spots.map(s => ({ c, s }))).find(o => o.s[0] === '강릉 경포대'); assert.ok(spot && spot.s[1] === 'l');
const [sx, sz] = toXZ(spot.s[2], spot.s[3]);
let T = Date.parse('2026-12-14T11:00:00+09:00'); Date.now = () => T;
const els = [];
const el = () => { const o = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle() {}, contains(c) { return this.s.has(c); } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {}, addEventListener(t, f) { o.on[t] = f; }, removeEventListener() {}, on: {}, dataset: {} }; els.push(o); return o; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, activeElement: null };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} }); globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
const rafQ = []; globalThis.requestAnimationFrame = f => (rafQ.push(f), rafQ.length); globalThis.cancelAnimationFrame = () => { rafQ.length = 0; };
const scene = new THREE.Scene();
let W10 = [0, 0];
const weather = { mode: 'clear', liveData: { windSpeedMs: 0, tempC: 8 }, getWindVector: (x, y, z, o) => { o.x = W10[0]; o.y = 0; o.z = W10[1]; return o; } };
const NORTH = Math.PI;
const G = { THREE, scene, st: { pos: { x: sx, y: 10, z: sz }, mode: 'walk', yaw: 0, camYaw: NORTH }, env: { tod: 'noon' }, weather, heightAt: () => 10, coverAt: () => 0,
  streamer: { collider: { kindAt: () => 0, roofAt: () => -Infinity } }, traffic: { riding: null } };
const all = [], paid = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: () => {} });
const box = els.find(o => o.id === 'journey-tuho'); assert.ok(box);
const look = () => { T += 1000; return cd.checkTuho(G.st.pos.x, G.st.pos.z, T); };
const mesh = () => scene.getObjectByName('journey-tuho');
const frames = n => { for (let i = 0; i < n && rafQ.length; i++) { T += 50; rafQ.shift()(T); } };
const click = a => box.on.click({ target: { dataset: { tuho: a } } });
// 지금 자리,보는 쪽에서 want 가 나오는 다음 순간으로 시계를 돌림(게임과 같은 계산)
const dirNow = () => [-Math.sin(G.st.camYaw), -Math.cos(G.st.camYaw)];
const waitFor = want => {
  const g = cd.tuho.game, p = G.st.pos, d = dirNow(), k = handWind(1, 0), hand = [p.x + d[0] * .3, 10 + HAND_H, p.z + d[1] * .3];
  for (let t = 0; t < PERIOD_MS; t++) { const r = fly(hand, d, speedOf(meterAt(T + t, g.t0)), [W10[0] * k, W10[1] * k], g.pot); if (want(r)) { T += t; return true; } }
  return false;
};
// 비, 눈, 밤, 차 안, 멀면 안 됨
weather.mode = 'rain'; assert.equal(look(), null); weather.mode = 'snow'; assert.equal(look(), null); weather.mode = 'clear';
const T0 = T; T = Date.parse('2026-12-14T20:00:00+09:00'); assert.equal(look(), null); T = T0;
G.traffic.riding = { id: 1 }; assert.equal(look(), null); G.traffic.riding = null;
G.st.pos = { ...G.st.pos, x: sx + TH_R + 10 }; assert.equal(look(), null); assert.ok(!box.classList.contains('on')); G.st.pos = { ...G.st.pos, x: sx };
assert.equal(look()?.name, '강릉 경포대'); assert.ok(box.classList.contains('on') && box.innerHTML.includes('🏺 투호') && box.innerHTML.includes('data-tuho="start"'));
// 앞에 차도면 못 놓음
G.streamer.collider.kindAt = (x, z) => (z > sz + 1 ? 1 : 0); click('start'); assert.equal(cd.tuho.game, null); assert.ok(box.innerHTML.includes('🏺 앞에 평평한 땅이 없어요')); G.streamer.collider.kindAt = () => 0;
// 놓기: 북쪽(+z) POT_D m, 땅 높이, 메시 3개(항아리 입 반지름 MOUTH_R, 높이 POT_H, 귀 2, 화살 0), 프레임
T += 5000; look(); click('start');
const g = cd.tuho.game; assert.ok(g && Math.abs(g.pot.x - sx) < 1e-6 && Math.abs(g.pot.z - (sz + POT_D)) < 1e-6 && g.pot.y === 10, JSON.stringify(g?.pot));
const m = mesh(); assert.ok(m?.isGroup && m.children.length === 3 && m.position.y === 10);
const pp = m.children[0].geometry.attributes.position; let top = 0, rTop = 0; for (let i = 0; i < pp.count; i++) if (pp.getY(i) >= top) { top = pp.getY(i); rTop = Math.hypot(pp.getX(i), pp.getZ(i)); }
assert.ok(Math.abs(top - POT_H) < 1e-6 && Math.abs(rTop - MOUTH_R) < 1e-6, `${top} ${rTop}`);
assert.ok(m.children[1].isInstancedMesh && m.children[1].count === 2 && m.children[2].count === 0); assert.equal(rafQ.length, 1);
assert.ok(box.innerHTML.includes(`남은 화살 ${ARROWS}개`) && box.innerHTML.includes('data-tuho="throw"') && box.innerHTML.includes('맞바람 0.0 m/s'));
// 걸으면서, 딴 데 보며, 너무 가까이선 안 던져짐(화살 안 줄어듦)
for (let i = 0; i < 10; i++) { G.st.pos = { ...G.st.pos, x: G.st.pos.x + .1 }; frames(1); } assert.equal(cd.tuhoAct('throw').why, '멈춰 서서 던지세요'); assert.ok(box.innerHTML.includes('멈춰 서서 던지세요'));
G.st.pos = { ...G.st.pos, x: sx }; frames(1); frames(60);
G.st.camYaw = 0; assert.equal(cd.tuhoAct('throw').why, '항아리 쪽을 보세요'); G.st.camYaw = NORTH;
G.st.pos = { ...G.st.pos, z: sz + 2 }; frames(1); frames(60); assert.equal(cd.tuhoAct('throw').why, '조금 물러서세요'); G.st.pos = { ...G.st.pos, z: sz }; frames(1); frames(60);
assert.equal(cd.tuho.game.left, ARROWS);
// 짧게: 몇 cm 짧았는지
assert.ok(waitFor(r => r.hit === null && r.long < -.1 && !r.short)); click('throw');
assert.equal(cd.tuho.game.left, ARROWS - 1); assert.ok(/짧았어요 \d+ cm, (오른쪽|왼쪽) \d+ cm/.test(box.innerHTML), box.innerHTML);
// 입: +1, 화살이 날아가 입에 꽂힘(촉이 입 높이, 메시는 항아리 자리 기준)
assert.ok(waitFor(r => r.hit === 'mouth')); click('throw'); assert.ok(box.innerHTML.includes('🏺 들어갔어요! +1') && box.innerHTML.includes('🏹 1점'));
frames(80); const am = m.children[2], q = new THREE.Matrix4(), pos = new THREE.Vector3(), dirv = new THREE.Vector3();
assert.equal(am.count, 2); am.getMatrixAt(1, q); pos.setFromMatrixPosition(q); dirv.set(0, 0, 1).applyMatrix4(q.clone().setPosition(0, 0, 0)).normalize();
const tip = pos.clone().addScaledVector(dirv, .3); assert.ok(Math.abs(tip.y - POT_H) < 1e-6 && Math.hypot(tip.x, tip.z) < MOUTH_R && dirv.y < -.5, `${tip.toArray()} ${dirv.toArray()}`);
// 귀: 조금 옆을 겨눠 +2
let eared = false; for (let deg = 1; deg <= 4 && !eared; deg += .05) { G.st.camYaw = NORTH - deg * Math.PI / 180; eared = waitFor(r => r.hit === 'ear'); }
assert.ok(eared); click('throw'); assert.ok(box.innerHTML.includes('🎯 귀에 들어갔어요! +2') && box.innerHTML.includes('🏹 3점')); G.st.camYaw = NORTH;
// 센 옆바람(-x 로 부는 10 m/s, 포장 땅 손 높이 약 3.4 m/s): 칸에 바람, 똑바로는 안 들어감
W10 = [-10, 0]; T += 1000; look(); assert.ok(/바람 → [\d.]+ m\/s, (맞바람|뒷바람) 0\.0 m\/s/.test(box.innerHTML), box.innerHTML);
assert.equal(waitFor(r => r.hit === 'mouth'), false, 'crosswind straight misses'); W10 = [0, 0]; T += 1000; look();
// 나머지: 입 1개 더(4점, GOAL) 나머지는 빗나감. 끝나면 도장 XP 한 번, 결과, 기록, 저장
assert.ok(waitFor(r => r.hit === 'mouth')); click('throw');
while (cd.tuho.game) { assert.ok(waitFor(r => !r.hit)); click('throw'); }
assert.deepEqual(all, [`🏺 강릉 투호 ${GOAL}점 +${TH_XP} XP`]); assert.deepEqual(paid, [[TH_XP, 0]]);
assert.ok(box.innerHTML.includes(`🏺 ${GOAL}점`) && box.innerHTML.includes('이 도시 가장 높은 점수') && box.innerHTML.includes('data-tuho="start"'));
assert.ok(JSON.parse([...mem.values()].find(v => v.includes('"tuho"'))).tuho.cities['강원 강릉시'].s === GOAL, 'saved');
assert.ok(mesh() && m.children[2].count === ARROWS); frames(8 * 20 + 40); assert.equal(mesh(), undefined, 'mesh disposed'); assert.equal(rafQ.length, 0, 'no frames after');
// 다시 놓고: 비 오면, 멀리 가면, 차 타면 그만(기록,XP 그대로)
T += 9000; look(); click('start'); weather.mode = 'rain'; look(); assert.equal(cd.tuho.game, null); assert.equal(mesh(), undefined); assert.ok(box.innerHTML.includes('🌧️ 비가 와서 투호를 접었어요')); weather.mode = 'clear';
T += 5000; look(); click('start'); G.st.pos = { ...G.st.pos, z: sz - LEAVE_M - 1 }; look(); assert.equal(cd.tuho.game, null); assert.ok(box.innerHTML.includes('🏺 항아리를 두고 떠났어요')); G.st.pos = { ...G.st.pos, z: sz };
T += 5000; look(); click('start'); G.traffic.riding = { id: 1 }; look(); assert.equal(cd.tuho.game, null); assert.ok(!box.classList.contains('on')); G.traffic.riding = null;
T += 5000; look(); click('start'); click('quit'); assert.equal(cd.tuho.game, null); assert.equal(rafQ.length, 0);
assert.equal(all.length, 1); assert.equal(cd.tuho.saved.cities['강원 강릉시'].s, GOAL);
// 서울에서는 안 됨, 카드
G.st.pos = { x: 0, y: 0, z: 0 }; assert.equal(look(), null);
const card = cd.tuhoCard(); assert.equal(card.title, '🏺 투호 (도시 1곳)'); assert.ok(card.desc.includes(`<span>강릉</span> <small>${GOAL}점</small>`));

// 3. 연결
const cdSrc = rd('public/journey/city-discovery.js'), qs = rd('public/quests/quests.js');
assert.ok(/const iv = setInterval\(\(\) => \{[^\n]*safe\.checkTuho\(G\.st\.pos\.x, G\.st\.pos\.z\);/.test(cdSrc), 'polled');
assert.ok(/const pollChecks = \{[^\n]*\bcheckTuho\b/.test(cdSrc), 'in pollChecks');
assert.ok(qs.includes('if (cd.tuhoCard) { const v = cd.tuhoCard(); addCard(v.got, v.title, v.desc, []); }'));
const ns = rd('src/three-ns.js'); for (const n of ['CylinderGeometry', 'InstancedMesh', 'Group', 'Object3D', 'Matrix4', 'BoxGeometry', 'DoubleSide']) assert.ok(new RegExp(`\\b${n}\\b`).test(ns), n + ' in three-ns');
for (const s of [rd('public/journey/tuho-core.js'), cdSrc, qs, rd('tests/tuho.mjs')]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

// 4. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const w2 = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const vctx = vm.createContext({ window: w2, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 }, console });
vm.runInContext(rd('public/i18n/i18n.js'), vctx);
await w2.__i18n.enable();
const tr = s => w2.__i18n.tr(s);
assert.ok(/^🏺 Pitch-pot: 4 points in .+ \+10 XP$/.test(tr(all[0])) && !/[가-힣]/.test(tr(all[0])), tr(all[0]));
for (const s of ['🏺 투호', '🏺 항아리 놓기', '🏹 던지기', '그만하기', `항아리에 화살 ${ARROWS}개를 던져요. 힘 막대가 알맞을 때 던지고, 바람이 불면 바람 부는 쪽 반대로 조금 겨눠요. ${GOAL}점 넘기기`,
  '🏹 3점', `남은 화살 ${ARROWS}개`, '바람 → 1.2 m/s, 맞바람 0.4 m/s', '바람 ← 1.2 m/s, 뒷바람 0.4 m/s', '멈춰 서서 던지세요', '조금 물러서세요', '항아리에 다가가세요', '항아리 쪽을 보세요',
  '🎯 귀에 들어갔어요! +2', '🏺 들어갔어요! +1', '짧았어요', '짧았어요 12 cm, 왼쪽 3 cm', '길었어요 12 cm, 오른쪽 3 cm', '🏺 4점', '이 도시 가장 높은 점수',
  '🌧️ 비가 와서 투호를 접었어요', '🏺 항아리를 두고 떠났어요', '🏺 앞에 평평한 땅이 없어요', '차도,물,지붕 밑이 아닌 마당 쪽을 보세요', card.title,
  '낮에 지방 도시 명소 마당에서 항아리를 놓고 던져요', `(화살 ${ARROWS}개로 ${GOAL}점 넘기면 도시 도장, 귀는 2점)`]) {
  const t = tr(s); assert.ok(t && t !== s && !/[가-힣]/.test(t), s + ' -> ' + t);
}

console.log(`[PASS] tuho: at regional landmarks by day (not rain, snow, night, a vehicle or Seoul) a pot ${POT_D} m ahead on flat open ground; ${ARROWS} arrows at ${ANG} deg with the power of a timed meter, aimed by the camera, flying under gravity and air drag against the hand-height wind (head wind needs more, a crosswind drifts it, aiming upwind hits); mouth 1, ears 2; must stand 1.5 to 6 m away facing the pot; ${GOAL} points give a city stamp +${TH_XP} XP once, best score per city; three meshes and frames only while playing; J card; English`);
process.exit(0);
