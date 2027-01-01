// 바람개비(public/journey/pinwheel-core.js, city-discovery.js checkPinwheel,pinwheelAct,pinwheelCard, quests.js J 카드): 지방 도시 연날리기 자리에서 낮에
// 비,눈이 아니면 바람개비를 들고, 실제 날씨 바람(손 높이로 줄임: 땅 거칠기)과 내 걸음에서 앞으로 받는 바람만큼 돎. 바람을 안고 걸으면 빨라지고 뒤에서 불면
// 느리게 거꾸로. GOAL_RPM 을 HOLD_S 초 넘기면 도시마다 처음 XP, 도시마다 가장 빠른 rpm. 실제 three 로 메시 2개, 든 동안만 메시와 프레임.
// Run: node tests/pinwheel.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { createPinwheels, handWind, axial, PW_R, DAY_H, R, TSR, A_START, A_STOP, BACK_K, MAX_RPM, GOAL_RPM, HOLD_S, PW_XP } = await import('../public/journey/pinwheel-core.js');
// a(m/s) 를 secs 초 받은 뒤 rpm 과 사건
const run = (a, secs, P = createPinwheels({}), city = '부산') => { if (!P.held) P.hold(city, 1); let ev = []; for (let t = 0; t < secs; t += .05) ev = ev.concat(P.step(.05, a, 1000 + t * 1000)); return { P, rpm: P.rpm, ev }; };

// 1. 코어
{
  // 손 높이 바람: 매끈한 모래,물 > 풀밭 > 시가지 > 숲, 모두 10 m 바람보다 약함
  const b = handWind(4, 8), g = handWind(4, 2), t = handWind(4, 0), f = handWind(4, 1);
  assert.ok(4 > b && b > g && g > t && t > f && f > 0, [b, g, t, f].join(' '));
  assert.ok(Math.abs(b / 4 - .8) < .01, String(b));
  // 앞에서 오는 성분: 앞을 보고(yaw 0 = +z) -z 로 부는 바람 = +, 맞바람으로 걸으면 더해짐, 돌아서면 -
  assert.equal(axial([0, -3], [0, 0], 0), 3); assert.equal(axial([0, -3], [0, 1.4], 0), 4.4); assert.ok(Math.abs(axial([0, -3], [0, 0], Math.PI) + 3) < 1e-9);
  assert.ok(Math.abs(axial([3, 0], [0, 0], 0)) < 1e-9, 'side wind does not turn it');
  // 정상 rpm = TSR x a / R: 바닷가 바람 3.6 m/s 에 서 있으면 목표 밑, 맞바람으로 걸으면 넘김
  const u = handWind(3.6, 8), stand = run(u, 10), walk = run(u + 1.4, 10);
  const want = a => TSR * a / R * 60 / (2 * Math.PI);
  assert.ok(Math.abs(stand.rpm - want(u)) < 3 && stand.rpm < GOAL_RPM && stand.ev.length === 0, String(stand.rpm));
  assert.ok(walk.rpm > GOAL_RPM && walk.ev.length === 1 && walk.ev[0].first && walk.ev[0].n === 1, JSON.stringify(walk.ev));
  assert.ok(walk.P.saved.cities['부산'].r >= GOAL_RPM && walk.P.saved.cities['부산'].t > 0);
  // 목표는 HOLD_S 초 이어야: 잠깐 넘으면 안 됨
  const brief = createPinwheels({}); brief.hold('부산', 1); let ev = [];
  for (let t = 0; t < 4; t += .05) ev = ev.concat(brief.step(.05, t < 2 ? 8 : 0, 1000 + t * 1000));
  assert.equal(ev.length, 0, 'a short gust is not enough');
  // 뒤에서 불면 BACK_K 만큼 거꾸로, 약한 바람은 멈춘 것을 못 돌리지만 돌던 것은 A_STOP 까지 돎, 아주 센 바람은 MAX_RPM 까지
  const back = run(-u, 10); assert.ok(back.P.held.w < 0 && Math.abs(back.rpm - want(u * BACK_K)) < 3, String(back.rpm));
  const mid = (A_START + A_STOP) / 2;
  assert.equal(run(mid, 5).rpm, 0, 'does not start below A_START');
  const r2 = run(3, 5); run(mid, 5, r2.P); assert.ok(r2.P.rpm > 0, 'keeps turning above A_STOP');
  run(0, 10, r2.P); assert.equal(r2.P.rpm, 0); assert.equal(r2.P.held.spin, false);
  assert.ok(Math.abs(run(80, 10).rpm - MAX_RPM) < 1);
  // 두 번째 들기는 도장 다시 안 줌, 내려놓으면 가장 빠른 값과 기록 여부
  assert.ok(walk.P.stop().best >= GOAL_RPM); assert.equal(walk.P.stop(), null);
  const again = run(u + 1.4, 10, walk.P); assert.ok(again.ev.length === 1 && !again.ev[0].first);
  const s2 = walk.P.stop(); assert.equal(s2.rec, false); assert.equal(walk.P.saved.holds, 2);
  const faster = run(u + 5, 10, walk.P); assert.ok(walk.P.stop().rec && walk.P.saved.cities['부산'].r > GOAL_RPM + 200, String(faster.rpm));
  assert.equal(walk.P.hold(null, 1), null); assert.ok(walk.P.hold('강릉', 1)); assert.equal(walk.P.hold('강릉', 2), null, 'one at a time');
  assert.deepEqual(walk.P.cities(), ['부산']);
  const bad = { pinwheel: { cities: { a: { r: -1 }, b: { r: 300.4, t: 'x' }, c: null }, holds: 1.5 } }; createPinwheels(bad);
  assert.deepEqual(bad.pinwheel.cities, { b: { r: 300, t: 0 } }); assert.equal(bad.pinwheel.holds, 0);
}

