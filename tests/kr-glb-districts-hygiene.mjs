// Track 18 unit tests: GLB-lite parser, footprint metrics, districts, zones, and civic props hygiene
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { parseGlbGeometries } from '../src/glb-lite.js';
import { polygonArea, polygonPerimeter, minAreaRect, sliverReason } from '../src/footprint-metrics.js';
import {
  setSeoulDistricts,
  setSeoulDistrictBoundaries,
  detectSeoulDistrict,
  detectSeoulDistrictStrict,
  inHeroLandmarkExclusion,
  heroLandmarkHitsBuilding,
  overlapsHeroLandmark,
} from '../src/districts.js';
import { createZoneManager } from '../src/zones.js';
import { placeCivic, createCivicProps } from '../src/civic-props.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';

let passed = 0;
function test(name, fn) {
  const res = fn();
  if (res && typeof res.then === 'function') {
    return res.then(() => { passed++; });
  }
  passed++;
  return Promise.resolve();
}

function makeGlb(jsonObj, binBytes = new Uint8Array(0), { magic = 0x46546c67, version = 2, jsonType = 0x4e4f534a, binType = 0x004e4942, omitBin = false } = {}) {
  const enc = new TextEncoder().encode(JSON.stringify(jsonObj));
  const jPad = (4 - (enc.length % 4)) % 4;
  const jLen = enc.length + jPad;
  const bPad = (4 - (binBytes.length % 4)) % 4;
  const bLen = binBytes.length + bPad;
  const total = 12 + 8 + jLen + (omitBin ? 0 : 8 + bLen);
  const buf = new ArrayBuffer(total);
  const dv = new DataView(buf);
  const u8 = new Uint8Array(buf);
  dv.setUint32(0, magic, true);
  dv.setUint32(4, version, true);
  dv.setUint32(8, total, true);
  dv.setUint32(12, jLen, true);
  dv.setUint32(16, jsonType, true);
  u8.set(enc, 20);
  for (let i = 0; i < jPad; i++) u8[20 + enc.length + i] = 0x20;
  if (!omitBin) {
    const off = 20 + jLen;
    dv.setUint32(off, bLen, true);
    dv.setUint32(off + 4, binType, true);
    u8.set(binBytes, off + 8);
  }
  return buf;
}

function assertCleanError(fn, pattern, label) {
  let err = null;
  try { fn(); } catch (e) { err = e; }
  assert.ok(err instanceof Error, `${label}: expected Error`);
  assert.ok(!(err instanceof RangeError), `${label}: must not throw RangeError (got ${err})`);
  assert.ok(!(err instanceof TypeError), `${label}: must not throw TypeError (got ${err})`);
  assert.match(err.message, pattern, `${label}: unexpected message "${err.message}"`);
}

await test('glb-lite parses valid minimal triangle GLB and unaligned float offsets', () => {
  const verts = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]);
  const json = {
    asset: { version: '2.0' },
    buffers: [{ byteLength: verts.byteLength }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: verts.byteLength }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' }],
    meshes: [{ name: 'tri', primitives: [{ attributes: { POSITION: 0 } }] }],
  };
  const out = parseGlbGeometries(makeGlb(json, new Uint8Array(verts.buffer)));
  assert.ok(out.tri instanceof THREE.BufferGeometry);
  assert.equal(out.tri.attributes.position.count, 3);
  assert.equal(out.tri.attributes.normal.count, 3);
  assert.ok(Number.isFinite(out.tri.boundingSphere.radius));
  out.tri.dispose();

  // Unaligned byteOffset = 2 for Float32Array should still parse cleanly without RangeError
  const padded = new Uint8Array(2 + verts.byteLength);
  padded.set(new Uint8Array(verts.buffer), 2);
  const jsonUnaligned = {
    ...json,
    buffers: [{ byteLength: padded.byteLength }],
    bufferViews: [{ buffer: 0, byteOffset: 2, byteLength: verts.byteLength }],
  };
  const out2 = parseGlbGeometries(makeGlb(jsonUnaligned, padded));
  assert.equal(out2.tri.attributes.position.count, 3);
  assert.equal(out2.tri.attributes.position.getX(1), 1);
  out2.tri.dispose();
});

