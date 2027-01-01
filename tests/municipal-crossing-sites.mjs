// Independently check the actual encoded records, including road flags,
// signed coordinates, orientation and duplicates on both sides of a seam.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync, inflateRawSync } from 'node:zlib';
import { crossingIndex, crossingSlot } from '../src/crossing-data.js';
import { careRoads } from '../scripts/road-furniture/care-roads.mjs';
import { edit, reviewFile } from '../scripts/lib/municipal-crossings/packs.mjs';
import { nearbyMarks, supplemental } from '../scripts/lib/municipal-crossings/select.mjs';
import { plainStripes } from '../scripts/lib/municipal-crossings/surface.mjs';
import { projection } from '../scripts/lib/municipal-crossings/fit.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';

const read = name => readFileSync(new URL('../' + name, import.meta.url));
const review = JSON.parse(readFileSync(reviewFile));
const source = JSON.parse(gunzipSync(read('data/roads/survey-crosswalks.json.gz')));
const { xwTiles } = JSON.parse(read('public/data/korea-atlas.json'));
const base = new Map(), shipped = new Map();
for (let i = 0; i < xwTiles.length; i += 2) {
  const file = 'xw_' + xwTiles[i] + '_' + xwTiles[i + 1] + '.bin';
  const bytes = read('public/korea/' + file);
  base.set(file, bytes);
  if (review.packs[file]) shipped.set(file, crossingIndex(inflateRawSync(bytes)));
}
edit(base, review, true);
assert.deepEqual(await plainStripes(base, supplemental(source, base)), review.points);
const prior = nearbyMarks(base), roads = careRoads(), counts = new Map(), seen = [];
const ids = new Set(), districts = new Set();
let maxExtra = 0;
for (const [id, a, b, u, v, w, c] of review.points) {
  assert.ok(!ids.has(id));
  ids.add(id);
  const [lon, lat, area, , , , , day] = source.points[id];
  districts.add(area);
  assert.ok(day >= '2025-01-01' && !area.startsWith('서울|'));
  const x = a / 10, z = b / 10, ux = u / 1e4, uz = v / 1e4;
  const [ox, oz] = xz(lon, lat);
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500);
  assert.ok(Math.hypot(x - ox, z - oz) < 6.1);
  assert.ok(Math.abs(Math.hypot(ux, uz) - 1) < .0001);
  assert.ok(!prior(x, z, 25), 'an existing crossing is too close');
  assert.ok(!seen.some(([i, j]) => Math.abs(i - a) < 250 && Math.hypot(i - a, j - b) < 250));
  seen.push([a, b]);

  // Check against the existing ground-lane geometry, not just the survey.
  const local = roads(x, z).map(r => projection(x, z, r)).filter(Boolean);
  assert.ok(local.some(r => r.d < .08 && r.line.c === c && r.line.flags === 0 &&
    r.line.walkable && Math.round(r.line.half * 10) === w &&
    Math.abs(r.ux - ux) < .0001 && Math.abs(r.uz - uz) < .0001));
  assert.ok(!local.some(r => r.line.flags && r.d < r.line.half + 3.8),
    'bridge, tunnel or special road at ' + id);
  const key = tx + ',' + tz;
  counts.set(key, (counts.get(key) || 0) + 1);
  const name = 'xw_' + (tx >> 5) + '_' + (tz >> 5) + '.bin';
  const slot = crossingSlot(shipped.get(name), tx, tz);
  let found = 0;
  for (let i = 0; i < slot.length; i += 6) {
    if (Math.hypot(slot[i] + ux * 1.8 - x, slot[i + 1] + uz * 1.8 - z) < .01) {
      assert.deepEqual(slot.slice(i + 2, i + 6), [ux, uz, w / 10, c]);
      found++;
    }
  }
  assert.equal(found, 1);
}
for (const [name, index] of shipped) {
  maxExtra = Math.max(maxExtra, index.byteLength - inflateRawSync(base.get(name)).byteLength);
}
assert.ok(ids.size >= 1500 && districts.size >= 25);
assert.ok(Math.max(...counts.values()) <= 3 && maxExtra <= 1440);
console.log('[PASS] municipal crossings', { sites: ids.size, districts: districts.size, cells: counts.size, maxExtra });
