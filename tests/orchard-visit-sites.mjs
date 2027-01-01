// Keep the walk tied to the actual regional road and orchard tiles without
// requiring either nationwide data set in the quest's runtime module.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { TILE, tileName, tileRows } from '../public/grounds/format.js';
import { hash } from '../public/nature/kit.js';
import { VISIT_SITES } from '../public/grounds/orchards/visit-sites.js';
import { CELL, packOf, slotRange, slotRoads } from '../public/structs/footways/slot.js';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const gx = -3, gz = 29;
const rows = [...tileRows(read('data/grounds/' + tileName('orchards', gx, gz)))];
const tx = -67, tz = 944;
const raw = inflateRawSync(read('korea/r_' + packOf(tx, tz) + '.bin'));
const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
const roads = slotRoads(dv, ...slotRange(dv, tx, tz), tx, tz);

// Same ground-level segment, same side throughout. A nearby road on the
// other side of a junction or a bridge would not guarantee a continuous walk.
function onEdge(site, a, b, width) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const x = site.x - a[0], z = site.z - a[1];
  const length = Math.hypot(dx, dz);
  if (!length) return false;
  const along = (x * dx + z * dz) / length;
  const side = (dx * z - dz * x) / length;
  return along > 0 && along < length && Math.abs(side - width / 2) < .1;
}

assert.deepEqual(VISIT_SITES.map(s => s.id), ['a', 'b', 'c']);
assert.ok(roads.some(r => r.c === 3 && !r.flags && r.P.some((p, i) =>
  i && VISIT_SITES.every(s => onEdge(s, r.P[i - 1], p, r.w)))),
  'All viewpoints need the same continuous road edge');

let distance = 0;
for (const [i, site] of VISIT_SITES.entries()) {
  const { treeX, treeZ, x, z } = site;
  assert.equal(Math.floor(x / CELL), tx);
  assert.equal(Math.floor(z / CELL), tz);
  const orchard = rows.find(row => row[2] === 0 &&
    gx * TILE + row[0] / 10 === treeX && gz * TILE + row[1] / 10 === treeZ);
  assert.ok(orchard, 'Retain the actual patch for ' + site.id);
  assert.equal(orchard[4], site.fruit);
  assert.equal(orchard[6], site.look);
  assert.ok(orchard.slice(8).some((n, j) => j % 2 === 0 && n > 0), 'Live rows');
  assert.equal(site.seed, Math.floor(hash(Math.round(treeX * 10), Math.round(treeZ * 10), 57) * 1e6));
  assert.ok(Math.hypot(treeX - x, treeZ - z) < 10);
  if (i) {
    const prev = VISIT_SITES[i - 1];
    const length = Math.hypot(x - prev.x, z - prev.z);
    assert.ok(z < prev.z && length > 100 && length < 120);
    distance += length;
  }
}
console.log('Seogwipo orchard walk:', VISIT_SITES.length, 'stops,', Math.round(distance), 'm');
