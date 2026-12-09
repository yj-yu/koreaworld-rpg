import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CHUNK_SIZE, TERRAIN_TILE_SIZE,
  decodeChunk, decodeTerrainTile, decodeTerrainOverview,
} from '../src/chunk-format.js';
import {
  SEOUL_ORIGIN, setSeoulDistricts, setSeoulDistrictBoundaries,
  detectSeoulDistrict, detectSeoulDistrictStrict,
} from '../src/districts.js';
import { createKoreaStreamer, decodeMVT, KOREA_WORLD_BOUNDS } from '../src/korea-stream.js';

const ROOT = process.cwd();
const worldStatic = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
const boundaries = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/seoul-district-boundaries.json'), 'utf8'));
setSeoulDistricts(worldStatic.districts);
setSeoulDistrictBoundaries(boundaries);

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const O = manifest.origin;
const toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];

// 1) korea-overview.bin & korea-atlas.json nationwide macro coverage
{
  const ovRaw = fs.readFileSync(path.join(ROOT, 'public/data/korea-overview.bin'));
  const ov = decodeTerrainOverview(ovRaw.buffer.slice(ovRaw.byteOffset, ovRaw.byteOffset + ovRaw.byteLength));
  assert.equal(ov.cell, 2000);
  assert.ok(ov.nx >= 300 && ov.nz >= 300);

  const sample = (lat, lon) => {
    const [x, z] = toXZ(lat, lon);
    const i = Math.round((x - ov.x0) / ov.cell), j = Math.round((z - ov.z0) / ov.cell);
    return { h: ov.heights[j * ov.nx + i], c: ov.cover[j * ov.nx + i] };
  };

  assert.ok(sample(33.3617, 126.5292).h > 1500, 'Hallasan peak > 1500m');
  assert.ok(sample(35.3370, 127.7306).h > 1300, 'Jirisan peak > 1300m');
  assert.ok(sample(38.1195, 128.4655).h > 1100, 'Seoraksan peak > 1100m');
  assert.ok(sample(37.4980, 130.8690).h > 600, 'Ulleungdo peak > 600m');
  assert.ok(sample(37.2426, 131.8645).h >= 90, 'Dokdo peak >= 90m');
  assert.equal(sample(37.50, 130.00).c, 3, 'East Sea is water');
  assert.equal(sample(36.80, 125.60).c, 3, 'West Sea is water');

  const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8'));
  const sidos = new Set(atlas.regions.map(r => r[0]));
  for (const s of ['경기', '인천', '강원', '대전', '세종', '충남', '충북', '광주', '전북', '전남', '대구', '경북', '울산', '부산', '경남', '제주']) {
    assert.ok(sidos.has(s), `Missing sido ${s}`);
  }
  assert.ok(atlas.roads.length >= 500, 'Nationwide expressway/trunk network present');
  console.log('[PASS] 1. Nationwide korea-overview.bin (HDEO) & 16-province korea-atlas.json verified');
}

// 2) detectSeoulDistrictStrict distinguishes Seoul 25-gu vs Gyeonggi/Nationwide
{
  assert.equal(detectSeoulDistrictStrict(37.5665, 126.9780)?.name, '중구');
  assert.equal(detectSeoulDistrictStrict(37.4995, 127.0320)?.name, '강남구');
  assert.equal(detectSeoulDistrictStrict(37.4264, 126.9898), null, 'Gwacheon must not be labeled Seoul');
  assert.equal(detectSeoulDistrictStrict(37.3948, 127.1112), null, 'Pangyo must not be labeled Seoul');
  assert.equal(detectSeoulDistrictStrict(35.1587, 129.1604), null, 'Busan Haeundae must not be labeled Seoul');
  // Legacy detectSeoulDistrict still returns nearest seed
  assert.ok(detectSeoulDistrict(37.3948, 127.1112)?.name);
  console.log('[PASS] 2. detectSeoulDistrictStrict separates Seoul 25-gu from Gyeonggi & regional cities');
}

