// 청크/DEM 코덱 경계 가드, 건축 연대 팔레트 유효성, 청계천/한강 수로 NaN 가드 및 GPU 해제 검증
// Run: node tests/kr-codec-waterways-hygiene.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { decodeChunk, decodeTerrainTile, CHUNK_MAGIC, eraPalette } from '../src/chunk-decode.js';
import { encodeChunk } from '../src/chunk-format.js';
import { eraOfYear, packEra, encodeEraTable, decodeEraTable } from '../src/building-era.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { setCheonggyeData, inCgcBand, cgcFloorAt, buildCgcMeshes } from '../src/cheonggyecheon.js';
import { setHanRiverData } from '../src/hanriver.js';
import { buildHanRiverSystem } from '../src/han-river-build.js';
import { offsetAt, bridgeSurfaceAt, splitPolylineOutsideHanWater } from '../src/han-geo.js';

// 1. src/chunk-decode.js: 절단,손상 버퍼 및 varint 오버플로우 방어
{
  const valid = encodeChunk(0, 0, [{ h: 12, k: 2, flags: 0, pts: [0, 0, 10, 0, 10, 10, 0, 10] }], [{ c: 4, w: 8, pts: [0, 20, 50, 20] }]);
  // Uint8Array 슬라이스(byteOffset > 0)도 정상 디코드
  const padded = new Uint8Array(valid.byteLength + 8);
  padded.set(new Uint8Array(valid), 4);
  const dec = decodeChunk(padded.subarray(4, 4 + valid.byteLength));
  assert.equal(dec.buildings.length, 1);
  assert.equal(dec.roads.length, 1);

  // null, 빈 버퍼, 짧은 헤더, 절단 본문 -> RangeError 대신 깔끔한 Error('chunk')
  for (const bad of [null, new ArrayBuffer(0), new ArrayBuffer(10), valid.slice(0, valid.byteLength - 4)]) {
    assert.throws(() => decodeChunk(bad), /^Error: chunk$/);
  }

  // SEO3 절단 헤더 면 방어
  const badV3 = new ArrayBuffer(24), dv3 = new DataView(badV3);
  dv3.setUint32(0, (CHUNK_MAGIC & 0xffffff) | (51 << 24), true);
  dv3.setUint16(4, 1, true); dv3.setUint16(10, 100, true); dv3.setUint16(12, 0, true);
  assert.throws(() => decodeChunk(badV3), /^Error: chunk$/);

  // SEO2 무한 varint(0x80 반복) 방어
  const badVar = new Uint8Array(40), dv2 = new DataView(badVar.buffer);
  dv2.setUint32(0, (CHUNK_MAGIC & 0xffffff) | (50 << 24), true);
  dv2.setUint16(4, 1, true); dv2.setUint16(10, 1, true); dv2.setUint16(12, 0, true);
  dv2.setUint16(20, 100, true); badVar[22] = 2; badVar[23] = 0; dv2.setUint16(24, 3, true);
  badVar.fill(0x80, 26);
  assert.throws(() => decodeChunk(badVar), /^Error: chunk$/);

  // DEM 절단 버퍼(2바이트) -> RangeError 대신 Error('DEM')
  for (const bad of [null, new ArrayBuffer(2), new ArrayBuffer(12)]) {
    assert.throws(() => decodeTerrainTile(bad), /^Error: DEM$/);
  }
}

// 2. src/building-era.js & eraPalette: 잘못된 연도/연대 코드(6,7) 및 TypedArray 오프셋 방어
{
  const ERA_WALL = WORKER_TABLES[18];
  assert.equal(eraOfYear(NaN), 0);
  assert.equal(eraOfYear(Infinity), 0);
  assert.equal(eraOfYear(-1990), 0);
  // 3비트 연대 코드 6, 7(손상 바이트)은 T[5]/T[6]을 잘못 반환하지 않고 null 반환
  assert.equal(eraPalette(ERA_WALL, packEra(6, 0), 2), null, 'era 6 returns null');
  assert.equal(eraPalette(ERA_WALL, packEra(7, 0), 2), null, 'era 7 returns null');
  // 모든 정상 연대 팔레트 색이 [0, 1] 범위 유한수
  for (let e = 1; e <= 5; e++) for (let k = 0; k < 8; k++) {
    const pal = eraPalette(ERA_WALL, packEra(e, 0), k);
    if (!pal) continue;
    for (const rgb of pal) {
      assert.equal(rgb.length, 3);
      assert.ok(rgb.every(v => Number.isFinite(v) && v >= 0 && v <= 1), `valid RGB era ${e} k ${k}`);
    }
  }
  // decodeEraTable이 byteOffset > 0 인 Uint8Array 뷰도 안전하게 디코드
  const raw = encodeEraTable([{ tx: 1, tz: -2, codes: Uint8Array.from([packEra(3, 1), packEra(5, 2)]) }]);
  const pad = new Uint8Array(raw.byteLength + 10);
  pad.set(new Uint8Array(raw), 5);
  const tbl = decodeEraTable(pad.subarray(5, 5 + raw.byteLength));
  assert.equal(tbl.size, 1);
  assert.deepEqual([...tbl.get('1,-2')], [packEra(3, 1), packEra(5, 2)]);
}

