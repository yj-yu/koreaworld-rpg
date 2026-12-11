import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';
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
    if (s.includes('korea/m_') || s.includes('korea/r_') || s.includes('korea/lc_')) {
      const idx = s.indexOf('korea/');
      const rel = s.slice(idx);
      const fp = path.join(ROOT, 'public', rel);
      if (!fs.existsSync(fp)) return { ok: false, status: 404 };
      const b = fs.readFileSync(fp);
      return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
    }
    return new Response(null, { status: 404 });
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
    assert.ok((kr.atlas?.mTiles?.length || 0) >= 1400, `Expected >= 700 SKRB macro-tiles in korea-atlas.json, got ${(kr.atlas?.mTiles?.length || 0) / 2}`);
    assert.ok((kr.atlas?.rTiles?.length || 0) >= 1000, `Expected >= 500 SKRR road macro-tiles in korea-atlas.json, got ${(kr.atlas?.rTiles?.length || 0) / 2}`);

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
    for (let i = 4; i < 100; i += 13) {
      const diff = Math.abs(gwTile.heights[2 * 105 + i] - bTile.heights[102 * 105 + i]);
      assert.ok(diff <= 0.11, `Seoul-Gyeonggi DEM seam mismatch at i=${i}: ${diff}m`);
    }

    // Verify exact SKRB records & SKRR official Juso roads for each sampled slot, plus a density floor.
    const macros = new Map();
    function countSlot(tx, tz) {
      const key = `${tx >> 5}_${tz >> 5}`;
      if (!macros.has(key)) macros.set(key, inflateRawSync(fs.readFileSync(path.join(ROOT, 'public/korea', `m_${key}.bin`))));
      const raw = macros.get(key), slot = ((tz & 31) << 5) | (tx & 31);
      const start = raw.readUInt32LE(4 + slot * 4), end = raw.readUInt32LE(8 + slot * 4);
      if (end <= start + 2) return { buildings: 0, signs: 0 };
      const buildings = raw.readUInt16LE(start);
      let offset = start + 2;
      for (let i = 0; i < buildings; i++) {
        const vertices = raw.readUInt16LE(offset) & 15;
        offset += 4 + (vertices ? vertices * 4 : 6);
      }
      assert.ok(offset <= end, `SKRB buildings overrun slot ${tx},${tz}`);
      return { buildings, signs: offset < end ? raw[offset] : 0 };
    }
    for (const [label, lat, lon, minBlds, minSigns, span = 1] of [
      ['Pangyo Technovalley', 37.3948, 127.1112, 30, 15, 2],
      ['Bundang Seohyeon', 37.3851, 127.1233, 80, 15, 2],
      ['Busan Seomyeon', 35.1578, 129.0600, 300, 15],
      ['Daejeon Eunhaeng-dong', 36.3277, 127.4273, 250, 15],
      ['Gwangju Chungjang-ro', 35.1461, 126.9231, 250, 15],
      ['Jeju Yeondong', 33.4890, 126.4983, 200, 15],
      ['Ulleungdo Dodong', 37.4832, 130.9094, 150, 10],
    ]) {
      const [wx, wz] = toXZ(lat, lon);
      const ctx = Math.floor(wx / CHUNK_SIZE), ctz = Math.floor(wz / CHUNK_SIZE);
      assert.ok(kr.hasLandChunk(ctx, ctz), `${label} chunk must be classified as land`);
      let buildings = 0, roads = 0, signs = 0;
      for (let dz = 0; dz < span; dz++) for (let dx = 0; dx < span; dx++) {
        const tx = ctx + dx, tz = ctz + dz;
        const built = await kr.buildChunk(tx, tz);
        const counts = countSlot(tx, tz);
        const dec = decodeChunk(built.raw);
        assert.ok(dec.buildings.length <= counts.buildings && dec.buildings.length >= Math.floor(counts.buildings * 0.92), `${label} ${tx},${tz}: building records (${dec.buildings.length} vs ${counts.buildings})`);
        assert.equal(built.signs.length, counts.signs, `${label} ${tx},${tz}: sign records`);
        buildings += dec.buildings.length;
        roads += dec.roads.length;
        signs += built.signs.length;
      }
      assert.ok(buildings >= minBlds, `${label}: expected >= ${minBlds} buildings, got ${buildings}`);
      assert.ok(roads >= 5, `${label}: expected >= 5 official Juso roads, got ${roads}`);
      assert.ok(signs >= minSigns, `${label}: expected >= ${minSigns} Korean shop signs, got ${signs}`);
      console.log(`  [CITY] ${label}: ${buildings} buildings, ${roads} Juso roads, ${signs} real signs (slots: ${span * span})`);
    }

    // Verify Seoul border chunk non-destructive gap-fill (patchChunk preserves original prefix & appends border/missing buildings)
    let patchedSample = null;
    for (const [ck, meta] of Object.entries(manifest.chunks)) {
      const [tx, tz] = ck.split(',').map(Number);
      if (tz < 24 && tx > -28 && tx < 28) continue;
      const origBuf = fs.readFileSync(path.join(ROOT, 'public/chunks', meta.file));
      const origAb = origBuf.buffer.slice(origBuf.byteOffset, origBuf.byteOffset + origBuf.byteLength);
      const patchedAb = await kr.patchChunk(tx, tz, origAb);
      const d0 = decodeChunk(origAb), d1 = decodeChunk(patchedAb);
      if (d1.buildings.length > d0.buildings.length) {
        patchedSample = { ck, before: d0.buildings.length, after: d1.buildings.length };
        assert.equal(d1.roads.length, d0.roads.length);
        break;
      }
    }
    assert.ok(patchedSample, 'Expected at least one Seoul border chunk to receive SKRB gap-fill buildings');

    // 4) Reclaimed land regression: Songdo must be dry land (never flooded) while Incheon Bridge sea stays water
    const [sdX, sdZ] = toXZ(37.386, 126.643);
    assert.notEqual(kr.macroCoverAt(sdX, sdZ), 3, 'Songdo Central must be dry land in korea-overview.bin');
    assert.ok(kr.macroHeightAt(sdX, sdZ) >= 2.5, 'Songdo Central overview height must be >= 2.5m');
    const sdTx = Math.floor(sdX / 1000), sdTz = Math.floor(sdZ / 1000);
    const sdTile = decodeTerrainTile(await kr.buildTerrain(sdTx, sdTz, undefined, false));
    const sdI = Math.round((sdX - sdTile.x0) / sdTile.cell), sdJ = Math.round((sdZ - sdTile.z0) / sdTile.cell);
    assert.notEqual(sdTile.cover[sdJ * sdTile.n + sdI], 3, 'Songdo Central 10m terrain tile must be dry land');
    assert.ok(sdTile.heights[sdJ * sdTile.n + sdI] >= 2.5, 'Songdo Central 10m terrain height must be >= 2.5m');
    const [ibX, ibZ] = toXZ(37.413, 126.565);
    assert.equal(kr.macroCoverAt(ibX, ibZ), 3, 'Incheon Bridge open sea must remain water (cover=3)');

    // 4b) WorldCover land cover tiles: Haeundae beach turns to sand, Gimpo plain shows farmland, Gwanaksan-side hills stay forest
    {
      const hist = async (lat, lon) => {
        const [x, z] = toXZ(lat, lon), t = decodeTerrainTile(await kr.buildTerrain(Math.floor(x / 1000), Math.floor(z / 1000), undefined, false)), h = {};
        for (const c of t.cover) h[c] = (h[c] || 0) + 1;
        return h;
      };
      const hu = await hist(35.1587, 129.1600), gp = await hist(37.66, 126.62);
      console.log('  [LC] Haeundae', JSON.stringify(hu), 'Gimpo', JSON.stringify(gp));
      assert.ok((hu[12] || 0) + (hu[8] || 0) >= 200, `Haeundae beach tile must carry WorldCover bare/sand cells, got ${JSON.stringify(hu)}`);
      assert.ok((gp[11] || 0) >= 1500, `Gimpo plain tile must be mostly farmland, got ${JSON.stringify(gp)}`);
    }

    // 5) Regional bridge datum regression (Gwanggyo Lake Park, outside Seoul overview):
    // bridges outside Seoul must use local 10m DEM ht(), never clamping to Seoul border mountain overview!
    {
      const { encodeChunk, encodeTerrainTile, RFLAG_BRIDGE, ROOF_PALETTE } = await import('../src/chunk-format.js');
      const { WORKER_TABLES } = await import('../src/worker-tables.js');
      const [gx, gz] = toXZ(37.2835, 127.0655);
      const tx = Math.floor(gx / CHUNK_SIZE), tz = Math.floor(gz / CHUNK_SIZE);
      const ttx = Math.floor(tx / 2), ttz = Math.floor(tz / 2);
      const n = 105, heights = new Float32Array(n * n).fill(42), cover = new Uint8Array(n * n).fill(2);
      const demBuf = encodeTerrainTile({ tx: ttx, tz: ttz, cell: 10, n, halo: 2, heights, cover });
      const raw = encodeChunk(tx, tz, [], [
        { c: 1, w: 12, flags: RFLAG_BRIDGE, pts: [gx - 90, gz, gx, gz, gx + 90, gz] },
      ]);
      const msgs = [];
      globalThis.self = { onmessage: null, postMessage: m => msgs.push(m) };
      globalThis.postMessage = m => msgs.push(m);
      await import('../src/chunk-worker.js');
      globalThis.self.onmessage({ data: { type: 'init', grid: manifest.grid, overview: seoulOv, hanBridges: [], roofPalette: ROOF_PALETTE, bldgColors: null, treeClear: [], tables: WORKER_TABLES } });
      msgs.length = 0;
      globalThis.self.onmessage({ data: { type: 'build', id: 1, key: `${tx},${tz}`, lod: 'near', buffer: raw, demBuf, extraDemBufs: [] } });
      const built = msgs.find(m => m.type === 'built');
      assert.ok(built?.roadSegs?.[0]?.ys?.length, 'Expected regional bridge deck ys at Gwanggyo Lake Park');
      const maxDeckY = Math.max(...built.roadSegs[0].ys);
      assert.ok(maxDeckY < 58 && maxDeckY > 42, `Gwanggyo bridge deck must stay near local 42m ground (<58m), got ${maxDeckY.toFixed(1)}m`);
      console.log(`[PASS] 4. Regional bridge datum at Gwanggyo Lake Park verified (ground=42.0m, maxDeckY=${maxDeckY.toFixed(1)}m)`);
    }

    console.log(`[PASS] 3. Nationwide V-World+Overture+SEMAS+Juso chunks, Songdo reclaimed land, and Seoul border gap-fill (${patchedSample.ck}: ${patchedSample.before} -> ${patchedSample.after} buildings)`);
  } finally {
    globalThis.fetch = origFetch;
  }
}

