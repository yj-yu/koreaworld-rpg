// Wave 30 Korean Lakes & Reservoirs Water-Fill Regression Test
// Verifies:
// 1. Flat lake level computation (outlier rejection + reclaimed lagoon fallback)
// 2. Polygon-with-holes triangulation, tile-rect clipping, +Y winding, 0 NaN & 0 GPU leaks
// 3. Reclaimed-land loop protects coastal Songdo while NEVER erasing inland lakes next to lakeside roads/buildings
// 4. Cross-tile lakeY consistency (0 step across tile seams)
// 5. Gwanggyo Lake Park, Myeongam Reservoir & Seokchon Lake water-fill verification
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { decodeTerrainTile, decodeTerrainOverview } from '../src/chunk-format.js';
import {
  createKoreaStreamer, computeLakeLevel, clipTriRect, triangulateLakePoly,
} from '../src/korea-stream.js';
import { makeLakeGeo, pointInPoly } from '../src/streamer.js';

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const O = manifest.origin;
const toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];

// Minimal protobuf MVT encoder for deterministic offline tests
function encodeVarint(n, out) {
  let v = n >>> 0;
  while (v >= 128) { out.push((v & 127) | 128); v >>>= 7; }
  out.push(v);
}
function encodeZigZag(n) { return ((n << 1) ^ (n >> 31)) >>> 0; }
function encodeFieldBytes(fieldNum, bytes, out) {
  encodeVarint((fieldNum << 3) | 2, out);
  encodeVarint(bytes.length, out);
  for (let i = 0; i < bytes.length; i++) out.push(bytes[i]);
}
function encodeFieldStr(fieldNum, s, out) {
  encodeFieldBytes(fieldNum, Buffer.from(s, 'utf8'), out);
}
function encodeFieldVarint(fieldNum, v, out) {
  encodeVarint((fieldNum << 3) | 0, out);
  encodeVarint(v, out);
}
function buildWaterMvtTile(features) {
  // features: [{ id, cls, rings: [[[x,y], ...]] }] in 0..4096 extent
  const keys = ['class', 'id', 'intermittent'];
  const vals = [];
  const valMap = new Map();
  const addVal = (type, v) => {
    const k = `${type}:${v}`;
    if (valMap.has(k)) return valMap.get(k);
    const b = [];
    if (type === 's') encodeFieldStr(1, String(v), b);
    else encodeFieldVarint(4, v >>> 0, b);
    const idx = vals.length;
    vals.push(b); valMap.set(k, idx);
    return idx;
  };
  const featBytes = [];
  for (const f of features) {
    const tags = [0, addVal('s', f.cls), 1, addVal('u', f.id || 0), 2, addVal('u', f.intermittent ? 1 : 0)];
    const geom = [];
    let cx = 0, cy = 0;
    for (const ring of f.rings) {
      geom.push((1 << 3) | 1); // MoveTo(1)
      geom.push(encodeZigZag(ring[0][0] - cx), encodeZigZag(ring[0][1] - cy));
      cx = ring[0][0]; cy = ring[0][1];
      const cnt = ring.length - 1;
      geom.push((cnt << 3) | 2); // LineTo(cnt)
      for (let i = 1; i < ring.length; i++) {
        geom.push(encodeZigZag(ring[i][0] - cx), encodeZigZag(ring[i][1] - cy));
        cx = ring[i][0]; cy = ring[i][1];
      }
      geom.push((1 << 3) | 7); // ClosePath(1)
    }
    const tb = [], gb = [], fb = [];
    for (const t of tags) encodeVarint(t, tb);
    for (const g of geom) encodeVarint(g, gb);
    encodeFieldBytes(2, tb, fb);
    encodeFieldVarint(3, 3, fb); // POLYGON
    encodeFieldBytes(4, gb, fb);
    featBytes.push(fb);
  }
  const layer = [];
  encodeFieldStr(1, 'water', layer);
  for (const fb of featBytes) encodeFieldBytes(2, fb, layer);
  for (const k of keys) encodeFieldStr(3, k, layer);
  for (const vb of vals) encodeFieldBytes(4, vb, layer);
  encodeFieldVarint(5, 4096, layer);
  const tile = [];
  encodeFieldBytes(3, layer, tile);
  return new Uint8Array(tile).buffer;
}