await test('glb-lite rejects corrupted headers, bad chunks, OOB accessors, missing POSITION, and NaN vertices cleanly', () => {
  assertCleanError(() => parseGlbGeometries(new ArrayBuffer(8)), /Truncated GLB header/, 'truncated header');
  assertCleanError(() => parseGlbGeometries(makeGlb({}, new Uint8Array(0), { magic: 0x12345678 })), /Invalid GLB magic/, 'bad magic');
  assertCleanError(() => parseGlbGeometries(makeGlb({}, new Uint8Array(0), { version: 1 })), /Unsupported GLB version/, 'bad version');
  assertCleanError(() => parseGlbGeometries(makeGlb({}, new Uint8Array(0), { jsonType: 0x11111111 })), /Invalid GLB JSON chunk/, 'bad json chunk');

  // Truncated body
  const validBuf = makeGlb({ asset: { version: '2.0' } }, new Uint8Array(16));
  assertCleanError(() => parseGlbGeometries(validBuf.slice(0, validBuf.byteLength - 4)), /Truncated GLB body/, 'truncated body');

  // Invalid BIN chunk type
  assertCleanError(() => parseGlbGeometries(makeGlb({ asset: { version: '2.0' } }, new Uint8Array(8), { binType: 0xdeadbeef })), /Invalid GLB BIN chunk/, 'bad bin chunk');

  // Out-of-bounds accessor slice
  const oobJson = {
    asset: { version: '2.0' },
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 100 }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 10, type: 'VEC3' }],
    meshes: [{ name: 'bad', primitives: [{ attributes: { POSITION: 0 } }] }],
  };
  assertCleanError(() => parseGlbGeometries(makeGlb(oobJson, new Uint8Array(12))), /out of bounds/, 'OOB accessor');

  // Missing POSITION
  const noPosJson = {
    asset: { version: '2.0' },
    meshes: [{ name: 'nopos', primitives: [{ attributes: {} }] }],
  };
  assertCleanError(() => parseGlbGeometries(makeGlb(noPosJson, new Uint8Array(0), { omitBin: true })), /missing POSITION/, 'missing POSITION');

  // NaN vertex coordinate
  const nanVerts = new Float32Array([0, NaN, 0, 1, 0, 0, 0, 1, 0]);
  const nanJson = {
    asset: { version: '2.0' },
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: nanVerts.byteLength }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' }],
    meshes: [{ name: 'nan', primitives: [{ attributes: { POSITION: 0 } }] }],
  };
  assertCleanError(() => parseGlbGeometries(makeGlb(nanJson, new Uint8Array(nanVerts.buffer))), /Non-finite GLB position/, 'NaN vertex');

  // Palette index out of bounds
  const qVerts = new Int16Array([0, 0, 0, 99, 10, 0, 0, 0, 0, 10, 0, 0]);
  const palJson = {
    asset: { version: '2.0' },
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: qVerts.byteLength }],
    accessors: [{ bufferView: 0, componentType: 5122, count: 3, type: 'VEC3' }],
    meshes: [{ name: 'pal', extras: { q: 0.1, pal: [1, 1, 1] }, primitives: [{ attributes: { POSITION: 0 } }] }],
  };
  assertCleanError(() => parseGlbGeometries(makeGlb(palJson, new Uint8Array(qVerts.buffer))), /palette index out of bounds/, 'OOB palette');
});

