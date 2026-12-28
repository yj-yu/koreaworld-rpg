import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readCsv } from '../scripts/heritage-kr/csv.mjs';
import { modelled, pointGrid, toWorld } from '../scripts/heritage-kr/ground.mjs';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { groundAt } from '../scripts/lib/korea-landcover.mjs';
import { checkRegisterRow, regions } from '../scripts/journey/tree-register.mjs';
import { treeProvinces } from '../public/journey/tree-directory-core.js';

const source = file => new URL('../data/heritage/' + file + '.csv', import.meta.url);
const tile = key => JSON.parse(readFileSync(new URL('../public/data/heritage-kr/' + key + '.json', import.meta.url)));
const index = tile('index'), points = pointGrid(), landmarks = modelled(), townAt = boundaryTowns();
for (const key of index.t) {
  const [u, v] = key.split('_').map(i => i * index.tile);
  for (const row of tile('t_' + key)) points.add(u + row[1], v + row[2], row);
}

const register = readCsv(source('protected-trees'));
const repairs = readCsv(source('tree-coordinate-repairs'));
const ids = new Set(), positions = new Set(), districts = new Set();
const coordinate = row => Number(row.lat) + '/' + Number(row.lon);
for (const fix of repairs) {
  const province = regions.get(fix.province), district = province + '|' + fix.county;
  const id = district + '|' + fix.designation;
  assert.ok(province && /^[가-힣0-9]+(?:-[가-힣0-9]+)+$/.test(fix.designation), id);
  assert.match(fix.reference_date, /^20\d{2}-\d{2}-\d{2}$/);
  assert.ok(!ids.has(id), id);
  ids.add(id);
  districts.add(district);

  const before = toWorld(+fix.previous_lat, +fix.previous_lon);
  const after = toWorld(+fix.lat, +fix.lon);
  for (const pos of [before, after]) {
    assert.ok(pos.every(Number.isFinite) && !positions.has(pos.join('/')), id);
    positions.add(pos.join('/'));
  }
  const found = register.filter(row => coordinate(row) === coordinate(fix));
  assert.equal(found.length, 1, id);
  const [row] = found;
  assert.equal(row.county, fix.county, id);
  assert.equal(row.province, fix.province, id);
  assert.equal(typeof checkRegisterRow(row), 'object', id);
  assert.ok(!townAt(...before)?.startsWith(district + '|'), id);
  assert.equal(townAt(...after), district + '|' + row.town, id);
  assert.ok(groundAt(...after).every(value => value !== 13 && value !== 255), id);

  const label = [row.county, row.town, row.village].join(' ');
  assert.ok(!landmarks.covers(...after, label), id);
  // Tile coordinates use tenths of a metre. Allow rounding on both axes.
  const nearby = points.near(...after, 9);
  assert.equal(nearby.length, 1, id);
  const [[distance, record]] = nearby;
  assert.ok(distance < 0.072, id);
  assert.deepEqual(record.slice(3), [
    +row.height_m, +row.girth_cm, +row.age, 1, row.species, label, -1
  ], id);
  assert.ok(!points.near(...before, 0.072).some(([, old]) =>
    old[7] === row.species && old[8] === label), id);
}

// If a relocated tree frees a slot, a previously hidden candidate must
// still be in the named township before it becomes a selectable site.
const listed = new Set(), all = new Set();
let reviewed = 0;
for (const [province, , url] of treeProvinces) {
  for (const [county, locality, , , , , , lat, lon] of JSON.parse(readFileSync(url)).rows) {
    const district = province + '|' + county;
    all.add(district);
    if (!districts.has(district)) continue;
    assert.equal(townAt(...toWorld(lat, lon)), district + '|' + locality.split(' ')[0]);
    listed.add(district);
    reviewed++;
  }
}
assert.ok(ids.size >= 39 && districts.size >= 5);
assert.deepEqual(listed, districts);
assert.ok(all.size >= 132);
console.log(ids.size, 'verified repairs,', reviewed, 'township-checked listings,', all.size, 'municipalities');