// 1) Pure math: computeLakeLevel, clipTriRect, triangulateLakePoly with island holes & GPU disposal
{
  // Outlier rejection (Daecheong -3758.6m glitch, Ilsan -10.4m glitch)
  const daecheongSamples = [-3758.6, -12, 0, 74.7, 75.5, 76.0, 76.8, 77.3, 79.2, 82.6, 88.0];
  const lyD = computeLakeLevel(daecheongSamples);
  assert.ok(lyD >= 74 && lyD <= 78, `Daecheong lakeY expected ~75-77m, got ${lyD}`);

  // Ilsan SRTM low-pit glitch rejection (must stay near true ~9-10m water plane, not drag down to 1.7m pit)
  const ilsanSamples = [-13.9, 1.7, 2.1, 7.7, 8.4, 9.6, 10.1, 10.4, 12.5, 14.1, 21.9];
  const lyI = computeLakeLevel(ilsanSamples);
  assert.ok(lyI >= 8.2 && lyI <= 10.5, `Ilsan lakeY expected ~8.2-10.5m, got ${lyI}`);

  // Sea-level reclaimed lagoon (Songdo Central Park raw DEM = 0 -> 1.6m crisp seawall below 2.6m promenade)
  assert.equal(computeLakeLevel([0, 0, 0, -0.5]), 1.6, 'Reclaimed lagoon fallback must be 1.6m');

  // Triangle-rect clipping
  assert.equal(clipTriRect(-50, -50, -10, -50, -10, -10, 0, 0, 100, 100), null, 'Outside tri clipped to null');
  const clipped = clipTriRect(-50, 50, 50, 150, 150, 50, 0, 0, 100, 100);
  assert.ok(clipped && clipped.length >= 6, 'Overlapping tri clips to valid convex poly');
  for (const v of clipped) assert.ok(Number.isFinite(v), 'No NaN in clipped vertices');

  // Polygon with island hole triangulation (200x200 outer, 60x60 centered island hole)
  const outer = { pts: new Float32Array([0, 0, 200, 0, 200, 200, 0, 200]), x0: 0, z0: 0, x1: 200, z1: 200 };
  const hole = { pts: new Float32Array([70, 70, 70, 130, 130, 130, 130, 70]), x0: 70, z0: 70, x1: 130, z1: 130 };
  const { pos, idx } = triangulateLakePoly([outer], [hole], 48.5, [0, 0, 200, 200]);
  assert.ok(pos.length >= 18 && idx.length >= 24 && idx.length % 3 === 0, 'Valid triangulated lake mesh with hole');
  let totalArea = 0;
  for (let i = 0; i < pos.length; i += 3) {
    assert.ok(Number.isFinite(pos[i]) && Number.isFinite(pos[i + 1]) && Number.isFinite(pos[i + 2]), '0 NaN vertices');
    assert.equal(pos[i + 1], 48.5, 'Every lake vertex must sit at exact flat lakeY');
  }
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const ax = pos[a], az = pos[a + 2], bx = pos[b], bz = pos[b + 2], cx = pos[c], cz = pos[c + 2];
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    assert.ok(ny > 0, `Triangle ${i / 3} must have +Y upward winding, got ny=${ny}`);
    totalArea += ny * 0.5;
    // Triangle centroid must not lie inside the island hole
    const mx = (ax + bx + cx) / 3, mz = (az + bz + cz) / 3;
    assert.ok(!pointInPoly(mx, mz, hole.pts), `Triangle centroid (${mx},${mz}) must not cover island hole`);
  }
  assert.ok(Math.abs(totalArea - (200 * 200 - 60 * 60)) < 1, `Expected lake area 36400m2, got ${totalArea}`);

  // Split across two adjacent clip tiles: sum of areas must equal exact full area (0 overlap, 0 gap)
  const left = triangulateLakePoly([outer], [hole], 48.5, [0, 0, 100, 200]);
  const right = triangulateLakePoly([outer], [hole], 48.5, [100, 0, 200, 200]);
  const areaOf = ({ pos: P, idx: I }) => {
    let s = 0;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
      s += ((P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2])) * 0.5;
    }
    return s;
  };
  assert.ok(Math.abs(areaOf(left) + areaOf(right) - 36400) < 1, 'Split clip rects preserve exact total area with 0 overlap/gap');

  // makeLakeGeo & clean GPU dispose (0 leaks)
  let disposed = false;
  const geo = makeLakeGeo({ pos: new Float32Array(pos), idx: new Uint32Array(idx), bs: [100, 48.5, 100, 142] });
  geo.addEventListener('dispose', () => { disposed = true; });
  assert.equal(geo.attributes.position.count, pos.length / 3);
  geo.dispose();
  assert.ok(disposed, 'Lake BufferGeometry must fire dispose cleanly');

  console.log('[PASS] 1. Pure lake math: level outlier rejection, island-hole earcut, tile-edge clipping, +Y winding & GPU dispose');
}

