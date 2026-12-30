// '오늘의 도시' 카드(public/journey/today-core.js, J 창 전국 도시 탭 맨 위): 지금 도시(서울이면 가장 가까운 도시)의 날짜, 날씨와 계절,
// 해돋이,해넘이(계산), 장날(오늘 또는 다음), 축제(지금 또는 다음), 오늘 밤 야시장, 오늘의 맛. 값은 각 놀이 데이터에서 계산해 맞춤.
// 영어: 모든 도시와 여러 날짜에서 줄마다 en.json 한 문장 틀 그대로(이름 칸만 이름) 번역
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { todayLines, kstYMD, DOWS } = await import('../public/journey/today-core.js');
const { WEATHER_LINE, SEASON_LINE } = await import('../public/journey/radio-core.js');
const { sunTimes, hhmm } = await import('../public/journey/sun-core.js');
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { FOOD_DATA } = await import('../public/journey/food-data.js');

// 1. 줄 고르기
const base = { m: 10, d: 3, dow: 6, weather: 'rain', month: 10, sun: { rise: '06:19', set: '18:06' }, markets: [], nextMarket: null, fest: null, nextFest: null, night: null, dish: null };
const T = s => todayLines({ ...base, ...s }).map(l => l.icon + ' ' + l.text);
assert.deepEqual(T({}), ['📅 오늘은 10월 3일 토요일이에요', '🌤️ ' + WEATHER_LINE.rain, '🍂 ' + SEASON_LINE.autumn, '🌅 해돋이 06:19 해넘이 18:06 (오늘 계산)']);
assert.ok(T({ markets: ['구포시장'] }).includes('🧺 오늘 구포시장 장날이에요 (추정)'));
assert.ok(T({ markets: ['가', '나', '다'] }).includes('🧺 오늘 가 등 3곳 장날이에요 (추정)'));
assert.ok(T({ nextMarket: { m: 10, d: 7, name: '구포시장' } }).includes('🧺 오늘은 장이 안 서요. 다음 장날은 10월 7일 구포시장이에요 (추정)'));
assert.ok(T({ fest: '가 축제', nextFest: { m: 1, d: 1, name: 'x' } }).includes('🎉 지금 가 축제 기간이에요 (추정)') && !T({ fest: '가 축제', nextFest: { m: 1, d: 1, name: 'x' } }).some(l => l.includes('다음 축제')));
assert.ok(T({ nextFest: { m: 11, d: 2, name: '나 축제' } }).includes('🎉 다음 축제는 나 축제이고 11월 2일쯤 시작해요 (추정)'));
assert.ok(T({ night: { name: '가 야시장', from: '19:30', to: '23:30' }, dish: '어묵' }).slice(-2).join('|') === '🏮 오늘 밤 가 야시장이 열려요 (19:30~23:30)|😋 오늘의 맛: 어묵');
assert.ok(!T({ weather: null, sun: null }).some(l => l.startsWith('🌤️') || l.startsWith('🌅')), 'missing weather or sun: no line');
assert.equal(DOWS.length, 7);
const tsrc = rd('public/journey/today-core.js');
assert.ok(![...tsrc.matchAll(/`([^`]*[가-힣][^`]*)`/g)].some(m => m[1].includes(', ')), 'no ", " inside the card sentences');