// 3. src/cheonggyecheon.js: NaN 좌표, null 데이터, 멱등 GPU 해제
{
  setCheonggyeData(null);
  assert.equal(inCgcBand(0, 0), false);
  const sample = {
    step: 10, depth: 5, walk: 2.5, cross: [[30, 40]],
    s: [[0, 0, 10, 10, 20, 20, 20], [10, 0, 10, 10, 20, 20, 20], [20, 0, 10, 10, 20, 20, 20], [30, 0, 10, 10, 20, 20, 20], [50, 0, 10, 10, 20, 20, 20]],
  };
  setCheonggyeData(sample);
  assert.equal(inCgcBand(NaN, 0), false, 'NaN rejected by cheonggyecheon');
  assert.equal(cgcFloorAt(15, NaN), null);
  assert.ok(Number.isFinite(cgcFloorAt(15, 0)), 'valid stream floor height');

  const parent = new THREE.Group(), waterMat = new THREE.MeshBasicMaterial();
  let waterDisposed = 0;
  waterMat.addEventListener('dispose', () => waterDisposed++);
  const cgc = await buildCgcMeshes(parent, waterMat);
  let geosDisposed = 0;
  cgc.group.traverse(o => o.geometry?.addEventListener('dispose', () => geosDisposed++));
  cgc.dispose();
  cgc.dispose();
  assert.equal(parent.children.length, 0);
  assert.ok(geosDisposed >= 2, `disposed ${geosDisposed} geometries once`);
  assert.equal(waterDisposed, 0, 'caller waterMat not disposed');
  // Shared stone and water are both visible looking east from Independence Gate.
  // Retain every masonry ribbon, the water and their common end rows. Straight reaches skip samples.
  const full = JSON.parse(fs.readFileSync('public/data/cheonggyecheon.json', 'utf8'));
  setCheonggyeData({ ...full, mouth: undefined }); // the wall opens where Seongbukcheon runs in, counted here without the gap
  const built = await buildCgcMeshes(parent, waterMat);
  for (const [name, strips, most] of [['cgc-stone', 15, 3], ['cgc-water', 3, 1], ['cgc-flow-water', 3, 3]]) {
    const parts = built.group.children.filter(o => o.name === name).map(o => o.geometry);
    assert.ok(parts.length && parts.length <= most, name + ' batches ' + parts.length);
    const segments = parts.reduce((n, g) => n + g.index.count, 0) / strips / 6;
    assert.ok(Number.isInteger(segments) && segments < full.s.length - 1, name + ' segments ' + segments);
    assert.ok(parts.every(g => g.attributes.position.array.every(Number.isFinite)));
    for (let i = 1; i < parts.length; i++) {
      const prev = parts[i - 1].attributes.position.array, next = parts[i].attributes.position.array;
      for (let j = 0; j < strips; j++) {
        const end = prev.length / strips * (j + 1), start = next.length / strips * j;
        assert.deepEqual(prev.slice(end - 6, end), next.slice(start, start + 6));
      }
    }
  }
  built.dispose();
  waterMat.dispose();
  setCheonggyeData(null);
}

// 4. src/hanriver.js & src/han-geo.js: NaN 경과시간/좌표, 빈 폴리라인, 0구간 곡선, GPU 해제
{
  const hanData = JSON.parse(fs.readFileSync('public/data/han-river.json', 'utf8'));
  const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
  setHanRiverData(hanData);

  assert.equal(offsetAt([[10, 5], [10, 8], [20, 12]], 10), 5, 'zero-length curve segment safe');
  assert.equal(bridgeSurfaceAt(NaN, 0), null, 'NaN bridgeSurfaceAt returns null');
  assert.deepEqual(splitPolylineOutsideHanWater([]), [], 'empty polyline returns []');

  const scene = new THREE.Scene();
  const han = buildHanRiverSystem(scene, manifest.origin);
  han.update(NaN, new THREE.Vector3(0, 1, 0), 'night', false);
  han.update(12.5, new THREE.Vector3(0, 1, 0), 'sunset', false);
  let disposedMeshes = 0;
  han.group.traverse(o => { if (o.isMesh) o.geometry.addEventListener('dispose', () => disposedMeshes++); });
  han.dispose();
  han.dispose();
  // dispose 이후 update 호출도 안전
  han.update(20, new THREE.Vector3(0, 1, 0), 'noon', false);
  assert.equal(scene.children.length, 0);
  assert.ok(disposedMeshes >= 4, `han river disposed ${disposedMeshes} mesh geometries`);
}

console.log('[PASS] kr-codec-waterways-hygiene: chunk/DEM bounds, era bounds, cheonggyecheon/hanriver NaN & GPU disposal');
process.exit(0);
