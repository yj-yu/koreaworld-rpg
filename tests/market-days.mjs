// 오일장: 굽기 확인(korea.json o5 와 같음), 장날 규칙(KST 날짜 끝자리, 뉴스 앱과 같음), 노점 배치(도로 가장자리 안쪽),
// Verify the shared stall field opens once, detaches on departure and keeps the translated market card.
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import * as THREE from 'three';

const root = new URL('../', import.meta.url);
execFileSync(process.execPath, [fileURLToPath(new URL('scripts/bake-market-days.mjs', root)), '--check'], { stdio: 'pipe' });
const KR = JSON.parse(readFileSync(new URL('public/data/news/korea.json', root), 'utf8'));
const { MARKET_DATA } = await import('../public/journey/market-data.js');
const { createMarketCore, kstDay, PROP_R, DROP_R } = await import('../public/journey/market-core.js');
assert.deepEqual(MARKET_DATA.markets, KR.o5, 'same list as the news app');
assert.deepEqual(MARKET_DATA.hours, KR.mkt.h);
const O = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];

// 1. 장날 규칙: KST 날짜 % 10
const at = (y, mo, d, h = 10) => Date.UTC(y, mo - 1, d, h - 9); // KST 시각
const mc = createMarketCore(MARKET_DATA, toXZ);
const js = mc.markets.find(m => m.name === '정선 아리랑시장'), mr = mc.markets.find(m => m.name === '성남 모란 오일장'), hd = mc.markets.find(m => m.name === '하동 공설시장');
assert.ok(mc.isDay(js, at(2026, 12, 12)) && mc.isDay(js, at(2026, 12, 17)) && !mc.isDay(js, at(2026, 12, 13)));
assert.ok(mc.isDay(mr, at(2026, 12, 14)) && mc.isDay(mr, at(2026, 12, 9)));
assert.ok(mc.isDay(hd, at(2026, 12, 10)) && mc.isDay(hd, at(2026, 12, 30)), 'days 10, 20, 30 are digit 0');
assert.ok(mc.isDay(mc.markets.find(m => m.ds.includes(1)), at(2026, 12, 31)), 'day 31 is digit 1 (same as news.js)');
assert.equal(kstDay(Date.UTC(2026, 11, 11, 15, 30)).d, 12, 'KST: 11 Dec 15:30 UTC is the 12th');
for (let d = 1; d <= 30; d++) assert.ok(mc.today(at(2026, 11, d)).length >= 3, 'some market every day');
assert.ok(mc.open(at(2026, 12, 12, 9)) && !mc.open(at(2026, 12, 12, 17)) && !mc.open(at(2026, 12, 12, 7)));
assert.equal(mc.nearToday(js.x + 500, js.z, at(2026, 12, 12)), js);
assert.equal(mc.nearToday(js.x + 500, js.z, at(2026, 12, 13)), null);

// 2. 노점 배치: 도로 가장자리 안쪽(폭/2 - 1.4), 도로 방향으로
const road = { x: 10, z: 20, dx: 1, dz: 0, w: 12 };
const L = mc.layout(road);
assert.equal(L.length, 10);
for (const [x, z] of L) { assert.ok(Math.abs(Math.abs(z - 20) - 4.6) < 1e-9, 'offset inside the road edge'); assert.ok(Math.abs(x - 10) <= 2 * 4.6 + 1e-9); }
assert.ok(mc.layout({ ...road, w: 3 }).every(([, z]) => Math.abs(Math.abs(z - 20) - 2.2) < 1e-9), 'narrow road: minimum offset');