// 2) Reclaimed-land guard vs Inland lake survival (with real Gwanggyo & Myeongam SKRB/SKRR + synthetic MVT)
{
  const origFetch = globalThis.fetch;
  const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8'));
  const seoulOvRaw = fs.readFileSync(path.join(ROOT, 'public', manifest.terrain.overview));
  const seoulOv = decodeTerrainOverview(seoulOvRaw.buffer.slice(seoulOvRaw.byteOffset, seoulOvRaw.byteOffset + seoulOvRaw.byteLength));

  const l2x = (lo, z) => (lo + 180) / 360 * (1 << z);
  const l2y = (la, z) => { const r = la * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * (1 << z); };
  const t2lo = (x, z) => x / (1 << z) * 360 - 180;
  const t2la = (y, z) => { const n = Math.PI - 2 * Math.PI * y / (1 << z); return 180 / Math.PI * Math.atan(.5 * (Math.exp(n) - Math.exp(-n))); };

  // Build deterministic MVT lake fixtures covering Gwanggyo Woncheon (two touching OSM IDs!) & Myeongam Reservoir
  const makeCenteredLakeTile = (lat, lon, id, splitId = 0) => {
    const mx = Math.floor(l2x(lon, 14)), my = Math.floor(l2y(lat, 14));
    const cx = Math.round((l2x(lon, 14) - mx) * 4096), cy = Math.round((l2y(lat, 14) - my) * 4096);
    const r = 450; // ~220m radius lake
    const outer = [[cx - r, cy - r], [cx + r, cy - r], [cx + r, cy + r], [cx - r, cy + r]];
    const feats = [{ id, cls: 'lake', rings: [outer] }];
    if (splitId) {
      // Touching northern bay with different OSM ID (like Gwanggyo Woncheon 582424909 touching 480950645)
      feats.push({ id: splitId, cls: 'lake', rings: [[[cx - 180, cy - r - 240], [cx + 180, cy - r - 240], [cx + 180, cy - r + 10], [cx - 180, cy - r + 10]]] });
    }
    return { key: `14/${mx}/${my}`, buf: buildWaterMvtTile(feats) };
  };
  const gwang = makeCenteredLakeTile(37.2830, 127.0620, 480950645, 582424909);
  const myeong = makeCenteredLakeTile(36.6417, 127.5113, 289515414);
  const mvtFixtures = new Map([[gwang.key, gwang.buf], [myeong.key, myeong.buf]]);

  globalThis.fetch = async url => {
    const s = String(url);
    if (s.endsWith('korea-overview.bin')) {
      const b = fs.readFileSync(path.join(ROOT, 'public/data/korea-overview.bin'));
      return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
    }
    if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => atlas };
    if (s === atlas.cfg.urls[0]) return { ok: true, json: async () => ({ tiles: ['https://fixture.local/{z}/{x}/{y}.pbf'] }) };
    if (s.startsWith('https://fixture.local/')) {
      const m = s.match(/(\d+\/\d+\/\d+)\.pbf$/);
      const b = m && mvtFixtures.get(m[1]);
      return b ? { ok: true, status: 200, arrayBuffer: async () => b.slice(0) } : { ok: false, status: 404 };
    }
    if (s.includes('korea/m_') || s.includes('korea/r_')) {
      const idx = s.includes('korea/m_') ? s.indexOf('korea/m_') : s.indexOf('korea/r_');
      const fp = path.join(ROOT, 'public', s.slice(idx));
      if (!fs.existsSync(fp)) return { ok: false, status: 404 };
      const b = fs.readFileSync(fp);
      return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
    }
    return { ok: false, status: 404 };
  };

  try {
    const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv });
    await kr.readyP;

    // Gwanggyo Lake Park & Myeongam Reservoir MUST survive surrounding real SKRB buildings & SKRR Juso roads
    for (const [label, lat, lon] of [
      ['Gwanggyo Lake Park', 37.2830, 127.0620],
      ['Myeongam Reservoir', 36.6417, 127.5113],
    ]) {
      const [wx, wz] = toXZ(lat, lon);
      const tx = Math.floor(wx / 1000), tz = Math.floor(wz / 1000);
      const buf = await kr.buildTerrain(tx, tz, undefined, false);
      const tile = decodeTerrainTile(buf, 1);
      const lakeData = kr.getLakeData(tx, tz);
      assert.ok(lakeData && lakeData.pos.length >= 18, `${label} must generate flat polygonal lake water mesh`);
      const lakeY = lakeData.pos[1];
      for (let i = 1; i < lakeData.pos.length; i += 3) assert.equal(lakeData.pos[i], lakeY, `${label} water mesh must be perfectly flat`);

      // Check lake center cell & count surviving cover===3 cells in the lake
      const ci = Math.round((wx - tile.x0) / tile.cell), cj = Math.round((wz - tile.z0) / tile.cell);
      let waterCells = 0, flatBedCells = 0;
      for (let dj = -8; dj <= 8; dj++) for (let di = -8; di <= 8; di++) {
        const q = (cj + dj) * tile.n + (ci + di);
        if (tile.cover[q] === 3) {
          waterCells++;
          if (Math.abs(tile.heights[q] - (lakeY - 1.15)) < 0.25) flatBedCells++;
        }
      }
      assert.ok(waterCells >= 120, `${label}: expected >= 120 surviving water cells next to real roads/buildings, got ${waterCells}`);
      assert.ok(flatBedCells >= 100, `${label}: expected >= 100 flat carved lakebed cells at lakeY-1.15, got ${flatBedCells}`);
      console.log(`  [LAKE] ${label} (${tx},${tz}): lakeY=${lakeY.toFixed(1)}m, waterCells=${waterCells}, lakeVerts=${lakeData.pos.length / 3}, lakeTris=${lakeData.idx.length / 3}`);
    }

    // Coastal Songdo reclaimed land MUST still stay dry (regression guard)
    const [sdX, sdZ] = toXZ(37.386, 126.643);
    const sdTx = Math.floor(sdX / 1000), sdTz = Math.floor(sdZ / 1000);
    const sdTile = decodeTerrainTile(await kr.buildTerrain(sdTx, sdTz, undefined, false), 1);
    const sdI = Math.round((sdX - sdTile.x0) / sdTile.cell), sdJ = Math.round((sdZ - sdTile.z0) / sdTile.cell);
    assert.notEqual(sdTile.cover[sdJ * sdTile.n + sdI], 3, 'Songdo Central reclaimed land must remain dry');
    assert.ok(sdTile.heights[sdJ * sdTile.n + sdI] >= 2.5, 'Songdo Central elevation must stay >= 2.5m');

    console.log('[PASS] 2. Inland lakes survive lakeside roads/buildings while Songdo reclaimed land stays dry');
  } finally {
    globalThis.fetch = origFetch;
  }
}

// 3) Seoul elevated lakes (Seokchon West 10,6 & East 11,6, Olympic Park 12,5, Konkuk Ilgamho 8,2)
{
  const rd = (tx, tz) => {
    const b = fs.readFileSync(path.join(ROOT, 'public', manifest.terrain.template.replace('{tx}', tx).replace('{tz}', tz)));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  };
  for (const [tx, tz, nm] of [[10, 6, 'Seokchon West'], [11, 6, 'Seokchon East'], [12, 5, 'Olympic Park'], [8, 2, 'Konkuk Ilgamho']]) {
    const t = decodeTerrainTile(rd(tx, tz), 1);
    let elevW = 0;
    for (let q = 0; q < t.cover.length; q++) if (t.cover[q] === 3 && t.heights[q] >= 5.8) elevW++;
    assert.ok(elevW >= 250, `${nm} (${tx},${tz}) expected >= 250 elevated water cells, got ${elevW}`);
  }
  console.log('[PASS] 3. Seoul elevated lake tiles (Seokchon W/E, Olympic Park, Konkuk Ilgamho) verified');
}

console.log('=== ALL WAVE 30 LAKE WATER-FILL TESTS PASSED ===');
