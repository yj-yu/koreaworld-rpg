// / 검색에 지방 여행 발견(도시 도장 지점, 맛 지도, 사진 명소, KTX,SRT 역)이 들어가는지:
// public/journey/search-index.js 행(모두 있음, 이름 중복 없음, 탭 종류, 좌표), src/search/index.js 의 불러오기 고리(검색을 열 때, 바로 순간이동 때 기다림),
// 검색 맞춤(이름 + 부제, 공백 무시)으로 '태화강전망대', '사진 명소' 등이 나오는지, 영어 화면 번역
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const O = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { journeyRows } = await import('../public/journey/search-index.js');
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { FOOD_DATA } = await import('../public/journey/food-data.js');
const { PHOTO_DATA } = await import('../public/journey/photo-data.js');
const { RAIL_DATA } = await import('../public/journey/rail-data.js');
const rows = journeyRows(toXZ);
const by = new Map(rows.map(r => [r[0], r]));

// 1. 행: 모두 있음, 중복 없음, 종류, 좌표
assert.equal(by.size, rows.length, 'no duplicate names');
for (const r of rows) { assert.equal(r.length, 5); assert.ok('lsp'.includes(r[2]), r[0]); assert.ok(Number.isFinite(r[3]) && Number.isFinite(r[4])); }
const has = (n, sub) => { const r = by.get(n); assert.ok(r, 'missing ' + n); assert.ok(r[1].includes(sub), `${n}: ${r[1]} lacks ${sub}`); return r; };
for (const c of PHOTO_DATA.cities) for (const [n] of c.spots) has(n, '사진 명소');
for (const c of FOOD_DATA.cities) for (const [n] of c.spots) has(n, '맛 지도');
for (const c of CITY_DATA.cities) for (const [n] of c.spots) has(n, '도시 도장');
for (const [n] of RAIL_DATA.stations) has(/역$/.test(n) ? n : n + '역', '🚄');
const t = has('태화강전망대', '울산 📸 사진 명소');
assert.equal(t[2], 'p');
const [tx, tz] = toXZ(...PHOTO_DATA.cities.find(c => c.id === '울산').spots.find(s => s[0] === '태화강전망대').slice(2, 4));
assert.ok(Math.hypot(t[3] - tx, t[4] - tz) < 1);
assert.ok(has('부산역', 'KTX 경부선')[1].includes('SRT 경부선'), 'lines merged per station');
assert.equal(has('원주역', '도시 도장')[2], 's'); assert.ok(by.get('원주역')[1].includes('KTX 중앙선'), 'city spot + rail merged');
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
// Exercise the same insertion function used by journey rows and late map extensions.
const insert = src.match(/const pushDb = (row => \{[\s\S]*?\n  \});/);
assert.ok(insert, 'search row insertion function');
const pins = [], pushPin = vm.runInNewContext('(' + insert[1] + ')', { db: pins, seen: new Map() });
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
