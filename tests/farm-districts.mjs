// Check the offline SGIS join and the bytes the game reads. Run the slower
// node scripts/bake-farm-districts.mjs --check for an exhaustive rebuild.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { countyCodes, encodeRows } from '../scripts/bake-farm-districts.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { CELL, regionAt } from '../public/nature/farmland-plan.js';
import { readFarmDistricts } from '../public/nature/farm-districts.js';

const json = path => JSON.parse(readFileSync(path));
const data = json('public/data/nature/farmland.json');
const { rows } = json('data/gov/korea-sigungu-2025.json');
const areas = loadAreas();
const codes = countyCodes(areas.names, rows, data);
const code = label => codes[areas.names.indexOf(label)];
assert.equal(code(''), 0);
assert.equal(code('제주 제주시'), 0);
assert.equal(code('제주 서귀포시'), 0);
assert.equal(data.names[code('세종시') - 1], '세종특별자치시');
assert.equal(data.names[code('충북 청주시 서원구') - 1], '청주시');
assert.equal(code('충북 청주시 상당구'), code('충북 청주시 서원구'));
assert.throws(() => countyCodes(['unrecognised'], rows, data), /No farm profile/);

const packed = readFileSync('public/data/nature/farm-districts.bin');
assert.ok(packed.length <= 100 * 1024, 'district download');
const bytes = inflateSync(packed, { maxOutputLength: 200 * 1024 });
const arrayBuffer = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const buffer = arrayBuffer(bytes);
const districtAt = readFarmDistricts(buffer, data, CELL);

// Reversing two identically named counties preserves the names and length.
// Both the compiler and runtime must still reject a mismatched registry.
const south = code('경남 고성군') - 1;
const north = code('강원 고성군') - 1;
assert.notEqual(south, north);
assert.equal(districtAt(...xz(128.3236, 34.9728)), south);
assert.equal(districtAt(...xz(128.4697, 38.3808)), north);
const stale = structuredClone(data);
for (let i = 0; i < data.cols.length; i++) {
  const a = south * data.cols.length + i;
  const b = north * data.cols.length + i;
  [stale.at[a], stale.at[b]] = [stale.at[b], stale.at[a]];
}
assert.throws(() => countyCodes(areas.names, rows, stale), /Stale/);
assert.throws(() => readFarmDistricts(buffer, stale, CELL));

// Empty, full-width, first/last and interior gaps. Exercise
// boundaries at negative coordinates and the unsigned 16-bit end column.
const layout = { x0: -2, z0: -1, width: 300, height: 3, cell: CELL };
const lookup = (x, z) => {
  if (z < 0) return 0;
  if (z < CELL) return 1;
  if (x < 0) return 2;
  return x < 2 * CELL ? 0 : 3;
};
const sample = encodeRows(layout, data, lookup);
const get = readFarmDistricts(arrayBuffer(sample), data, CELL);
for (let j = -1; j <= 1; j++) {
  for (let i = -2; i < 298; i++) {
    const x = i * CELL, z = j * CELL;
    assert.equal(get(x, z), lookup(x, z) - 1);
    assert.equal(get(x + CELL - .01, z + CELL - .01), lookup(x, z) - 1);
  }
}
assert.equal(get(-2 * CELL - .01, 0), -1);
assert.equal(get(298 * CELL, 0), -1);
assert.throws(() => encodeRows(layout, data, () => data.names.length + 1));

// At every test position compare the encoded cell with the polygon at its
// centre. Separately compare the actual point to measure discretisation.
// Different districts can have identical crops. Report both errors.
const fields = ['tunnels', 'spans', 'orchard', 'fruit', 'ginseng', 'film', 'cattle', 'straw', 'lit'];
function audit(points, label) {
  const stats = { checked: 0, before: 0, after: 0, cropsBefore: 0, cropsAfter: 0 };
  for (const [x, z] of points) {
    const cx = (Math.floor(x / CELL) + .5) * CELL;
    const cz = (Math.floor(z / CELL) + .5) * CELL;
    assert.equal(districtAt(x, z), codes[areas.at(cx, cz)] - 1, 'cell ' + cx + ',' + cz);
    const actual = codes[areas.at(x, z)] - 1;
    if (actual < 0) continue;
    const old = regionAt(data, x, z);
    const now = regionAt(data, x, z, districtAt);
    const start = actual * data.cols.length;
    const wrong = r => !r || r.name !== data.names[actual];
    const crops = r => !r || fields.some((name, i) => r[name] !== data.at[start + 2 + i]);
    stats.checked++;
    stats.before += +wrong(old);
    stats.after += +wrong(now);
    stats.cropsBefore += +crops(old);
    stats.cropsAfter += +crops(now);
  }
  assert.ok(stats.after < stats.before && stats.cropsAfter < stats.cropsBefore,
    label + ' improves both county and crop agreement over nearest centres');
  assert.ok(stats.after < stats.checked * .01, label + ' county accuracy');
  assert.ok(stats.cropsAfter < stats.checked * .01, label + ' crop accuracy');
  console.log(label, stats);
  return stats.checked;
}
const towns = json('public/data/country/towns.json').towns;
assert.ok(audit(towns.map(([, x, z]) => [x, z]), 'town centres') > 1500);

// Coordinates from scripts/build-kr-dong-points.mjs. Use the building
// clusters only for sampling, never to decide a district's identity.
const packedPoints = Buffer.from(json('public/data/kr-dong-points.json').p, 'base64');
const anchors = [];
for (let i = 0; i < packedPoints.length; i += 6) {
  const lat = 33 + packedPoints.readUInt16LE(i) / 10000;
  const lon = 124 + packedPoints.readUInt16LE(i + 2) / 8000;
  anchors.push(xz(lon, lat));
}
assert.ok(audit(anchors, 'building clusters') > 13000);
console.log('[PASS] Farm district sources, same-name counties, row encoding and grid coverage');
