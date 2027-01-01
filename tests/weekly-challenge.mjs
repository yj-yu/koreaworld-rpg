// 주간 지역 도전: KST ISO 주(월요일 0시 바뀜, 53주 해), 주 이름만으로 정해지는 과제 3개와 버스 도시, 그 주에 새로 한 것만(고유 열쇠, 누적값 차이,
// 그 주 값), 주가 바뀌면 비움, 과제마다 한 번 보상 + 3개 모두 보너스, 게임 판정(버스 타기, 장날, 야시장, 해돋이, 역 출입구, 이동 거리, 엽서, 투어),
// 원래 도장 기록은 그대로, J 창 카드(새 과제 날짜), 영어
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { isoWeek, pickWeek, createWeekly, POOL, BUS_CITIES, WEEK_REWARD } = await import('../public/journey/challenge-core.js');
const KST = (y, m, d, h = 12, mi = 0) => Date.UTC(y, m - 1, d, h - 9, mi);

// 1. ISO 주(KST)
const wk = (...a) => isoWeek(KST(...a)).key;
assert.equal(wk(2026, 12, 12), '2026-W50');
assert.equal(wk(2026, 12, 13, 23, 59), '2026-W50', 'Sunday 23:59 KST');
assert.equal(wk(2026, 12, 14, 0, 0), '2026-W51', 'Monday 00:00 KST');
assert.equal(wk(2027, 1, 1), '2026-W53', '2026 has 53 weeks'); assert.equal(wk(2027, 1, 4), '2027-W01');
assert.equal(wk(2021, 1, 3), '2020-W53'); assert.equal(wk(2024, 12, 30), '2025-W01');
const w50 = isoWeek(KST(2026, 12, 12));
assert.equal(w50.start, KST(2026, 12, 7, 0)); assert.equal(w50.end, KST(2026, 12, 14, 0)); assert.deepEqual(w50.endDate, [2026, 12, 14]);

// 2. 고르기: 결정적, 서로 다름, 한 해 안에 모든 과제와 모든 버스 도시가 나옴
assert.deepEqual(pickWeek('2026-W50'), pickWeek('2026-W50'));
assert.ok(POOL.every(p => p[0] !== 'quiz'), 'only repeatable tasks');
const seenT = new Set(), seenC = new Set();
let differ = 0, prev = null;
for (let w = 1; w <= 53; w++) {
  const p = pickWeek(`2026-W${String(w).padStart(2, '0')}`);
  assert.equal(p.ids.length, 3); assert.equal(new Set(p.ids).size, 3); assert.ok(BUS_CITIES.includes(p.city));
  p.ids.forEach(i => seenT.add(i)); seenC.add(p.city); if (prev && prev.join() !== p.ids.join()) differ++; prev = p.ids;
}
assert.equal(seenT.size, POOL.length, 'every task appears in a year'); assert.equal(seenC.size, BUS_CITIES.length); assert.ok(differ > 45, 'weeks vary');

// 3. 기록: 고유 열쇠, 누적값 차이, 그 주 값, 한 번만 끝남, 주가 바뀌면 비움
{
  const saved = {}, W = createWeekly(saved), t0 = KST(2026, 12, 9);
  assert.equal(W.sync(t0), true); assert.equal(W.sync(t0 + 36e5), false);
  assert.deepEqual(saved.week.ids, pickWeek('2026-W50').ids);
  saved.week.ids = ['market', 'trips', 'tour'];
  assert.equal(W.mark('bus', 'x', t0), null, 'not this week');
  assert.equal(W.mark('market', 'a@1', t0), null); assert.equal(W.mark('market', 'a@1', t0), null, 'same key');
  const f1 = W.mark('market', 'b@1', t0); assert.equal(f1.task.id, 'market'); assert.equal(f1.all, false);
  assert.equal(W.mark('market', 'c@1', t0), null, 'once');
  assert.equal(W.report('trips', 120, t0), null, 'baseline'); assert.equal(W.report('trips', 169, t0), null);
  assert.equal(W.report('trips', 170, t0).task.id, 'trips');
  const f3 = W.report('tour', 1, t0); assert.equal(f3.all, true); assert.equal(saved.week.all, t0);
  assert.deepEqual(W.tasks().map(t => [t.id, t.got, t.done]), [['market', 2, true], ['trips', 50, true], ['tour', 1, true]]);
  assert.equal(W.sync(KST(2026, 12, 14, 0, 1)), true, 'new week');
  assert.equal(saved.week.key, '2026-W51'); assert.deepEqual(saved.week.done, {}); assert.deepEqual(saved.week.keys, {});
}

