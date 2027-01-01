// 광역시 기념품 선반(public/journey/shelf-core.js): 광역시 6곳마다 그 도시 도장 5개(도착, 숨은 명소, 맛 지도, 사진 명소, 전망, 동네 이야기, 해돋이,해넘이, 기차역)를 모으면
// 선반에 기념품 하나(도착 상자 souvenir.js 와 다른 것, 상표 없음). 걸어서 5번째 도장에 알림,보상 한 번, 시작할 때,저장 코드를 들인 뒤는 조용히, J 카드, 영어
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { SHELF, SHELF_GOAL, SHELF_REWARD, createShelf } = await import('../public/journey/shelf-core.js');
const { SOUVENIRS } = await import('../public/journey/souvenir.js');
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { isReward } = await import('../public/journey/toast-level.js');

// 1. 자료: 광역시 6곳(세종은 특별자치시,도장 2개뿐이라 뺌), 도착 상자와 다른 기념품, 일반 이름(영문,숫자,상표 표시 없음), 그림 글자 하나
assert.deepEqual(SHELF.map(s => s[0]), ['부산', '대구', '인천', '광주', '대전', '울산']);
for (const [id, icon, name] of SHELF) {
  assert.ok(CITY_DATA.cities.some(c => c.id === id), 'city id: ' + id);
  const box = SOUVENIRS.find(s => s[0] === id);
  assert.ok(box && box[1] !== icon && box[2] !== name, `${id}: shelf souvenir differs from the arrival box (${box?.[2]})`);
  assert.ok(/^[가-힣 ]+$/.test(name) && name.length <= 12, 'generic Korean name, no brand marks: ' + name);
  assert.equal([...new Intl.Segmenter().segment(icon)].length, 1, 'one emoji: ' + icon);
}
assert.equal(SHELF_GOAL, 5);
// core: 셈, 조용히, 한 번
{
  const saved = {}, st = { 부산: [1, 1, 1, 1, 0, 0], 대구: [1, 1, 1, 1, 1, 0, 0], 인천: [], 광주: [1], 대전: [1, 1, 1, 1, 1], 울산: [0] };
  const sh = createShelf(saved, id => st[id].map(Boolean));
  assert.deepEqual(sh.items().map(i => [i.id, i.got, i.n, i.on]), [['부산', 4, 6, false], ['대구', 5, 7, true], ['인천', 0, 0, false], ['광주', 1, 1, false], ['대전', 5, 5, true], ['울산', 0, 1, false]]);
  assert.deepEqual(sh.sync(true), []); assert.ok(saved.shelf.대구 && saved.shelf.대전, 'quiet sync remembers');
  st.부산[4] = 1;
  assert.deepEqual(sh.sync().map(i => i.id), ['부산']); assert.deepEqual(sh.sync(), [], 'once');
  assert.deepEqual(sh.progress(), { got: 3, n: 6 });
  assert.equal(createShelf({ shelf: [] }, () => []).items().length, 6);
}

// A spent reward never needs another scan on the half-second poll. The
// card still shows the current count after replacing progress with a backup.
{
  const saved = { shelf: Object.fromEntries(SHELF.map(([id]) => [id, 1])) };
  let scans = 0;
  const sh = createShelf(saved, () => { scans++; return []; });
  assert.deepEqual(sh.sync(), []);
  assert.equal(scans, 0);
  assert.equal(sh.progress().got, 0);
  assert.equal(scans, SHELF.length);
}

