import { RAIL_DATA } from '../public/journey/rail-data.js';
const railCount = RAIL_DATA.stations.length;
// 전국 여행 요약 카드: 도시 사이 이동 거리 기록(trip-core.js), 요약 수(도시, 맛 지도, 사진 명소, 철도 역), 공유 문구와 클립보드 복사(네트워크 없음),
// 영어 화면 번역, 퀘스트 창 카드 고리
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const { createTripLog, MIN_LEG_M } = await import('../public/journey/trip-core.js');

// 1. 이동 기록
let S = {}, T = createTripLog(S);
assert.equal(T.step(0, 0, 'seoul'), null, 'first place: anchor only');
assert.equal(T.step(3000, 0, 'seoul'), null, 'same place: anchor moves');
assert.equal(T.step(50e3, 0, null), null, 'countryside: nothing');
const leg = T.step(103000, 0, '부산');
assert.ok(Math.abs(leg.km - 100) < 1e-9, 'straight line from the last point in Seoul');
assert.deepEqual([S.trips.km, S.trips.n], [100, 1]);
assert.equal(T.step(103000 + MIN_LEG_M - 10, 0, '경남 양산시'), null, 'short hop over a border: not counted');
assert.equal(T.n, 1);
T.step(0, 0, 'seoul'); assert.equal(T.n, 2);
S = { trips: 'bad' }; T = createTripLog(S); assert.deepEqual(S.trips, { km: 0, n: 0, at: null }, 'corrupt save reset');
T.seed(1, 2, 'seoul'); T.seed(9, 9, 'x'); assert.deepEqual(S.trips.at, [1, 2, 'seoul'], 'seed only once');

// An old or partial travel log can have distance but no trip count. Do not
// poison the next save or lose valid totals when a position is unavailable.
{
  const prior = { trips: { km: 24.6, at: ['old', 0, 'seoul'], extra: 9 } };
  const t = createTripLog(prior);
  assert.deepEqual(prior.trips, { km: 24.6, n: 0, at: null, extra: 9 });
  t.seed(NaN, 1, 'seoul');
  assert.equal(t.saved.at, null);
  t.seed(0, 0, 'seoul');
  for (const [x, z, ctx] of [[NaN, 0, 'seoul'], [10000, Infinity, '부산'], [11000, 0, undefined]]) {
    assert.equal(t.step(x, z, ctx), null);
  }
  assert.deepEqual(t.saved.at, [0, 0, 'seoul']);
  assert.deepEqual(t.step(12000, 0, '인천'), { km: 12 });
  assert.deepEqual(JSON.parse(JSON.stringify(prior)).trips, { km: 36.6, n: 1, at: [12000, 0, '인천'], extra: 9 });
}

