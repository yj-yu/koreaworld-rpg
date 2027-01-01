// 야시장 간식 찾기(public/journey/finds-core.js, city-discovery.js checkFinds,findsCard, quests.js J 카드):
// 지방 야시장이 열려 있고 KST 19시 뒤, 시장 한가운데 160 m 안을 걸으면 20초마다 20% 확률로 흔한 간식 노점 하나를 찾아 간식 도장. 시장마다 하룻밤 한 번
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const F = await import('../public/journey/finds-core.js');
const { createFinds, SNACKS, FIND_AFTER_H, FIND_R, ROLL_S, FIND_P, FIND_REWARD } = F;
const { BITES } = await import('../public/journey/bites-core.js');

// 1. 간식: 흔한 일반 이름 8개, 밤참 길 노점과 겹치지 않음
assert.equal(SNACKS.length, 8); assert.equal(new Set(SNACKS.map(s => s.id)).size, 8);
const biteFoods = new Set(Object.values(BITES).flat().map(b => b[1]));
for (const s of SNACKS) assert.ok(!biteFoods.has(s.name) && /^[가-힣 ]+$/.test(s.name), s.name);
assert.deepEqual([FIND_AFTER_H, FIND_R, ROLL_S, FIND_P], [19, 160, 20, .2]);

// 2. 규칙(확률은 주입한 rnd)
const M = { id: 'busan-bupyeong', x: 0, z: 0 }, day = '2026-12-13';
const run = (f, o, secs, t0 = 0) => { let ev = null; for (let t = 0; t <= secs * 2 && !ev; t++) ev = f.step({ m: M, x: 0, z: 0, h: 20, day, onFoot: true, now: t0 + t * 500, ...o }); return ev; };
{
  let r = .1; const sv = {}, f = createFinds(sv, () => r);
  assert.equal(run(f, { h: 18.9 }, 120), null, 'before 19 h');
  assert.equal(run(f, { m: null }, 120), null, 'market closed (nearOpen null)');
  assert.equal(run(f, { x: FIND_R + 5 }, 120), null, 'outside the market');
  assert.equal(run(f, { onFoot: false }, 120), null, 'not on foot');
  // 20 s 를 다 채워야 첫 주사위
  const f2 = createFinds({}, () => .1); let first = null, at = 0;
  for (let t = 0; t <= 60 && !first; t++) { first = f2.step({ m: M, x: 0, z: 0, h: 20, day, onFoot: true, now: t * 1000 }); at = t; }
  assert.ok(first && at === ROLL_S, 'first roll after 20 s, got ' + at);
  // 확률 밖이면 못 찾음
  r = .5; assert.equal(run(createFinds({}, () => .5), {}, 300), null, 'rolls above 0.2 find nothing');
  // 찾음: 도장, 하룻밤 한 번
  r = .1; const ev = run(f, {}, 60);
  assert.ok(ev && ev.first && ev.got === 1 && ev.n === 8 && ev.market === M);
  assert.equal(run(f, {}, 300, 1e6), null, 'once per market per night');
  assert.ok(f.tonight(M.id, day) && sv.finds.nights[M.id] === day);
  // 다른 시장은 그날 또
  assert.ok(run(f, { m: { id: 'jeonju-nambu', x: 0, z: 0 } }, 60, 2e6));
  // 순간이동만큼 튄 시각은 2초만 셈
  const f3 = createFinds({}, () => .1);
  f3.step({ m: M, x: 0, z: 0, h: 20, day, onFoot: true, now: 0 });
  assert.equal(f3.step({ m: M, x: 0, z: 0, h: 20, day, onFoot: true, now: 600e3 }), null, 'a long gap counts as 2 s');
}
// 아직 못 찾은 간식 먼저, 다 모으면 all 한 번, 그 뒤로는 또 찾음(first false)
{
  const sv = {}, f = createFinds(sv, () => .1);
  const got = [];
  for (let d = 1; d <= 9; d++) { const e = run(f, { day: 'd' + d }, 60, d * 1e7); got.push(e); }
  assert.deepEqual(got.slice(0, 8).map(e => e.first), Array(8).fill(true));
  assert.equal(new Set(got.slice(0, 8).map(e => e.snack.id)).size, 8, 'each night a new snack until all are found');
  assert.deepEqual(got.map(e => e.all), [false, false, false, false, false, false, false, true, false]);
  assert.equal(got[8].first, false);
  assert.ok(f.progress().done);
  const bad = { finds: { snacks: [1], nights: 'x' } }; createFinds(bad); assert.deepEqual(bad.finds, { snacks: {}, nights: {} });
}
// 실제 확률로 평균: 시장에서 대략 100초
{
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let sum = 0, n = 0;
  for (let k = 0; k < 400; k++) { const f = createFinds({}, rnd); let t = 0, ev = null; for (; t < 3600 && !ev; t++) ev = f.step({ m: M, x: 0, z: 0, h: 20, day, onFoot: true, now: t * 1000 }); sum += t; n++; }
  const avg = sum / n; assert.ok(avg > 70 && avg < 140, 'mean wait ' + avg.toFixed(0) + ' s');
}

