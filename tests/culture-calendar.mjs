import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cultureMonths } from '../scripts/journey/culture-months.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { CITY_DATA } from '../public/journey/city-data.js';
import { calendarCounts, calendarRegions, calendarYears } from '../public/journey/culture-calendar-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const source = JSON.parse(read('data/places/culture-dates.json'));
const raw = read('public/journey/culture-months.json').replaceAll('\r\n', '\n');
const geo = loadAreas(), data = JSON.parse(raw);
assert.ok(Buffer.byteLength(raw) <= 24576);
assert.deepEqual(cultureMonths(source, geo), data);
const cities = CITY_DATA.cities.map(({ id, regions: [[lat, lon]] }) => {
  const [x,z] = xz(lon,lat);
  return { id, regions: [{ x,z }] };
});
const position = cities.find(c => c.id === '경남 창녕군').regions[0];
const { districts, nearest } = calendarRegions(data, cities, position);
assert.equal(nearest.name, '경남 창녕군');
assert.equal(districts.size, 197);
assert.equal([...districts.values()].filter(row => row.target).length, 145);
assert.equal([...districts.values()].filter(row => row.name.endsWith('군')).length, 78);
assert.equal(districts.get('강원 인제군').target, undefined);

// Replay both tables without the compiler's packed months. Two venues
// opening on the same day in one district should appear only once.
const seen = [new Set(), new Set()];
for (const [i, table] of source.tables.entries()) {
  for (const [address, lat, lon, dates] of table.rows) {
    const id = geo.at(...xz(lon / 1e6, lat / 1e6));
    const label = geo.names[id];
    if (!id || !(label === address || label.startsWith(address + ' ') || label === '세종시' && address === '세종')) continue;
    for (const date of dates) seen[i].add(label.split(' ').slice(0,2).join(' ') + '/' + date);
  }
}
assert.deepEqual(seen.map(s => s.size), [811,8015]);
const all = [new Map(),new Map()];
for (const [kind, dates] of seen.entries()) {
  for (const date of dates) {
    const key = date.slice(0, -2);
    all[kind].set(key, (all[kind].get(key) ?? 0) + 1);
  }
}
for (const row of districts.values()) {
  if (row.target) {
    const {x,z} = row.target;
    assert.equal(geo.names[geo.at(x,z)].split(' ').slice(0,2).join(' '), row.name);
  }
  const totals = calendarCounts(row);
  for (let month = 0; month < 12; month++) {
    const years = [], sum = [0,0];
    for (let year = 2018; year <= 2026; year++) {
      const values = calendarCounts(row, year);
      const key = row.name + '/' + year + String(month + 1).padStart(2, '0');
      const actual = values.map(a => a[month]);
      assert.deepEqual(actual, all.map(t => t.get(key) ?? 0), key);
      if (actual.some(Boolean)) years.push(year);
      for (const i of [0,1]) sum[i] += actual[i];
    }
    assert.deepEqual(calendarYears(row, month), years);
    assert.deepEqual(totals.map(a => a[month]), sum);
  }
}
for (const s of [[0],[-1,1],[0,0],[0,1,0,1],[1,29],[107,1],[12,1,11,1]]) {
  assert.throws(() => calendarRegions({ version:1, rows:[['경남 창녕군',s,[],1]] }, cities, position));
}
assert.throws(() => calendarRegions({ version:2, rows:[] }, cities, position));
assert.throws(() => calendarRegions({ version:1, rows:[data.rows[0], data.rows[0]] }, cities, position));
console.log('Calendar checked for all 197 districts, 9 years, 12 months and both categories');