// 2. 게임: 부산 해운대해수욕장(연날리기 자리) 모래사장, 바람 3.6 m/s 가 -z 로, 실제 three
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { kiteSites } = await import('../public/journey/kite-core.js');
const { CITY_DATA } = await import('../public/journey/city-data.js'), { VIEW_DATA } = await import('../public/journey/view-data.js');
const site = kiteSites(CITY_DATA, VIEW_DATA, toXZ).find(s => s.name === '부산 해운대해수욕장'); assert.ok(site && site.city === '부산');
let T = Date.parse('2026-12-14T11:00:00+09:00'); Date.now = () => T;
const els = [];
const el = () => { const o = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle() {}, contains(c) { return this.s.has(c); } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {}, addEventListener(t, f) { o.on[t] = f; }, removeEventListener() {}, on: {}, dataset: {} }; els.push(o); return o; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, activeElement: null };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} }); globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
const rafQ = []; globalThis.requestAnimationFrame = f => (rafQ.push(f), rafQ.length); globalThis.cancelAnimationFrame = () => { rafQ.length = 0; };
const scene = new THREE.Scene();
const weather = { mode: 'clear', liveData: { windSpeedMs: 3.6, tempC: 8 }, getWindVector: (x, y, z, o) => { o.x = 0; o.y = 0; o.z = -3.6; return o; } };
const G = { THREE, scene, st: { pos: { x: site.x, y: 2, z: site.z }, mode: 'walk', yaw: 0, camYaw: Math.PI }, env: { tod: 'noon' }, weather, heightAt: () => 2, coverAt: () => 8,
  streamer: { collider: { kindAt: () => 0, roofAt: () => -Infinity } }, traffic: { riding: null } };
