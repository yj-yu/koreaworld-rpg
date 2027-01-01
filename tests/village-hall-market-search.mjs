import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extractInitials } from '../public/journey/directory-initials.js';
import { districts } from '../public/journey/village-halls/catalog.js';
import { project as projectHalls, find } from '../public/journey/village-halls/core.js';
import { regions } from '../public/journey/daily-markets/catalog.js';
import { project as projectDaily, matches } from '../public/journey/daily-markets/core.js';
import { marketCalendar, projectMarkets, findMarkets } from '../public/journey/market-directory-core.js';

const read = url => JSON.parse(readFileSync(url, 'utf8'));
const position = { x: 0, z: 0 }, toXZ = (lat, lon) => [lat, lon];
const english = name => 'Local ' + name.length;
const initial = name => name.replace(/\s/g, '').replace(/[가-힣]/g,
  c => 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0) - 0xac00) / 588)]);

const terms = ['local', 'ㄱㅈ2ㄹ'.normalize('NFKC'), 'village'];
const match = extractInitials(terms);
assert.deepEqual(terms, ['local', 'village']);
assert(match('거진2리마을회관|거진읍'));
assert(!match('거진|2리마을회관'));
assert(!match('거진6리마을회관'));
assert.equal(extractInitials(['gangwon', '거진읍']), null);
assert(extractInitials(['ㄲㄸㅃㅆㅉ'.normalize('NFKC')])('까따빠싸짜'));

let halls = 0, daily = 0;
for (const district of districts) {
  const rows = projectHalls(read(district[2]), district, toXZ, english);
  for (const row of rows) {
    const query = initial(row.name);
    const hits = find(rows, position, { query });
    assert(hits.some(h => h.row === row), row.name);
    assert(hits.every(h => initial(h.row.name).includes(query) || initial(h.row.town).includes(query)));
    halls++;
  }
  if (district[0] !== '강원 고성군') continue;
  const filters = { query: 'ㄱㅈ읍 ㄱㅈ２ㄹ', town: '거진읍' };
  const hits = find(rows, position, filters);
  assert.equal(hits.length, 1);
  const hall = hits[0].row;
  assert.equal(hall.name, '거진2리 마을회관');
  assert.deepEqual(find(rows, hall, filters), []);
  assert.deepEqual(find(rows, position, { ...filters, links: new Map() }), []);
  assert.deepEqual(find(rows, position, { ...filters, use: String(1 - hall.shared) }), []);
  assert.deepEqual(find(rows, position, { ...filters, query: 'ㄱㅈ2ㄹ Village' }), hits);
}

for (const [province, url] of regions) {
  const rows = projectDaily(read(url), province, { position, toXZ }, english);
  for (const row of rows) {
    assert(matches(rows, { query: initial(row.name), town: row.town, mask: row.goods }).includes(row), row.name);
    daily++;
  }
  if (province !== '강원') continue;
  assert.deepEqual(matches(rows, { query: 'ㅎㅊ군 ㅎㅊㅅㅈ' }), matches(rows, { query: '홍천군 홍천시장' }));
  assert.deepEqual(matches(rows, { query: 'ㅎㅊㅅㅈ', town: '영월군' }), []);
}

const data = read(new URL('../public/data/market-directory.json', import.meta.url));
const rows = projectMarkets(data, toXZ, 0, 0, english);
const calendar = marketCalendar(Date.UTC(2026, 11, 29));
for (const row of rows) {
  const query = initial(row.name), day = calendar.next[row.digit];
  const results = findMarkets(rows, calendar, { query, day, province: row.province, mask: row.flags });
  assert(results.includes(row), row.name);
  assert(results.every(hit => hit.digit === row.digit && hit.province === row.province));
}
assert.deepEqual(findMarkets(rows, calendar, { query: 'ㄱㅈㅈㅌㅅㅈ' }),
  findMarkets(rows, calendar, { query: '거진전통시장' }));
console.log({ halls, daily, periodic: rows.length });