// 3. 화면
const timers = [];
const el = () => ({ classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, style: {}, innerHTML: '' });
globalThis.document = { createElement: el, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => (timers.push(fn), timers.length); globalThis.clearTimeout = () => {};
globalThis.setInterval = () => ({ unref() {} });
const scene = new THREE.Scene(), toasts = [], tps = [];
let roadQ = null;
const G = { st: { pos: { x: 0, z: 0 } }, env: { tod: 'noon' }, THREE, scene, heightAt: () => 300, streamer: { nearestRoad: (x, z, r) => (roadQ = [x, z, r], { x, z, dx: 0, dz: 1, w: 8 }) } };
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, teleport: (x, z, l) => tps.push([x, z, l]) });
const day = at(2026, 12, 12, 10), night = at(2026, 12, 12, 18), off = at(2026, 12, 13, 10);
// 멀리서(1 km): 알림만
cd.checkMarket(js.x + 1000, js.z, day);
assert.deepEqual(toasts, ['🧺 오늘은 정선 아리랑시장 장날 (2,7일장, 8~16시, 추정)']);
assert.equal(cd.stalls, null, 'no stalls beyond 700 m');
cd.checkMarket(js.x + 900, js.z, day); assert.equal(toasts.length, 1, 'toast once a day');
// 가까이: 노점
cd.checkMarket(js.x + PROP_R - 50, js.z, day);
assert.equal(cd.stalls?.m?.name, js.name);
assert.deepEqual(roadQ, [js.x, js.z, 250], 'road looked up at the market spot');
const st = cd.stalls; await st.up.ready; const rows = () => scene.userData.streetStalls?.field.rows ?? [];
assert.equal(rows().length, 10); assert.ok(rows().every(q => Math.abs(q.y - 300) < .05), 'on the ground');
assert.ok(new Set(rows().map(q => q.o.sell)).size > 4, 'they sell different things');
cd.checkMarket(js.x + PROP_R - 50, js.z, day); assert.equal(cd.stalls, st, 'built once');
// 멀어지면 치움
cd.checkMarket(js.x + DROP_R + 50, js.z, day);
assert.equal(cd.stalls, null); assert.equal(rows().length, 0, 'taken away');
// 장이 끝난 시각, 장날 아닌 날: 노점 없음
cd.checkMarket(js.x, js.z, night); assert.equal(cd.stalls, null, 'closed after 16:00');
cd.checkMarket(js.x, js.z, day); assert.ok(cd.stalls);
cd.checkMarket(js.x, js.z, night); assert.equal(cd.stalls, null, 'dropped when the market closes');
cd.checkMarket(js.x, js.z, off); assert.equal(cd.stalls, null); assert.equal(toasts.length, 1, 'no toast on a non-market day');
// 도로를 아직 못 찾으면(청크 전) 나중에 다시
G.streamer.nearestRoad = () => null; cd.checkMarket(js.x, js.z, day); assert.equal(cd.stalls, null);
// Streamed stalls are managed by the market module, not by the fallback renderer.
const pitches = [[js.x, js.z], [js.x + 3, js.z]];
let opened = true;
scene.userData.fiveDays = {
  today: () => null,
  open: name => opened && name === js.name ? pitches : null,
};
cd.checkMarket(js.x, js.z, day);
const borrowed = cd.stalls;
assert.equal(borrowed.at, pitches);
assert.equal(borrowed.n, pitches.length);
cd.checkMarket(js.x, js.z, day);
assert.equal(cd.stalls, borrowed, 'reuse the current streamed market');
opened = false;
cd.checkMarket(js.x, js.z, night);
assert.equal(cd.stalls, null, 'the streamed stall has no fallback display to release');
assert.equal(pitches.length, 2, 'market module retains ownership');
delete scene.userData.fiveDays;
// THREE 없는 환경이면 알림만
// 카드
const card = cd.marketCard(js.x + 3000, js.z, day);
assert.equal(card.title, '🧺 오늘 장 서는 곳 (12일)');
assert.ok(mc.today(day).every(m => card.desc.includes(`<span>${m.name}</span>`)));
assert.ok(card.desc.startsWith('<span>정선 아리랑시장</span>'));
assert.equal(mc.today(day).filter(m => card.desc.split('<details>')[0].includes(m.name)).length, 4);
card.go(); assert.equal(tps.at(-1)[2], '정선 아리랑시장', 'nearest market today');

