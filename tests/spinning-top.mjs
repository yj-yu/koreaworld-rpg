// 팽이치기(public/journey/top-core.js, city-discovery.js checkTop,topAct,topCard, quests.js J 카드): 지방 도시에서 비,눈이 안 오면 발 앞 포장된 땅,
// 영하 ICE_C 도 밑이면 보는 쪽 호수,개천 얼음(물낯 0.5 m 넘음: 바다는 안 얼음) 위에서 팽이를 돌리고 손이 닿는 데서 채찍질. 마찰로 느려지면 흔들리다 쓰러지고,
// 너무 자주 치면 튀어 쓰러짐. 도시마다 가장 오래 돈 시간과 처음 GOAL_S 초 넘긴 도시 XP. 실제 three 로 메시 1개, 도는 동안과 쓰러진 뒤 잠깐만 메시와 프레임
// Run: node tests/spinning-top.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { createTops, W_C, FALL, REACH, COOL_MS, ICE_C, ICE_R, PUT_M, GOAL_S, TOP_XP, MAX_S, REST_S } = await import('../public/journey/top-core.js');
const ok = () => true;
// 돌리기: every ms 마다(gap) 조건이 맞으면 1 m 뒤에서 채찍(따라 걸음)
const play = (surf, gap = Infinity, cond = () => true, env = { ok }) => {
  const Y = createTops({}); Y.spin('대전', 0, 0, 0, surf, 0); let t = 0, now = 0, lw = -1e12, ev = [];
  while (Y.top && t < MAX_S + 10) { const p = Y.top; if (now - lw >= gap && cond(p)) { Y.whip(p.x - 1, p.z, now); lw = now; } ev = Y.step(.1, env); t += .1; now += 100; }
  return ev[0];
};

// 1. 코어
{
  // 채찍 없음: 마찰로 느려져(W_C 밑) 흔들리다 쓰러짐. 얼음은 훨씬 오래
  const pv = play('pave'), ic = play('ice');
  assert.equal(pv.why, 'fall'); assert.equal(ic.why, 'fall'); assert.ok(pv.s > 8 && pv.s < GOAL_S, String(pv.s)); assert.ok(ic.s > 2 * pv.s, `${ic.s} vs ${pv.s}`);
  assert.ok(pv.p.w <= W_C && pv.p.wob >= FALL);
  // 고른 박자(흔들림 적을 때 3초마다): GOAL_S 넘김. 쉬지 않고(0.45초마다) 치면 튀어 금방 쓰러짐
  for (const surf of ['pave', 'ice']) {
    const st = play(surf, 3000, p => p.wob < 5), sp = play(surf, COOL_MS);
    assert.ok(st.s >= GOAL_S, `${surf} steady ${st.why} ${st.s}`); assert.equal(sp.why, 'fall'); assert.ok(sp.s < 10, `${surf} spam ${sp.s}`);
  }
  // 채찍: 손이 닿는 데서만, COOL_MS 마다, 빠를수록 덜 붙음, 맞은 쪽으로 밀림
  const Y = createTops({}); const saved = Y.saved;
  assert.equal(Y.spin(null, 0, 0, 0, 'pave', 0), null); assert.equal(Y.spin('대전', 0, 0, 0, 'sand', 0), null);
  const p = Y.spin('대전', 0, 0, 0, 'pave', 0); assert.ok(p && p.w >= 12 && p.w <= 16 && saved.spins === 1);
  assert.equal(Y.spin('대전', 0, 0, 0, 'pave', 1), null, 'one at a time');
  assert.deepEqual(Y.whip(-(REACH + .5), 0, 1000), { ok: false, why: 'far', dw: 0 });
  const w0 = p.w, r1 = Y.whip(-1, 0, 1000); assert.ok(r1.ok && p.w > w0 && p.vx > 0 && p.vz === 0, JSON.stringify(r1));
  assert.equal(Y.whip(-1, 0, 1000 + COOL_MS - 1).why, 'cool');
  p.w = 4; const lo = Y.whip(-1, 0, 5000).dw; p.w = 18; const hi = Y.whip(-1, 0, 9000).dw; assert.ok(lo > 2 * hi, `${lo} ${hi}`);
  // 바닥 밖, 비
  Y.clear(); Y.spin('대전', 0, 0, 0, 'pave', 2e4); Y.whip(-1, 0, 2e4 + 1000); let ev = []; for (let i = 0; i < 200 && Y.top; i++) ev = Y.step(.1, { ok: x => x < .05 });
  assert.equal(ev[0].why, 'edge'); assert.ok(!ev[0].rec || ev[0].s > 0);
  Y.spin('대전', 0, 0, 0, 'ice', 3e4); ev = Y.step(.1, { ok, wet: true }); assert.equal(ev[0].why, 'wet');
  // 기록, 도장 한 번
  const Z = createTops({}); Z.spin('전주', 0, 0, 0, 'ice', 0); let t = 0, now = 0, lw = -1e9;
  while (Z.top && t < 400) { const q = Z.top; if (now - lw >= 3000 && q.wob < 5) { Z.whip(q.x - 1, q.z, now); lw = now; } ev = Z.step(.1, { ok }); t += .1; now += 100; }
  assert.ok(ev[0].goal?.first && ev[0].rec && Z.saved.cities['전주'].t > 0); const best = Z.saved.cities['전주'].s;
  Z.spin('전주', 0, 0, 0, 'pave', 1e6); for (let i = 0; i < 400 && Z.top; i++) ev = Z.step(.1, { ok }); assert.ok(!ev[0].goal && !ev[0].rec && Z.saved.cities['전주'].s === best);
  assert.equal(Z.clear(), false);
  const bad = { top: { cities: { a: { s: -1 }, b: { s: 3 }, c: null }, spins: 2.5 } }; createTops(bad);
  assert.deepEqual(bad.top.cities, { b: { s: 3, t: 0 } }); assert.equal(bad.top.spins, 0);
}

