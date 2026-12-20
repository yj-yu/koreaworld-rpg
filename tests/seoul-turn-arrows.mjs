// Regression test for real Seoul pavement directional turn arrows (T-GIS A055_P).
// Verifies binary format, spatial cell index, Gangnam/Teheran-ro orientation,
// public/app-ext/road-arrows.js runtime + dispose, and punctuation hygiene.
// Run: node tests/seoul-turn-arrows.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { wgs84ToLocal } from '../scripts/lib/ngii-hdmap.js';
import { gunzipSync } from 'node:zlib';
import { sampled } from './helpers/coverage.mjs';
import { buildBinary, KIND_MAP, reindexBinary } from '../scripts/build-seoul-turn-arrows.mjs';
import makeRoadArrows from '../public/app-ext/road-arrows.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BIN_PATH = path.join(ROOT, 'public', 'data', 'seoul-turn-arrows.bin');

// 1. Verify binary file exists and passes header + cell-index + record validation
assert.ok(fs.existsSync(BIN_PATH), 'public/data/seoul-turn-arrows.bin must exist');
const rawBuf = fs.readFileSync(BIN_PATH);
const mod = makeRoadArrows({ THREE, assetUrl: p => p });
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

// 4. Verify createRoadArrows runtime, slope-tilted matrices, out-of-Seoul culling, and dispose()
const scene = new THREE.Scene();
const ra = mod.createRoadArrows({
  scene,
  heightAt: (x, z) => 20 + x * 0.01 - z * 0.005,
  binaryData: rawBuf,
});
assert.equal(ra.loaded, true);
assert.equal(ra.disposed, false);
assert.ok(scene.children.includes(ra.mesh), 'mesh added to scene');

// Update at Gangnam
ra.update(gx, gz);
assert.ok(ra.count >= 20 && ra.count <= 600, `expected 20..600 visible instances at Gangnam, got ${ra.count}`);
assert.equal(ra.mesh.visible, true);
const m4 = new THREE.Matrix4();
ra.mesh.getMatrixAt(0, m4);
for (let i = 0; i < 16; i++) {
  assert.ok(Number.isFinite(m4.elements[i]), `matrix element ${i} must be finite`);
}
const aCell = ra.mesh.geometry.getAttribute('aCell');
assert.ok(aCell && aCell.getX(0) >= 0 && aCell.getX(0) <= 11, 'aCell attribute in 0..11');

// Update via (dt, {x, z}) signature used by streetProps loop
ra.update(0.016, { x: tx, z: tz });
assert.ok(ra.count >= 10, 'streetProps (dt, pos) update works');

// Outside Seoul hides mesh
ra.update(50000, 50000);
assert.equal(ra.count, 0);
assert.equal(ra.mesh.visible, false);

// Dispose cleans up scene and marks disposed
ra.dispose();
assert.equal(ra.disposed, true);
assert.ok(!scene.children.includes(ra.mesh), 'mesh removed from scene on dispose');
ra.update(gx, gz);
assert.equal(ra.disposed, true);

// 5. Verify zero banned punctuation (U+2014, U+2013, U+00B7) in all new/changed files
const BANNED = /[\u2014\u2013\u00b7]/;
for (const rel of [
  'scripts/build-seoul-turn-arrows.mjs',
  'public/app-ext/road-arrows.js',
  'tests/seoul-turn-arrows.mjs',
  'src/lazy-entry.js',
]) {
  const txt = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  assert.ok(!BANNED.test(txt), `banned punctuation found in ${rel}`);
}

console.log(`[PASS] seoul-turn-arrows: ${data.count} arrows in ${data.cellCount} cells (${(rawBuf.byteLength / 1024).toFixed(1)} KB), Gangnam=${gangnamArrows.length}, Teheran-ro aligned=${alignedTeheran.length}`);
process.exit(0);
