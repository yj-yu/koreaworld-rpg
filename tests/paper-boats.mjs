// 종이배(public/journey/boat-core.js, city-discovery.js checkBoat,boatAct,boatCard, quests.js J 카드): 지방 도시 물가에서 보는 쪽 LAUNCH_R m 안에 물이 있고
// 비, 눈이 안 오면 '띄우기'. 배는 물낯(지형 높이)이 내려가는 쪽으로 흐르고(기울기만큼 빠름), 한 번 흐른 배는 평평한 물길도 앞으로 지나가며, 날씨 바람을 조금 탐.
// 뭍에 닿음, 고인 물에서 멈춤, 시간에 끝. 도시마다 가장 멀리 간 길이와 처음 GOAL_M 넘긴 도시 XP. 실제 three 로 메시 1개, 떠 있는 동안과 멈춘 뒤 잠깐만 메시와 프레임
// Run: node tests/paper-boats.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { createBoats, findLaunch, flowAt, LAUNCH_R, FLOW_R, V0, V_MAX, MAX_S, STILL_S, GOAL_M, BOAT_XP, COOL_MS, REST_S } = await import('../public/journey/boat-core.js');
const run = (B, env, s = 300) => { const out = []; for (let t = 0; t < s && B.boat; t += .5) out.push(...B.step(.5, env)); return out; };