// 2. 게임: 대전 은행동 근처 광장(포장), 동쪽 4 m 뒤로 연못(물낯 12 m), 실제 three
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const [bx, bz] = toXZ(36.3286, 127.4278);
let T = Date.parse('2026-12-14T11:00:00+09:00'); Date.now = () => T;
const els = [];
const el = () => { const o = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle() {}, contains(c) { return this.s.has(c); } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {}, addEventListener(t, f) { (o.on ||= {})[t] = f; } }; els.push(o); return o; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, activeElement: null };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} }); globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
const rafQ = []; globalThis.requestAnimationFrame = f => (rafQ.push(f), rafQ.length); globalThis.cancelAnimationFrame = () => { rafQ.length = 0; };
const scene = new THREE.Scene();
let pondS = 12, road = () => false;
const pond = (x, z) => x - bx >= 4 && x - bx < 40 && Math.abs(z - bz) < 30;
const weather = { mode: 'clear', liveData: { windSpeedMs: 2, tempC: 6 }, getWindVector: (x, y, z, o) => { o.x = 0; o.y = 0; o.z = 0; return o; } };
const EAST = -Math.PI / 2, WEST = Math.PI / 2;
const G = { THREE, scene, st: { pos: { x: bx, z: bz }, mode: 'walk', camYaw: WEST }, env: { tod: 'noon' }, weather, heightAt: (x, z) => (pond(x, z) ? pondS - 1.15 : 40), coverAt: (x, z) => (pond(x, z) ? 3 : 0),
  swim: { waterAt: (x, z) => (pond(x, z) ? { S: pondS, deep: true } : null) }, streamer: { collider: { kindAt: (x, z) => (road(x, z) ? 1 : 0), roofAt: () => -Infinity } }, traffic: { riding: null } };