const all = [], paid = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: () => {} });
const box = els.find(o => o.id === 'journey-pinwheel'); assert.ok(box);
const look = () => { T += 1000; return cd.checkPinwheel(G.st.pos.x, G.st.pos.z, T); };
const mesh = () => scene.getObjectByName('journey-pinwheel');
// n 프레임(0.05 초), 걸음 v m/s 로 앞(yaw)으로
const frames = (n, v = 0) => { for (let i = 0; i < n && rafQ.length; i++) { T += 50; G.st.pos = { ...G.st.pos, x: G.st.pos.x + Math.sin(G.st.yaw) * v * .05, z: G.st.pos.z + Math.cos(G.st.yaw) * v * .05 }; rafQ.shift()(T); } };
// 비, 눈, 밤, 차 안, 자리에서 멀면 안 됨
weather.mode = 'rain'; assert.equal(look(), null); weather.mode = 'snow'; assert.equal(look(), null); weather.mode = 'clear';
const T0 = T; T = Date.parse('2026-12-14T21:00:00+09:00'); assert.equal(look(), null); T = T0;
G.traffic.riding = { id: 1 }; assert.equal(look(), null); G.traffic.riding = null;
G.st.pos = { ...G.st.pos, x: site.x + PW_R + 20 }; assert.equal(look(), null); assert.ok(!box.classList.contains('on')); G.st.pos = { ...G.st.pos, x: site.x };
assert.equal(look()?.name, '부산 해운대해수욕장'); assert.ok(box.classList.contains('on') && box.innerHTML.includes('🌬️ 바람개비') && box.innerHTML.includes('data-pinwheel="hold"'));
// 같은 오른쪽에 물수제비,제기 칸이 떠 있으면 그 위로 비켜 섬
const side = new Map([['journey-skip', el()], ['journey-jegi', el()]]); document.getElementById = id => side.get(id) || null;
side.get('journey-skip').classList.add('on'); look(); assert.equal(box.style.bottom, '410px'); side.get('journey-jegi').classList.add('on'); look(); assert.equal(box.style.bottom, '520px');
side.get('journey-skip').classList.remove('on'); side.get('journey-jegi').classList.remove('on'); look(); assert.equal(box.style.bottom, '300px'); document.getElementById = () => null;
// 들기: 메시 2개(날개 12 꼭짓점, 막대), 프레임 1개, 손 앞 1.3 m 높이
box.on.click({ target: { dataset: { pinwheel: 'hold' } } });
const h = cd.pinwheels.held; assert.ok(h && h.city === '부산'); assert.equal(cd.pinwheelAct('hold'), null, 'one at a time');
const m = mesh(); assert.ok(m?.isGroup && m.children.length === 2 && m.children[0].geometry.attributes.position.count === 12 && m.children[1].geometry.type === 'BoxGeometry');
assert.ok(Math.abs(m.position.y - 3.3) < 1e-9 && m.position.z > site.z, 'in front of the hand'); assert.equal(rafQ.length, 1);
// 바람을 안고 서 있으면 모래사장 손 높이 바람만큼(목표 밑), 칸에 rpm 과 걸으라는 말
frames(160); const standR = cd.pinwheels.held.avg; assert.ok(standR > 200 && standR < GOAL_RPM, String(standR));
assert.ok(box.innerHTML.includes(' rpm</b>') && box.innerHTML.includes('바람 쪽으로 걸으면 더 빨리 돌아요') && box.innerHTML.includes('이 도시 기록'));
assert.ok(m.children[0].rotation.z > 10, 'blades turn'); assert.equal(all.length, 0);
// 돌아서면 거꾸로 느리게, 칸은 돌아서라고
G.st.yaw = Math.PI; frames(160); assert.ok(cd.pinwheels.held.w < 0 && cd.pinwheels.held.avg < standR * .6, String(cd.pinwheels.held.avg)); assert.ok(box.innerHTML.includes('바람이 뒤에서 불어요. 돌아서 보세요'));
// 바람을 안고 걸으면(1.4 m/s) 목표를 HOLD_S 초 넘겨 도장 XP 한 번, 저장
G.st.yaw = 0; for (let i = 0; i < 400 && !all.length; i++) frames(1, 1.4); frames(6, 1.4);
assert.equal(all.length, 1); assert.ok(/^🌬️ 부산 바람개비 400 rpm 돌리기 \+10 XP$/.test(all[0]), all[0]); assert.deepEqual(paid, [[PW_XP, 0]]);
assert.ok(box.innerHTML.includes(`🌬️ ${GOAL_RPM} rpm 넘었어요!`));
const best = cd.pinwheels.saved.cities['부산'].r; assert.ok(best > GOAL_RPM);
assert.ok(JSON.parse([...mem.values()].find(v => v.includes('"pinwheel"'))).pinwheel.cities['부산'].t > 0, 'saved');
// 내려놓기: 메시,프레임 없음, 가장 빠른 값과 기록
box.on.click({ target: { dataset: { pinwheel: 'stop' } } }); assert.equal(cd.pinwheels.held, null); assert.equal(mesh(), undefined); assert.equal(rafQ.length, 0);
assert.ok(box.innerHTML.includes(`🌬️ 가장 빨리 ${best} rpm`) && box.innerHTML.includes('이 도시 가장 빨리 돈 바람개비') && box.innerHTML.includes('data-pinwheel="hold"'));
// 다시 들고 비가 오거나 자리를 벗어나거나 차를 타면 내려놓음(도장은 다시 안 줌)
T += 6000; look(); cd.pinwheelAct('hold'); weather.mode = 'rain'; look(); assert.equal(cd.pinwheels.held, null); assert.ok(box.innerHTML.includes('비가 와서 내려놓았어요')); weather.mode = 'clear';
T += 6000; look(); cd.pinwheelAct('hold'); G.st.pos = { ...G.st.pos, x: site.x + PW_R + 50 }; look(); assert.equal(cd.pinwheels.held, null); assert.ok(box.innerHTML.includes('바람개비 놀던 곳을 벗어났어요')); G.st.pos = { ...G.st.pos, x: site.x };
T += 6000; look(); cd.pinwheelAct('hold'); G.traffic.riding = { id: 1 }; look(); assert.equal(cd.pinwheels.held, null); assert.equal(mesh(), undefined); assert.ok(!box.classList.contains('on')); G.traffic.riding = null;
assert.equal(all.length, 1);
// 서울에서는 안 됨, 카드
G.st.pos = { x: 0, y: 0, z: 0 }; assert.equal(look(), null);
const card = cd.pinwheelCard(); assert.equal(card.title, '🌬️ 바람개비 (도시 1곳)'); assert.ok(card.desc.includes(`<span>부산</span> <small>${best} rpm</small>`));

