import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { join, spelling } from '../scripts/metro-services/join.mjs';
import { METRO_DATA } from '../public/journey/metro-data.js';
import { createMetroCollector } from '../public/journey/metro-core.js';
import { facts } from '../public/journey/metro-services/facts.js';
import { closest, directory, matching, report, search } from '../public/journey/metro-services/lookup.js';

const source = JSON.parse(readFileSync(new URL('../data/amenities/metro-services.json', import.meta.url)));
const metro = createMetroCollector(METRO_DATA, {});
const list = directory(metro, 0, 0, value => value);

test('each game station and line has an individual report and every omitted line is documented', () => {
  const { lookup, unmatched } = join(METRO_DATA.stations, METRO_DATA.lines, source.rows);
  assert.equal(unmatched.length, 5);
  assert.equal(list.length, 196);
  assert.equal(lookup.size, 201);
  assert.deepEqual(Object.fromEntries(lookup), facts);
  const records = list.flatMap(row => row.reports);
  assert.equal(records.length, lookup.size);
  assert.equal(records.filter(r => r.labels || r.paving).length, 82);
  for (const { station, reports } of list) {
    assert.equal(station.lines.length, reports.length);
    for (const r of reports) {
      const record = source.rows.find(([id, name]) =>
        r.line.id === id && spelling(name) === spelling(station.name));
      assert.equal(r.outside + r.inside * 4, record[2]);
      assert.equal(r.labels + r.paving * 32, record[3]);
    }
  }
});

test('line-specific join refuses ambiguous spellings and another city', () => {
  const row = ['busan-1', '부산', 3, 495];
  const stations = [['부산역', 'busan', [0]]];
  const lines = [['busan-1']];
  const combine = data => join(stations, lines, data);
  assert.equal(combine([row]).lookup.size, 1);
  assert.throws(() => combine([row, row.with(1, '부산역')]));
  assert.throws(() => combine([row.with(0, 'daegu-1')]));
  assert.throws(() => combine([row.with(2, 16)]));
  assert.throws(() => combine([row.with(3, 1024)]));
  assert.equal(report(list[0].station, { id: 'unknown' }), null);
});

test('transfer facilities cannot be combined across platforms', () => {
  const rows = [
    { line: { id:'one' }, inside:0, outside:2, labels:0, paving:0 },
    { line: { id:'two' }, inside:3, outside:1, labels:1, paving:0 },
  ];
  assert.deepEqual(matching(rows, { outside:true, tactile:true }), []);
  assert.deepEqual(matching(rows, { outside:true, inside:true }), []);
  assert.deepEqual(matching(rows, { inside:true, tactile:true }), [rows[1]]);
  assert.deepEqual(matching(rows, { line:'one', inside:true }), []);
});

test('distance order uses the nearest game entrance and never moves it to an equipment exit', () => {
  assert.deepEqual(closest([[9, 10], [-2, -4], [5, 7]], 1, 0), { x:-2, z:-4, metres:5 });
  assert.equal(closest([], 0, 0), undefined);
  assert.ok(list.every((row, i) => !i || row.entry.metres >= list[i - 1].entry.metres));
  for (const { station, entry } of list) {
    assert.ok(station.ent.some(([x, z]) => x === entry.x && z === entry.z));
  }
});

test('Korean and translated search, live collection state and per-line filters', () => {
  const station = metro.stations.find(s => s.name === '부산역');
  const entries = directory(metro, 0, 0, value => value === '부산역' ? 'Busan Station' : value);
  for (const query of ['부 산 역', 'BUSAN-station']) {
    const found = search(entries, {}, { query, line:'busan-1' });
    assert.equal(found.length, 1);
    assert.equal(found[0].station, station);
    assert.deepEqual(search(entries, { [station.id]: 1 }, { query, unvisited:true }), []);
  }
  assert.ok(search(entries, {}, { line:'daegu-1' }).length > 0);
  assert.deepEqual(search(entries, {}, { line:'daegu-1', tactile:true }), []);
  assert.deepEqual(metro.saved, {});
});
