import test from 'node:test';
import assert from 'node:assert/strict';
import { stationPlaces, stations } from '../scripts/regional-services/stations.mjs';

const table = s => ({ src: 'Korail timetable via korean-train-stats (CC BY 4.0)', s });

test('regional rail retains rural stations, large hubs and the Seoul fringe', async () => {
  const rows = await Array.fromAsync(stations());
  assert.ok(rows.length >= 250);
  assert.ok(rows.every(r => r.kind === 'rail' && r.source === 'korail' &&
    r.name.endsWith('역') && !r.name.endsWith('역역')));
  const byName = new Map(rows.map(r => [r.name, r]));
  for (const name of ['서울역', '수서역', '상봉역', '왕십리역', '용산역', '영등포역', '옥수역', '청량리역']) {
    assert.ok(!byName.has(name), name);
  }
  for (const name of ['광명역', '행신역', '부산역', '판교(충남)역', '판교(경기)역', '진부(오대산)역']) {
    assert.ok(byName.has(name), name);
  }
  for (const [name, x, z] of [['증평역', 53454, 87495], ['봉화역', 154301, 74913]]) {
    assert.deepEqual(byName.get(name), { name, x, z, kind: 'rail', source: 'korail' });
  }
});

test('negative cells use floor division and repeated stations keep distinct locations', () => {
  const source = table([
    ['선로', '', -1, -500], ['봉화역 ', '', -501, -500], ['봉화', '', -501, -500],
    ['봉화', '', -501, 4500],
  ]);
  const rows = [...stationPlaces(source, { '-1,-1': 1 })];
  assert.deepEqual(rows.map(r => [r.name, r.z]), [['봉화역', -500], ['봉화역', 4500]]);
});

test('unexpected provenance, missing manifest and corrupt points block a bake', () => {
  const cells = { '0,0': true };
  const data = table([['봉화', '', 20000, 25000]]);
  assert.throws(() => [...stationPlaces({ ...data, src: '' }, cells)], /attribution/);
  assert.throws(() => [...stationPlaces(data, {})], /exclusion/);
  for (const row of [['<역>', '', 0, 0], ['봉화', '', null, 0], ['봉화', '', 20000, 900000]]) {
    assert.throws(() => [...stationPlaces(table([row]), cells)], /Invalid/);
  }
});
