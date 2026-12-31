// / 검색에 지방 여행 발견(도시 도장 지점, 맛 지도, 사진 명소, KTX,SRT 역)이 들어가는지:
// public/journey/search-index.js 행(모두 있음, 가까운 동명 지점만 병합, 탭 종류, 좌표), src/search/index.js 의 불러오기 고리(검색을 열 때, 바로 순간이동 때 기다림),
// 검색 맞춤(이름 + 부제, 공백 무시)으로 '태화강전망대', '사진 명소' 등이 나오는지, 영어 화면 번역
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const O = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { journeyRows } = await import('../public/journey/search-index.js');
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { FOOD_DATA, regionalMeals, tourMeals } = await import('../public/journey/food-data.js');
const { PHOTO_DATA } = await import('../public/journey/photo-data.js');
const { RAIL_DATA } = await import('../public/journey/rail-data.js');
const rows = journeyRows(toXZ);
const by = new Map();
const distance = (r, x, z) => Math.hypot(r[3] - x, r[4] - z);
const isRail = r => r[1].includes('🚄');
for (const r of rows) {
  assert.equal(r.length, 5);
  assert.ok('lsp'.includes(r[2]), r[0]);
  assert.ok(Number.isFinite(r[3]) && Number.isFinite(r[4]));
  const group = by.get(r[0]) || [];
  for (const other of group) {
    // A rail platform may have a different destination from the city stamp.
    const radius = isRail(r) || isRail(other) ? 200 : 400;
    assert.ok(distance(other, r[3], r[4]) >= radius, 'duplicate nearby target ' + r[0]);
  }
  group.push(r);
  by.set(r[0], group);
}
function has(name, subtitle) {
  const matches = by.get(name)?.filter(r => r[1].includes(subtitle)) || [];
  assert.equal(matches.length, 1, name + ' / ' + subtitle);
  return matches[0];
}
function checkSpots(cities, label) {
  for (const city of cities) for (const [name, , lat, lon] of city.spots) {
    const [x, z] = toXZ(lat, lon);
    const subtitle = city.id + ' ' + label;
    const found = by.get(name)?.filter(r => r[1].includes(subtitle) && distance(r, x, z) < 400);
    assert.equal(found?.length, 1, name + ' / ' + subtitle);
  }
}
checkSpots(PHOTO_DATA.cities, '📸 사진 명소');
checkSpots(FOOD_DATA.cities, '🍜 맛 지도');
checkSpots(CITY_DATA.cities, '🎫 도시 도장');
const { createRailCore } = await import('../public/journey/rail-core.js');
for (const { name: n, x, z } of createRailCore(RAIL_DATA, toXZ, {}).stations) {
  const label = /역$/.test(n) ? n : n + '역';
  const r = has(label, '🚄');
  assert.equal(r[2], 's', label + ' must be on the station tab');
  assert.equal(r[3], x, label + ' rail easting');
  assert.equal(r[4], z, label + ' rail northing');
}
const meals = regionalMeals();
assert.ok(meals.length >= 59);
assert.equal(new Set(meals.map(m => m[4])).size, meals.length, 'one result per regional dish');
const allDishes = tourMeals(meals.slice());
const counts = new Map();
for (const row of allDishes) counts.set(row[4], (counts.get(row[4]) || 0) + 1);
assert.equal(allDishes.length, meals.length + 22 + 23);
for (const [, market, lat, lon, dish] of allDishes) {
  const result = has(dish, market);
  assert.deepEqual(result.slice(2), ['l', ...toXZ(lat, lon)], dish);
  assert.equal(by.get(dish).length, counts.get(dish), dish);
  // Namesakes must not replace the established direct destination.
  if (meals.some(row => row[1] === market && row[4] === dish)) assert.equal(by.get(dish)[0], result);
}
const t = has('태화강전망대', '울산 📸 사진 명소');
assert.equal(t[2], 'p');
const [tx, tz] = toXZ(...PHOTO_DATA.cities.find(c => c.id === '울산').spots.find(s => s[0] === '태화강전망대').slice(2, 4));
assert.ok(Math.hypot(t[3] - tx, t[4] - tz) < 1);
assert.ok(has('부산역', 'KTX 경부선')[1].includes('SRT 경부선'), 'lines merged per station');
assert.equal(has('원주역', '도시 도장')[2], 's'); assert.ok(has('원주역', '🚄')[1].includes('KTX 중앙선'), 'city spot + rail merged');
assert.equal(has('신포시장', '인천 🍜 맛 지도')[2], 'l');

// 2. 이름과 부제를 이어 검색할 수 있는지 확인한다. 실제 검색과 초성 처리는 tests/search.mjs에서 검증한다.
const mk = (s, q) => s.toLowerCase().replace(/\s+/g, '').includes(q.toLowerCase().replace(/\s+/g, ''));
const q = s => rows.filter(r => mk(r[0] + r[1], s)).map(r => r[0]);
assert.ok(q('태화강전망대').includes('태화강전망대'));
assert.equal(q('사진명소').length, PHOTO_DATA.cities.reduce((n, c) => n + c.spots.length, 0));
assert.ok(q('맛 지도').includes('서문시장') && q('KTX 강릉선').includes('강릉역'));

