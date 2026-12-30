import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { attachIslandStarts } from '../scripts/regional-services/island-starts.mjs';
import { toRow } from '../public/app-ext/regional/place.js';
import { copyStop, appendStop } from '../public/app-ext/regional/access/plan.js';

const read = file => JSON.parse(readFileSync(file, 'utf8'));
const island = () => ['섬', -127, 184, 'island', 2];
const sources = { island: 'wikidata', park: 'wikidata' };
const record = delta => ['섬', -127, 184, delta];

test('only covered water pins can carry an integral walk offset to a verified grid centre', () => {
  for (const value of [[-3, 6, 0], ['3', 6], [0, 0], [2, 5], [-123, 6], null, {}, 2]) {
    assert.throws(() => attachIslandStarts([island()], [record(value)]));
  }
  assert.throws(() => attachIslandStarts([island()], [record(0), record(0)]), /repeated/);
  assert.throws(() => attachIslandStarts([island()], [['다른 섬', -127, 184, 0]]), /Stale/);
  const unassigned = island();
  unassigned[4] = 0;
  assert.throws(() => attachIslandStarts([unassigned], [record([-3, 6])]));
  attachIslandStarts([unassigned], [record(0)]);
  const wet = toRow(unassigned, sources);
  assert.match(wet[1], /수면/);
  assert.equal(wet.length, 5);
  const other = toRow(['공원', -127, 184, 'park', 2, [-3, 6]], sources);
  assert.deepEqual(other, ['공원', '공원', 'p', -127, 184]);
});

test('nearby itineraries retain the original pin and own a separate offset pair', () => {
  const raw = island();
  attachIslandStarts([raw], [record([-3, 6])]);
  const row = toRow(raw, sources);
  const copy = copyStop(row);
  const [stop] = appendStop([], copy);
  copy[6].island[0] = 20;
  assert.deepEqual(stop[6].island, [-3, 6]);
  assert.deepEqual(row[6].island, [-3, 6]);
  assert.deepEqual(stop.slice(3, 5), [-127, 184]);
  assert.match(row[1], /도보/);
});

test('all wet island records survive the spatial pages with their original labels', () => {
  const index = read('public/app-ext/regional-index.json');
  const rows = index.nearby.island.flatMap(box => read('public/korea/regional-pages/' + box.at(-1) + '.json'));
  const original = rows.map(row => row.slice(0, 5));
  attachIslandStarts(original);
  assert.deepEqual(original, rows);
  assert.ok(rows.some(row => row[5] === 0));
  assert.ok(rows.some(row => Array.isArray(row[5])));
  for (const row of rows) {
    const view = toRow(row, index.sources, index.areas);
    assert.deepEqual(view.slice(3, 5), row.slice(1, 3));
    assert.equal(view[6]?.island !== undefined, Array.isArray(row[5]));
  }
});