// 2. 게임: 실제 도시 자료와 도장 모음(도착,숨은 명소는 걸어서 tick)
const mem = new Map(), toasts = [], paid = [];
const mkEl = () => ({ classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, getAttribute: () => null, style: {}, dataset: {}, innerHTML: '', textContent: '', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], appendChild() {} });
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.document = { createElement: mkEl, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
let pollCity;
globalThis.setInterval = (fn, ms) => { if (ms === 500) pollCity = fn; return { unref() {} }; };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {};
// 이미 대구 도장 5개(도착 + 숨은 명소 4)가 저장돼 있음: 시작할 때 조용히 선반에
const dg = CITY_DATA.cities.find(c => c.id === '대구');
mem.set('koreaCityStamps', JSON.stringify({ cities: { 대구: 1 }, spots: Object.fromEntries(dg.spots.slice(0, 4).map(s => [`대구/${s[0]}`, 1])), food: {} }));
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const G = { st: { pos: { x: 0, z: 0 } } };
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]) });
// Compare every district with direct point-in-city checks. The shared
// catalogue is projected once, even as more cities become playable.
{
  const { cityStampSources } = await import('../public/journey/shelf-core.js');
  const { core, photo, view, legends, sun, rail } = cd;
  let lookups = 0;
  const probe = { cities: core.cities, cityAt(x, z) { lookups++; return core.cityAt(x, z); } };
  const sources = cityStampSources(probe, photo, view, legends, sun, rail);
  const groups = [['photo', photo.spots], ['view', view.views], ['sun', sun.spots], ['rail', rail.stations]];
  const count = groups.reduce((n, [, points]) => n + points.length, 0);
  assert.equal(lookups, count);
  const saved = {};
  for (const [group, points] of groups) {
    saved[group] = Object.fromEntries(points.map(p => [group === 'rail' ? p.name : p.id, 1]));
  }
  const expected = core.cities.map(c => ({
    name: c.name,
    n: groups.reduce((n, [, points]) => n + points.filter(p => core.cityAt(p.x, p.z) === c).length, 0),
  }));
  assert.deepEqual(sources.totals(saved), expected);
  assert.equal(lookups, count);
  assert.ok(sources.totals({}).every(row => !row.n));
  assert.equal(lookups, count);
  assert.equal(sources.shelf.size, 6);
}
let it = cd.shelf.items();
assert.deepEqual(it.filter(i => i.on).map(i => i.id), ['대구']); assert.ok(it.find(i => i.id === '대구').told);
assert.equal(toasts.filter(t => t.includes('기념품 선반')).length, 0, 'no notice for what was already done');
assert.deepEqual(cd.checkShelf(), [], 'nothing new on the first poll');
// 도시마다 도장 수: 도시철도 역 수집은 안 셈, 그래도 10곳 넘게
for (const i of it) assert.ok(i.n >= 10 && i.n <= 25, `${i.id}: ${i.n} stamps to collect`);
// 대전: 종류별로 실제로 셈(도착, 숨은 명소, 맛 지도, 사진 명소, 정상 전망, 동네 이야기, 기차역)
const dj = cd.core.cities.find(c => c.id === '대전'), S = cd.core.saved;
const djN = () => cd.shelf.items().find(i => i.id === '대전').got;
assert.equal(djN(), 0);
S.rail['대전역'] = 1; assert.equal(djN(), 1, 'Daejeon station stamp counts');
const lp = cd.legends.ofCity('대전')[0]; cd.legends.saved[lp.id] = 1; assert.equal(djN(), 2, 'local legend counts');
S.food[dj.food[0].id] = 1; assert.equal(djN(), 3, 'food map counts');
// 다른 도시 도장은 안 셈
S.rail['동대구역'] = 1; S.rail['부산역'] = 1; assert.equal(djN(), 3);
assert.deepEqual(cd.checkShelf(), []);
// 부산: 걸어서 도착 + 숨은 명소. 5번째에 알림(+XP, 조용히에도 보임), 보상 한 번, 저장
const bs = cd.core.cities.find(c => c.id === '부산');
cd.tick(bs.regions[0].x, bs.regions[0].z); cd.checkShelf();
// 부산역 기차역 도장은 위에서 이미, 도착 자리(도심) 가까운 숨은 명소도 찍힐 수 있음: 안 찍힌 숨은 명소로 걸어감
const bsGot = () => cd.shelf.items().find(i => i.id === '부산').got, nextSpot = () => bs.spots.find(s => !cd.core.saved.spots[s.id]);
assert.ok(bsGot() >= 2 && bsGot() < SHELF_GOAL, 'arrival + station: ' + bsGot());
while (bsGot() < SHELF_GOAL - 1) { const s = nextSpot(); cd.tick(s.x, s.z); }
assert.equal(cd.shelf.items().find(i => i.id === '부산').got, SHELF_GOAL - 1);
assert.deepEqual(cd.checkShelf(), [], 'not at 4');
const pBefore = paid.length;
{ const s = nextSpot(); cd.tick(s.x, s.z); }
const nw = cd.checkShelf();
assert.deepEqual(nw.map(i => i.id), ['부산']);
const tmsg = toasts.find(t => t.includes('기념품 선반'));
assert.equal(tmsg, `🎁 부산 기념품 선반: 🚢 항구 배 모형 +${SHELF_REWARD[0]} XP`); assert.ok(isReward(tmsg));
assert.ok(paid.slice(pBefore).some(([x, w]) => x === SHELF_REWARD[0] && w === SHELF_REWARD[1]));
{ const s = nextSpot(); cd.tick(s.x, s.z); } assert.equal(bsGot(), SHELF_GOAL + 1); assert.deepEqual(cd.checkShelf(), []);
assert.equal(paid.filter(([x, w]) => x === SHELF_REWARD[0] && w === SHELF_REWARD[1]).length, 1, 'reward once');
assert.ok(JSON.parse(mem.get('koreaCityStamps')).shelf.부산 > 0, 'saved');
// 3. 저장 코드: 인천 도장 5개가 든 코드를 들이면 선반에 조용히(다른 기기에서 받은 것은 다시 보상하지 않음)
const ic = cd.core.cities.find(c => c.id === '인천');
const other = { cities: { 인천: 1 }, spots: Object.fromEntries(ic.spots.slice(0, 4).map(s => [s.id, 1])), food: {} };
const { encode } = await import('../public/journey/save-code.js');
const code = await encode(other);
const t0 = toasts.length, p0 = paid.length;
const r = await cd.importCode(code, 'merge'); assert.ok(r.ok, r.msg);
assert.ok(cd.shelf.items().find(i => i.id === '인천').on && cd.shelf.saved.인천);
assert.deepEqual(cd.checkShelf(), []); assert.equal(paid.length, p0); assert.ok(!toasts.slice(t0).some(t => t.includes('기념품 선반')));
// 4. J 카드(quests.js '전국 도시' 탭): 선반 칸 6, 받은 곳 아이콘과 이름, 못 받은 곳 🔒 와 도장 수
const card = cd.shelfCard();
assert.equal(card.title, '🎁 광역시 기념품 선반 (3/6)'); assert.equal(card.got, false);
assert.equal(card.desc.match(/class="sh-slot/g).length, 6);
assert.ok(card.desc.includes('<div class="sh-slot on"><b>🚢</b><span>부산</span><br><small><span>항구 배 모형</span></small></div>'), card.desc);
assert.ok(card.desc.includes(`<div class="sh-slot"><b>🔒</b><span>대전</span><br><small><span>도장 3/${SHELF_GOAL}</span></small></div>`));
assert.ok(!card.desc.replace(/<[^>]+>/g, ' ').includes(', '), 'no ", " inside the card text (English comma split)');
assert.ok(/if \(cd\.shelfCard\) \{ const v = cd\.shelfCard\(\); addCard\(v\.got, v\.title, v\.desc, \[\]\); \}/.test(rd('public/quests/quests.js')));

// 5. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
assert.equal(tr('🎁 광역시 기념품 선반 (3/6)'), '🎁 Metro city souvenir shelf (3/6)');
for (const [, , n] of SHELF) assert.ok(!/[가-힣]/.test(tr(n)), n + ' > ' + tr(n));
assert.ok(!/[가-힣]/.test(tr(tmsg)), tr(tmsg));
for (const s of [`광역시에서 그 도시 도장 ${SHELF_GOAL}개를 모으면 선반에 기념품 하나 (상표 없는 놀이용)`, '도장 종류: 도착/숨은 명소/맛 지도/사진 명소/전망/동네 이야기/해돋이 해넘이/기차역', `도장 3/${SHELF_GOAL}`])
  assert.ok(!/[가-힣]/.test(tr(s)), s + ' > ' + tr(s));
assert.ok(!/[\u00b7\u2013\u2014]/.test(rd('public/journey/shelf-core.js')));

// 기념품은 마지막 도장을 받은 다음 주기에 한 번만 알린다.
const station = cd.rail.stations.find(s => s.name === '대전역');
delete cd.rail.saved[station.name];
cd.core.saved.cities.대전 = 1;
cd.core.saved.spots[dj.spots[0].id] = 1;
assert.equal(djN(), SHELF_GOAL - 1);
G.st.pos = { x: station.x, z: station.z };
const notices = () => toasts.filter(t => t.includes('대전 기념품 선반')).length;
pollCity();
assert.ok(cd.rail.saved[station.name], 'station stamped on arrival');
assert.ok(djN() >= SHELF_GOAL);
assert.equal(notices(), 0, 'stamp and souvenir notices stay separate');
pollCity();
assert.equal(notices(), 1, 'souvenir awarded on the following poll');
pollCity();
assert.equal(notices(), 1, 'no duplicate souvenir notice');

console.log(`[PASS] souvenir shelf: 6 metro cities, each a generic souvenir (not the arrival-box one) when ${SHELF_GOAL} of its stamps are in (10 to 25 per city; arrival, hidden spots, food, photo, views, legends, sun, KTX station; other cities' stamps and metro-line stations not counted); notice and +${SHELF_REWARD[0]} XP once on the 5th stamp, quiet at start and after a save code import; J shelf card (6 slots, lock and count); English`);