// 1. 코어
{
  // 띄울 자리: 물로 가는 쪽만, 서 있는 자리가 물이면 안 됨, LAUNCH_R m 넘으면 안 됨
  const river = (x, z) => x >= 10 && x < 30;
  const at = findLaunch(0, 0, [1, 0], river); assert.ok(at && at.d === 10 && at.x === 11.5 && at.z === 0, JSON.stringify(at));
  assert.equal(findLaunch(0, 0, [-1, 0], river), null); assert.equal(findLaunch(15, 0, [1, 0], river), null);
  assert.equal(findLaunch(-LAUNCH_R - 1, 0, [1, 0], (x, z) => x >= 0), null);
  // 흐름: 물낯이 내려가는 물 쪽, 물 아닌 쪽은 안 봄, 앞쪽만 보기
  const ch = (x, z) => Math.abs(x) < 10 && z > -20 && z < 400, cs = (x, z) => 50 - .01 * z;
  const f = flowAt(0, 0, { water: ch, surf: cs }); assert.deepEqual(f.d.map(Math.round), [0, 1]); assert.ok(Math.abs(f.sl - .01) < 1e-9);
  assert.equal(flowAt(0, 0, { water: () => false, surf: cs }), null);
  assert.ok(flowAt(0, 0, { water: ch, surf: (x, z) => 50 + .01 * z }, [0, 1], true).sl <= 0, 'forward only: no turning back upstream');
  // 개천: 물길을 따라 내려감(+z), 빠르기 V0 + SLOPE_K x 기울기, MAX_S 에 끝, 처음 GOAL_M 넘으면 도장
  const saved = {}, B = createBoats(saved);
  assert.equal(B.launch(null, { x: 0, z: 0 }, 50, [0, 1], 0), null, 'no city');
  const b = B.launch('대전', { x: 0, z: 0 }, 50, [1, 0], 0); assert.ok(b && b.col === 0 && saved.boat.boats === 1);
  assert.equal(B.launch('대전', { x: 0, z: 0 }, 50, [1, 0], COOL_MS + 1), null, 'one at a time');
  let ev = run(B, { water: ch, surf: cs }); assert.equal(ev.length, 1); let e = ev[0];
  assert.equal(e.why, 'time'); assert.ok(e.b.z > 60 && Math.abs(e.b.x) < 10, `${e.b.x} ${e.b.z}`); assert.ok(e.d >= GOAL_M && e.d <= V_MAX * MAX_S && e.rec && e.goal?.first && e.goal.n === 1, JSON.stringify(e.goal));
  assert.ok(Math.abs(e.b.y - cs(e.b.x, e.b.z)) < 1e-9, 'rides the water surface');
  // 물길 끝(z 60 뒤 뭍): 뭍에 닿음
  B.launch('대전', { x: 0, z: 0 }, 50, [0, 1], 1e6); ev = run(B, { water: (x, z) => ch(x, z) && z < 60, surf: cs }); assert.equal(ev[0].why, 'aground'); assert.ok(ev[0].b.z < 60 && ev[0].b.z > 50 && !ev[0].goal && !ev[0].rec, `${ev[0].b.z}`);
  // 평평한 물길(깎인 물길의 고른 물낯)도 한 번 흐르기 시작한 배는 앞으로 지나감
  const step = (x, z) => (z < 30 ? 50 - .01 * z : z < 60 ? 49.7 : 49.7 - .01 * (z - 60));
  B.launch('대전', { x: 0, z: 0 }, 50, [0, 1], 2e6); ev = run(B, { water: ch, surf: step }); assert.ok(ev[0].b.z > 61, 'carried past a flat reach: ' + ev[0].b.z);
  // 고인 물(평평한 연못), 바람 없음: 거의 안 감, 멈춤
  const pond = (x, z) => Math.hypot(x, z) < 40;
  B.launch('전주', { x: 0, z: 0 }, 10, [1, 0], 3e6); ev = run(B, { water: pond, surf: () => 10 }); assert.equal(ev[0].why, 'still'); assert.ok(ev[0].d < 2 && ev[0].b.age < STILL_S + 5);
  // 고인 물에 바람(동쪽 4 m/s): 바람에 밀려감(흐르는 물보다 느림)
  B.launch('전주', { x: 0, z: 0 }, 10, [1, 0], 4e6); ev = run(B, { water: pond, surf: () => 10, wind: () => [4, 0, 0] });
  assert.ok(ev[0].b.x > 5 && ev[0].d < V0 * MAX_S, `${ev[0].b.x} ${ev[0].d}`);
  // 물가로 비스듬히: 둑을 따라 미끄러지며 계속 감
  B.launch('대전', { x: 8, z: 0 }, 50, [1, 0], 5e6); ev = run(B, { water: ch, surf: cs, wind: () => [3, 0, 0] }); assert.ok(ev[0].b.z > 40 && ev[0].b.bank > 0, `${ev[0].why} ${ev[0].b.z} ${ev[0].b.bank}`);
  // 기록, 도장 한 번
  assert.equal(Object.keys(saved.boat.cities).length, 2); assert.ok(saved.boat.cities['대전'].t > 0 && saved.boat.cities['전주'].t === 0);
  B.launch('대전', { x: 0, z: 0 }, 50, [0, 1], 6e6); assert.ok(!run(B, { water: ch, surf: cs }).at(-1).goal, 'once per city');
  // 두고 감, 저장 고치기
  B.launch('대전', { x: 0, z: 0 }, 50, [0, 1], 7e6); assert.equal(B.clear(), true); assert.equal(B.boat, null); assert.equal(B.step(.1, { water: ch, surf: cs }).length, 0);
  const bad = { boat: { cities: { a: { d: -1 }, b: { d: 3 }, c: null }, boats: 1.5 } }; createBoats(bad);
  assert.deepEqual(bad.boat.cities, { b: { d: 3, t: 0 } }); assert.equal(bad.boat.boats, 0);
  assert.ok(FLOW_R > 0);
}