// Use the real streamed lookup, keeping the stall names and shop ownership.
{
  const { createMarkets } = await import('../public/fivedays/markets.js');
  const index = JSON.parse(readFileSync(new URL('public/data/country/fivedays.json', root)));
  const directory = JSON.parse(readFileSync(new URL('public/data/market-directory.json', root))).rows;
  const world = createMarkets(index, () => assert.fail('visits do not load stall geometry'));
  const service = { today: world.onDate, open: () => null };
  scene.userData.fiveDays = service;
  const ledger = cd.core.saved, visits = () => cd.achieveCats().find(c => c.key === 'market').got;
  const noon = d => at(2026, 12, 10 + d, 12);
  const byName = name => mc.markets.find(m => m.name === name);
  const old = {};
  for (const m of mc.markets) {
    for (const digit of m.ds) {
      ledger.mktv = {};
      const active = cd.checkMarket(m.x, m.z, noon(digit));
      assert.deepEqual(Object.keys(ledger.mktv), [m.name], m.name);
      assert.equal(visits(), 1);
      if (active.name === m.name) continue;
      const variants = world.list.filter(stall => stall.name === active.name);
      assert.equal(variants.length, 1);
      const [stall] = variants;
      const source = directory.find(row => row[0] === m.name);
      assert.equal(source[1], stall.sido + ' ' + stall.county);
      assert.equal(source[2], stall.town);
      assert.deepEqual(stall.days, m.ds);
      assert.ok(Math.hypot(stall.x - m.x, stall.z - m.z) < 300);
      // Eonyang's two registered markets use one set of street stalls.
      if (!byName(active.name)) old[active.name] = ledger.mktv[m.name];
    }
  }
  assert.equal(Object.keys(old).length, 8);
  const { encode, decode, merge } = await import('../public/journey/save-code.js');
  const incoming = await decode(await encode({ mktv: { ...old, '언양공설시장': '2026-12-12' } }));
  ledger.mktv = merge({ mktv: { '간성전통시장': '2026-11-02' } }, incoming.data).mktv;
  assert.equal(visits(), 9);
  for (const name of ['간성전통시장', '동송전통시장', '영암5일시장']) {
    const m = byName(name);
    const next = cd.achieveCands(m.x, m.z, noon(m.ds[0])).find(c => c.key === 'market');
    assert.ok(!next.label.startsWith(name));
  }
  for (const m of mc.markets) cd.checkMarket(m.x, m.z, noon(m.ds[0]));
  assert.equal(visits(), mc.markets.length);
  assert.equal(ledger.mktv['언양공설시장'], '2026-12-12');
  for (const key of Object.keys(old)) assert.equal(ledger.mktv[key], old[key]);
  const m = byName('간성전통시장'), time = noon(m.ds[0]);
  const actual = world.onDate(m.x, m.z, 12, 300);
  for (const change of [{ name: 'another' }, { sido: '경기' }, { days: [2, 8] }, { x: m.x + 320 }]) {
    ledger.mktv = {};
    service.today = () => ({ ...actual, ...change });
    cd.checkMarket(m.x, m.z, time);
    assert.equal(visits(), 0, 'unverified nearby stalls must not stamp a catalogue market');
  }
  service.today = world.onDate;
  cd.weekly.sync(time);
  const week = cd.weekly.state;
  week.ids = ['market'];
  week.keys.market = [actual.name];
  cd.checkWeek(m.x, m.z, time);
  assert.deepEqual(week.keys.market, [actual.name], 'legacy weekly visit is not awarded again');
  week.keys.market = [];
  cd.checkWeek(m.x, m.z, time);
  assert.deepEqual(week.keys.market, [m.name]);
  delete scene.userData.fiveDays;
  cd.checkWeek(m.x, m.z, time);
  assert.deepEqual(week.keys.market, [m.name], 'unloading stalls cannot create a second visit');
  assert.ok(!week.done.market);
}

// 4. 영어 화면: 장 이름 모두, 알림, 카드
const dict = JSON.parse(readFileSync(new URL('public/i18n/en.json', root), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(readFileSync(new URL('public/i18n/i18n.js', root), 'utf8'), ctx);
await win.__i18n.enable();
const left = [];
const chk = s => { for (const q of String(s).split(/<[^>]+>/)) if (/[가-힣]/.test(q) && /[가-힣]/.test(win.__i18n.tr(q))) left.push(q); };
for (const m of mc.markets) { chk(m.name); chk(`🧺 오늘은 ${m.name} 장날 (${m.ds.map(d => d || 10).join(',')}일장, 8~16시, 추정)`); }
chk(card.title); chk(card.desc); chk('🧺 가장 가까운 장으로');
assert.deepEqual(left, [], 'Korean left: ' + left.slice(0, 8).join(' | '));
console.log(`[PASS] market days: ${mc.markets.length} five-day markets (korea.json o5, Herald K and SEMAS), KST day digit, toast once, 10 stalls on market hours, taken away after, card, English`);
