// Regression test for real Seoul pavement directional turn arrows (T-GIS A055_P).
// Verifies binary format, spatial cell index, Gangnam/Teheran-ro orientation,
// the 4 km packs the game reads, and the arrows laid on a road.
// Run: node tests/seoul-turn-arrows.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { wgs84ToLocal } from '../scripts/lib/ngii-hdmap.js';
import { gunzipSync } from 'node:zlib';
import { sampled } from './helpers/coverage.mjs';
import { buildBinary, centreArrows, KIND_MAP, packArrows, reindexBinary } from '../scripts/build-seoul-turn-arrows.mjs';
import * as mod from '../scripts/lib/road-arrows.mjs';
import { arrowParts, arrowShapes } from '../public/traffic-ext/lane-arrows.js';
import { applyHdPaint } from '../public/traffic-ext/hd-paint.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BIN_PATH = path.join(ROOT, 'data', 'roads', 'seoul-turn-arrows.bin');

// 1. Verify binary file exists and passes header + cell-index + record validation
assert.ok(fs.existsSync(BIN_PATH), 'data/roads/seoul-turn-arrows.bin must exist');
const rawBuf = fs.readFileSync(BIN_PATH);
const data = mod.parseArrowsBinary(rawBuf);

assert.equal(data.version, 1, 'binary version must be 1');
assert.ok(data.count > 100000, `expected > 100,000 real Seoul arrows, got ${data.count}`);
assert.ok(data.cellCount > 1000, `expected > 1,000 spatial cells, got ${data.cellCount}`);
assert.equal(rawBuf.byteLength, 16 + data.cellCount * 12 + data.count * 12, 'exact binary size');

// Validate every record in binary
const seenKinds = new Set();
let totalFromCells = 0, boundaries = 0, dir = 16;
for (const cell of data.cells.values()) {
  const cx = data.dv.getInt16(dir, true), cz = data.dv.getInt16(dir + 2, true);
  dir += 12;
  totalFromCells += cell.cnt;
  for (let i = cell.start; i < cell.start + cell.cnt; i++) {
    const o = data.recBase + i * 12;
    const x = data.dv.getInt32(o, true) * 0.1;
    const z = data.dv.getInt32(o + 4, true) * 0.1;
    const deg = data.dv.getUint16(o + 8, true) * 0.1;
    const kind = data.dv.getUint8(o + 10);
    const len = data.dv.getUint8(o + 11) * 0.1;
    assert.ok(Number.isFinite(x) && Math.abs(x) < 22000, `valid x=${x}`);
    assert.ok(Number.isFinite(z) && Math.abs(z) < 18000, `valid z=${z}`);
    assert.ok(deg >= 0 && deg < 360, `valid deg=${deg}`);
    assert.ok(kind >= 0 && kind <= 11, `valid kind=${kind}`);
    assert.ok(len >= 2.5 && len <= 8.0, `valid len=${len}`);
    assert.equal(Math.floor(x / mod.CELL_SIZE), cx);
    assert.equal(Math.floor(z / mod.CELL_SIZE), cz);
    if (x % mod.CELL_SIZE === 0 || z % mod.CELL_SIZE === 0) {
      // The left or top of a 130 m query can land exactly on this cell boundary.
      const east = x % mod.CELL_SIZE === 0;
      const near = mod.queryCells(data, x + (east ? 130 : 0), z + (east ? 0 : 130), 130, data.count);
      assert.ok(near.some(r => r.x === x && r.z === z && r.kind === kind), 'missing boundary marking');
      boundaries++;
    }
    seenKinds.add(kind);
  }
}
assert.equal(totalFromCells, data.count, 'cell directory counts sum to header count');
assert.ok(boundaries > 0);
assert.ok(reindexBinary(rawBuf).buf.equals(rawBuf), 'the deployed SARW index must be reproducible');
assert.equal(seenKinds.size, 12, 'all 12 arrow kinds 0..11 must be present');

// A direct run checks each stored marking against the rounded Seoul TOPIS export.
if (!sampled) {
  const source = JSON.parse(gunzipSync(fs.readFileSync(path.join(ROOT, 'data/ngii/seoul-a055-turn-arrows.geojson.gz'))));
  const found = new Set(), unmeasured = new Set();
  // Half a 0.1 m record step plus half a microdegree per coordinate.
  const tolerance = Math.hypot(0.05 + 0.045, 0.05 + 0.056);
  for (const { geometry, properties: p } of source.features) {
    const kind = KIND_MAP[p.A055_KND_C];
    if (p.EVE_CDE !== '001' || kind === undefined || (p.DRN == null && kind !== 11)) continue;
    const [lon, lat] = geometry.coordinates;
    const [x, , z] = wgs84ToLocal(lat, lon);
    const length = p.LENX > 0 ? Math.min(8, Math.max(2.5, p.LENX)) : 5;
    const angle = (((p.DRN ?? 0) % 360) + 360) % 360;
    for (const r of mod.queryCells(data, x, z, tolerance, 20)) {
      if (kind !== r.kind || Math.round(length * 10) !== Math.round(r.len * 10) ||
          Math.round(angle * 10) % 3600 !== Math.round(r.deg * 10)) continue;
      const key = [r.x, r.z, r.kind].join(',');
      found.add(key);
      if (p.DRN == null) unmeasured.add(key);
    }
  }
  assert.equal(found.size, data.count, 'each displayed marking must match a survey point and its attributes');
  console.log('Seoul TOPIS A055_P', found.size, 'matched,', unmeasured.size, 'bicycle symbols without DRN');
}