// 2. 게임: 대전 대전천 근처, 동쪽 5~25 m 에 남북 물길(북쪽 -z 에서 남쪽 +z 로 내려감, 60 m 뒤 뭍), 실제 three
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const [bx, bz] = toXZ(36.32966, 127.42912);
let T = Date.parse('2026-12-14T11:00:00+09:00'); Date.now = () => T;
const els = [];
const el = () => { const o = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle() {}, contains(c) { return this.s.has(c); } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {}, addEventListener(t, f) { (o.on ||= {})[t] = f; } }; els.push(o); return o; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, activeElement: null };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} }); globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
const rafQ = []; globalThis.requestAnimationFrame = f => (rafQ.push(f), rafQ.length); globalThis.cancelAnimationFrame = () => { rafQ.length = 0; };
const scene = new THREE.Scene();
let chLen = 60;
const water = (x, z) => x - bx >= 5 && x - bx < 25 && z - bz > -40 && z - bz < chLen;
const weather = { mode: 'clear', liveData: { windSpeedMs: 2 }, getWindVector: (x, y, z, o) => { o.x = 0; o.y = 0; o.z = 0; return o; } };
const EAST = -Math.PI / 2, WEST = Math.PI / 2;
const G = { THREE, scene, st: { pos: { x: bx, z: bz }, mode: 'walk', camYaw: EAST }, env: { tod: 'noon' }, weather, heightAt: (x, z) => (water(x, z) ? 50 - .01 * (z - bz) : 52), coverAt: (x, z) => (water(x, z) ? 3 : 0), streamer: { collider: { kindAt: () => 0, roofAt: () => -Infinity } }, traffic: { riding: null } };
const all = [], paid = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: () => {} });
const box = els.find(o => o.id === 'journey-boat'); assert.ok(box);
const look = (yaw, dx = 0, dz = 0) => { G.st.camYaw = yaw; G.st.pos = { x: G.st.pos.x + dx, z: G.st.pos.z + dz }; T += 1000; return cd.checkBoat(G.st.pos.x, G.st.pos.z, T); };
const mesh = () => scene.getObjectByName('journey-boat');
const frames = (n, ms = 100) => { for (let i = 0; i < n && rafQ.length; i++) { T += ms; rafQ.shift()(T); } };
// 물을 등지면, 비, 눈, 차 안이면 안 뜸. 물을 보면 뜸
assert.equal(look(WEST), false); assert.ok(!box.classList.contains('on'));
weather.mode = 'rain'; assert.equal(look(EAST), false); weather.mode = 'snow'; assert.equal(look(EAST), false); weather.mode = 'clear';
G.traffic.riding = { id: 1 }; assert.equal(look(EAST), false); G.traffic.riding = null;
assert.equal(look(EAST), true);
assert.ok(box.classList.contains('on') && box.innerHTML.includes('data-boat="launch"') && box.innerHTML.includes('⛵ 종이배'));
// 띄우기: 물 안 1.5 m, 물낯 높이, 메시 1개, 프레임, 떠가는 중 칸
box.on.click({ target: { dataset: { boat: 'launch' } } });
const b = cd.boats.boat; assert.ok(b && Math.abs(b.x - (bx + 6.5)) < 1e-9 && Math.abs(b.y - 50) < 1e-9, JSON.stringify(b));
const m = mesh(); assert.ok(m?.isMesh && m.material.side === THREE.DoubleSide); assert.equal(rafQ.length, 1);
assert.equal(cd.boatAct('launch', T + 10), null, 'one at a time');
frames(100); assert.ok(mesh().position.z - bz > 3, 'drifts downstream (+z)');
look(EAST); assert.ok(box.innerHTML.includes('⛵ 떠가는 중') && !box.innerHTML.includes('data-boat'));
// 물길 끝까지 떠감(끝 뭍에 닿거나 끝 둑을 따라 미끄러지다 MAX_S): 칸에 길이, 이유, 기록, 처음 목표면 XP. 메시는 REST_S 초 남았다 사라지고 프레임도 멈춤
for (let i = 0; i < 3000 && cd.boats.boat; i++) frames(1);
assert.equal(cd.boats.boat, null); const best = cd.boats.saved.cities['대전'].d; assert.ok(best >= GOAL_M, String(best));
assert.ok(mesh(), 'rests a while');
assert.equal(all.length, 1); assert.ok(/^⛵ 대전 종이배 [\d.]+ m 띄워 보내기 \+10 XP$/.test(all[0]), all[0]); assert.deepEqual(paid, [[BOAT_XP, 0]]);
assert.ok(box.innerHTML.includes(`⛵ ${best} m`) && /물가에 닿았어요|멀리 떠내려갔어요/.test(box.innerHTML) && box.innerHTML.includes('이 도시 가장 멀리 간 종이배'), box.innerHTML);
frames(REST_S * 10 + 5); assert.equal(mesh(), undefined, 'mesh disposed'); assert.equal(rafQ.length, 0, 'no frames after');
assert.ok(JSON.parse([...mem.values()].find(v => v.includes('"boat"'))).boat.cities['대전'].d === best, 'saved');
// 차 타면 두고 옴(길이 안 잼)
T += 7000; look(EAST); cd.boatAct('launch'); G.traffic.riding = { id: 1 }; look(EAST); assert.equal(cd.boats.boat, null); assert.equal(mesh(), undefined); assert.ok(!box.classList.contains('on')); G.traffic.riding = null;
// 멀리 가면 두고 옴
T += 7000; look(EAST); cd.boatAct('launch'); look(EAST, 0, -320); assert.equal(cd.boats.boat, null); assert.equal(rafQ.length, 0); G.st.pos = { x: bx, z: bz };
// 서울에서는 안 됨
G.st.pos = { x: 0, z: 0 }; assert.equal(look(EAST), false);
const card = cd.boatCard(); assert.equal(card.title, '⛵ 종이배 (도시 1곳)'); assert.ok(card.desc.includes(`<span>대전</span> <small>${best} m</small>`));

