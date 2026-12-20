// 광역시 시장,먹거리 골목 발견(public/journey/food-data.js) 검사: 굽기 일치(근거 없으면 굽기 실패), 데이터 모양, 영어 소개, 판정, 보상, 저장
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
execFileSync(process.execPath, [fileURLToPath(new URL('scripts/bake-food-discovery.mjs', root)), '--check'], { stdio: 'pipe' });
const { FOOD_DATA } = await import('../public/journey/food-data.js');
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { createCityCore } = await import('../public/journey/city-core.js');
const en = JSON.parse(readFileSync(new URL('public/i18n/en.json', root), 'utf8'));

// 1. 데이터: 광역시마다 2~3곳, 저장소 근거 1개 이상, 도시 도장 발견과 겹치지 않음
const O = { lat: 37.5665, lon: 126.978 }, kx = 111320 * Math.cos(O.lat * Math.PI / 180), kz = 110540;
const toXZ = (la, lo) => [(lo - O.lon) * kx, -(la - O.lat) * kz];
assert.deepEqual(FOOD_DATA.cities.map(c => c.id).sort(), ['광주', '대구', '대전', '부산', '울산', '인천'].sort());
for (const c of FOOD_DATA.cities) {
  const city = CITY_DATA.cities.find(x => x.id === c.id); assert.ok(city, c.id);
  assert.ok(c.spots.length >= 2 && c.spots.length <= 3, `${c.id} ${c.spots.length}`);
  const [ko, enT] = c.blurb;
  assert.ok(ko.length > 20 && enT.length > 20, c.id + ' blurb');
  assert.equal(en[ko], enT, c.id + ' blurb must be in public/i18n/en.json');
  for (const [name, kind, la, lo, nEv, src] of c.spots) {
    assert.ok(['m', 'f'].includes(kind), name);
    assert.ok(nEv >= 1 && /bus stop|rail station/.test(src), `${name} evidence`);
    const [x, z] = toXZ(la, lo);
    const nearest = Math.min(...city.regions.map(([a, b]) => Math.hypot(x - toXZ(a, b)[0], z - toXZ(a, b)[1])));
    assert.ok(nearest < 20e3, `${name} far from ${c.id}`);
    for (const [sn, , sa, so] of city.spots) {
      assert.notEqual(sn, name, `${name} already a city stamp`);
      assert.ok(Math.hypot(x - toXZ(sa, so)[0], z - toXZ(sa, so)[1]) > 300, `${name} overlaps city stamp ${sn}`);
    }
  }
}
for (const f of ['public/journey/food-data.js', 'scripts/bake-food-discovery.mjs', 'public/journey/city-discovery.js', 'public/journey/city-core.js'])
  assert.ok(!new RegExp('[\\u00b7\\u2013\\u2014]').test(readFileSync(new URL(f, root), 'utf8')), f);

// 2. 판정: 시장 찾기, 맛 지도 완성, 따로 저장, 도시 발견을 다 찾은 뒤 다음 표시는 시장으로
const core = createCityCore(CITY_DATA, toXZ, null, FOOD_DATA);
const busan = core.cities.find(c => c.id === '부산');
assert.equal(busan.food.length, FOOD_DATA.cities.find(c => c.id === '부산').spots.length);
assert.ok(busan.blurb?.[0]);
const [f0, ...fr] = busan.food;
let ev = core.step(f0.x, f0.z, 1);
assert.equal(ev.arrive?.id, '부산'); assert.deepEqual(ev.foodFound.map(s => s.id), [f0.id]); assert.equal(ev.foodComplete, null);
assert.ok(core.saved.food[f0.id] && !core.saved.spots[f0.id], 'food saved apart from city stamps');
for (const s of fr) ev = core.step(s.x, s.z, 2);
assert.equal(ev.foodComplete?.id, '부산'); assert.equal(core.foodCompleteCount(), 1);
assert.equal(core.nextSpot(f0.x, f0.z).spot.food, undefined, 'city stamps first');
for (const s of busan.spots) core.step(s.x, s.z, 3);
assert.equal(core.nextSpot(f0.x, f0.z), null, 'all done');
const c2 = createCityCore(CITY_DATA, toXZ, { cities: { 부산: 1 }, spots: Object.fromEntries(busan.spots.map(s => [s.id, 1])) }, FOOD_DATA);
c2.step(busan.spots[0].x, busan.spots[0].z, 1);
assert.equal(c2.nextSpot(busan.spots[0].x, busan.spots[0].z).spot.food, 1, 'food is next when city stamps are done');
assert.equal(createCityCore(CITY_DATA, toXZ, { food: 'x' }, FOOD_DATA).foodCompleteCount(), 0, 'bad saved food');
assert.equal(createCityCore(CITY_DATA, toXZ, null).cities.find(c => c.id === '부산').food.length, 0, 'no food data, no food');

// 3. UI 모듈: 알림, 보상, 완성 배너, 카드, 저장
const mem = new Map(), toasts = [], els = [], el = () => { const e = { classList: { add() {}, remove() {} }, setAttribute() {}, style: {}, innerHTML: '' }; els.push(e); return e; };
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.document = { createElement: el, head: { appendChild() {} }, body: { appendChild() {} } };
const timers = []; globalThis.setTimeout = fn => (timers.push(fn), timers.length); globalThis.clearTimeout = () => {};
const { createCityDiscovery, STORE_KEY, REWARD } = await import('../public/journey/city-discovery.js');
const paid = [], cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G: {}, reward: (xp, won) => paid.push([xp, won]) });
const daegu = cd.core.cities.find(c => c.id === '대구'), banner = els.find(e => 'innerHTML' in e && e.id === 'city-banner') || els[1];
cd.tick(daegu.food[0].x, daegu.food[0].z);
assert.ok(banner.innerHTML.includes('맛 지도 1/') && banner.innerHTML.includes(daegu.blurb[0]), 'arrival banner shows food line and blurb');
assert.deepEqual(paid[0], [REWARD.arrive[0] + REWARD.food[0], REWARD.arrive[1] + REWARD.food[1]]);
cd.tick(daegu.food[1].x, daegu.food[1].z);
assert.ok(toasts.at(-1).includes('대구 맛 지도: ' + daegu.food[1].name), toasts.join(' | '));
for (const s of daegu.food.slice(2)) cd.tick(s.x, s.z);
assert.ok(paid.some(([xp]) => xp === REWARD.food[0] + REWARD.foodComplete[0]), 'city-complete reward paid: ' + JSON.stringify(paid));
timers.splice(0).forEach(fn => fn());
assert.ok(banner.innerHTML.includes('맛 지도 완성') && banner.innerHTML.includes(daegu.blurb[0]), 'food complete banner');
assert.deepEqual(cd.foodSummary(), { found: daegu.food.length, complete: 1, total: 6 });
const fc = cd.foodCards(daegu.food[0].x, daegu.food[0].z);
assert.equal(fc.length, 6); assert.ok(fc.find(c => c.title.includes('대구')).got); assert.ok(fc.every(c => c.blurb && c.desc));
assert.ok(Object.keys(JSON.parse(mem.get(STORE_KEY)).food).length === daegu.food.length, 'food saved to localStorage');
const total = paid.reduce((a, [x]) => a + x, 0);
assert.equal(total, REWARD.arrive[0] + daegu.food.length * REWARD.food[0] + REWARD.foodComplete[0], 'each reward exactly once');

console.log(`[PASS] food discovery: ${FOOD_DATA.cities.length} metro cities, ${FOOD_DATA.cities.reduce((a, c) => a + c.spots.length, 0)} markets and food alleys, repo evidence, rewards`);
