// 여행 돌아보기(public/journey/review-core.js): 도장을 모두 합쳐 50개면 J 창 카드가 열림(알림 한 번), 모두 이 기기 기록으로만:
// 다녀온 도시, 기차 거리(기차 여행 한 번마다 역 사이 직선, saved.railKm), 맛본 음식, 사진 명소, 본 축제, 가장 많이 돈 도시, 첫 도장 날짜와 올해 도장. 영어
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url), rd = p => readFileSync(new URL(p, root), 'utf8');
const { REVIEW_GOAL, STAMP_GROUPS, stampTotal, createRailLog, unlock, buildReview } = await import('../public/journey/review-core.js');
const { isReward } = await import('../public/journey/toast-level.js');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const kstYear = t => new Date(t + 9 * 36e5).getUTCFullYear();

// 1. core
assert.equal(REVIEW_GOAL, 50);
assert.deepEqual(STAMP_GROUPS, ['cities', 'spots', 'food', 'photo', 'view', 'legend', 'sun', 'rail']);
assert.equal(stampTotal({}), 0);
assert.equal(stampTotal({ cities: { a: 1, b: 0 }, spots: [1, 2], food: null, rail: { 부산역: 5 }, hero: { 부산: 3, 대구: 2 }, taste: { x: 1 }, festv: { y: 1 } }), 3, 'stamp groups and finished heroes only');
{
  const s = { railKm: 'bad' }, r = createRailLog(s);
  assert.deepEqual(s.railKm, { km: 0, n: 0 });
  r.add(12.34); r.add(0.18); r.add(-3); r.add(NaN); r.add(Infinity);
  assert.deepEqual(s.railKm, { km: 12.5, n: 2 });
  assert.equal(createRailLog(s).km, 12.5, 'kept');
}
{
  const s = { cities: Object.fromEntries(Array.from({ length: 49 }, (_, i) => ['c' + i, 1.7e12])) };
  assert.equal(unlock(s, 5), false); s.spots = { q: 1.7e12 };
  assert.equal(unlock(s, 5), true); assert.equal(s.review, 5); assert.equal(unlock(s, 6), false); assert.equal(s.review, 5);
  delete s.spots; assert.equal(buildReview(s, { cityTotal: 63 }).open, true, 'stays open once opened');
}
{
  // KST: 2026-12-31 15:30 UTC 는 한국 2027년
  const a = Date.UTC(2025, 5, 1), b = Date.UTC(2026, 11, 31, 15, 30), c = Date.UTC(2027, 0, 5), now = Date.UTC(2027, 1, 1);
  const r = buildReview({ cities: { x: b, y: a }, spots: { s: c, t: 1 }, taste: { 'a/b': c }, festv: { f1: '2027-01-01', f9: 'x' }, railKm: { km: 812.3, n: 3 }, hero: { 부산: 3 } },
    { cityTotal: 63, tasteTotal: 40, photoTotal: 20, fests: [{ id: 'f1' }, { id: 'f2' }], perCity: [{ name: 'A', n: 2 }, { name: 'B', n: 5 }, { name: 'C', n: 5 }] }, now);
  assert.deepEqual(r, { open: false, stamps: 5, goal: 50, year: 2027, since: '2025-06-01', thisYear: 2, cities: { got: 2, n: 63 }, rail: { km: 812.3, n: 3 },
    taste: { got: 1, n: 40 }, photo: { got: 0, n: 20 }, fest: { got: 1, n: 2 }, best: { name: 'B', n: 5 } });
  assert.equal(buildReview({}, { cityTotal: 1, perCity: [{ name: 'A', n: 0 }] }).best, null);
}

