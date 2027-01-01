// Sea water level (src/korea-stream.js MVT water pass): OSM sea polygons lie at 0 m even where the coarse DEM reads the banks, bridges and quays
// of a narrow harbour channel or lagoon mouth (Sokcho Cheongcho mouth by Abai village, gpu-a shots-1214-p/r: the sea there stood as a 5 to 13 m
// slab hiding the village beyond). Non-sea water polygons (rivers up valleys) keep the old rule (ground under 6 m to 0, higher ground - 1.1 m, then
// the river passes carve them under their banks), so a river on high ground never drops to sea level.
// Offline the overview under the Sokcho mouth reads under 6 m (its 6 to 14 m come from the online DEM), so the fixture uses a real coastal tile whose
// offline ground is 6 to 11 m (Gangneung coastal plain, stored roads and buildings) with deterministic MVT water fixtures (encoder copied from
// tests/lake-water.mjs): built once with a tiny far pond only (ground heights) and once with an ocean polygon and a river polygon over that ground.
// Run: node tests/sea-water-level.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';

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

const l2x = (lo, z) => (lo + 180) / 360 * (1 << z);
const l2y = (la, z) => { const r = la * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * (1 << z); };
const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8'));
const LA = 37.7930, LO = 128.9180;
const mx = Math.floor(l2x(LO, 14)), my = Math.floor(l2y(LA, 14));
const U = (la, lo) => [Math.round((l2x(lo, 14) - mx) * 4096), Math.round((l2y(la, 14) - my) * 4096)];
const box = (la0, lo0, la1, lo1) => { const [ax, ay] = U(la1, lo0), [bx, by] = U(la0, lo1); return [[ax, ay], [bx, ay], [bx, by], [ax, by]]; };
// boxes from metric offsets around (LA, LO): [dx0, dz0, dx1, dz1] (x east, z south) -> [lat0, lon0, lat1, lon1]
const off = ([dx0, dz0, dx1, dz1]) => [LA - dz1 / O.kz, LO + dx0 / O.kx, LA - dz0 / O.kz, LO + dx1 / O.kx];
const SEA = off([0, -350, 300, 50]), RIV = off([-170, -350, -50, -50]);
const KEY = `14/${mx}/${my}`;
const base = buildWaterMvtTile([{ id: 9, cls: 'pond', rings: [box(...off([700, 60, 702, 62]))] }]);
const wet = buildWaterMvtTile([{ id: 0, cls: 'ocean', rings: [box(...SEA)] }, { id: 7, cls: 'river', rings: [box(...RIV)] }]);
const origFetch = globalThis.fetch;
const serve = fixture => async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin') || s.includes('korea/m_') || s.includes('korea/r_')) {
    const i = s.indexOf('korea/m_') >= 0 ? s.indexOf('korea/m_') : s.indexOf('korea/r_') >= 0 ? s.indexOf('korea/r_') : -1;
    const fp = i >= 0 ? path.join(ROOT, 'public', s.slice(i)) : path.join(ROOT, 'public/data/korea-overview.bin');
    if (!fs.existsSync(fp)) return { ok: false, status: 404 };
    const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
  }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => atlas };
  if (s === atlas.cfg.urls[0]) return { ok: true, json: async () => ({ tiles: ['https://fixture.local/{z}/{x}/{y}.pbf'] }) };
  if (s.startsWith('https://fixture.local/')) { const m = s.match(/(\d+\/\d+\/\d+)\.pbf$/); return m && m[1] === KEY ? { ok: true, status: 200, arrayBuffer: async () => fixture.slice(0) } : { ok: false, status: 404 }; }
  return { ok: false, status: 404 };
};
const [px, pz] = toXZ(LA, LO), tx = Math.floor(px / 1000), tz = Math.floor(pz / 1000);
const build = async fixture => {
  globalThis.fetch = serve(fixture);
  try { const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP; return decodeTerrainTile(await kr.buildTerrain(tx, tz, undefined, false), 1); }
  finally { globalThis.fetch = origFetch; }
};
const T0 = await build(base), T1 = await build(wet);
// cells well inside a box (30 m margin: shore easing and building reclaim work at the edges)
const inside = ([la0, lo0, la1, lo1], m) => { const [ax, az] = toXZ(la1, lo0), [bx, bz] = toXZ(la0, lo1); return (x, z) => x > ax + m && x < bx - m && z > az + m && z < bz - m; };
const inSea = inside(SEA, 30), inRiv = inside(RIV, 20);
let seaN = 0, seaHi = 0, seaMax = -Infinity, rivN = 0, rivBad = 0;
for (let j = 0; j < T1.n; j++) for (let i = 0; i < T1.n; i++) {
  const q = j * T1.n + i, x = T1.x0 + i * T1.cell, z = T1.z0 + j * T1.cell, h0 = T0.heights[q];
  if (inSea(x, z) && T1.cover[q] === 3) { seaN++; if (h0 >= 6) seaHi++; seaMax = Math.max(seaMax, T1.heights[q]); }
  if (inRiv(x, z) && T1.cover[q] === 3 && h0 >= 7) { rivN++; if (T1.heights[q] < 3 || T1.heights[q] >= h0) rivBad++; }
}
assert.ok(seaN >= 40, `sea cells inside the ocean polygon: ${seaN}`);
assert.ok(seaHi >= 10, `the fixture covers DEM ground at 6 m or more: ${seaHi}`);
assert.ok(seaMax <= .05, `sea water at 0 m, not a raised slab: max ${seaMax.toFixed(2)} m over ${seaN} cells (${seaHi} on ground >= 6 m)`);
assert.ok(rivN >= 5 && rivBad === 0, `river polygon on high ground stays up in its valley (3 m or more, below its banks), not at sea level: ${rivBad} of ${rivN} off`);
console.log(`[PASS] sea water level: ${seaN} sea cells at <= ${seaMax.toFixed(2)} m (${seaHi} over DEM ground >= 6 m), ${rivN} river cells on ground >= 7 m stay up in their valley (not sea level)`);