// 2. 화면: DOM, 시계, 클립보드 흉내
const els = [], timers = [];
const el = () => { const e = { classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, style: {}, innerHTML: '', remove() {}, select() {} }; els.push(e); return e; };
let execOk = false;
globalThis.document = { createElement: el, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, execCommand: () => execOk };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => (timers.push(fn), timers.length); globalThis.clearTimeout = () => {};
// The 500 ms poll records journeys. A separate quiz timer is installed later.
let poll = null;
globalThis.setInterval = (fn, ms) => { if (ms === 500) poll = fn; return { unref() {} }; };
const clip = [];
Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText: async t => { clip.push(t); } } }, configurable: true, writable: true });
const O = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const toasts = [];
// 시청에서 막 순간이동해 부산에 내린 순간 모듈을 받음: 출발점이 첫 자리
const G = { st: { pos: { x: 0, z: 0 }, tpFrom: [100, 200, performance.now()] }, env: { tod: 'noon' } };
const { createCityDiscovery, STORE_KEY } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G });
const busan = cd.core.cities.find(c => c.id === '부산'), bx = busan.regions[0].x, bz = busan.regions[0].z;
G.st.pos = { x: bx, z: bz }; poll();
const km0 = Math.round(Math.hypot(bx - 100, bz - 200) / 1e3);
assert.equal(cd.trips.n, 1, 'Seoul to Busan counted from the teleport origin');
assert.equal(cd.journeySummary().km, km0);
assert.ok(km0 > 300 && km0 < 360, 'Seoul city hall to Busan about 325 km straight: ' + km0);
assert.equal(JSON.parse(mem.get(STORE_KEY)).trips.n, 1, 'saved');
poll(); assert.equal(cd.trips.n, 1, 'staying: no new leg');
// 도장 몇 개
cd.tick(bx, bz); cd.tick(busan.spots[0].x, busan.spots[0].z);
// Count distinct destinations from the atlas, including Buyeo, separately
// from what the card, travel log and both clipboard languages report.
const { CITY_DATA } = await import('../public/journey/city-data.js');
const ids = new Set(CITY_DATA.cities.map(c => c.id));
const total = ids.size;
assert.equal(total, CITY_DATA.cities.length, 'no duplicate destinations');
assert.ok(total >= 64 && ids.has('충남 부여군'), 'include Buyeo after splitting the pagoda out of Boryeong');
const j = cd.journeySummary();
assert.ok(j.cities === 1 && j.total === total && j.foodTotal === 16 && j.photoTotal === 9 && j.railTotal === railCount, JSON.stringify(j));
const card = cd.summaryCard();
assert.equal(card.title, '🗺️ 전국 여행 요약');
assert.ok(card.got && card.desc.includes(`🎫 도시 1/${total}`) && card.desc.includes(`🧭 도시 사이 약 ${km0} km (1번 이동, 직선 추정)`));
const txt = cd.shareText();
assert.equal(txt, `🧭 내 전국 여행: 도시 1/${total}, 맛 지도 ${j.food}/16, 사진 명소 0/9, 철도 역 ${j.rail}/${railCount}, 도시 사이 약 ${km0} km (추정)`);
assert.ok(!/https?:/.test(txt), 'no link, no network');
// 복사: 클립보드, 실패하면 textarea + execCommand, 그것도 안 되면 문구를 알림에
assert.equal(await cd.copyShare(), txt); assert.deepEqual(clip, [txt]); assert.equal(toasts.at(-1), '📋 여행 요약을 복사했어요');
globalThis.navigator = {}; execOk = true; await cd.copyShare(); assert.equal(toasts.at(-1), '📋 여행 요약을 복사했어요', 'execCommand fallback');
execOk = false; await cd.copyShare(); assert.equal(toasts.at(-1), '📋 복사하지 못했어요: ' + txt);

