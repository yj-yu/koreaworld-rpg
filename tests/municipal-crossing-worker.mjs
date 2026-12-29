// Round-trip the densest changed cell of each affected pack through
// the same low-detail worker used to select the candidate surfaces.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { crossingIndex, crossingSlot } from '../src/crossing-data.js';
import { packOf } from '../public/structs/footways/slot.js';
import { edit, reviewFile } from '../scripts/lib/municipal-crossings/packs.mjs';
import { crossingWorker } from '../scripts/lib/municipal-crossings/worker.mjs';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const review = JSON.parse(readFileSync(reviewFile));
const base = new Map(), changed = new Map();
for (const name of Object.keys(review.packs)) {
  const buffer = read('korea/' + name);
  base.set(name, buffer);
  changed.set(name, crossingIndex(inflateRawSync(buffer)));
}
edit(base, review, true);

// Choose the densest modified cell in each affected 16 km region.
const samples = new Map(), counts = new Map();
for (const [, a, b] of review.points) {
  const tx = Math.floor(a / 5000), tz = Math.floor(b / 5000);
  const key = tx + ',' + tz, pack = packOf(tx, tz), n = (counts.get(key) || 0) + 1;
  counts.set(key, n);
  if (!samples.has(pack) || samples.get(pack).n < n) samples.set(pack, { key, tx, tz, n });
}
const size = mesh => Object.values(mesh).reduce((n, v) => n + (v?.byteLength || 0), 0);
let maxTriangles = 0, maxBytes = 0, total = 0;
for (const [pack, { key, tx, tz, n }] of samples) {
  const run = crossingWorker(tx, tz);
  const name = 'xw_' + pack + '.bin';
  const old = crossingSlot(crossingIndex(inflateRawSync(base.get(name))), tx, tz);
  const added = crossingSlot(changed.get(name), tx, tz);
  assert.deepEqual(added.slice(0, old.length), old);
  assert.equal((added.length - old.length) / 6, n);
  const before = await run(old);
  const after = await run(added);
  const triangles = (after.road.idx.length - before.road.idx.length) / 3;
  let expected = 0;
  for (let i = old.length; i < added.length; i += 6) expected += added[i + 4] > 7 ? 24 : 12;
  assert.equal(triangles, expected, 'unexpected corner expansion at ' + key);
  assert.equal(after.roadSegs.length, before.roadSegs.length);
  maxTriangles = Math.max(maxTriangles, triangles);
  maxBytes = Math.max(maxBytes, size(after.road) - size(before.road));
  total += n;
}
assert.ok(total >= samples.size && maxTriangles <= 72 && maxBytes < 8192);
console.log('[PASS] municipal crossing worker', { cells: samples.size, total, maxTriangles, maxBytes });