// 3. 연결
const cdSrc = rd('public/journey/city-discovery.js'), qs = rd('public/quests/quests.js');
assert.ok(/const iv = setInterval\(\(\) => \{[^\n]*safe\.checkPinwheel\(G\.st\.pos\.x, G\.st\.pos\.z\);/.test(cdSrc), 'polled');
assert.ok(/const pollChecks = \{[^\n]*\bcheckPinwheel\b/.test(cdSrc), 'in pollChecks');
assert.ok(qs.includes('if (cd.pinwheelCard) { const v = cd.pinwheelCard(); addCard(v.got, v.title, v.desc, []); }'));
for (const s of [rd('public/journey/pinwheel-core.js'), cdSrc, qs, rd('tests/pinwheel.mjs')]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

// 4. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const w2 = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const vctx = vm.createContext({ window: w2, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 }, console });
vm.runInContext(rd('public/i18n/i18n.js'), vctx);
await w2.__i18n.enable();
const tr = s => w2.__i18n.tr(s);
assert.ok(/^🌬️ Pinwheel turned at 400 rpm in .+ \+10 XP$/.test(tr(all[0])) && !/[가-힣]/.test(tr(all[0])), tr(all[0]));
for (const s of ['🌬️ 바람개비', '🌬️ 들기', '🖐️ 내려놓기', `바람을 안고 서거나 걸으면 돌아요. ${GOAL_RPM} rpm 을 ${HOLD_S}초 넘게 돌려 보세요`, '바람이 뒤에서 불어요. 돌아서 보세요',
  '바람을 안고 서거나 걸어 보세요', '바람 쪽으로 걸으면 더 빨리 돌아요', `이 도시 기록 ${best} rpm`, `🌬️ ${GOAL_RPM} rpm 넘었어요!`, `🌬️ 가장 빨리 ${best} rpm`, '이 도시 가장 빨리 돈 바람개비',
  '🌬️ 비가 와서 내려놓았어요', '🌬️ 바람개비 놀던 곳을 벗어났어요', '🌬️ 해가 져서 내려놓았어요', card.title, '낮에 바닷가나 강변,언덕 위 공원에서 바람을 안고 들어요',
  `(${GOAL_RPM} rpm 을 ${HOLD_S}초 넘게 돌리면 도시 도장, 바닷가 바람이 세요)`]) {
  const t = tr(s); assert.ok(t && t !== s && !/[가-힣]/.test(t), s + ' -> ' + t);
}

console.log(`[PASS] pinwheel: at regional kite sites by day (not rain, snow, night, a vehicle or Seoul); hand-height wind from the live weather (log profile by ground roughness) minus the walk, the head-on part turns it at TSR ${TSR} x a / ${R} m (reverse and weaker from behind, starts above ${A_START} m/s, up to ${MAX_RPM} rpm); ${GOAL_RPM} rpm for ${HOLD_S} s gives a city stamp +${PW_XP} XP once, best rpm per city; two meshes and frames only while held; J card; English`);
process.exit(0);