// 3. 게임: 실제 city-discovery, 부평깡통시장 야시장 20시(KST)
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
let T = Date.parse('2026-12-14T20:00:00+09:00'); Date.now = () => T;
const el = () => ({ classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {} });
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
const timers = []; globalThis.setTimeout = f => (timers.push(f), timers.length); globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} });
globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
const [mx, mz] = toXZ(35.1016, 129.0262);
const G = { st: { pos: { x: mx, z: mz }, mode: 'walk' }, env: { tod: 'night' }, weather: { mode: 'clear' }, heightAt: () => 0, traffic: { riding: null, agents: [] } };
const all = [], paid = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: () => {} });
const R0 = Math.random; Math.random = () => .1;
let ev = null; for (let i = 0; i < 120 && !ev; i++) { T += 500; ev = cd.checkFinds(mx + 30, mz); }
Math.random = R0;
assert.ok(ev?.first, 'found a stall in the open Busan night market');
const tx = all.find(m => m.includes('야시장 간식 도장:'));
assert.equal(tx, `${ev.snack.icon} 야시장 간식 도장: ${ev.snack.name} 노점을 찾았어요 (1/8) +${FIND_REWARD.snack[0]} XP`);
assert.deepEqual(paid.at(-1), FIND_REWARD.snack);
const saved = JSON.parse(mem.get([...mem.keys()].find(k => mem.get(k).includes('"finds"'))));
assert.ok(saved.finds.snacks[ev.snack.id] && saved.finds.nights['busan-bupyeong'] === '2026-12-14');
const card = cd.findsCard(T);
assert.equal(card.title, '🍢 야시장 간식 도장 (1/8)');
assert.ok(card.desc.includes(`✅ ${ev.snack.icon} <span>${ev.snack.name}</span>`) && card.desc.includes('✅ 오늘 밤 찾음') && card.desc.includes('<span>남부시장 야시장</span>'), card.desc);
assert.equal(typeof card.go, 'function');
// 운전 중, 다음 시장 밖, 낮에는 없음
Math.random = () => .1;
G.st.mode = 'drive'; T = Date.parse('2026-12-15T20:00:00+09:00'); for (let i = 0; i < 120; i++) { T += 500; assert.equal(cd.checkFinds(mx, mz), null); }
G.st.mode = 'walk'; T = Date.parse('2026-12-15T15:00:00+09:00'); for (let i = 0; i < 120; i++) { T += 500; assert.equal(cd.checkFinds(mx, mz), null); }
T = Date.parse('2026-12-15T21:00:00+09:00'); for (let i = 0; i < 120; i++) { T += 500; assert.equal(cd.checkFinds(mx + 400, mz), null, 'outside the market'); }
Math.random = R0;

// 4. 연결: 0.5 s 폴, J 카드
const cdSrc = rd('public/journey/city-discovery.js'), qs = rd('public/quests/quests.js');
assert.ok(cdSrc.includes('safe.checkLegend(G.st.pos.x, G.st.pos.z); safe.checkFinds(G.st.pos.x, G.st.pos.z); safe.checkWeek('));
assert.ok(qs.includes("if (cd.findsCard) { const v = cd.findsCard(); addCard(v.got, v.title, v.desc, v.go ? [['🍢 야시장으로', () => { toggle(false); v.go(); }]] : []); }"));
for (const s of [rd('public/journey/finds-core.js'), cdSrc, qs]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

// 5. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
for (const s of SNACKS) {
  const a = tr(`${s.icon} 야시장 간식 도장: ${s.name} 노점을 찾았어요 (1/8) +30 XP`), b = tr(`${s.icon} 오늘 밤 ${s.name} 노점을 또 찾았어요 +10 XP`), c = tr(s.name);
  for (const x of [a, b, c]) assert.ok(!/[가-힣]/.test(x), x);
  assert.ok(a.includes(c + ' stall') && b.includes(c + ' stall'), 'snack name translated, not romanised: ' + a);
}
assert.equal(tr('🍢 야시장 간식 도장 (3/8)'), '🍢 Night market snack stamps (3/8)');
assert.equal(tr('🏆 야시장 간식 도장 8개 모두! +200 XP, 2,000원'), '🏆 All 8 night market snack stamps! +200 XP, 2,000 won');
for (const s of ['✅ 오늘 밤 찾음', '🔎 지금 열림', '(시장마다 하룻밤 한 번)', '야시장이 열린 19시 뒤 시장 안을 걸으면 가끔 간식 노점을 찾아요']) assert.ok(!/[가-힣]/.test(tr(s)), s);

console.log(`[PASS] night market finds: ${SNACKS.length} generic street snacks (none shared with the night bites stalls); open market, after ${FIND_AFTER_H} h, on foot within ${FIND_R} m: a ${FIND_P * 100}% roll every ${ROLL_S} s (mean wait about 100 s), once per market per night, new snacks first, all-8 bonus once; real city-discovery in Busan Bupyeong at 20:00 KST gives the stamp toast, reward, save and J card; nothing when driving, by day or outside; English names translated, not romanised`);
process.exit(0);
