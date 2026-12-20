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
assert.ok(j.cities === 1 && j.total === total && j.foodTotal === 16 && j.photoTotal === 9 && j.railTotal === 39, JSON.stringify(j));
const card = cd.summaryCard();
assert.equal(card.title, '🗺️ 전국 여행 요약');
assert.ok(card.got && card.desc.includes(`🎫 도시 1/${total}`) && card.desc.includes(`🧭 도시 사이 약 ${km0} km (1번 이동, 직선 추정)`));
const txt = cd.shareText();
assert.equal(txt, `🧭 내 전국 여행: 도시 1/${total}, 맛 지도 ${j.food}/16, 사진 명소 0/9, 철도 역 ${j.rail}/39, 도시 사이 약 ${km0} km (추정)`);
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
assert.equal(en, `🧭 My trip around Korea: cities 1/${total}, food map ${j.food}/16, photo spots 0/9, rail stops ${j.rail}/39, about ${km0} km between cities (estimated)`);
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

// 4. 퀘스트 창 고리
const qs = readFileSync(new URL('public/quests/quests.js', root), 'utf8');
assert.ok(qs.includes("if (cd.summaryCard) { const j = cd.summaryCard(); addCard(j.got, j.title, j.desc, [['📋 공유 문구 복사', () => cd.copyShare()]]); }"));
console.log(`[PASS] journey summary: counts, ${km0} km Seoul > Busan from the teleport origin (straight, estimated), share text in Korean and English, clipboard with fallbacks`);