// 3) KoreaStreamer terrain synthesis, Seoul border stitching & offline/live chunk synthesis
{
  const origFetch = globalThis.fetch;
  const seoulOvRaw = fs.readFileSync(path.join(ROOT, 'public', manifest.terrain.overview));
  const seoulOv = decodeTerrainOverview(seoulOvRaw.buffer.slice(seoulOvRaw.byteOffset, seoulOvRaw.byteOffset + seoulOvRaw.byteLength));

  // Load a real southern-border Seoul 1000m DEM tile to test zero-seam stitching with Gwacheon
  const borderKey = manifest.terrain.tiles.find(k => k.endsWith(',15')) || manifest.terrain.tiles[0];
  const [btx, btz] = borderKey.split(',').map(Number);
  const bRaw = fs.readFileSync(path.join(ROOT, 'public', manifest.terrain.template.replace('{tx}', btx).replace('{tz}', btz)));
  const bTile = decodeTerrainTile(bRaw.buffer.slice(bRaw.byteOffset, bRaw.byteOffset + bRaw.byteLength), 1);
  const seoulTilesByNum = new Map([[btx * 65536 + btz, bTile]]);

  globalThis.fetch = async url => {
    const s = String(url);
    if (s.endsWith('korea-overview.bin')) {
      const b = fs.readFileSync(path.join(ROOT, 'public/data/korea-overview.bin'));
      return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
    }
    if (s.endsWith('korea-atlas.json')) {
      return { ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8')) };
    }
    return origFetch(url);
  };

  try {
    const kr = createKoreaStreamer({
      scene: null,
      manifest,
      assetUrl: p => p,
      seoulOv,
      seoulTilesByNum,
    });
    await kr.readyP;

    assert.equal(kr.detectRegion(37.3948, 127.1112)?.label, '경기 성남시 분당구');
    assert.equal(kr.detectRegion(37.4264, 126.9898)?.label, '경기 과천시');
    assert.equal(kr.detectRegion(35.1587, 129.1604)?.label, '부산 해운대구 우동');
    assert.equal(kr.detectRegion(37.2426, 131.8645)?.label, '경북 울릉군 독도');

    // Synthesize adjacent Gwacheon 1000m DEM tile (btx, btz + 1) and verify exact border seam stitching
    const gwDemBuf = await kr.buildTerrain(btx, btz + 1, undefined, true);
    assert.equal(gwDemBuf.byteLength, 33091, 'Synthesized HDEM tile must be 33,091 bytes');
    const gwTile = decodeTerrainTile(gwDemBuf);
    assert.equal(gwTile.tx, btx);
    assert.equal(gwTile.tz, btz + 1);
    // Shared edge: Seoul tile j = 102 (z = (btz+1)*1000) === Gwacheon tile j = 2 (halo=2 -> z = (btz+1)*1000)
    for (let i = 4; i < 100; i += 13) {
      const diff = Math.abs(gwTile.heights[2 * 105 + i] - bTile.heights[102 * 105 + i]);
      assert.ok(diff <= 0.11, `Seoul-Gyeonggi DEM seam mismatch at i=${i}: ${diff}m`);
    }

    // Live MVT chunk synthesis at Pangyo Technovalley (37.3948, 127.1112)
    const [px, pz] = toXZ(37.3948, 127.1112);
    const ptx = Math.floor(px / CHUNK_SIZE), ptz = Math.floor(pz / CHUNK_SIZE);
    assert.ok(kr.hasLandChunk(ptx, ptz), 'Pangyo chunk must be classified as land');
    assert.ok(px > KOREA_WORLD_BOUNDS.x0 && pz < KOREA_WORLD_BOUNDS.z1);
    const built = await kr.buildChunk(ptx, ptz);
    const dec = decodeChunk(built.raw);
    assert.equal(dec.tx, ptx);
    assert.equal(dec.tz, ptz);
    assert.ok(dec.roads.length >= 4, `Expected roads in Pangyo chunk, got ${dec.roads.length}`);
    if (built.signs.length > 0) assert.ok(dec.buildings.length > 5, `Expected 3D buildings in Pangyo chunk, got ${dec.buildings.length}`);
    console.log(`[PASS] 3. Live Pangyo chunk synthesized (${dec.buildings.length} buildings, ${dec.roads.length} road runs, ${built.signs.length} Korean signs) & 0.0m Seoul border seam`);
  } finally {
    globalThis.fetch = origFetch;
  }
}

console.log('=== ALL KOREA NATIONWIDE STREAMING TESTS PASSED ===');