// 3. 연결
const cdSrc = rd('public/journey/city-discovery.js'), qs = rd('public/quests/quests.js');
assert.ok(/const iv = setInterval\(\(\) => \{[^\n]*safe\.checkBoat\(G\.st\.pos\.x, G\.st\.pos\.z\);/.test(cdSrc), 'polled');
assert.ok(/pollChecks = \[[^\]]*checkBoat/.test(cdSrc) || cdSrc.includes('checkYut, checkBoat,'), 'in pollChecks');
assert.ok(qs.includes('if (cd.boatCard) { const v = cd.boatCard(); addCard(v.got, v.title, v.desc, []); }'));
for (const s of [rd('public/journey/boat-core.js'), cdSrc, qs]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

// 4. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const w2 = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const vctx = vm.createContext({ window: w2, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 }, console, setTimeout: f => f(), queueMicrotask: f => f(), Promise, URL, fetch: async () => ({ ok: false }) });
vm.runInContext(rd('public/i18n/i18n.js'), vctx);
await w2.__i18n.enable();
const tr = s => w2.__i18n.tr(s);
assert.ok(/^⛵ Paper boat sent [\d.]+ m downstream in .+ \+10 XP$/.test(tr(all[0])) && !/[가-힣]/.test(tr(all[0])), tr(all[0]));
for (const s of ['⛵ 떠가는 중', '⛵ 띄우기', '⛵ 종이배', `물을 보고 띄우면 물길을 따라 흘러가요. ${GOAL_M} m 넘게 보내 보세요`, '물가에 닿았어요', '고인 물에서 멈췄어요', '멀리 떠내려갔어요',
  '이 도시 가장 멀리 간 종이배', card.title, '지방 도시 개천,강,호수 물가에서 비가 안 올 때 띄워요', `(${GOAL_M} m 넘게 보내면 도시 도장, 흐르는 물이 멀리 가요)`]) {
  const t = tr(s); assert.ok(t && t !== s && !/[가-힣]/.test(t), s + ' -> ' + t);
}

console.log(`[PASS] paper boats: launched toward water within ${LAUNCH_R} m on regional banks (not in rain, snow or a vehicle), drifts down the water surface (${V0} m/s plus slope, up to ${V_MAX} m/s), carried over flat reaches, pushed by wind, slides along banks; ends aground, still or after ${MAX_S} s; best per city and a stamp over ${GOAL_M} m; one mesh, frames only while afloat and ${REST_S} s after; polled, quest card, English`);
process.exit(0);