console.log('=== ALL KOREA NATIONWIDE STREAMING TESTS PASSED ===');

// 6) Shore ground: low land next to open sea becomes sand, paved aprons beside buildings and inland lakes stay as they were
{
  const { shoreSand } = await import('../src/korea-stream.js');
  const n = 20, N = n * n, cover = new Uint8Array(N), heights = new Float32Array(N).fill(1.5), inlandW = new Uint8Array(N), lakeYG = new Float32Array(N).fill(-1e9), bltM = new Uint8Array(N);
  for (let j = 0; j < n; j++) for (let i = 0; i < 5; i++) cover[j * n + i] = 3; // sea on the west edge
  for (let j = 0; j < n; j++) cover[j * n + 15] = 3, inlandW[j * n + 15] = 1, lakeYG[j * n + 15] = 4; // inland lake column
  for (let i = 5; i < 9; i++) bltM[10 * n + i] = 1; // seaside building apron row
  heights[3 * n + 6] = 12; // cliff top
  cover[4 * n + 13] = 2;
  shoreSand(n, cover, heights, inlandW, lakeYG, bltM);
  assert.equal(cover[2 * n + 5], 8, 'land touching sea must be sand');
  assert.equal(cover[2 * n + 7], 8, 'land 30m from sea must be sand');
  assert.equal(cover[2 * n + 8], 0, 'land 40m from sea stays default ground');
  assert.equal(cover[10 * n + 6], 0, 'building apron by the sea stays paved');
  assert.equal(cover[3 * n + 6], 0, 'high cliff top is not beach');
  assert.equal(cover[4 * n + 14], 0, 'lake shore is not turned into sand');
  const { COVER_COL } = await import('../src/chunk-format.js');
  assert.ok(COVER_COL[8][0] - COVER_COL[8][2] > 0.12, 'sand must read as warm field ground in the terrain shader (r-b > .12)');
  assert.ok(COVER_COL[9][2] < Math.max(COVER_COL[9][0], COVER_COL[9][1]), 'tidal flat must not be classified as water by the shader');
  const c2 = new Uint8Array(N).fill(12), lw = new Uint8Array(N), h2 = new Float32Array(N).fill(4);
  for (let i = 0; i < n; i++) lw[i] = 1; // WorldCover water row (offline, no OSM sea)
  shoreSand(n, c2, h2, new Uint8Array(N), lakeYG, new Uint8Array(N), lw);
  assert.equal(c2[5 * n + 3], 8, 'bare ground 50m from WorldCover water becomes beach sand');
  assert.equal(c2[12 * n + 3], 12, 'bare ground 120m inland stays bare soil');
  console.log('[PASS] 6. Shore sand band, building aprons and lake shores');
}