// 3. 영어 화면: 카드 조각, 공유 문구(영어로 복사), 알림
const dict = JSON.parse(readFileSync(new URL('public/i18n/en.json', root), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(readFileSync(new URL('public/i18n/i18n.js', root), 'utf8'), ctx);
await win.__i18n.enable();
const left = [];
for (const p of [card.title, ...card.desc.split(/<[^>]+>/), '📋 공유 문구 복사', '📋 여행 요약을 복사했어요']) if (/[가-힣]/.test(p) && /[가-힣]/.test(win.__i18n.tr(p))) left.push(p);
assert.deepEqual(left, []);
globalThis.__i18n = win.__i18n;
const en = cd.shareText();
assert.equal(en, `🧭 My trip around Korea: cities 1/${total}, food map ${j.food}/16, photo spots 0/9, rail stops ${j.rail}/${railCount}, about ${km0} km between cities (estimated)`);
delete globalThis.__i18n;
// 큰 수(쉼표)도 번역됨
assert.equal(win.__i18n.tr('🧭 도시 사이 약 1,234 km (12번 이동, 직선 추정)'), '🧭 About 1,234 km between cities (12 trips, straight line, estimated)');

// A visit to the newly counted site must affect the numerator too.
const pagoda = cd.core.cities.find(c => c.id === '충남 부여군').spots.find(s => s.name === '부여 무량사 오층석탑');
cd.tick(pagoda.x, pagoda.z);
assert.ok(cd.core.saved.spots[pagoda.id]);
assert.ok(cd.shareText().includes(`도시 2/${total}`));
assert.equal(cd.journeySummary().cities, 2);

// Only the age at the start of the lazy import matters for the first trip.
// Neither a slow download nor a second poll should lose or duplicate it.
for (const [ageAtRequest, legs] of [[200, 1], [6000, 0]]) {
  mem.clear();
  const requestedAt = performance.now() - 10000;
  const st = { pos: { x: bx, z: bz }, tpFrom: [100, 200, requestedAt - ageAtRequest] };
  const first = createCityDiscovery({ toast() {}, toXZ, G: { st }, requestedAt });
  first.checkTrip(bx, bz);
  first.checkTrip(bx, bz);
  assert.equal(first.trips.n, legs);
  assert.equal(first.journeySummary().km, legs ? km0 : 0);
}

// A journey code moves the log, not the player. An unrelated origin must
// neither finish a leg on the first poll nor survive a save and reload.
{
  const { encode, decode } = await import('../public/journey/save-code.js');
  const trip = { km: 42.3, n: 2, at: [bx, bz, '부산'] };
  const code = await encode({ trips: trip });
  assert.deepEqual((await decode(code)).data.trips, trip, 'the transfer format retains its origin');
  for (const mode of ['startup', 'merge', 'replace']) {
    mem.clear();
    if (mode === 'startup') mem.set(STORE_KEY, JSON.stringify({ trips: trip }));
    const st = { pos: { x: 0, z: 0 } };
    const next = createCityDiscovery({ toast() {}, toXZ, G: { st } });
    if (mode !== 'startup') {
      assert.ok((await next.importCode(code, mode)).ok);
      assert.equal(JSON.parse(mem.get(STORE_KEY)).trips.at, null);
    }
    const week = next.weekly.state;
    week.ids = ['trips', 'market', 'post'];
    week.base.trips = trip.km;
    for (let i = 0; i < 2; i++) assert.equal(next.checkTrip(0, 0), null, mode);
    next.checkWeek(0, 0);
    assert.equal(week.val.trips, 0);
    assert.ok(!week.done.trips, 'importing cannot finish the weekly distance task');
    assert.deepEqual(next.trips.saved, { ...trip, at: [0, 0, 'seoul'] });
    const leg = next.checkTrip(bx, bz);
    assert.equal(leg.km, Math.hypot(bx, bz) / 1000);
    assert.equal(next.checkTrip(bx, bz), null);
    assert.equal(next.trips.n, 3);
    next.checkWeek(bx, bz);
    assert.ok(week.done.trips, 'the real trip still qualifies');
    assert.equal(next.trips.km, Math.round((trip.km + leg.km) * 10) / 10);
    const reload = createCityDiscovery({ toast() {}, toXZ, G: { st } });
    assert.equal(reload.checkTrip(0, 0), null);
    assert.equal(reload.trips.km, next.trips.km);
    assert.equal(reload.trips.n, 3);
  }

  // A recent, real departure in this session takes precedence over a
  // different point stored last time, even when the latter is the destination.
  mem.set(STORE_KEY, JSON.stringify({ trips: trip }));
  const st = { pos: { x: bx, z: bz }, tpFrom: [100, 200, performance.now()] };
  const current = createCityDiscovery({ toast() {}, toXZ, G: { st } });
  assert.equal(Math.round(current.checkTrip(bx, bz).km), km0);
  assert.equal(current.trips.n, 3);
  assert.equal(current.checkTrip(bx, bz), null);
  assert.ok((await current.importCode(await encode({ trips: { ...trip, at: [0, 0, 'seoul'] } }), 'merge')).ok);
  assert.deepEqual(current.trips.saved.at, [bx, bz, '부산'], 'keep the last actual local position');
  assert.equal(current.checkTrip(bx, bz), null);
  assert.equal(current.trips.n, 3);
}

// Slow searches can span several position polls. The origin is invalidated
// on arrival, even when a second jump has the same coarse clock reading.
for (const kind of ['search', 'spawn']) {
  mem.clear();
  const st = { pos: { x: 0, z: 0 } };
  const now = performance.now();
  const current = createCityDiscovery({ toast() {}, toXZ, G: { st } });
  current.checkTrip(0, 0);
  current.checkTrip(0, 0);
  st.tpFrom = [0, 0, now, kind];
  assert.equal(current.checkTrip(bx, bz), null);
  assert.equal(current.checkTrip(bx, bz), null);
  assert.equal(current.trips.km, 0);
  st.tpFrom = [bx, bz, now, 'travel'];
  assert.ok(current.checkTrip(0, 0));
  assert.equal(current.trips.n, 1);
  st.tpFrom = [0, 0, now, kind];
  assert.equal(current.checkTrip(bx, bz), null);
  assert.equal(current.trips.n, 1);
  const lazy = createCityDiscovery({ toast() {}, toXZ, G: { st } });
  assert.equal(lazy.checkTrip(bx, bz), null);
  assert.equal(lazy.trips.n, 1);
}

// 4. 퀘스트 창 고리
const qs = readFileSync(new URL('public/quests/quests.js', root), 'utf8');
assert.ok(qs.includes("if (cd.summaryCard) { const j = cd.summaryCard(); addCard(j.got, j.title, j.desc, [['📋 공유 문구 복사', () => cd.copyShare()]]); }"));
console.log(`[PASS] journey summary: counts, ${km0} km Seoul > Busan from the teleport origin (straight, estimated), share text in Korean and English, clipboard with fallbacks`);
