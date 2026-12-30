import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { regionPack } from '../src/region-pack.js';
import { crossedRoof } from '../src/region-roofs.js';
import { pointInPoly } from '../src/streamer.js';
import { Scene } from 'three';
import {
  CHUNK_SIZE, TERRAIN_TILE_SIZE,
  decodeChunk, decodeTerrainTile, decodeTerrainOverview,
} from '../src/chunk-format.js';
import {
  SEOUL_ORIGIN, setSeoulDistricts, setSeoulDistrictBoundaries,
  detectSeoulDistrict, detectSeoulDistrictStrict,
} from '../src/districts.js';
import { createKoreaStreamer, decodeMVT, KOREA_WORLD_BOUNDS, missingBuildings } from '../src/korea-stream.js';

{
  const pts = [1.1,2, 5,2, 6,5, 1,8], own = { pts:Float32Array.from(pts), h:8.2, hEst:1 };
  const other = { pts:[6,5, 5,2, 1.11,2, 1,8], h:8.2 };
  const taller = {...other,h:8.3}, shifted = {...other,pts:[6,5, 5,2, 1.2,2, 1,8]};
  const different = {...other,pts:[1.1,2, 6,5, 5,2, 1,8]};
  const newSite = {...other,pts:[0,0, 5,0, 5,5]};
  const local=[different,own], more=[other,taller,shifted,newSite];
  assert.deepEqual(missingBuildings(0,0,local,more),[taller,shifted,newSite]);
  assert.deepEqual(missingBuildings(0,0,[own],[different]),[different]);
  assert.equal(missingBuildings(0,0,[],more),more);
  assert.equal(local[1].hEst,1);
  assert.equal(more.length,4);
}

// Four corners of a bow tie have zero signed area, but both lobes
// support a roof. A retraced path into an inner ring leaves an open court.
{
  const box=[0,0,12,0,12,12,0,12], scratch=[];
  assert.equal(crossedRoof(box,pointInPoly),undefined);
  for (const [p,area] of [
    [[0,0,8,8,0,8,8,0],32],
    [[...box,0,0,3,3,9,3,9,9,3,9,3,3],108],
    [[0,0,8,0,8,4,2,4,2,0,4,0,4,4,0,4],24]
  ]) {
    const reverse=[];
    for (let i=p.length-2; i>=0; i-=2) reverse.push(p[i],p[i+1]);
    for (const ring of [p,reverse]) {
      const [q,t]=crossedRoof(ring,pointInPoly,scratch);
      assert.equal(crossedRoof(box,pointInPoly,scratch),undefined);
      let sum=0;
      for (let i=0; i<t.length; i+=3) {
        const a=t[i]*2,b=t[i+1]*2,c=t[i+2]*2;
        const twice=(q[b]-q[a])*(q[c+1]-q[a+1])-(q[b+1]-q[a+1])*(q[c]-q[a]);
        assert.ok(twice>0);
        assert.ok(pointInPoly((q[a]+q[b]+q[c])/3,(q[a+1]+q[b+1]+q[c+1])/3,ring));
        sum+=twice/2;
      }
      assert.equal(sum,area);
    }
  }
}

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