// 4. 게임
const el = () => { const cls = new Set(); return { classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, setAttribute() {}, style: {}, innerHTML: '', dataset: {} }; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => { fn(); return 0; }; globalThis.clearTimeout = () => {};
let poll = null; globalThis.setInterval = (fn, ms) => { if (ms === 500) poll = fn; return { unref() {} }; };
const warns = []; const cw = console.warn; console.warn = (...a) => warns.push(a.join(' '));
const RD = Date.now; let clock = KST(2026, 12, 9, 10); Date.now = () => clock;
let riding = null;
const env = { tod: 'noon' }, st = { mode: 'walk', onGround: true, camYaw: 0, pos: { x: 0, z: 0 } };
const G = { st, env, map: { dest: null }, heightAt: () => 0 };
Object.defineProperty(G, 'traffic', { get: () => ({ riding }) });
Object.defineProperty(G, 'weather', { get: () => ({}) });
const toasts = [], rewards = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, reward: (x, w) => rewards.push([x, w]) });
const Wk = cd.weekly.state;
assert.equal(Wk.key, '2026-W50'); assert.deepEqual(Wk.ids, pickWeek('2026-W50').ids);
const setWeek = (ids, city = '대구') => { Wk.ids = ids; Wk.city = city; Wk.done = {}; Wk.keys = {}; Wk.base = {}; Wk.val = {}; Wk.all = 0; Wk.sub = {}; Wk.key = Wk.key; };
const { CITY_DATA } = await import('../public/journey/city-data.js');
const cityXZ = id => { const c = CITY_DATA.cities.find(w => w.id === id); return toXZ(c.lat, c.lon); };
const go = (x, z) => { st.pos.x = x; st.pos.z = z; poll(); };
try {
  // 버스(대구에서 300 m), 장날 2곳, 야시장
  setWeek(['bus', 'market', 'night']);
  const [dx, dz] = cityXZ('대구');
  riding = { lineNo: '503' };
  for (let i = 0; i <= 8; i++) go(dx + i * 50, dz);
  riding = null;
  assert.ok(toasts.includes(`🏅 주간 도전 완료: 대구에서 버스 300 m 넘게 탔어요 +${WEEK_REWARD.task[0]} XP`));
  assert.ok(rewards.some(r => r[0] === WEEK_REWARD.task[0] && r[1] === WEEK_REWARD.task[1]));
  assert.ok(Wk.sub.bus.pass['대구'] && JSON.parse(mem.get('koreaCityStamps')).pass['대구'], 'weekly copy and the real pass stamp (normal feature) both set');
  // 진짜 패스 칸이 이미 찍힌 도시라도 다음 주(여기선 비운 기록) 버스 과제는 다시 셈
  setWeek(['bus', 'market', 'night']); const nb = toasts.length;
  riding = { lineNo: '503' }; for (let i = 0; i <= 8; i++) go(dx + i * 50, dz + 400); riding = null;
  assert.equal(toasts.slice(nb).filter(t => t.startsWith('🏅 주간 도전 완료: 대구에서 버스')).length, 1, 'repeatable even with the pass stamp already there');
  const { MARKET_DATA } = await import('../public/journey/market-data.js');
  const { createMarketCore } = await import('../public/journey/market-core.js');
  const mc = createMarketCore(MARKET_DATA, toXZ);
  let day = 0, pair = null;
  // 이 주(12월 7 ~ 13일) 안에서 장이 둘 넘게 서는 날, 장 서는 시간
  for (let d = 7; d <= 13 && !pair; d++) { const t = KST(2026, 12, d, mc.hours[0] + 1); const l = mc.today(t); if (l.length >= 2) { day = d; pair = l.slice(0, 2); } }
  assert.ok(pair, 'a day this week with two markets');
  clock = KST(2026, 12, day, mc.hours[0] + 1); assert.equal(isoWeek(clock).key, '2026-W50');
  const n0 = toasts.length;
  go(pair[0].x + 30, pair[0].z); go(pair[0].x + 30, pair[0].z);
  assert.equal(toasts.slice(n0).filter(t => t.startsWith('🏅')).length, 0, 'one market so far');
  clock += 36e5; go(pair[0].x - 30, pair[0].z);
  assert.equal((Wk.keys.market || []).length, 1, 'the same market again is still one place');
  go(pair[1].x, pair[1].z + 30);
  assert.equal(toasts.filter(t => t.startsWith('🏅 주간 도전 완료: 🧺')).length, 1, 'two market days');
  // 야시장(부산, 매일 19:30 ~ 23:30)
  clock = KST(2026, 12, 11, 20); const { NIGHT_MARKETS } = await import('../public/journey/night-market.js');
  const bp = NIGHT_MARKETS.find(m => m[0] === 'busan-bupyeong'), [nx, nz] = toXZ(bp[3], bp[4]);
  go(nx + 100, nz);
  assert.ok(toasts.includes(`🏅 주간 도전 완료: 🏮 열린 시간에 야시장 들르기 +${WEEK_REWARD.task[0]} XP`));
  assert.ok(toasts.includes(`🏆 이번 주 도전 3개 모두! +${WEEK_REWARD.all[0]} XP, ${WEEK_REWARD.all[1].toLocaleString()}원`)); assert.ok(rewards.some(r => r[0] === WEEK_REWARD.task[0] + WEEK_REWARD.all[0] && r[1] === WEEK_REWARD.task[1] + WEEK_REWARD.all[1]));
  assert.equal(Wk.keys.market?.length, 2, `market keys ${JSON.stringify(Wk.keys.market)}`);

  // 해돋이(주간 따로 둔 기록), 역 5곳(걷기만), 이동 거리, 엽서, 투어
  setWeek(['sun', 'metro', 'trips']);
  const S = cd.weekly.saved;
  // 이동 거리는 이번 주 처음 본 값이 기준. 아래에서 정동진(강릉 도장, d1a4b35d2)과 부산을 오가는 것도 도시 사이 이동이라 그 전에 확인
  poll(); const k0 = Wk.base.trips; assert.ok(Number.isFinite(k0), 'baseline taken at first sight this week'); S.trips.km = k0 + 49; poll(); assert.ok(!Wk.done.trips); S.trips.km = k0 + 50.5; poll();
  assert.ok(Wk.done.trips && !Wk.all, 'trips 50 km from the week baseline');
  const jd = cd.sun.spots.find(s => s.name === '정동진'); env.tod = 'morning'; st.camYaw = -Math.PI / 2;
  for (let i = 0; i < 3; i++) go(jd.x + 30, jd.z);
  assert.ok(toasts.includes(`🏅 주간 도전 완료: 🌅 바닷가에서 해돋이나 해넘이 보기 +${WEEK_REWARD.task[0]} XP`));
  assert.ok(S.sun['정동진'], 'the real sunrise stamp also landed (normal feature, same walk)');
  env.tod = 'noon';
  const busan = cd.metro.stations.filter(s => s.city === '부산').slice(0, 6);
  st.mode = 'drive'; go(busan[0].ent[0][0], busan[0].ent[0][1]); assert.ok(!(Wk.keys.metro || []).length, 'driving does not count'); st.mode = 'walk';
  for (const s of busan.slice(0, 5)) { go(s.ent[0][0], s.ent[0][1]); }
  assert.equal(Wk.keys.metro.length, 5, 'metro keys ' + JSON.stringify(Wk.keys.metro));
  assert.ok(toasts.includes(`🏅 주간 도전 완료: 🚇 지하철역 5곳 출입구 지나기 +${WEEK_REWARD.task[0]} XP`));
  assert.ok(Wk.all, 'all three');
  setWeek(['post', 'tour', 'bus'], '부산');
  S.post = { a: 3 }; poll(); S.post.b = 2; poll(); assert.ok(Wk.done.post, 'two more postcards');
  S.tour = { done: { 'x': KST(2026, 11, 30) } }; poll(); assert.ok(!Wk.done.tour, 'tour finished last week does not count');
  S.tour.done.y = clock; poll(); assert.ok(Wk.done.tour);
  // 카드
  const card = cd.weekCard(clock);
  assert.equal(card.title, '📅 이번 주 지역 도전 (2/3)');
  assert.ok(card.desc.includes('✅ <span>📮 엽서 2장 저장</span> 2/2') && card.desc.includes('⬜ <span>🚌 부산에서 버스 300 m 넘게 타기</span> 0/1'), card.desc);
  assert.ok(card.desc.endsWith('🔄 새 과제: 12월 14일 월요일 0시 (한국 시간)'));
  // 다음 주: 새 과제로 바뀜
  clock = KST(2026, 12, 14, 9); poll();
  assert.equal(cd.weekly.state.key, '2026-W51'); assert.deepEqual(cd.weekly.state.ids, pickWeek('2026-W51').ids);
  assert.equal(cd.weekCard(clock).title, '📅 이번 주 지역 도전 (0/3)'); assert.ok(cd.weekCard(clock).desc.endsWith('12월 21일 월요일 0시 (한국 시간)'));
  assert.equal(JSON.parse(mem.get('koreaCityStamps')).week.key, '2026-W51', 'saved');
} finally { Date.now = RD; }
assert.deepEqual(warns, []); console.warn = cw;
assert.ok(fs.readFileSync(path.join(ROOT, 'public/quests/quests.js'), 'utf8').includes('if (cd.weekCard) {'));

