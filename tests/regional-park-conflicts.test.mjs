import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { edgeDistance } from '../scripts/regional-services/area-distance.mjs';
import { parkConflicts, rejectedParks } from '../scripts/regional-services/park-conflicts.mjs';
import { sortedLeaves, spatialLeaves } from '../scripts/regional-services/partition.mjs';

const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url)));
const areas = loadAreas();
const group = read('data/places/portal-leisure.json').groups.park;
const cases = read('scripts/regional-services/park-review.json');
const rows = cases.map(([,, name, lat, lon]) => [name, ...xz(lon, lat).map(Math.round), 'park']);

test('addresses disagree with both projected and rounded districts by several kilometres', () => {
  const cases = [...parkConflicts(group, areas).values()];
  assert.equal(cases.length, 9);
  assert(cases.every(c => c.gap > 9000 && c.expected !== c.actual));
  assert.equal(cases.filter(c => c.expected === '경남 양산시').length, 7);
  assert.equal(cases.filter(c => c.actual === '부산 부산진구').length, 6);
  assert.throws(() => parkConflicts(group, { names: [''], at: () => 0 }));
  const first = group.rows.find(row => row[0] === rows[0][0]);
  assert.throws(() => parkConflicts({ ...group, rows: [...group.rows, first] }, areas));
  assert.throws(() => parkConflicts({ ...group, rows: group.rows.filter(r => r !== first) }, areas));
});

test('measure edge interiors and island rings, including the closing segment', () => {
  const ring = [129000000, 35000000, 100000, 0, 0, 100000, -100000, 0];
  const island = [128800000, 35000000, 0, 0, 10000, 0, 0, 10000, -10000, 0];
  const [x, z] = xz(129, 35.05);
  assert.equal(edgeDistance(x - 2000, z, [[[...ring]]]), 2000);
  const point = xz(128.8, 35.005);
  assert(edgeDistance(...point, [[ring]]) > 2000);
  assert(edgeDistance(...point, [[ring], [island]]) < 1);
});

test('same name, nearby coordinates and another category cannot hide a valid site', () => {
  const [name, x, z] = rows[0];
  const valid = [[name, x + 1, z, 'park'], ['다른공원', x, z, 'park'], [name, x, z, 'sport']];
  assert.deepEqual(rejectedParks([...rows, ...valid], areas), new Set(rows));
  assert.throws(() => rejectedParks([...rows, [...rows[0]]], areas));
  assert.throws(() => rejectedParks(rows.slice(1), areas));
});

test('filter partition endpoints and recompute bounds without leaking an empty page', () => {
  const points = [['A', 1, 1], ['B', 2, 2], ['C', 3, 3]];
  const rejected = new Set([points[0], points[2]]);
  const check = (i, page) => assert.deepEqual([i, page], [0, [points[1]]]);
  assert.deepEqual(spatialLeaves(points, check, 0, Infinity, rejected), [[2, 2, 2, 2]]);
  assert.deepEqual(sortedLeaves(points, name => name, check, rejected),
    sortedLeaves([points[1]], name => name, check));
  assert.deepEqual(spatialLeaves(points, assert.fail, 0, Infinity, new Set(points)), []);
  assert.deepEqual(sortedLeaves(points, name => name, assert.fail, new Set(points)), []);
});

test('the published park and Busan activity pages withhold exactly the disputed destinations', () => {
  const index = read('public/app-ext/regional-index.json');
  const parks = index.nearby.park.flatMap(box => read('public/korea/regional-pages/' + box.at(-1) + '.json'));
  const busan = read('public/data/regional-sports/bs.json');
  assert.equal(parks.length, 15066);
  assert.equal(busan.rows.length, 60);
  for (const [,, name, lat, lon] of cases) {
    const [x, z] = xz(lon, lat).map(Math.round);
    assert(!parks.some(r => r[0] === name && r[1] === x && r[2] === z));
    assert(!busan.rows.some(r => r[0] === name && r[2] === Math.round(lat * 1e6) && r[3] === Math.round(lon * 1e6)));
  }
});