// Simulate an interrupted visit without waiting for the network. A
// fallback is useful to render now, but is not a definitive empty cell.
{
  const oldFetch = globalThis.fetch, clock = globalThis.performance;
  const file = f => fs.readFileSync(path.join(ROOT, 'public', f));
  const atlas = JSON.parse(file('data/korea-atlas.json'));
  const m = file('korea/m_0_12.bin'), r = file('korea/r_0_12.bin');
  const roads = inflateRawSync(r), buildings = inflateRawSync(m);
  const buffer = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  for (const [data, isBuilding] of [[roads, false], [buildings, true]]) {
    const bad = Buffer.from(data), flipped = Buffer.from(data);
    bad.writeUInt16LE(65535, 4104);
    flipped.writeUInt32LE(0, 8);
    for (const b of [bad, flipped, data.subarray(0, 4103), data.subarray(0, -1)])
      assert.throws(() => regionPack(buffer(b), isBuilding));
    assert.throws(() => regionPack(buffer(data), !isBuilding));
  }
  let now = 0, catalogues = 0, streets = 0, sites = 0, borders = 0;
  try {
    globalThis.performance = { now: () => now };
    globalThis.fetch = async url => {
      if (url.endsWith('korea-atlas.json')) {
        if (++catalogues === 1) return Response.json({ ...atlas, mTiles: [0] });
        return Response.json(atlas);
      }
      if (url.endsWith('m_-1_0.bin')) {
        if (++borders === 1) throw Error('offline');
        return new Response(file('korea/m_-1_0.bin'));
      }
      if (url.endsWith('m_0_12.bin')) {
        if (++sites === 1) return new Response(null, { status: 404 });
        return new Response(m);
      }
      if (url.endsWith('r_0_12.bin')) {
        if (++streets === 1) return new Response(deflateRawSync(roads.subarray(0, -1)));
        if (streets === 2) throw Error('offline');
        return new Response(r);
      }
      if (url.endsWith('xw_0_12.bin')) return new Response(file('korea/xw_0_12.bin'));
      return new Response(null, { status: 404 });
    };
    const create = () => createKoreaStreamer({ manifest, scene: null, assetUrl: p => p });
    const kr = create(), read = () => kr.buildChunk(7, 384);
    const blank = await read();
    assert.ok(blank.missing.atlas);
    assert.equal(await read(), blank, 'share the same provisional chunk until a source can recover');
    assert.equal(kr.regions.length, 0);
    assert.equal(kr.places.length, 0);
    assert.equal(await kr.crossings(7, 384), null);
    assert.equal(await kr.recovered(blank.missing), false);
    now += 3000;
    assert.deepEqual(await Promise.all([kr.recovered(blank.missing), kr.recovered(blank.missing)]), [true, true]);
    assert.equal(kr.regions.length, atlas.regions.length);
    assert.equal(kr.places.length, atlas.places.length);
    const [failed, neighbour] = await Promise.all([read(), kr.buildChunk(8, 384)]);
    assert.ok(failed.missing.buildings && failed.missing.roads && neighbour.missing);
    assert.equal(await kr.recovered(failed.missing), false);
    assert.deepEqual([catalogues, sites, streets], [2, 1, 1]);
    now += 3000;
    assert.equal(await kr.recovered(failed.missing), true);
    const partial = await read();
    assert.ok(!partial.missing.buildings && partial.missing.roads);
    assert.equal(await read(), partial);
    const early = decodeChunk(partial.raw).buildings;
    assert.ok(early.some(b => b.hEst) && early.some(b => !b.hEst), 'the source contains both height flags');
    now += 5999;
    assert.equal(await read(), partial, 'the second backoff also covers repeated chunk reads');
    assert.equal(await kr.recovered(partial.missing), false);
    now++;
    assert.equal(await kr.recovered(partial.missing), true);
    const final = await read();
    assert.ok(!final.missing && decodeChunk(final.raw).roads.length > 0);
    assert.equal(await read(), final);
    assert.ok((await kr.crossings(7, 384)).length > 0);
    assert.deepEqual([catalogues, sites, streets], [2, 2, 3]);
    const fresh = await create().buildChunk(7, 384);
    assert.deepEqual(final.raw, fresh.raw);
    assert.ok(decodeChunk(final.raw).buildings.some(b => b.hEst), 'road recovery preserves height estimates');
    assert.deepEqual(final.signs, fresh.signs);
    assert.deepEqual(final.reach, fresh.reach);

    // The source of a mixed border cell is the original Seoul payload.
    // A missing regional file should affect only the worker's copy.
    const original = buffer(file('chunks/' + manifest.chunks['-28,6'].file));
    const gaps = new WeakMap();
    const first = await kr.patchChunk(-28, 6, original, gaps);
    assert.deepEqual(first, original);
    assert.ok(gaps.has(first) && !gaps.has(original));
    now += 3000;
    assert.equal(await kr.recovered(gaps.get(first)), true);
    const restored = await kr.patchChunk(-28, 6, original, gaps);
    assert.ok(!gaps.has(restored));
    assert.deepEqual(original, first);
    const before = decodeChunk(first), after = decodeChunk(restored);
    assert.deepEqual(after.roads, before.roads);
    assert.ok(after.buildings.length > before.buildings.length);
    assert.deepEqual(after.buildings.slice(0, before.buildings.length), before.buildings);
    assert.equal(borders, 2);
    console.log('[PASS] Regional catalogue, building and road packs recover to the same bytes as a fresh visit');
  } finally {
    globalThis.fetch = oldFetch;
    globalThis.performance = clock;
  }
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
    // A 2 km cell over the Sincheon expressway in Daegu rises above the
    // 1 km street tiles. Loading any subset must hide only those quadrants.
    {
      const scene=new Scene();
      const view=createKoreaStreamer({
        scene,manifest,assetUrl:p=>p,seoulOv,seoulTilesByNum,
        terrainDetailInstaller:m=>{m.onBeforeCompile=s=>{s.uniforms.terrain=true;};},
      });
      const {kov}=await view.readyP;
      const {material,geometry}=scene.children[0];
      const shader={uniforms:{},fragmentShader:'#include <clipping_planes_fragment>'};
      material.onBeforeCompile(shader);
      assert.equal(shader.uniforms.terrain,true);
      assert.match(shader.fragmentShader,/texelFetch\(uTiles/);
      const tex=shader.uniforms.uTiles.value;
      const [x,z]=shader.uniforms.uCorner.value;
      const q=((186-z)/2)*(kov.nx-1)+(144-x)/2;
      const indices=()=>Array.from(geometry.index.array.subarray(q*6,q*6+6));
      const original=indices(),pending=new Set();
      assert.ok(original.every(n=>n>0));
      for(const [i,on] of [[2,true],[2,true],[1,true],[0,true],[3,true],[2,false],[1,false],[0,false],[3,false]]) {
        const changed=pending.has(i)!==on;
        const v=tex.version;
        if(on)pending.add(i);else pending.delete(i);
        view.setTileMasked(144+(i&1),186+(i>>1),on);
        assert.equal(tex.version,v+Number(changed));
        assert.deepEqual(indices(),pending.size===4?Array(6).fill(0):original);
        const channels=tex.image.data.subarray(q*4,q*4+4);
        assert.deepEqual(Array.from(channels),[0,1,2,3].map(k=>pending.has(k)?255:0));
      }
      let freed=false;
      tex.addEventListener('dispose',()=>{freed=true;});
      geometry.dispose();
      material.dispose();
      assert.ok(freed);
    }
    const kr = createKoreaStreamer({
      scene: null,
      manifest,
      assetUrl: p => p,
      seoulOv,
      seoulTilesByNum,
    });
    await kr.readyP;
    // The sea layer shares this catalogue instead of copying the pairs into a Set.
    const cover = kr.atlas.lcTiles;
    for (let i = 0; i < cover.length; i += 2) {
      assert.ok(kr.hasCoverTile(cover[i], cover[i + 1]));
    }
    assert.equal(kr.hasCoverTile(5000, -5000), false);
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

      // The SKRB building at index 3 in this cell used to draw
      // 39,361 square metres over a 23,832 square metre footprint.
      // Use the assembled tile so a wrong cap index changes the result.
      const region = await kr.buildChunk(-22,518);
      const caps = kr.roofCaps.get(region.raw);
      assert.ok(caps?.[3]);
      const ring = decodeChunk(region.raw).buildings[3].pts;
      const level = encodeTerrainTile({tx:-11, tz:259, cell:10, n, halo:2, heights, cover});
      msgs.length = 0;
      await self.onmessage({data:{type:'build', id:2, key:'-22,518', lod:'near',
        buffer:region.raw.slice(0), demBuf:level, caps:structuredClone(caps)}});
      const mesh = msgs.at(-1);
      assert.equal(mesh.type,'built',mesh.message);
      const roof = mesh.coll.find(b=>b.pts.length===ring.length && ring.every((v,i)=>v===b.pts[i]));
      assert.ok(roof,'the collider must keep the original outline');
      const {pos,norm,idx} = mesh.wall;
      let area=0;
      for (let i=0; i<idx.length; i+=3) {
        const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
        if (norm[a+1]<.99 || pos[a+1]!==Math.fround(roof.top)) continue;
        const x=(pos[a]+pos[b]+pos[c])/3,z=(pos[a+2]+pos[b+2]+pos[c+2])/3;
        assert.ok(pointInPoly(x,z,ring),'cap triangle outside the collider');
        area+=Math.abs((pos[b]-pos[a])*(pos[c+2]-pos[a+2])-(pos[b+2]-pos[a+2])*(pos[c]-pos[a]))/2;
      }
      // Independent horizontal scan of the decoded outline. Allow for
      // Float32 rounding of intersection vertices 259 km from the origin.
      assert.ok(Math.abs(area-23832.35)<1, 'crossed roof area '+area);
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
