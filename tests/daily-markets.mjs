import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { bake } from '../scripts/regional-services/daily-pages.mjs';
import { regions, products, checkPage } from '../public/journey/daily-markets/catalog.js';
import { project, matches } from '../public/journey/daily-markets/core.js';

const { skipped, pages } = bake();
const visited = new Set();
let places = 0, counties = 0, countyRows = 0, districts = 0, max = 0;
const options = { position: { x: 127.499057, z: 36.100468 }, toXZ: (lat, lon) => [lon, lat] };
const english = name => name.replace('금산군', 'Geumsan-gun').replace('금산수삼시장', 'Geumsan Ginseng Market');
let coverage = 0;
for (const [province, url] of regions) {
  const text = readFileSync(url);
  const page = checkPage(JSON.parse(text), province);
  assert.deepEqual(pages.get(province), page);
  max = Math.max(max, gzipSync(text).length);
  const towns = new Set();
  for (const row of project(page, province, options, english)) {
    places++;
    if (row.town.endsWith('군')) countyRows++;
    towns.add(row.town);
    coverage |= row.goods;
    const key = [row.x, row.z].join('/');
    assert(!visited.has(key));
    visited.add(key);
    assert(!('digit' in row || 'flags' in row));
  }
  districts += towns.size;
  counties += [...towns].filter(name => name.endsWith('군')).length;
}
assert.equal(regions.length, 16);
assert.equal(coverage, (1 << products.length) - 1);
assert(places > 750 && countyRows > 40 && max < 4096);
const data = pages.get('충남');
const rows = project(data, '충남', options, english);
assert.equal(rows[0].name, '금산수삼시장');
assert.equal(rows[0].distance, 0);
assert(rows.every(r => typeof r.tokens === 'string'));
assert.equal(matches(rows, { query: 'geumsan-gun' })[0].name, rows[0].name);
assert.equal(matches(rows, { query: 'ginsengmarket' })[0].distance, 0);
assert.equal(matches(rows, { query: 'Geumsan GINSENG' })[0].name, rows[0].name);
assert.equal(matches(rows, { query: '충남 금산 수삼시장' })[0].name, rows[0].name);
const together = matches(rows, { town: '금산군', mask: 1 | 8 });
assert(together.length && together.every(v => v.town === '금산군' && (v.goods & 9) === 9));
assert(!together.includes(rows[0]));
assert.deepEqual(matches(rows, { town: '금산군', query: '서울' }), []);
assert.throws(() => checkPage(data, '충북'));
assert.throws(() => checkPage({ ...data, version: 2 }, '충남'));
assert.throws(() => checkPage({ ...data, rows: Array(201).fill(data.rows[0]) }, '충남'));
for (const [column, value] of [[0, '<script>'], [1, ''], [2, 127e6], [3, 33e6], [4, 1 << products.length]]) {
  const invalid = data.rows[0].slice();
  invalid[column] = value;
  assert.throws(() => checkPage({ ...data, rows: [invalid] }, '충남'));
}
const source = JSON.parse(readFileSync('data/places/daily-market-goods.json'));
assert.throws(() => bake({ ...source, pinsSha256: 'changed' }));
assert.throws(() => bake({ ...source, groups: [...source.groups].reverse() }));
console.log({ places, counties, countyRows, districts, max, skipped });