// 2. 게임: 값이 데이터와 맞음
globalThis.document = { createElement: () => ({ classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, getAttribute: () => null, style: {}, dataset: {}, innerHTML: '', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }), getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setInterval = () => ({ unref() {} }); globalThis.setTimeout = () => 0;
const tele = [];
const G = { st: { mode: 'walk', pos: { x: 0, z: 0 } }, env: {}, map: { dest: null }, weather: { mode: 'snow' } };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast() {}, toXZ, G, teleport: (x, z, n) => tele.push([x, z, n]) });
const { MARKET_DATA } = await import('../public/journey/market-data.js');
const { createMarketCore } = await import('../public/journey/market-core.js');
const mk = createMarketCore(MARKET_DATA, toXZ);
const at = id => { const c = CITY_DATA.cities.find(q => q.id === id); return toXZ(c.lat, c.lon); };
const day = 864e5, t0 = Date.UTC(2026, 9, 3, 3);
// 부산 10월 3일(토): 날짜, 날씨, 해, 야시장(부평 매일), 맛(날마다 돌림)
// Pyoseon is far from central Seogwipo. The local market and city card
// must still agree on the day, destination, and the next day's closure.
{
  const local = mk.markets.find(m => m.name === '표선오일시장');
  const date = Date.UTC(2026, 9, 7, 3);
  const card = cd.todayCard(local.x, local.z, date);
  assert.equal(card.state.markets[0], local.name);
  assert.equal(card.state.markets.filter(n => n === local.name).length, 1);
  card.btns[0][1]();
  assert.deepEqual(tele.pop(), [local.x, local.z, local.name]);
  assert.ok(!cd.todayCard(local.x, local.z, date + day).state.markets.includes(local.name));
}
// The arrival radius is not a district boundary. All published market pins
// must survive a trip from the owning town and lead to its card on arrival.
{
  const { loadAreas } = await import('../scripts/regional-services/areas.mjs');
  const geo = loadAreas(), directory = JSON.parse(rd('public/data/market-directory.json')).rows;
  const observed = new Map();
  for (const city of cd.core.cities) {
    for (let d = 1; d <= 10; d++) {
      const now = Date.UTC(2026, 9, d, 3), state = cd.todayState(city, now);
      const radio = cd.radioState(city, ...at(city.id), now);
      assert.equal(radio.market, state.markets[0] || null, city.id);
      for (const name of state.markets) {
        const key = name + '/' + d;
        assert.ok(!observed.has(key), 'duplicate town listing: ' + key);
        observed.set(key, city);
      }
    }
  }
  const before = cd.core.stampCount();
  for (const m of mk.markets) {
    const district = geo.names[geo.at(m.x, m.z)].replace(/^전남광주 /, '전남 ');
    const registered = directory.find(row => row[0] === m.name && (row[6] & 32));
    if (registered) assert.ok(district.startsWith(registered[1]), m.name);
    for (const digit of m.ds) {
      const city = observed.get(m.name + '/' + (digit || 10));
      assert.ok(city && (district === city.id || district.startsWith(city.id + ' ')), m.name + ' in ' + district);
      const now = Date.UTC(2026, 9, digit || 10, 3);
      const card = cd.todayCard(m.x, m.z, now);
      assert.equal(card.title, '📰 오늘의 ' + city.name);
      assert.equal(card.state.markets[0], m.name);
      const closed = cd.todayCard(m.x, m.z, now + day);
      assert.equal(closed.title, card.title);
      assert.ok(!closed.state.markets.includes(m.name));
      assert.ok(closed.state.markets.length || closed.state.nextMarket);
      card.btns[0][1]();
      assert.deepEqual(tele.pop(), [m.x, m.z, m.name]);
    }
  }
  assert.equal(observed.size, mk.markets.length * 2);
  assert.equal(cd.core.stampCount(), before);
}
let [x, z] = at('부산'), c = cd.todayCard(x, z, t0), st = c.state;
assert.equal(c.title, '📰 오늘의 부산');
const K = kstYMD(t0), bs = CITY_DATA.cities.find(q => q.id === '부산'), sn = sunTimes(bs.lat, bs.lon, K.y, K.m, K.d);
assert.deepEqual([st.m, st.d, st.dow, st.weather], [10, 3, 6, 'snow']);
assert.deepEqual(st.sun, { rise: hhmm(sn.rise), set: hhmm(sn.set) });
assert.equal(st.night?.name, '부평깡통시장 야시장');
const dishes = FOOD_DATA.cities.find(q => q.id === '부산').dishes;
assert.equal(st.dish, dishes[Math.floor((t0 + 9 * 36e5) / day) % dishes.length][0]);
assert.notEqual(cd.todayCard(x, z, t0 + day).state.dish, st.dish, 'dish changes daily');
assert.ok(c.desc.includes(`📅 <span>오늘은 10월 3일 토요일이에요</span>`) && c.desc.includes(`<span>${WEATHER_LINE.snow}</span>`));
// 장날: 오일장이 있는 도시를 데이터에서 골라 장날과 아닌 날
// 도시마다 오늘 장 목록 = 그 도시 안 장 중 market-core isDay (todayState 로 직접 확인)
let checked = 0;
for (const q of CITY_DATA.cities) {
  const cc = { id: q.id, name: q.name };
  for (let k = 0; k < 10; k++) {
    const t = t0 + k * day, s2 = cd.todayState(cc, t);
    if (s2.markets.length) {
      assert.ok(s2.markets.every(n => mk.markets.find(m => m.name === n && mk.isDay(m, t))), 'market day from market-core');
      assert.equal(s2.nextMarket, null); checked++;
      // 전날이 장날이 아니면 다음 장날이 이날
      const p = cd.todayState(cc, t - day);
      if (!p.markets.length && p.nextMarket) { const D = kstYMD(t); assert.deepEqual([p.nextMarket.m, p.nextMarket.d], [D.m, D.d]); }
      const card = cd.todayCard(...at(q.id), t);
      if (card.title === `📰 오늘의 ${q.name}`) { tele.length = 0; card.btns[0][1](); assert.equal(card.btns[0][0], '🧺 오늘 장으로'); assert.equal(tele[0][2], s2.markets[0]); }
      break;
    }
  }
}
assert.ok(checked >= 5, 'cities with market days ' + checked);
// 축제: 데이터의 축제 하나, 기간 안이면 '지금', 그 전이면 '다음'
const { FEST_DATA } = await import('../public/journey/festival-data.js');
let festChecked = 0;
for (const q of CITY_DATA.cities) {
  for (let k = 0; k < 366 && !festChecked; k += 3) {
    const t = Date.UTC(2026, 0, 1, 3) + k * day, s2 = cd.todayState({ id: q.id, name: q.name }, t);
    if (!s2.fest) continue;
    let b = t; while (cd.todayState({ id: q.id, name: q.name }, b - day).fest === s2.fest) b -= day;
    const before = cd.todayState({ id: q.id, name: q.name }, b - day), D = kstYMD(b);
    assert.deepEqual([before.nextFest?.name, before.nextFest?.m, before.nextFest?.d], [s2.fest, D.m, D.d], 'next festival starts the first active day');
    assert.ok(FEST_DATA.fests.some(f => f[1] === s2.fest));
    festChecked++;
  }
}
assert.ok(festChecked, 'a festival checked');
// 서울: 가장 가까운 도시
const [sx, sz] = toXZ(37.5665, 126.978), near = CITY_DATA.cities.map(q => { const [qx, qz] = toXZ(q.lat, q.lon); return { q, d: Math.hypot(qx - sx, qz - sz) }; }).sort((a, b) => a.d - b.d)[0].q;
assert.equal(cd.todayCard(sx, sz, t0).title, `📰 오늘의 ${near.name} (가장 가까운 도시)`);
// J 창: 전국 도시 탭 맨 위
const q = rd('public/quests/quests.js');
assert.ok(q.indexOf('if (cd.todayCard) {') > 0 && q.indexOf('if (cd.todayCard) {') < q.indexOf('if (cd.achieveCard) {'), 'first card in the city tab');

