import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pages } from '../public/journey/trails/storage/pages.js';
import { readAreas, readSites, search } from '../public/journey/trails/storage/catalog.js';
import { readBounded } from '../public/journey/trails/storage/load.js';
import { pairRacks } from '../scripts/regional-amenities/rack-transit.mjs';
import { locations } from '../scripts/regional-amenities/rack-records.mjs';

const read = url => JSON.parse(readFileSync(url));
const index = read(new URL('../public/data/cycle-storage/index.json', import.meta.url));

test('all published districts, coordinates, station links and device filters', () => {
  const areas = readAreas(index, pages.length);
  assert.equal(areas.length, 159);
  const seen = new Set();
  let counties = 0, shelter = 0, pump = 0, repair = 0, bus = 0, rail = 0;
  for (const area of areas) {
    const rows = readSites(read(pages[area.page]), area);
    for (const [x, z] of rows) {
      const key = x + ',' + z;
      assert(!seen.has(key));
      seen.add(key);
    }
    if (area.area.endsWith('군')) counties += rows.length;
    shelter += search(rows, area, { selected: [0] }).length;
    pump += search(rows, area, { selected: [2] }).length;
    repair += search(rows, area, { selected: [4] }).length;
    bus += search(rows, area, { transfer: 'bus' }).length;
    rail += search(rows, area, { transfer: 'rail' }).length;
  }
  assert.deepEqual([seen.size, counties, shelter, pump, repair, bus, rail],
    [7485, 651, 2718, 837, 2, 6911, 149]);
});

test('only positive declarations count, null capacity remains unknown', () => {
  const pos = { x: 0, z: 0 };
  const rows = [[4, 3, 14, 10, '2019-01-01', '강진 터미널', 100],
    [0, 2, null, 2, '2018-01-01'], [2, 0, 50, 5, '2020-01-01']];
  assert.deepEqual(search(rows, pos, {}).map(hit => hit.d), [2, 2, 5]);
  assert.equal(search(rows, pos, { selected: [0, 2], minimum: 10, query: '강진터 미널' })[0].row, rows[0]);
  assert.equal(search(rows, pos, { selected: [0], minimum: 15 }).length, 0);
  assert.equal(search(rows, pos, { transfer: 'rail' }).length, 0);
});

test('registration excludes water, ambiguous boundaries, rentals and repeated positions', () => {
  const base = { x: 3, z: 2, date: '2019-03-01', spaces: 10, flags: 0 };
  const result = locations([base, { ...base, x: 3.1, date: '2020-05-02', spaces: 4 },
    { ...base, x: 2.1 }, { ...base, x: 4 }, { ...base, x: 5, rental: true }],
    { at: x => x === 2 ? 0 : 1, names: ['', '강원 평창군'] }, x => x === 4 ? [0, 13] : [0]);
  assert.equal(result.length, 1);
  assert.equal(result[0].spaces, 4);
  const [rack] = pairRacks(result, [
    { x: 4, z: 2, name: 'A', area: 'B', kind: 'bus' },
    { x: 403, z: 2, name: 'C', area: result[0].area, kind: 'bus' },
    { x: 404, z: 2, name: 'D', area: result[0].area, kind: 'rail' }]);
  assert.equal(rack.bus.d, 400);
  assert.equal(rack.rail, undefined);
});

test('reject wrong district, wrong version, impossible flags, bad dates and oversized payloads', async () => {
  const area = { area: 'A', count: 1 };
  const data = { v: 1, districts: [['A', [[1, 2, 4, 3, '2019-10-04']]]] };
  assert.throws(() => readAreas({ ...index, v: 0 }, pages.length));
  assert.throws(() => readSites(data, { ...area, area: 'B' }));
  assert.throws(() => readSites(data, area));
  data.districts[0][1][0] = [1, 2, null, 0, '2019-02-29'];
  assert.throws(() => readSites(data, area));
  await assert.rejects(readBounded('data:application/json,' + '1'.repeat(30001), new AbortController().signal), /too large/);
});
