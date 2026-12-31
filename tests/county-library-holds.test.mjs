import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countyLibraryHolds } from '../scripts/regional-services/county-library-holds.mjs';
import { nameLeaves, sortedLeaves, spatialLeaves } from '../scripts/regional-services/partition.mjs';
import { initialKey } from '../public/app-ext/regional/indexing.js';

const areas = ['경북 영양군', '경북 칠곡군'];
const conflicts = [
  ['영양공공도서관', 188231, 100418, 'library', 0],
  ['경상북도교육청 영양도서관', 188231, 100414, 'library', 0],
  ['북삼도서관', 126282, 165538, 'library', 1],
  ['석적도서관', 120341, 166847, 'library', 1],
];
const keep = [
  ['칠곡군립도서관', 125434, 176544, 'library', 1],
  conflicts[0].with(1, 188232),
  conflicts[2].with(3, 'school'),
  conflicts[3].with(4, 0),
];
const rows = [...keep, ...conflicts];

test('only exact pins are withheld and stale decisions require review', () => {
  assert.deepEqual(new Set(countyLibraryHolds(rows, areas)), new Set(conflicts));
  for (const row of conflicts) {
    assert.throws(()=>countyLibraryHolds(rows.filter(r=>r!==row), areas));
    assert.throws(()=>countyLibraryHolds([...rows, [...row]], areas));
  }
  assert.throws(()=>countyLibraryHolds(rows, areas.toReversed()));
});

test('the same reviewed rows leave spatial, Korean, Latin and initial indexes together', () => {
  const rejected = new Set(countyLibraryHolds(rows, areas));
  for (const build of [
    emit=>spatialLeaves(rows, emit, 0, Infinity, rejected),
    emit=>nameLeaves(rows, false, emit, rejected),
    emit=>nameLeaves(rows, true, emit, rejected),
    emit=>sortedLeaves(rows, initialKey, emit, rejected),
  ]) {
    const result = [];
    build((i,page)=>result.push(...page));
    assert.equal(result.length, keep.length);
    assert.deepEqual(new Set(result), new Set(keep));
  }
});
