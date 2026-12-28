import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { calibrateSchools, schoolCells } from '../scripts/lib/capacity-schools.mjs';
import { O } from '../scripts/lib/korea-cells.mjs';
import { buildKR, decodeKCap, regionPopulation, tilesFor } from '../public/npc/region-pop.js';
import { ROLE } from '../public/npc/citizen-sim.js';

function cell(x, z, stu, district = 'A') {
  return { gx: x >> 5, gz: z >> 5, sl: ((z & 31) << 5) | (x & 31), district, stu, jobs: 20, res: 80 };
}

test('school locations use signed floor coordinates, merging records in one cell', () => {
  const directory = rows => schoolCells({ fields: ['name', 'lat', 'lon'], rows });
  const site = ['A', O.lat + 1 / O.kz, O.lon - 1 / O.kx];
  assert.deepEqual(directory([site, site, ['B', ...site.slice(1)]]), new Set(['-1,-1']));
  assert.throws(() => directory([]), /KOIES/);
  assert.throws(() => directory([['A', O.lon, O.lat]]), /position/);
  assert.throws(() => directory([['A', null, O.lon]]), /position/);
  assert.throws(() => schoolCells({ fields: ['name', 'lon', 'lat'], rows: [site] }), /KOIES/);
});

test('only verified neighbours transfer school weight, including across signed tile edges', () => {
  const rows = [cell(-3, -4, 15), cell(-4, -4, 80), cell(0, 0, 0), cell(0, 1, 6, 'B'),
    cell(0, 2, 10, null), cell(1, 0, 1), cell(0, 3, 10, 'B'), cell(2, 2, 12, null)];
  const before = structuredClone(rows);
  const stats = calibrateSchools(rows, new Set(['0,0', '0,3', '2,2']));
  assert.deepEqual(rows.map(r => r.stu), [8, 80, 7, 3, 10, 1, 13, 12]);
  assert.equal(stats.maxDistrictDrift, 0);
  assert.equal(stats.shifted, 10);
  assert.equal(stats.changedDistricts, 2);
  assert.equal(stats.missingAfter, 0);
  assert.deepEqual(rows.map(({ stu, ...other }) => other), before.map(({ stu, ...other }) => other));
});

test('bounded campus weights, overflow protection and stable competing transfers', () => {
  const rows = [cell(0, 0, 65533), cell(1, 0, 3000), cell(3, 0, 0), cell(2, 0, 700)];
  const reversed = structuredClone(rows).reverse();
  const targets = new Set(['0,0', '3,0']);
  const stats = calibrateSchools(rows, targets);
  assert.equal(stats.shifted, 752);
  assert.deepEqual(rows.map(r => r.stu), [65535, 2248, 750, 700]);
  assert.deepEqual(calibrateSchools(reversed, targets), stats);
  assert.deepEqual(reversed.reverse(), rows);
  assert.throws(() => calibrateSchools([cell(0, 0, 65536)], targets), /capacity/);
});

test('no transfer without a matching published cell or a verified donor', () => {
  const rows = [cell(1, 1, 42), cell(4, 1, 0, null), cell(5, 2, 0, 'B')];
  const before = structuredClone(rows);
  const stats = calibrateSchools(rows, new Set(['4,1', '5,2', '6,1']));
  assert.deepEqual(rows, before);
  assert.equal(stats.matched, 2);
  assert.equal(stats.missingAfter, 2);
  assert.equal(stats.shifted, 0);
});

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const json = name => JSON.parse(read('data/' + name + '.json'));
const idx = json('npc/korea-capacity');
const KR = buildKR(json('gov/korea-gov'), json('economy/national'), json('korea-demography'), idx);
const schools = schoolCells();
function decode(bytes) {
  const b = inflateRawSync(bytes);
  return decodeKCap(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}

test('published nationwide weight aligns with directory cells within the tile budget', () => {
  let slots = 0, total = 0, matched = 0, positive = 0, aligned = 0, bytes = 0;
  for (const key of KR.tiles) {
    const raw = read('korea/cp_' + key + '.bin');
    bytes += raw.length;
    assert.ok(raw.length <= 10 * 1024);
    const [gx, gz] = key.split('_').map(Number);
    for (const [sl, row] of decode(raw)) {
      slots++;
      total += row[2];
      if (schools.has((gx * 32 + (sl & 31)) + ',' + (gz * 32 + (sl >> 5)))) {
        matched++;
        aligned += row[2];
        if (row[2]) positive++;
      }
    }
  }
  assert.equal(slots, idx.chunks);
  assert.ok(bytes < 1536 * 1024);
  assert.ok(matched > 8000);
  assert.ok(positive / matched > 0.99);
  assert.ok(aligned / total > 0.65);
});

test('seeded children in remote island windows sample local school cells', () => {
  const toLL = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx];
  // Yeonpyeong, Gageodo, Haui, Geomun. Presence in a school cell does
  // not identify the selected school or imply a usable travel route.
  for (const [cx, cz] of [[-224, -24], [-328, 776], [-168, 656], [56, 776]]) {
    const tiles = new Map(tilesFor(KR, cx, cz, 28).map(k => [k, decode(read('korea/cp_' + k + '.bin'))]));
    assert.ok(tiles.size <= 4);
    const p = regionPopulation(KR, cx, cz, { RW: 28, toLL, count: 3000, seed: 2026, tile: k => tiles.get(k) });
    let children = 0, hits = 0;
    for (let i = 0; i < p.N; i++) if (p.role[i] === ROLE.CHILD) {
      children++;
      const dest = p.work[i];
      assert.ok(p.cap.stu[dest] > 0);
      if (schools.has(p.cap.tx[dest] + ',' + p.cap.tz[dest])) hits++;
    }
    assert.ok(children > 50 && hits > children / 2, [cx, cz, hits, children].join(','));
  }
});
