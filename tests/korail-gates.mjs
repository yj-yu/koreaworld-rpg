// Check the original survey and existing deltas in both bake directions.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { nearDMZ } from '../src/dmz-range.js';
import { restoreGates } from '../scripts/rail-gates/replay.mjs';

const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url)));
const surveyed = read('data/roads/korail-gates.json');
const fits = read('data/roads/korail-fits.json');
assert.equal(surveyed.source, 'https://www.data.go.kr/data/15167060/fileData.do');
assert.equal(surveyed.rows.length, 537);
assert.equal(surveyed.date, '2026-01-01');
assert.equal(new Set(fits.map(p => p.site)).size, fits.length);
assert.equal(new Set(fits.map(p => p.tile + ':' + p.track)).size, fits.length);
const towns = boundaryTowns(), areas = new Set(), railLines = new Set();
const tiles = new Map(), expected = new Map();
const point = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]);
const decode = values => {
  let x = 0, z = 0, status = 0;
  const line = [];
  for (let i = 0; i < values.length; i += 3) {
    x += values[i];
    z += values[i + 1];
    status += values[i + 2];
    line.push([x / 10, z / 10, status]);
  }
  return line;
};

let extra = 0;
for (const row of fits) {
  const { tile, track, center } = row;
  const [line, , lon, lat] = surveyed.rows[row.site];
  assert.ok(point(center, [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950]) <= 12.1);
  assert.ok(!nearDMZ(...center));
  const town = towns(...center);
  assert.ok(town && !town.startsWith('서울|'));
  areas.add(town.split('|').slice(0, 2).join(' '));
  railLines.add(line);
  if (!tiles.has(tile)) {
    expected.set(tile, read('public/korea/rw_' + tile + '.json'));
    tiles.set(tile, structuredClone(expected.get(tile)));
  }
  const ship = tiles.get(tile).t[track][1], marked = decode(ship);
  assert.deepEqual(ship.slice(row.offset, row.offset + row.new.length), row.new);
  ship.splice(row.offset, row.new.length, ...row.old);
  const base = decode(ship);
  assert.deepEqual(base[0], marked[0]);
  assert.deepEqual(base.at(-1), marked.at(-1));
  assert.ok(marked.length - base.length <= 4);
  let j = 0;
  for (const p of marked) {
    const q = base[j];
    if (point(p, q) < .01) {
      assert.ok(p[2] === q[2] || (p[2] % 4 === 2 && q[2] % 4 === 0 && p[2] === q[2] + 2));
      j++;
    } else {
      const a = base[j - 1];
      assert.ok(point(a, p) + point(p, q) - point(a, q) < .025, 'changed rail alignment');
      assert.ok(point(center, p) < 6.1);
    }
  }
  assert.equal(j, base.length);
  const gate = marked.filter(p => point(p, center) < 7 && p[2] % 4 === 2);
  assert.ok(gate.length >= 2 && point(gate[0], gate.at(-1)) >= 2);
  assert.ok(gate.every(q => point(q, center) <= 5.1));
}
for (const [key, tile] of tiles)
  extra += JSON.stringify(expected.get(key)).length - JSON.stringify(tile).length;
assert.ok(extra > 0 && extra < 4096 && fits.length >= 40);
restoreGates(tiles);
restoreGates(tiles);
assert.deepEqual(tiles, expected);
const sample = fits[0];
tiles.get(sample.tile).t[sample.track][1][0]++;
assert.throws(() => restoreGates(tiles, [sample]), /Recheck/);
console.log('[PASS] KORAIL crossings', {
  lines: railLines.size, districts: areas.size, sites: fits.length, tiles: tiles.size, extra
});