// 3. 영어: 모든 도시 x 4 날짜 x 날씨
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout, clearTimeout, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const HAN = /[가-힣]/, esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Literal keys are handled by the exact lookup below. Compile only patterns
// and reuse the longest match for repeated weather, food and date lines.
const matches = new Map();
const tpl = Object.keys(dict).filter(k => HAN.test(k) && /\{\d+\}/.test(k)).sort((a,b) => b.length - a.length).map(k => ({ k, ko: new RegExp('^' + k.split(/\{\d+\}/).map(esc).join('(.+?)') + '$'), en: new RegExp('^' + dict[k].split(/\{\d+\}/).map(esc).join('(.+?)') + '$') }));
const bad = new Set();
let pieces = 0;
for (const w of Object.keys(WEATHER_LINE)) {
  G.weather.mode = w;
  for (const t of [t0, Date.UTC(2026, 1, 14, 3), Date.UTC(2026, 4, 5, 3), Date.UTC(2026, 6, 20, 3)]) for (const qq of CITY_DATA.cities) {
    const card = cd.todayCard(...at(qq.id), t);
    for (const p of [card.title, ...card.desc.split(/<[^>]+>/)].filter(s => HAN.test(s))) {
      pieces++;
      const s = p.trim(), out = win.__i18n.tr(s);
      if (!matches.has(s)) {
        matches.set(s, dict[s] != null ? { en: new RegExp('^' + esc(dict[s]) + '$') } : tpl.find(h => h.ko.test(s)));
      }
      const hit = matches.get(s);
      if (!hit) bad.add('no entry: ' + s); else if (HAN.test(out) || !hit.en.test(out)) bad.add(`${s} -> ${out}`);
    }
  }
}
assert.deepEqual([...bad].slice(0, 10), [], 'every line is one whole English sentence');

console.log(`[PASS] today in this city: date, weather and season, sunrise and sunset (calc), market day today or next (${checked} market cities checked against market-core), festival now or next (start day checked), night market, dish of the day, nearest city from Seoul, first card in the J city tab; English for ${pieces} pieces (${CITY_DATA.cities.length} cities x 4 dates x ${Object.keys(WEATHER_LINE).length} weathers)`);