// 2. 게임
const listeners = new Set(), timers = [];
const el = () => ({ classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, style: {}, innerHTML: '' });
globalThis.document = { createElement: el, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => (timers.push(fn), timers.length); globalThis.clearTimeout = () => {};
globalThis.setInterval = () => ({ unref() {} });
globalThis.addEventListener = (t, f) => listeners.add(f); globalThis.removeEventListener = (t, f) => listeners.delete(f);
const toasts = [];
const G = { st: { pos: { x: 0, z: 0 }, mode: 'walk' }, env: { tod: 'noon' }, heightAt: () => 0 };
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, reward: () => {}, teleport: () => {} });
const S = cd.core.saved, cities = cd.core.cities, now = Date.now();
// 잠김: 빈 기록
let card = cd.reviewCard(now);
assert.deepEqual(card, { got: false, title: '📖 여행 돌아보기 (도장 0/50)', desc: '<span>도장을 모두 합쳐 50개 모으면 다녀온 길을 돌아보는 카드가 열려요</span>' });
// 49개: 도시 43(부산 포함, 하나는 지난해), 부산 명소 2, 부산 밖 사진 명소 3, 끝낸 동네 영웅 1(+ 덜 끝낸 하나)
const busan = cities.find(c => c.name === '부산'), others = cities.filter(c => c !== busan).slice(0, 42), last = Date.UTC(kstYear(now) - 1, 5, 1);
for (const c of [busan, ...others]) S.cities[c.id] = now - 6e4;
S.cities[others[0].id] = last;
for (const s of busan.spots.slice(0, 2)) S.spots[s.id] = now - 6e4;
const ph = cd.photo.spots.filter(s => cd.core.cityAt(s.x, s.z) !== busan).slice(0, 3);
assert.equal(ph.length, 3);
for (const s of ph) S.photo[s.id] = now - 6e4;
S.hero = { 부산: 3, 대구: 2 };
S.taste = { '부산/자갈치시장': now, '대구/서문시장': now };
const fs = cd.fest.fests.slice(0, 2); S.festv = { [fs[0].id]: '2026-05-05' };
assert.equal(stampTotal(S), 49);
assert.equal(cd.checkReview(now), false); assert.equal(toasts.length, 0);
assert.equal(cd.reviewCard(now).title, '📖 여행 돌아보기 (도장 49/50)');
// 기차 여행(서울역 > 부산역 순간이동): 기차 거리 + 부산역 도장(50번째)
const st = n => cd.rail.stations.find(s => s.name === n), a = st('서울역'), b = st('부산역');
G.st.tpFrom = [a.x, a.z, performance.now()];
const trip = cd.checkRail(b.x, b.z);
assert.ok(trip && trip.from === '서울역' && trip.to === '부산역', JSON.stringify(trip));
const km = Math.round(Math.hypot(a.x - b.x, a.z - b.z) / 100) / 10;
assert.deepEqual(S.railKm, { km, n: 1 }); assert.ok(km > 300 && km < 340, 'Seoul to Busan straight line ' + km);
assert.ok(S.rail['부산역']); assert.equal(stampTotal(S), 50);
cd.checkRail(b.x, b.z); assert.equal(S.railKm.n, 1, 'one trip counted once');
// 다음 폴: 알림 한 번(🏅 라 '조용히'에도 보임), 저장
toasts.length = 0;
assert.equal(cd.checkReview(now), true); assert.equal(cd.checkReview(now), false);
assert.deepEqual(toasts, ['🏅 도장 50개! J 창 전국 도시 탭에 여행 돌아보기 카드가 열렸어요']); assert.ok(isReward(toasts[0]));
const sv = JSON.parse(mem.get('koreaCityStamps'));
assert.equal(sv.review, now); assert.deepEqual(sv.railKm, { km, n: 1 });
// 카드
card = cd.reviewCard(now);
const r = cd.journeyReview(now), y = kstYear(now);
assert.equal(card.got, true); assert.equal(card.title, '📖 여행 돌아보기 (도장 50)');
assert.deepEqual(r.best, { name: '부산', n: 4 }, 'arrival + 2 spots + Busan station');
assert.equal(r.since, new Date(last + 9 * 36e5).toISOString().slice(0, 10));
assert.equal(r.thisYear, 48, 'timestamped stamps (not the hero count) but last year\'s city');
const tN = cd.tasting.progress().n, pN = cd.photo.progress().n, fN = cd.fest.fests.length;
assert.equal(card.desc, [
  `<span>🎫 다녀온 도시 43/${cities.length}</span>`,
  `<span>🚄 기차로 약 ${Math.round(km)} km</span> <span>(1번 탐)</span>`,
  `<span>😋 맛본 음식 2/${tN}</span>`,
  `<span>📸 사진 명소 3/${pN}</span>`,
  `<span>🎉 본 축제 1/${fN}</span>`,
  '<span>⭐ 가장 많이 돈 도시</span> <span>부산</span> <span>(도장 4)</span>',
].join('<br>') + `<br><small><span>첫 도장 ${r.since}</span> <span>/</span> <span>${y}년 도장 48</span> <span>/</span> <span>기차 거리는 역 사이 직선 추정</span></small>`);
assert.ok(!card.desc.includes(', '), 'no comma split in Korean UI');
// 도장이 줄어도(저장 코드 불러오기 등) 열린 카드는 그대로
delete S.rail['부산역']; assert.equal(cd.reviewCard(now).got, true);
// 연결: 폴, J 창, 안내
const src = rd('public/journey/city-discovery.js');
assert.ok(src.includes('safe.checkScene(G.st.pos.x, G.st.pos.z); safe.checkHero(G.st.pos.x, G.st.pos.z); safe.checkReview();'), 'polled');
assert.ok(rd('public/quests/quests.js').includes('if (cd.reviewCard) { const v = cd.reviewCard(); addCard(v.got, v.title, v.desc, []); }'));
assert.ok(rd('public/journey/guide-core.js').includes("if (f.review) add('review', '📖 여행 돌아보기', ["));

// 3. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
const spans = d => [...d.matchAll(/<span>([^<]*)<\/span>/g)].map(m => m[1]);
for (const s of [card.title, '📖 여행 돌아보기 (도장 12/50)', toasts[0], ...spans(card.desc), ...spans('<span>도장을 모두 합쳐 50개 모으면 다녀온 길을 돌아보는 카드가 열려요</span>')])
  assert.ok(!/[가-힣]/.test(tr(s)), s + ' > ' + tr(s));
assert.equal(tr(`🚄 기차로 약 ${Math.round(km)} km`), `🚄 About ${Math.round(km)} km by rail`);
assert.equal(tr(card.title), '📖 Journey review (50 stamps)');
assert.ok(!/[\u00b7\u2013\u2014]/.test(rd('public/journey/review-core.js')));

console.log(`[PASS] journey review: opens at ${REVIEW_GOAL} stamps in total (${STAMP_GROUPS.length} stamp groups + finished local heroes; notice once, stays open), from this device's record only: cities ${43}/${cities.length}, rail ${km} km (straight line per train trip, counted once), foods tasted, photo spots, festivals seen, most explored city, first stamp date and this year's stamps (KST); J card, guide, English`);