// 5. 영어
const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ictx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/i18n/i18n.js'), 'utf8'), ictx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
const rowsTxt = [...cd.weekCard(KST(2026, 12, 9)).desc.matchAll(/<span>([^<]+)<\/span>/g)].map(m => m[1]);
const wt = [];
for (const c of BUS_CITIES) { tr(`🚌 ${c}에서 버스 300 m 넘게 타기`); wt.push(`🚌 ${c}에서 버스 300 m 넘게 타기`, `🏅 주간 도전 완료: ${c}에서 버스 300 m 넘게 탔어요 +50 XP`); }
for (const x of [...toasts.filter(t => /^🏅|^🏆/.test(t)), ...rowsTxt, ...wt, '📅 이번 주 지역 도전 (2/3)', '🔄 새 과제: 12월 14일 월요일 0시 (한국 시간)']) assert.ok(!/[가-힣]/.test(tr(x)), `${x} => ${tr(x)}`);
assert.equal(tr('🏅 주간 도전 완료: 인천에서 버스 300 m 넘게 탔어요 +50 XP'), '🏅 Weekly challenge done: rode a bus for over 300 m in Incheon +50 XP');
console.log(`[PASS] weekly challenge: KST ISO weeks (Mon 00:00, 53-week years), 3 tasks + bus city fixed by the week key, every task and city within a year, only this week's progress (keys, deltas, values), reset on a new week, task and all-three rewards, game detection (bus, market days, night market, sunrise, 5 stations on foot, 50 km, postcards, tour this week), card with the reset date, English ("${tr('📅 이번 주 지역 도전 (2/3)')}")`);