await test('footprint-metrics handles valid, empty, degenerate, collinear, and NaN polygons safely', () => {
  const rect = [0, 0, 10, 0, 10, 6, 0, 6];
  assert.equal(polygonArea(rect), 60);
  assert.equal(polygonPerimeter(rect), 32);
  const mr = minAreaRect(rect);
  assert.ok(Math.abs(mr.w * mr.d - 60) < 1e-6);
  assert.ok(Math.abs(mr.minWidth - 6) < 1e-6);
  assert.equal(sliverReason(rect, 12), null);

  for (const bad of [null, undefined, [], [1, 2], [0, 0, 10, 10], [0, 0, NaN, 0, 10, 6]]) {
    assert.ok(Number.isFinite(polygonArea(bad)));
    assert.ok(Number.isFinite(polygonPerimeter(bad)));
    const r = minAreaRect(bad);
    assert.ok(Number.isFinite(r.cx) && Number.isFinite(r.cz) && Number.isFinite(r.w) && Number.isFinite(r.d) && Number.isFinite(r.yaw) && Number.isFinite(r.minWidth));
    assert.equal(sliverReason(bad, 10), 'degenerate');
  }

  // Collinear 3-point polygon: zero area, zero minWidth, all finite
  const col = [0, 0, 5, 5, 10, 10];
  assert.equal(polygonArea(col), 0);
  const cmr = minAreaRect(col);
  assert.equal(cmr.minWidth, 0);
  assert.ok(Number.isFinite(cmr.w) && cmr.w > 14);
  assert.equal(sliverReason(col, 10), 'area');

  // Non-finite height rejected as degenerate
  assert.equal(sliverReason(rect, NaN), 'degenerate');
});

await test('districts handles non-finite coordinates, nationwide boundaries, missing boundary rings, and exclusion guards', () => {
  setSeoulDistricts(WORLD_STATIC.districts);

  assert.equal(detectSeoulDistrict(NaN, 126.978), null);
  assert.equal(detectSeoulDistrict(37.5665, Infinity), null);
  assert.equal(detectSeoulDistrictStrict(NaN, NaN), null);

  // Seoul City Hall is inside Jung-gu; Busan and Jeju are outside Seoul strict bounds
  const seoul = detectSeoulDistrictStrict(37.5665, 126.978);
  assert.ok(seoul && seoul.name === '중구');
  assert.equal(detectSeoulDistrictStrict(35.1796, 129.0756), null);
  assert.equal(detectSeoulDistrictStrict(33.4996, 126.5312), null);

  // Missing boundary rings in setSeoulDistrictBoundaries must not throw
  setSeoulDistrictBoundaries({});
  assert.equal(detectSeoulDistrictStrict(37.5665, 126.978), null);
  setSeoulDistrictBoundaries(null);
  setSeoulDistricts(WORLD_STATIC.districts);

  // Hero landmark exclusion guards
  const circleEx = { id: 'test', x: 100, z: 200, r: 50, poly: null, margin: 0 };
  assert.equal(inHeroLandmarkExclusion(null, 100, 200), false);
  assert.equal(inHeroLandmarkExclusion(circleEx, NaN, 200), false);
  assert.equal(inHeroLandmarkExclusion(circleEx, 100, 200, NaN), false);
  assert.equal(inHeroLandmarkExclusion(circleEx, 110, 200), true);
  assert.equal(heroLandmarkHitsBuilding(circleEx, [0, 0, 1, 0, 1, 1], NaN, 200), false);
  assert.equal(overlapsHeroLandmark(circleEx, NaN, 200, [], 0, 0, 0, 0), false);
});