// 2. Verify Gangnam / Teheran-ro real arrows and road-aligned DRN angles
const [gx, , gz] = wgs84ToLocal(37.498, 127.028, 0);
const gangnamArrows = mod.queryCells(data, gx, gz, 130, 600);
assert.ok(gangnamArrows.length >= 20, `expected >= 20 arrows near Gangnam/Teheran-ro, got ${gangnamArrows.length}`);

// Teheran-ro (37.4993, 127.0320): eastbound ~21 deg, westbound ~201 deg (CCW from East)
const [tx, , tz] = wgs84ToLocal(37.4993, 127.0320, 0);
const teheranArrows = mod.queryCells(data, tx, tz, 80, 200);
assert.ok(teheranArrows.length >= 10, `expected >= 10 arrows on Teheran-ro, got ${teheranArrows.length}`);
const alignedTeheran = teheranArrows.filter(a => {
  const d1 = Math.min(Math.abs(a.deg - 21), 360 - Math.abs(a.deg - 21));
  const d2 = Math.min(Math.abs(a.deg - 201), 360 - Math.abs(a.deg - 201));
  return d1 < 12 || d2 < 12;
});
assert.ok(alignedTeheran.length >= 6, `expected Teheran-ro arrows aligned near 21/201 deg, got ${alignedTeheran.length}`);

// 3. Verify synthetic buildBinary -> parseArrowsBinary -> queryCells roundtrip
const synth = [
  { x: 123.4, z: -567.8, deg: 90.0, kind: 0, len: 5.0 },
  { x: 130.0, z: -560.0, deg: 270.5, kind: 5, len: 6.2 },
];
const built = buildBinary(synth);
const parsedSynth = mod.parseArrowsBinary(built.buf);
assert.equal(parsedSynth.count, 2);
const qSynth = mod.queryCells(parsedSynth, 125, -565, 50, 10);
assert.equal(qSynth.length, 2);
assert.ok(Math.abs(qSynth[0].x - 123.4) < 0.11 && Math.abs(qSynth[0].z - (-567.8)) < 0.11);

// Quantizing the position must precede the floor, including on negative axes.
const edge = buildBinary([
  { x: 249.96, z: -250.04, deg: 0, kind: 0, len: 5 },
  { x: -0.04, z: 0, deg: 90, kind: 2, len: 4 },
]).buf;
const boundaryData = mod.parseArrowsBinary(edge);
assert.equal(mod.queryCells(boundaryData, 250, -250, 0, 10).length, 1);
assert.equal(mod.queryCells(boundaryData, 0, 0, 0, 10).length, 1);
const wrongCell = Buffer.from(edge);
wrongCell.writeInt16LE(-1, 16);
assert.ok(reindexBinary(wrongCell).buf.equals(edge));
const overlap = Buffer.from(edge);
overlap.writeUInt32LE(0, 32);
assert.throws(() => mod.parseArrowsBinary(overlap), /directory/);
const duplicate = Buffer.from(edge);
duplicate.copy(duplicate, 28, 16, 20);
assert.throws(() => mod.parseArrowsBinary(duplicate), /directory/);
assert.throws(() => reindexBinary(edge.subarray(0, -1)), /Truncated/);
assert.throws(() => reindexBinary(Buffer.concat([edge, Buffer.alloc(1)])), /complete/);
assert.throws(() => buildBinary([{ ...synth[0], deg: NaN }]), /record/);

// 4. The packs match the survey file, and arrows sit in the middle of the surveyed lanes.
const PACKS = path.join(ROOT, 'public', 'data', 'lane-arrows'), packs = packArrows(rawBuf);
assert.deepEqual(fs.readdirSync(PACKS).sort(), Object.keys(packs).sort());
let packed = 0;
for (const name in packs) {
  assert.ok(packs[name].equals(fs.readFileSync(path.join(PACKS, name))), name + ' is stale: run build-seoul-turn-arrows.mjs --pack');
  if (name.endsWith('.bin')) packed += packs[name].readUInt16LE(132);
}
let drawn = 0;
for (let i = 0; i < data.count; i++) drawn += data.dv.getUint8(data.recBase + 12 * i + 10) < 10;
assert.equal(packed, drawn);
// Northbound, lanes at x 1 and 4. The third arrow has no lane of its own and follows its neighbour.
const lane = x => [x, 12, x, -12], lanes = new Map();
for (const x of [1, 4]) for (const z of [-1, 0, 1]) (lanes.get('0_' + z) || lanes.set('0_' + z, []).get('0_' + z)).push(lane(x));
const moved = centreArrows([[.3, 0, 0, -1], [3.4, 0, 0, -1], [6.5, 0, 0, -1], [40, 0, 0, -1]], lanes);
[1, 4, 7.1, 40].forEach((x, n) => assert.ok(Math.abs(moved[n][0] - x) < .01 && moved[n][1] === 0, 'arrow ' + n + ' at ' + moved[n]));

