import assert from 'node:assert/strict';
import test from 'node:test';
import { auditAreas } from '../scripts/regional-services/area-coverage.mjs';
import { duplicateReview } from '../scripts/regional-services/duplicate-places.mjs';
import { summarize } from '../scripts/regional-services/audit-areas.mjs';

function fixture() {
  const first = '0'.repeat(20), second = '1'.repeat(20);
  const school = [-15, -5, 100, 200, first], museum = [10, 10, 60, 100, second];
  const catalog = {
    areas: ['', '강원 고성군', '경남 고성군', '경북 울릉군'],
    nearby: { school: [school], museum: [museum], temple: [] },
    ko: [['가', '힣', first]], en: [['a', 'z', second]]
  };
  const pages = {
    [first]: [['동초등학교', -15, -5, 'school', 1], ['동초등학교', 100, 200, 'school', 2]],
    [second]: [['해양박물관', 10, 10, 'museum', 1], ['미술관', 60, 100, 'museum', 0]]
  };
  return { catalog, read: hash => pages[hash], row: pages[first][0] };
}

test('coverage counts each spatial row once, keeping unknowns out of county totals', () => {
  const { catalog, read } = fixture();
  const fetched = [];
  const report = auditAreas(catalog, hash => { fetched.push(hash); return read(hash); });
  assert.equal(fetched.length, 2);
  assert.equal(report.count, 4);
  assert.equal(report.assigned, 3);
  assert.equal(report.unassigned.count, 1);
  assert.deepEqual(report.unassigned.byKind, { museum: 1, school: 0, temple: 0 });
  assert.deepEqual(report.totals, { museum: 2, school: 2, temple: 0 });
  assert.deepEqual(report.noCoverage, ['경북 울릉군']);
  assert.deepEqual(report.gaps.museum, ['경남 고성군', '경북 울릉군']);
  assert.deepEqual(report.gaps.temple, catalog.areas.slice(1));
  assert.deepEqual(report.districts[1].missing, ['museum', 'temple']);
  assert.equal(report.review.closePairs, 0);
  assert.match(summarize(report), /Empty districts 경북 울릉군/);
  assert.deepEqual(report.districts.map(d => d.id), [1, 2, 3]);
});

test('an incomplete district join, repeated leaf or corrupt row fails loudly', () => {
  for (const bad of [null, undefined, -1, 1.2, '2', 4]) {
    const { catalog, read, row } = fixture();
    row[4] = bad;
    assert.throws(() => auditAreas(catalog, read), /Invalid district ID/);
  }
  const { catalog, read, row } = fixture();
  row[1] = -16;
  assert.throws(() => auditAreas(catalog, read), /Unexpected destination/);
  row[1] = -15;
  catalog.nearby.school.push(catalog.nearby.school[0]);
  assert.throws(() => auditAreas(catalog, read), /repeated spatial page/);
  catalog.nearby.school.pop();
  catalog.nearby.school[0][4] = '../outside';
  assert.throws(() => auditAreas(catalog, read), /Invalid or repeated spatial page/);
});

test('a changed boundary table or a stale lookup is detected', () => {
  const { catalog, read } = fixture();
  assert.throws(() => auditAreas(catalog, read, { names: [''] }), /differs/);
  assert.throws(() => auditAreas(catalog, read, { names: catalog.areas, at: () => 0 }), /assignment changed/);
});

test('same-kind name checks span cell boundaries without flagging distant or unrelated places', () => {
  const review = duplicateReview();
  for (const row of [
    ['중앙 약국', -1, -1, 'pharmacy', 1],
    ['중앙약국'.normalize('NFD'), 29, -1, 'pharmacy', 2],
    ['중앙약국', 29, -1, 'pharmacy', 2],
    ['중앙약국', 29, -1, 'bus', 2],
    ['중앙약국', 60, -1, 'pharmacy', 2]
  ]) review.add(row);
  const report = review.result();
  assert.equal(report.closePairs, 3);
  assert.equal(report.samePositionPairs, 1);
  assert.deepEqual(report.pairs.map(p => p.metres), [30, 30, 0]);
  assert.equal(report.crowdedPoints, 0);
});

test('crowd reports count normalized distinct names and bound examples', () => {
  const review = duplicateReview();
  for (let x = 0; x < 20; x++) {
    for (let i = 0; i < 3 + x; i++) review.add(['가게' + i, x, 90, 'market', 1]);
    review.add(['가게 1', x, 90, 'market', 1]);
  }
  const result = review.result();
  assert.equal(result.crowdedPoints, 20);
  assert.equal(result.crowds.length, 12);
  assert.equal(result.crowds[0].distinctNames, 22);
  assert.equal(result.crowds[0].sample.length, 5);
  assert.equal(result.pairs.length, 12);
  assert.deepEqual(review.result(), result);
});