await test('zones manager guards non-finite coordinates and disposes roots cleanly', async () => {
  const scene = new THREE.Scene();
  const zm = createZoneManager(scene, [
    { id: 'test-zone', ox: 1000, oz: -1000, loadRadius: 500, unloadRadius: 900 },
  ], null, {
    origin: { lat: 37.5665, lon: 126.978, kx: 88200, kz: 110950 },
  });
  assert.equal(zm.activeAt(NaN, 0), null);
  assert.equal(zm.activeAt(1000, -1000)?.id, 'test-zone');
  assert.equal(zm.heightAt(Infinity, 0), null);
  assert.equal(zm.contains(NaN, NaN), false);
  assert.equal(zm.contains(1000, -1000), true);
  assert.equal(zm.clamp({ x: NaN, z: 0 }), false);
  assert.equal(await zm.ensureAt(NaN, 0), null);
  assert.doesNotThrow(() => zm.update({ x: NaN, z: 0 }));
  assert.doesNotThrow(() => zm.update(null));
  zm.dispose();
  assert.equal(scene.children.length, 0);
});

await test('civic-props guards non-finite elevations/polygons and disposes GPU resources and colliders cleanly', () => {
  assert.deepEqual(placeCivic({ coll: null, H: () => 0 }), []);
  assert.deepEqual(placeCivic({ coll: [], H: null }), []);

  const badBuildings = [
    { k: 5, pts: [0, 0, 10, 0], top: 20, x0: 0, z0: 0 }, // < 3 vertices
    { k: 5, pts: [0, 0, 20, 0, 20, 20, 0, 20], top: NaN, x0: 0, z0: 0 }, // NaN top
    { k: 4, pts: [0, 0, 20, 0, 20, 20, 0, 20], top: 20, x0: 0, z0: 0 }, // valid building with NaN heightAt
  ];
  const outNan = placeCivic({
    coll: badBuildings,
    own: [],
    H: () => NaN,
    rd: () => false,
    bAt: () => [],
    pg: [[NaN, 0, 0, 20, 10, 0]],
  });
  assert.equal(outNan.length, 0);

  // Valid church spire placement and full dispose verification
  const chunkColl = [
    { k: 5, pts: [0, 0, 20, 0, 20, 20, 0, 20], top: 18, x0: 0, z0: 0, x1: 20, z1: 20 },
  ];
  const validItems = placeCivic({
    coll: chunkColl,
    own: [],
    H: () => 5,
    rd: () => false,
    bAt: () => [],
    pg: [],
  });
  for (const it of validItems) {
    assert.ok(Number.isFinite(it.x) && Number.isFinite(it.y) && Number.isFinite(it.z) && Number.isFinite(it.yaw));
    assert.ok(it.s.every(Number.isFinite));
  }

  // Test createCivicProps lifecycle + GPU disposal
  const scene = new THREE.Scene();
  const byChunk = new Map([['0,0', chunkColl]]);
  const streamer = {
    root: { children: [] },
    mats: {},
    committedCount: 1,
    hasTerrainAt: () => true,
    roadWaysAround: () => [],
    roadsOfChunk: () => [],
  };
  const coll = { byChunk, quads: b => [b] };
  const civic = createCivicProps({
    scene,
    streamer,
    coll,
    isLowSpec: () => false,
    heightAt: () => 5,
    manifest: {},
  });
  let geoDisposed = 0;
  let matDisposed = 0;
  const origGeoDisp = civic.mesh.geometry.dispose.bind(civic.mesh.geometry);
  const origMatDisp = civic.mesh.material.dispose.bind(civic.mesh.material);
  civic.mesh.geometry.dispose = () => { geoDisposed++; origGeoDisp(); };
  civic.mesh.material.dispose = () => { matDisposed++; origMatDisp(); };

  civic.update(0.1, { x: 10, z: 10 });
  assert.equal(scene.children.includes(civic.mesh), true);
  civic.dispose();
  assert.equal(scene.children.includes(civic.mesh), false);
  assert.equal(geoDisposed, 1);
  assert.equal(matDisposed, 1);
  // Spire collider (if any was attached) must be removed from chunkColl on dispose
  assert.equal(chunkColl.length, 1);
  // Idempotent second dispose
  civic.dispose();
  assert.equal(geoDisposed, 1);
});

console.log(`kr-glb-districts-hygiene: ${passed} checks passed`);