// 3. 고리: 검색 init 에서 번들 밖 모듈을 받고, 바로 순간이동(teleportByInput)은 그것을 기다림
const src = readFileSync(new URL('public/app-ext/search.js', root), 'utf8'); // 검색 창 본체 (번들 밖)
assert.ok(src.includes("jp = import(/* @vite-ignore */ new URL('journey/search-index.js', doc.baseURI).href).then(m => { m.journeyRows(xz).map(pushDb); op && draw(); }).catch(() => {});"));
assert.ok(/const teleportByInput = async txt => \{[\s\S]{0,400}init\(\); await (?:jp;|Promise\.all\(\[jp\b)/.test(src), 'teleportByInput waits for the rows');
assert.ok(existsSync(new URL('public/journey/search-index.js', root)));
// 같은 자료를 다시 받아도 한 번만 넣는다. 동명 장소의 거리별 구분은 nav-search-nationwide에서 검증한다.
assert.ok(src.includes('const { db, pushDb } = searchRows()'));
const { searchRows } = await import('../public/app-ext/search-rows.js');
const wonju = has('원주역', '🚄');
// Same-name station pins can span a concourse. A historic landmark
// beside the station must keep its own destination at that distance.
for (const [kind, distance, size] of [['s', 47, 1], ['l', 47, 2], ['s', 100, 2]]) {
  const pins = searchRows();
  pins.pushDb([...wonju]);
  pins.pushDb([wonju[0], '강원', kind, wonju[3] + distance, wonju[4]]);
  assert.equal(pins.db.length, size, kind + ' at ' + distance + ' metres from the entrance');
}
for (const subtitle of ['', undefined, wonju[1].split(', ')[0]]) {
  const pins = searchRows();
  const plain = [wonju[0], subtitle, ...wonju.slice(2)];
  pins.pushDb([...plain]);
  pins.pushDb([...wonju]);
  pins.pushDb([...plain]);
  assert.deepEqual(pins.db, [wonju], 'retain the train icon without repeating existing text');
}
const atlas = JSON.parse(readFileSync(new URL('public/data/korea-atlas.json', root)));
for (const [label, sub, kind, lat, lon] of atlas.places) {
  const rail = by.get(label)?.find(isRail);
  if (!rail?.[1].includes('🚄')) continue;
  const atlasRow = [label, sub, kind, ...toXZ(lat, lon)];
  for (const order of [[rail, atlasRow], [atlasRow, rail]]) {
    const pins = searchRows();
    for (let pass = 0; pass < 3; pass++) for (const row of order) pins.pushDb([...row]);
    assert.equal(pins.db.length, 1, label + ' duplicate rail and map targets');
    assert.deepEqual(pins.db[0].slice(2), rail.slice(2), label + ' use the railway location');
    assert.equal(pins.db[0][1], sub + ', ' + rail[1], label + ' district and lines appear once');
    const other = [...atlasRow];
    other[3] += 5000;
    pins.pushDb(other);
    assert.equal(pins.db.length, 2, label + ' keep a distant namesake');
  }
}
const { db, pushDb } = searchRows();
rows.forEach(pushDb);
rows.forEach(r => pushDb(r.slice()));
assert.deepEqual(db, rows);
const before = db.length;
for (let pass = 0; pass < 2; pass++) {
  pushDb(['고성', '강원', 'l', 1, 2]);
  pushDb(['고성', '경남', 'l', 3, 4]);
  pushDb(['고성', '경남', 'l', 3, 5]);
  pushDb(['고성', '경남', 'p', 3, 5]);
  pushDb(['고성', '경남|해안', 'p', 3, 5]);
  pushDb(['고성|경남', '해안', 'p', 3, 5]);
}
assert.equal(db.length, before + 6, 'retain same-name places and literal separators');

const { db: pins, pushDb: pushPin } = searchRows();
const original = [...rows[0]], enriched = Object.assign([...original], { en: 'Museum' });
pushPin(original);
pushPin(enriched);
pushPin([...original]);
assert.equal(pins.length, 1, 'duplicate journey rows share one pin');
assert.equal(pins[0].en, 'Museum', 'enrichment survives another unlabelled duplicate');
const distant = [...original];
distant[3] += 1000;
pushPin(distant);
assert.equal(pins.length, 2, 'keep namesakes at distinct coordinates');

// 4. 영어 화면: 이름과 부제 모두
const dict = JSON.parse(readFileSync(new URL('public/i18n/en.json', root), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(readFileSync(new URL('public/i18n/i18n.js', root), 'utf8'), ctx);
await win.__i18n.enable();
const left = [];
for (const r of rows) for (const s of [r[0], r[1]]) if (/[가-힣]/.test(win.__i18n.tr(s))) left.push(s);
assert.deepEqual(left, [], 'Korean left in English mode: ' + left.slice(0, 10).join(' | '));
assert.equal(win.__i18n.tr('울산 📸 사진 명소'), 'Ulsan 📸 photo spot');
console.log(`[PASS] journey search: ${rows.length} journey rows (city stamps, food map, photo spots, KTX and SRT stops) in / search, Taehwagang Observatory found, English`);