const all = [], paid = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: () => {} });
const box = els.find(o => o.id === 'journey-top'); assert.ok(box);
const look = (yaw, dx = 0, dz = 0) => { G.st.camYaw = yaw; G.st.pos = { x: G.st.pos.x + dx, z: G.st.pos.z + dz }; T += 1000; return cd.checkTop(G.st.pos.x, G.st.pos.z, T); };
const mesh = () => scene.getObjectByName('journey-top');
const frames = (n, ms = 100) => { for (let i = 0; i < n && rafQ.length; i++) { T += ms; rafQ.shift()(T); } };
// 비, 눈, 차도 앞, 차 안이면 안 됨. 포장 광장이면 됨(따뜻하면 연못 쪽을 봐도 포장)
weather.mode = 'rain'; assert.equal(look(WEST), false); weather.mode = 'snow'; assert.equal(look(WEST), false); weather.mode = 'clear';
road = (x, z) => x < bx - .5; assert.equal(look(WEST), false); road = () => false;
G.traffic.riding = { id: 1 }; assert.equal(look(WEST), false); G.traffic.riding = null;
assert.equal(look(WEST), true); assert.ok(box.classList.contains('on') && box.innerHTML.includes('data-top="spin"') && box.innerHTML.includes('🌀 팽이치기') && !box.innerHTML.includes('얼음판'));
look(EAST); assert.ok(!box.innerHTML.includes('얼음판'), 'no ice above freezing');
// 돌리기(서쪽 포장): 발 앞 PUT_M m, 땅 높이, 메시 1개, 프레임, 도는 칸에 채찍
look(WEST); box.on.click({ target: { dataset: { top: 'spin' } } });
const p = cd.tops.top; assert.ok(p && p.surf === 'pave' && Math.abs(p.x - (bx - PUT_M)) < 1e-9 && p.y === 40, JSON.stringify(p));
const m = mesh(); assert.ok(m?.isMesh && m.geometry.type === 'CylinderGeometry'); assert.equal(rafQ.length, 1);
assert.equal(cd.topAct('spin', T + 10), null, 'one at a time');
frames(10); look(WEST); assert.ok(box.innerHTML.includes('rpm') && box.innerHTML.includes('data-top="whip"') && box.innerHTML.includes('흔들림'));
// 멀리서 치면 안 맞고 알려 줌, 가까이서 치면 빨라짐
G.st.pos = { x: bx + 6, z: bz }; T += 1000; assert.equal(cd.topAct('whip').why, 'far'); assert.ok(box.innerHTML.includes(`가까이 가서 치세요(${REACH} m 안)`));
G.st.pos = { x: bx, z: bz }; T += 1000; const w0 = cd.tops.top.w; box.on.click({ target: { dataset: { top: 'whip' } } }); assert.ok(cd.tops.top.w > w0);
// 채찍 없이 두면 쓰러짐: 칸에 시간, 이유, 기록(목표 전이라 XP 없음). 메시는 누워 REST_S 초 남았다 사라짐
for (let i = 0; i < 3000 && cd.tops.top; i++) frames(1);
assert.equal(cd.tops.top, null); const first = cd.tops.saved.cities['대전'].s; assert.ok(first > 5 && first < GOAL_S, String(first));
assert.ok(mesh() && mesh().rotation.x > 1, 'lies on its side'); assert.equal(all.length, 0);
assert.ok(box.innerHTML.includes(`🌀 ${first}초`) && box.innerHTML.includes('쓰러졌어요') && box.innerHTML.includes('이 도시 가장 오래 돈 팽이'));
frames(REST_S * 10 + 5); assert.equal(mesh(), undefined, 'mesh disposed'); assert.equal(rafQ.length, 0, 'no frames after');
// 영하: 연못 쪽을 보면 얼음판(물낯 높이), 고른 박자로 치면 GOAL_S 넘겨 도장 XP 한 번
weather.liveData.tempC = ICE_C - 3; T += 7000; assert.equal(look(EAST), true); assert.ok(box.innerHTML.includes('(얼음판)'));
cd.topAct('spin'); const q = cd.tops.top; assert.ok(q.surf === 'ice' && q.y === pondS && q.x > bx + 4, JSON.stringify(q));
let lw = 0;
for (let i = 0; i < 6000 && cd.tops.top; i++) { const r = cd.tops.top; if (T - lw >= 3000 && r.wob < 5) { G.st.pos = { x: r.x - 1, z: r.z }; cd.topAct('whip'); lw = T; } frames(1); }
assert.equal(all.length, 1); assert.ok(/^🌀 대전 팽이 [\d.]+초 돌리기 \+10 XP$/.test(all[0]), all[0]); assert.deepEqual(paid, [[TOP_XP, 0]]);
const best = cd.tops.saved.cities['대전'].s; assert.ok(best >= GOAL_S);
assert.ok(JSON.parse([...mem.values()].find(v => v.includes('"top"'))).top.cities['대전'].s === best, 'saved');
frames(REST_S * 10 + 5); G.st.pos = { x: bx, z: bz };
// 바다(물낯 0.5 m 밑)는 안 얼음: 따뜻한 쪽 포장만
pondS = .1; T += 7000; look(EAST); assert.ok(!box.innerHTML.includes('얼음판')); pondS = 12; weather.liveData.tempC = 6;
// 차 타면, 멀리 가면 두고 옴(기록 안 함)
T += 7000; look(WEST); cd.topAct('spin'); G.traffic.riding = { id: 1 }; look(WEST); assert.equal(cd.tops.top, null); assert.equal(mesh(), undefined); assert.ok(!box.classList.contains('on')); G.traffic.riding = null;
T += 7000; look(WEST); cd.topAct('spin'); look(WEST, 0, -70); assert.equal(cd.tops.top, null); assert.equal(rafQ.length, 0); G.st.pos = { x: bx, z: bz };
// 서울에서는 안 됨
G.st.pos = { x: 0, z: 0 }; assert.equal(look(WEST), false);
const card = cd.topCard(); assert.equal(card.title, '🌀 팽이치기 (도시 1곳)'); assert.ok(card.desc.includes(`<span>대전</span> <small>${best}초</small>`));

