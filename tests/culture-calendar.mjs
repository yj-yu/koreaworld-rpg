import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cultureMonths } from '../scripts/journey/culture-months.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { createCityCore } from '../public/journey/city-core.js';
import { CITY_DATA } from '../public/journey/city-data.js';
import { calendarCounts, calendarRegions, calendarYears } from '../public/journey/culture-calendar-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const source = JSON.parse(read('data/places/culture-dates.json'));
const raw = read('public/journey/culture-months.json').replaceAll('\r\n', '\n');
const geo = loadAreas(), data = JSON.parse(raw);
assert.ok(Buffer.byteLength(raw) <= 24576);
assert.deepEqual(cultureMonths(source, geo), data);
const core = createCityCore(CITY_DATA, (lat, lon) => xz(lon, lat), {});
const { cities } = core;
const position = cities.find(c => c.id === '경남 창녕군').regions[0];
const { districts, nearest } = calendarRegions(data, cities, position);
assert.equal(nearest.name, '경남 창녕군');
assert.equal(districts.size, 197);
assert.equal([...districts.values()].filter(row => row.target).length, 170);
assert.equal([...districts.values()].filter(row => row.name.endsWith('군')).length, 78);
for (const name of ['강원 인제군', '인천 영종구', '부산 강서구']) {
  assert.equal(districts.get(name).target, undefined, name);
}

// Old cached tables keep all 145 city destinations. New ward anchors
// must point to an actual stamp of the parent, including shared labels.
const legacy = calendarRegions({ version: 1, rows: data.rows }, cities, position).districts;
assert.equal([...legacy.values()].filter(row => row.target).length, 145);
assert.equal(data.anchors.length, 25);
for (const [i, index] of data.anchors) {
  const [name] = data.rows[i];
  assert.equal(legacy.get(name).target, undefined);
  const target = districts.get(name).target;
  const parent = name === '세종시' ? '세종' : name.startsWith('전남광주 ') ? '광주' : name.split(' ')[0];
  const stamp = core.cityAt(target.x, target.z);
  assert.equal(stamp.id, parent, name);
  assert.equal(stamp.regions[index].x, target.x);
  assert.equal(stamp.regions[index].z, target.z);
  assert.equal(calendarRegions(data, cities, target).nearest.name, name);
  const stale = { ...stamp, regions: stamp.regions.map(p => ({ ...p, x: p.x + 20 })) };
  assert.equal(calendarRegions(data, [stale], position).districts.get(name).target, undefined);
}
for (const row of legacy.values()) if (row.target) assert.deepEqual(districts.get(row.name).target, row.target);
const first = data.anchors[0];
for (const anchors of [null, [first, first], [[-1, 0, 0, 0]], [[first[0], -1, 0, 0]], [['3',0,1,2]]]) {
  assert.throws(() => calendarRegions({ ...data, anchors }, cities, position));
}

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
