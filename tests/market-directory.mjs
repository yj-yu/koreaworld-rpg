import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { MARKET_DATA } from '../public/journey/market-data.js';
import { prepareMarketSearch, findMarkets, marketCalendar, projectMarkets, PARKING, RESTROOM, SEAFOOD, STALLS } from '../public/journey/market-directory-core.js';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url), 'utf8');
const source = read('data/market-directory.json');
const data = JSON.parse(source);
assert.ok(gzipSync(source).length < 8192);
assert.ok(data.rows.length >= 280 && data.rows.length <= 500);
assert.ok(new Set(data.rows.map(r => r[1])).size >= 110);
assert.equal(data.source, 'https://www.data.go.kr/data/15012894/standard.do');
assert.equal(new Set(data.rows.map(r => r.slice(0, 3).join(' '))).size, data.rows.length);
const O = JSON.parse(read('chunks/manifest.json')).origin;
const project = (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
let translations = 0;
const rows = projectMarkets(data, project, ...project(33.322717, 126.830383), s => {
  translations++;
  return s === '표선면' ? 'Pyoseon-myeon' : s;
});
const places = new Set(data.rows.flatMap(([, district, locality]) =>
  [district, locality].filter(Boolean).join(' ').split(' ')));
assert.equal(translations, 0, 'opening the directory does not translate labels');
for (const [name, district, locality, lat, lon, digit, flags] of data.rows) {
  assert.ok(!district.startsWith('서울'));
  assert.ok(district.endsWith('군') || district.startsWith('제주') || /[읍면]$/.test(locality));
  assert.ok(Number.isInteger(flags) && flags >= 0 && flags < 64);
  if (!(flags & STALLS)) continue;
  assert.ok(MARKET_DATA.markets.some(([n, sd, la, lo, ds]) =>
    name === n && district.startsWith(sd) && la === lat && lo === lon && digit === ds[0]));
}
assert.equal(rows.filter(r => r.flags & STALLS).length, MARKET_DATA.markets.length - 20);
assert.throws(() => projectMarkets({ rows: [['Market', 'A', '', 0, 0, 2, 1]] }, project, 0, 0));
// KST midnight, short months, leap years and market days 10, 20, 30, 31.
for (const year of [2027, 2028]) {
  for (let date = Date.UTC(year, 0, 1); date < Date.UTC(year + 1, 0, 1); date += 864e5) {
    const { dates, next } = marketCalendar(date - 9 * 36e5);
    assert.equal(dates[0].label, new Date(date).toISOString().slice(5, 10));
    for (let digit = 1; digit <= 5; digit++) {
      const matches = dates.findIndex(q => [digit, digit + 5].includes(Number(q.label.slice(-2)) % 10 || 10));
      assert.ok(matches >= 0);
      assert.equal(next[digit], matches);
    }
  }
}
const c = marketCalendar(Date.parse('2027-01-01T15:00:00Z'));
assert.equal(c.dates[0].label, '01-02');
assert.equal(findMarkets(rows, c)[0].name, '표선오일시장');
findMarkets(rows, c, { day: 0, mask: RESTROOM, soonest: true });
for (const query of ['표선5일장', '표선５일시장', '표선오일장'.normalize('NFD'), '표선 오일장']) {
  assert.equal(findMarkets(rows, c, { query })[0].name, '표선오일시장');
}
assert.equal(translations, 0, 'date filters and Korean queries need no romanization');
const page = findMarkets(rows, c).slice(0, 6);
for (const row of page) {
  assert.equal(row.enName, row.name);
  assert.ok(row.enPlace);
}
assert.equal(translations, page.length + new Set(page.flatMap(r => r.place.split(' '))).size);
const before = translations;
assert.equal(findMarkets(rows, c, { query: 'Pyoseon 제주', day: 0 })[0].distance, 0);
assert.equal(translations, before, 'filter by date and Korean terms before translating');
assert.equal(findMarkets(rows, c, { query: '표선PY' }).length, 0);
// Switching from a Korean query to English retains all alias matches.
const keys = rows.map(r => r.tokens);
assert.equal(translations, rows.length + places.size);
assert(keys.every(key => typeof key === 'string' && !/[\s'-]/.test(key)));
assert.equal(findMarkets(rows, c, { query: '표선PY' }).length, 0);
assert.equal(findMarkets(rows, c, { query: 'Ｐｙｏｓｅｏｎ' })[0].distance, 0);
assert.deepEqual(rows.map(r => r.tokens), keys);
for (const query of ['표선5일장', '표선５일시장', '표선오일장'.normalize('NFD'), '표선 오일장']) {
  assert.equal(findMarkets(rows, c, { query })[0].name, '표선오일시장');
}
assert.equal(findMarkets(rows, c, { query: '구례오일장' })[0].name, '구례5일시장');
assert.ok(findMarkets(rows, c, { query: '시장' }).some(row => row.name === '표선오일시장'));
assert.equal(c.midnight, Date.parse('2027-01-02T15:00:00Z'));
assert.equal(findMarkets(rows, c, { query: '제주 Pyoseon myeon', day: 0 })[0].distance, 0);
assert.equal(findMarkets(rows, c, { query: '표선면', day: 1 }).length, 0);
assert.ok(findMarkets(rows, c, { query: '덕산시장' }).length >= 2);
assert.equal(findMarkets(rows, c, { query: '덕산시장 산청군' }).length, 1);
const mask = PARKING | RESTROOM | SEAFOOD;
const filtered = findMarkets(rows, c, { province: '전남', mask, soonest: true });
assert.ok(filtered.length);
for (const [i, row] of filtered.entries()) {
  assert.equal(row.province, '전남');
  assert.equal(row.flags & mask, mask);
  if (i) assert.ok(c.next[row.digit] >= c.next[filtered[i - 1].digit]);
}
assert.equal(findMarkets(rows, c, { query: 'no results' }).length, 0);
assert.equal(translations, rows.length + places.size, 'typing must not trigger translation');
// Background tasks may run after close. They must leave all labels untouched.
{
  const jobs = [], original = globalThis.scheduler;
  const controller = new AbortController();
  try {
    globalThis.scheduler = { postTask(fn, options) {
      assert.equal(options.priority, 'background');
      jobs.push(fn);
    } };
    const cold = projectMarkets(data, project, 0, 0, () => assert.fail('closed directory'));
    prepareMarketSearch(cold, controller.signal);
    controller.abort();
    assert.equal(jobs.length, 1);
    jobs.shift()();
    assert.equal(jobs.length, 0);
    const live = new AbortController();
    let count = 0;
    const warm = projectMarkets(data, project, 0, 0, key => { count++; return 'new-' + key; });
    prepareMarketSearch(warm, live.signal);
    while (jobs.length) jobs.shift()();
    assert.equal(count, warm.length + places.size);
    assert.equal(findMarkets(warm, c, { query: 'new' }).length, warm.length);
    assert.equal(count, warm.length + places.size);
  } finally {
    if (original === undefined) delete globalThis.scheduler;
    else globalThis.scheduler = original;
  }
}
const fresh = projectMarkets(data, project, 0, 0, key => 'new-' + key);
assert.ok(fresh.every(r => r.enPlace.split(' ').every(word => word.startsWith('new-'))));
console.log('[PASS] rural market dates, data, filters, travel coordinates and transfer budget');