// 3. 연결
const cdSrc = rd('public/journey/city-discovery.js'), qs = rd('public/quests/quests.js');
assert.ok(/const iv = setInterval\(\(\) => \{[^\n]*safe\.checkTop\(G\.st\.pos\.x, G\.st\.pos\.z\);/.test(cdSrc), 'polled');
assert.ok(/const pollChecks = \{[^\n]*\bcheckTop\b/.test(cdSrc), 'in pollChecks');
assert.ok(qs.includes('if (cd.topCard) { const v = cd.topCard(); addCard(v.got, v.title, v.desc, []); }'));
for (const s of [rd('public/journey/top-core.js'), cdSrc, qs, rd('tests/spinning-top.mjs')]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

// 4. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const w2 = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const vctx = vm.createContext({ window: w2, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 }, console, setTimeout: f => f(), queueMicrotask: f => f(), Promise, URL, fetch: async () => ({ ok: false }) });
vm.runInContext(rd('public/i18n/i18n.js'), vctx);
await w2.__i18n.enable();
const tr = s => w2.__i18n.tr(s);
assert.ok(/^🌀 Spinning top kept going [\d.]+ s in .+ \+10 XP$/.test(tr(all[0])) && !/[가-힣]/.test(tr(all[0])), tr(all[0]));
for (const s of ['🌀 돌리기', '🪢 채찍', '흔들림', '🌀 팽이치기', '🌀 팽이치기 (얼음판)', `느려지면 채찍으로 치세요. 너무 자주 치면 쓰러져요. ${GOAL_S}초 넘게 돌려 보세요`, '쓰러졌어요', '바닥 밖으로 미끄러졌어요',
  '아주 오래 돌았어요', '이 도시 가장 오래 돈 팽이', `가까이 가서 치세요(${REACH} m 안)`, card.title, '지방 도시 광장,인도에서 비가 안 올 때 돌려요', `(${GOAL_S}초 넘게 돌리면 도시 도장, 영하 ${-ICE_C}도 밑이면 얼음판에서 더 오래)`]) {
  const t = tr(s); assert.ok(t && t !== s && !/[가-힣]/.test(t), s + ' -> ' + t);
}

console.log(`[PASS] spinning top: regional pavement ahead (not road, rain, snow or a vehicle) or, below ${ICE_C} C, the ice of inland water within ${ICE_R} m (not the sea); slows by friction, wobbles under ${W_C} rev/s and falls at ${FALL} deg, the whip adds spin within ${REACH} m but spamming knocks it over; longest spin per city, stamp over ${GOAL_S} s; one mesh, frames only while spinning and ${REST_S} s after; polled, quest card, English`);
process.exit(0);
