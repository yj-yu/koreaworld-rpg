import assert from 'node:assert/strict';
import test from 'node:test';
import { readCsv } from '../scripts/heritage-kr/csv.mjs';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { culture } from '../scripts/regional-services/culture.mjs';
import { alignRegisteredSites } from '../scripts/regional-services/registered-sites.mjs';

const areas = loadAreas();
const records = readCsv(new URL('../data/heritage/khs-sites.csv', import.meta.url));
const originals = new Map([['temple', []], ['heritage', []], ['monument', []]]);
for await (const { name, kind, x, z } of culture()) {
  if (!originals.has(kind)) continue;
  const a = Math.round(x), b = Math.round(z);
  originals.get(kind).push([name, a, b, kind, areas.at(a, b)]);
}

// Select by designation rather than name, so a homonym cannot silently
// replace a missing address. Build points independently of the game tiles.
for (const id of ['31/0001950000000/34', '31/0001420000000/34', '13/0000190000000/37', '13/0003760000000/51']) {
  const hits = records.filter(r => [r.kind_code, r.number, r.province_code].join('/') === id);
  assert.equal(hits.length, 1, id);
  const [{ name, lat, lon, province, county }] = hits;
  const [x, z] = toWorld(+lat, +lon).map(Math.round);
  const district = areas.at(x, z);
  assert.equal(areas.names[district], province + ' ' + county);
  originals.get('monument').push([name, x, z, 'monument', district]);
}

test('only the three reviewed pins move and the shrine keeps its registration', () => {
  const groups = structuredClone(originals);
  const { invalid, duplicates } = alignRegisteredSites(groups, areas);
  assert.ok(groups.get('temple').includes(invalid));
  assert.equal(invalid[0], '수현사');
  assert.deepEqual(groups.get('monument'), originals.get('monument'));
  assert.deepEqual(duplicates, groups.get('monument').filter(row => row[0] !== '수현사'));
  for (const row of duplicates) assert.ok(groups.get('monument').includes(row));
  const moved = [];
  for (const kind of ['temple', 'heritage']) {
    const before = originals.get(kind);
    assert.equal(groups.get(kind).length, before.length);
    groups.get(kind).forEach(([name, x, z, type, district], i) => {
      const [label, a, b, category, area] = before[i];
      assert.deepEqual([name, type, district], [label, category, area]);
      if (x !== a || z !== b) moved.push([name, x, z, 'monument', district]);
    });
  }
  assert.deepEqual(moved.sort(), duplicates.slice().sort());
});

test('reject stale or ambiguous records before moving any other pin', () => {
  for (const change of [
    rows => rows.pop(),
    rows => rows.push(rows[0].slice()),
    rows => rows[1][1]++,
    rows => rows[2][4] = 0,
    (rows, groups) => groups.get('heritage').push(['다른 유적', ...rows[3].slice(1, 3), 'heritage', rows[3][4]])
  ]) {
    const groups = structuredClone(originals);
    change(groups.get('monument'), groups);
    const before = structuredClone(groups);
    assert.throws(() => alignRegisteredSites(groups, areas), /Review|Occupied/);
    assert.deepEqual(groups, before);
  }
});
