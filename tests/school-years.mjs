import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { CITY_DATA } from '../public/journey/city-data.js';
import { albumIndex, schoolPage, filterYears, yearChoices } from '../public/journey/school-years-core.js';

const root = new URL('../public/journey/school-years/', import.meta.url);
const load = path => readFileSync(new URL(path, root));
const raw = load('index.json');
assert(raw.length <= 4096);
const data = JSON.parse(raw);
const saved = Object.freeze({ '강원 홍천군': 100, '경남 고성군': 101, '서울': 102 });
const index = albumIndex(data, '강원 홍천군', saved);
assert.deepEqual(index.start, { province: '강원', town: '홍천군' });
assert(index.collected.has('강원 홍천군'));
assert(!index.collected.has('서울'));
assert(!index.collected.has('강원 고성군'));
assert.equal(albumIndex(data).collected.size, 0);
assert.throws(() => albumIndex({ ...data, version: 2 }));
assert.throws(() => albumIndex({ version: 1, regions: Array(9).fill(['강원','../../private',['홍천군']]) }));

const towns = new Set(CITY_DATA.cities.map(c => c.id));
const files = ['index.json'];
let count = 0, counties = 0, rural = 0, quizzes = 0, combinations = 0;
for (const region of index.regions.values()) {
  const file = region.page + '.json';
  files.push(file);
  const page = load(file);
  assert(page.length <= 12288);
  assert.equal(createHash('sha256').update(page).digest('hex').slice(0, 20), region.page);
  const { towns: records } = schoolPage(JSON.parse(page), region);
  for (const [town, rows] of records) {
    assert(towns.has(region.province + ' ' + town));
    count += rows.length;
    if (town.endsWith('군')) { counties++; rural += rows.length; }
    if (town === '홍천군') assert.equal(rows.length, 38);
    for (const decade of [0, ...new Set(rows.map(([year]) => Math.floor(year / 10) * 10))]) {
      for (const grade of [-1, 0, 1, 2]) {
        const subset = filterYears(rows, decade, grade);
        assert.deepEqual(subset, rows.filter(row =>
          (!decade || Math.floor(row[0] / 10) === decade / 10) && (grade === -1 || grade === row[2])));
        const distinct = new Set(subset.map(row => row[0])).size;
        const cards = yearChoices(Object.freeze(subset), () => .47);
        assert.equal(cards.length, distinct < 2 ? 0 : Math.min(distinct, 3));
        assert.equal(new Set(cards.map(row => row[0])).size, cards.length);
        assert(cards.every(row => subset.includes(row)));
        if (!decade && grade === -1 && cards.length) quizzes++;
        combinations++;
      }
    }
  }
}
assert.deepEqual(readdirSync(root).sort(), files.sort());
assert.deepEqual([index.count, count, counties, rural], [127, 1092, 69, 559]);
const area = { province: '강원', towns: ['홍천군'] };
const example = (entries, ref = '2025-01-01') => schoolPage(['강원', [ref], [['홍천군', entries]]], area);
const valid = [1987, '강원초', 0, 0];
assert.throws(() => example([valid, valid]));
assert.throws(() => example([valid], '2025-02-29'));
assert.throws(() => example([[2030, '강원초', 1, 0]]));
assert.throws(() => example([[1999, '<script>', 0, 0]]));
assert.throws(() => example([[1999, '홍천초', 0, 3]]));
assert.throws(() => example([[1999, '홍천초', 4, 0]]));
assert.throws(() => schoolPage(['강원', ['2025-01-01'], [['고성군', [valid]]]], area));
console.log('[PASS] school chronology', { count, counties, rural, quizzes, combinations });
