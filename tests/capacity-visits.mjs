import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { O } from '../scripts/lib/korea-cells.mjs';
import { visitSites, visitZone, visitSlot } from '../scripts/lib/visit-sites.mjs';
import { calibrateVisits } from '../scripts/lib/capacity-visits.mjs';

const district = '강원 고성군';
const other = '경남 고성군';
const cell = (x, z, retail, leisure, d = district) => ({
  gx: x >> 5, gz: z >> 5, sl: (x & 31) + (z & 31) * 32, district: d,
  retail, leisure, stu: 12, jobs: 38, res: 170,
});
const point = (x, z) => ['site', O.lat - z / O.kz, O.lon + x / O.kx];
function fixture() {
  const data = JSON.parse(readFileSync(new URL('../data/places/portal-regions.json', import.meta.url)));
  for (const g of Object.values(data.groups)) g.rows = [point(100, 100)];
  return data;
}
const area = { names: ['', district, other], at: () => 1 };

test('location and cell centre must independently resolve to the same jurisdiction', () => {
  const data = fixture();
  data.groups.village.rows = [point(-1, -1), point(-2, -2), point(10, 10), point(130, 10)];
  const areas = { ...area, at: x => Math.abs(x - 10) < .1 ? 0 : Math.abs(x - 130) < .1 ? 2 : 1 };
  const { zones, counts } = visitSites(areas, data);
  assert.deepEqual(counts.village, { records: 4, unknown: 1, conflict: 1, cells: 1 });
  assert.ok(zones.get(visitZone(-1, -1, district)).get(15).has('village'));
  assert.equal(visitSlot(-4, -4), 0);
  assert.notEqual(visitZone(-1, -1, district), visitZone(0, 0, district));
  assert.notEqual(visitZone(0, 0, district), visitZone(0, 0, other));
});

test('incomplete snapshots and mismatched coordinates fail before baking', () => {
  const data = fixture();
  data.groups.forest.rows = [['x', 127, 35]];
  assert.throws(() => visitSites(area, data), /Invalid destination/);
  data.groups.forest.rows = [];
  assert.throws(() => visitSites(area, data), /Missing directory/);
  data.groups.forest = data.groups.traditional;
  assert.throws(() => visitSites(area, data), /Missing directory/);
  data.fields.reverse();
  assert.throws(() => visitSites(area, data), /Unexpected/);
});

test('co-located destinations share one deficit per column, neighbours keep at least three quarters', () => {
  const sites = visitSites(area, fixture());
  const rows = [cell(0, 0, 2, 1), cell(1, 1, 100, 20), cell(1, 0, 1, 1),
    cell(-1, 0, 900, 900), cell(2, 1, 900, 900, other), cell(0, 1, 900, 900, null)];
  const expected = structuredClone(rows);
  Object.assign(expected[0], { retail: 27, leisure: 6 });
  Object.assign(expected[1], { retail: 75, leisure: 15 });
  const stats = calibrateVisits(rows, sites);
  assert.deepEqual(rows, expected);
  assert.equal(stats.leisure.matched, 1);
  assert.equal(stats.leisure.raised, 1);
  assert.equal(stats.retail.shifted, 25);
  for (const entry of Object.values(stats.kinds)) assert.equal(entry.raised, 1);
});

test('high weight at a listed destination never funds another destination of the same kind', () => {
  const data = fixture();
  data.groups.library.rows = [point(580, 20)];
  const rows = [cell(0, 0, 8, 500), cell(1, 0, 8, 1), cell(2, 0, 8, 1)];
  const before = structuredClone(rows);
  calibrateVisits(rows, visitSites(area, data));
  assert.deepEqual(rows, before);
});

test('largest remainders use signed zone slots to resolve ties independently of input order', () => {
  const data = fixture();
  data.groups.forest.rows = [point(520, 1)];
  const sites = visitSites(area, data);
  const rows = [cell(0, 0, 1, 1), cell(1, 0, 1, 1), cell(2, 0, 1, 7)];
  const reverse = structuredClone(rows).reverse();
  calibrateVisits(rows, sites);
  calibrateVisits(reverse, sites);
  assert.deepEqual(reverse.reverse(), rows);
  assert.deepEqual(rows.map(r => r.leisure), [2, 1, 6]);
  assert.throws(() => calibrateVisits([...rows, rows[1]], sites), /Duplicate visit cell/);
});

test('integer conservation and bounds across sparse, saturated and multi-site zones', () => {
  const data = fixture();
  data.groups.library.rows = [point(550, 550)];
  data.groups.forest.rows = [point(1010, 1510)];
  const sites = visitSites(area, data);
  const sum = (rows, field) => rows.reduce((s, r) => s + r[field], 0);
  for (let k = 1; k <= 180; k++) {
    const rows = [];
    for (let j = 0; j < 16; j++) {
      if (j && (j * 7 + k) % 5 === 0) continue;
      rows.push(cell(j % 4, j >> 2, (j * 9991 + k * k) % 65536, j % 3 ? 65535 : (k * 151 + j) % 65536));
    }
    const before = structuredClone(rows);
    calibrateVisits(rows, sites);
    for (const field of ['retail', 'leisure']) {
      assert.equal(sum(rows, field), sum(before, field));
      const mean = Math.floor(sum(before, field) / rows.length);
      for (const [i, row] of rows.entries()) {
        const v = row[field], initial = before[i][field];
        assert.ok(Number.isInteger(v) && v >= 0 && v <= 65535);
        if (v > initial) assert.ok(v <= mean);
        if (v < initial) assert.ok(v >= mean && v >= initial * .75);
      }
    }
  }
});
