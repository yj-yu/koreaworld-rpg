import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { regions } from '../public/journey/community-decades/regions.js';
import { questions, checkPage, decade } from '../public/journey/community-decades/round.js';

const known = new Set(JSON.parse(readFileSync(new URL('../public/data/country/towns.json', import.meta.url))).towns.map(r => r[0]));
const districts = new Set(), counties = new Set();
let total = 0, towns = 0, countyTotal = 0, largest = 0;
for (const region of regions) {
  const raw = readFileSync(region[2]);
  largest = Math.max(largest, gzipSync(raw).length);
  const data = JSON.parse(raw);
  assert.deepEqual(Object.keys(data).sort(), ['province', 'rows', 'version']);
  const rows = checkPage(data, region);
  assert.throws(() => checkPage({ ...data, province:'서울' }, region));
  assert.throws(() => checkPage({ ...data, version:7 }, region));
  assert.throws(() => checkPage({ ...data, rows:[rows[0], ...rows.slice(0, -1)] }, region));
  assert.throws(() => checkPage({ ...data, rows:[[...rows[0], 'unknown'], ...rows.slice(1)] }, region));
  // A nested single-element array can pass a regex via coercion, then fail
  // when the directory splits or translates an administrative label.
  for (const field of [0, 1]) {
    const bad = rows[0].slice();
    bad[field] = [bad[field]];
    assert.throws(() => checkPage({ ...data, rows:[bad, ...rows.slice(1)] }, region), /Invalid township label/);
  }
  for (const row of rows) {
    const [name, town, ...bins] = row;
    const area = data.province + '|' + name;
    assert.ok(known.has(area + '|' + town));
    districts.add(area);
    towns++;
    const size = bins.reduce((a, b) => a + b);
    total += size;
    if (name.endsWith('군')) {
      counties.add(area);
      countyTotal += size;
    }
    const pool = rows.filter(other => other[0] === name);
    for (const seed of [0, 0.5, 0.999]) {
      const round = questions(pool, row, () => seed);
      assert.equal(round[0].row, row);
      assert.equal(new Set(round.map(q => q.row)).size, Math.min(pool.length, 3));
      assert.equal(round.length, 3);
      for (const q of round) {
        assert.equal(q.row[0], name);
        assert.deepEqual(q.options, [...new Set(q.options)].sort((a, b) => a - b));
        assert.equal(q.options.length, 3);
        assert.ok(q.options.some(i => q.answers.includes(i)));
        const data = q.row.slice(2);
        const dates = data.flatMap((n, i) => Array(n).fill(decade(i)));
        const expected = q.kind === 'peak' ? data.flatMap((n, i) => n === Math.max(...data) ? [decade(i)] : [])
          : [q.kind === 'first' ? dates[0] : dates.at(-1)];
        assert.deepEqual(q.answers.map(decade), expected);
      }
    }
  }
}
assert.deepEqual([regions.length, districts.size, counties.size, towns, total, countyTotal], [10, 58, 25, 495, 14713, 6506]);
assert.ok(largest < 2500);
const tied = ['거창군', '거창읍', ...Array(8).fill(1)];
const [peak] = questions([tied], tied);
assert.equal(peak.answers.length, 8);
assert.equal(peak.options.length, 3);
console.log(towns, 'townships', total, 'records, largest gzip', largest);