// Every kind is whole convex shapes inside a lane, and the ways it points are mirrored left and right.
const size = kind => arrowParts(kind).reduce((sum, p) => sum + p.area, 0);
for (let kind = 0; kind < 10; kind++) {
  for (const [x, y] of arrowShapes(kind).flat()) assert.ok(Math.abs(x) < 1.5 && y >= 0 && y <= 5, kind + ' reaches ' + [x, y]);
  assert.ok(size(kind) > 1 && size(kind) < 4);
}
assert.ok(Math.abs(size(1) - size(2)) < 1e-9 && Math.abs(size(3) - size(4)) < 1e-9);
assert.deepEqual([arrowShapes(10), arrowShapes(11)], [[], []]);
// Painted on a sloping 13 m road, a left arrow keeps its area, lies on the surface and points to the driver's left.
{
  const at = z => .05 * z, code = 65 * 16 + 1, make = () => ({
    pos: new Float32Array([-6.5, at(20), 20, 6.5, at(20), 20, 6.5, at(-20), -20, -6.5, at(-20), -20]), norm: new Float32Array([0,1,0,0,1,0,0,1,0,0,1,0]),
    col: new Float32Array(12).fill(1), uv: new Float32Array([-1.3, 0, 1.3, 0, 1.3, 8, -1.3, 8]),
    detail: new Float32Array(4).fill(code), idx: new Uint32Array([0, 1, 2, 0, 2, 3]) }), road = make();
  const stats = applyHdPaint(road, { arrows: [[1.7, 0, 0, -1, 1], [6.4, 0, 0, -1, 0]] });
  assert.equal(stats.arrows, 1, 'an arrow over the kerb is left out whole');
  let area = 0, left = 0;
  for (let i = 0; i < road.idx.length; i += 3) {
    const f = [...road.idx.slice(i, i + 3)];
    if (road.detail[f[0]] !== 3) continue;
    const [a, b, c] = f.map(k => [road.pos[3 * k], road.pos[3 * k + 2], road.pos[3 * k + 1]]);
    area += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
    for (const [x, z, y] of [a, b, c]) { assert.ok(y - at(z) > .01 && y - at(z) < .04); left = Math.min(left, x - 1.5); }
  }
  assert.ok(Math.abs(area - size(1)) < .01, 'painted ' + area + ' of ' + size(1));
  assert.ok(left < -.7);
  // Four 3 m lanes drawn by the road itself: arrows on the line between two lanes move into one lane each.
  const own = make(), centres = [];
  assert.equal(applyHdPaint(own, { arrows: [[.2, 0, 0, -1, 0], [.3, .5, 0, -1, 0], [.1, 1, 0, -1, 0]] }).arrows, 2, 'no third lane beside this line');
  for (let i = 0; i < own.detail.length; i++) if (own.detail[i] === 3) centres.push(own.pos[3 * i]);
  for (const side of [-1, 1]) {
    const xs = centres.filter(x => x * side > 0);
    assert.ok(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - 1.5 * side) < .02, 'arrow centred at ' + xs);
  }
  // A surveyed line there means that the lanes are the survey's own.
  const surveyed = make();
  for (let i = 0; i < 4; i++) surveyed.col[3 * i + 2] = 28;
  applyHdPaint(surveyed, { arrows: [[.2, 0, 0, -1, 0]] });
  assert.ok(surveyed.pos.some((x, i) => i % 3 === 0 && surveyed.detail[i / 3] === 3 && Math.abs(x - .2) < .1));
}

// 5. Verify zero banned punctuation (U+2014, U+2013, U+00B7) in all new/changed files
const BANNED = /[\u2014\u2013\u00b7]/;
for (const rel of [
  'scripts/build-seoul-turn-arrows.mjs',
  'public/traffic-ext/lane-arrows.js',
  'tests/seoul-turn-arrows.mjs',
  'src/lazy-entry.js',
]) {
  const txt = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  assert.ok(!BANNED.test(txt), `banned punctuation found in ${rel}`);
}

console.log(`[PASS] seoul-turn-arrows: ${data.count} arrows in ${data.cellCount} cells (${(rawBuf.byteLength / 1024).toFixed(1)} KB), Gangnam=${gangnamArrows.length}, Teheran-ro aligned=${alignedTeheran.length}`);
process.exit(0);
