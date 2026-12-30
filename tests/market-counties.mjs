import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { countyMarkets, mergeCountyMarkets } from '../scripts/import-county-markets.mjs';
import { MARKET_DATA } from '../public/journey/market-data.js';
import { createMarketCore } from '../public/journey/market-core.js';
import { createRegionalCrowd } from '../public/npc/regional-crowd.js';
import { dayEvents } from '../public/news/news.js';

// Synthetic portal records. Column positions follow the Korean market standard.
const row = (name, district, days, count, lat = '36.1234567') => {
  const columns = [name, '5일장', '', district, days, lat, '128.251233', count, '', '', '', '', '', '', '', '2026-11-09'];
  return '<tr class="contentsTr">' + columns.map(value => '<td>' + value + '</td>').join('') + '</tr>';
};
const fixtures = [
  row('가시장', '강원특별자치도 고성군', '1일+6일', 42),
  row('나시장(별칭)', '강원특별자치도 고성군', '5일+10일', 70),
  row('다시장', '경상남도 고성군', '2일+7일', 53),
  row('라시장', '경상남도 고성군', '2일+4일+7일+9일', 84),
  row('마시장', '경상남도 고성군', '3일+8일', 92, ''),
  row('바시장', '강원특별자치도 정선군', '2일+7일', 120),
  row('사시장', '서울특별시 중구', '2일+7일', 20),
  row('아시장', '제주특별자치도 제주시', '3일+8일', 8),
  row('자시장', '제주특별자치도 제주시', '4일+9일', 18),
];
const picks = countyMarkets(fixtures.join(''));
assert.deepEqual(picks.map(v => v.market[0]), ['나시장', '다시장', '아시장', '자시장']);
assert.deepEqual(picks[0].market, ['나시장', '강원', 36.12346, 128.25123, [5, 0]]);
assert.deepEqual(countyMarkets(fixtures.reverse().join('')), picks);
assert.throws(() => countyMarkets(row('<img>', '경상남도 고성군', '1일+6일', 10)), /Review name/);

const json = name => JSON.parse(readFileSync(new URL('../public/' + name + '.json', import.meta.url), 'utf8'));
const news = json('data/news/korea'), rules = json('data/news/events'), pulse = json('data/news/pulse');
const seoul = json('data/seoul-markets'), O = json('chunks/manifest').origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const journey = createMarketCore(MARKET_DATA, toXZ);
const crowd = createRegionalCrowd(MARKET_DATA, toXZ);
const added = MARKET_DATA.markets.slice(20);
assert.ok(added.length >= 60 && !added.some(m => m[1] === '서울'));
assert.ok(new Set(added.map(m => m[1])).size >= 12);
assert.deepEqual(added.find(m => m[0] === '표선오일시장'), ['표선오일시장', '제주', 33.322717, 126.830383, [2, 7]]);
assert.deepEqual(added.find(m => m[0] === '울진바지게시장'), ['울진바지게시장', '경북', 36.99192, 129.40228, [2, 7]]);

// The phone, crowds and physical stalls should agree even after sorting a travel card.
for (let day = 1; day <= 10; day++) {
  const now = Date.UTC(2026, 7, day, 2);
  const active = journey.markets.filter(m => m.ds.includes(day % 10));
  journey.today(now).reverse();
  assert.deepEqual(journey.today(now), active);
  const events = dayEvents(now, rules, pulse, seoul, toXZ, news).filter(e => e.id.startsWith('o5:'));
  assert.equal(events.length, active.length);
  for (const m of journey.markets) {
    const open = active.includes(m);
    assert.equal(journey.nearToday(m.x, m.z, now, 1), open ? m : null);
    assert.equal(crowd.at(m.x, m.z, 11, day).market, open ? m.name : null);
    assert.equal(crowd.at(m.x, m.z, 16, day).market, null);
    assert.equal(events.some(e => e.id.startsWith('o5:' + m.name + ':') && e.sd === m.sd), open);
  }
}

// Guard mobile transfer and the number of active day events independently.
const transfer = gzipSync(JSON.stringify(added)).length;
assert.ok(transfer <= 2500);
// The union adds 46 records to the reviewed 74. Guard every KST digit,
// including the two new peak days. Only one market can spawn local stalls.
const sizes = Array.from({ length: 10 }, (_, d) => journey.today(Date.UTC(2026, 7, d + 1)).length);
assert.deepEqual(sizes, [23, 27, 24, 26, 20, 23, 27, 24, 26, 20]);
const selected = [
  ['표선오일시장', '제주', 33.32272, 126.83038, [2, 7]],
  ...MARKET_DATA.markets.slice(74),
];
assert.deepEqual(mergeCountyMarkets(MARKET_DATA.markets, selected), MARKET_DATA.markets);
assert.throws(() => mergeCountyMarkets(MARKET_DATA.markets, [
  ['표선오일시장', '제주', 33.32272, 126.83038, [1, 6]],
]), /conflicting market/);
assert.throws(() => mergeCountyMarkets(MARKET_DATA.markets, [selected[0], selected[0]]), /Duplicate/);
console.log('[PASS] County markets, ' + added.length + ' added, ' + transfer + ' gzip bytes per data copy');
