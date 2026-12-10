// Wave 28 Batch 10: Deterministic placement & exhaustive conflict-audit script
// Promotes 6 verified Push 77-78 brand-new Korean market, park, alley & trail Blender GLBs (slots 124..129)
// into public/data/seoul-community-props.json while preserving ALL 1,221 existing
// (85 Wave 16 + 151 Batch 2 + 188 Batch 3 + 180 Batch 4 + 182 Batch 5 + 120 Batch 6 + 120 Batch 7 + 120 Batch 8 + 75 Batch 9) instances 100% verbatim.
// Usage: node scripts/promote-local-assets.mjs
import fs from 'node:fs';
import path from 'node:path';
import {
  decodeChunk, decodeTerrainOverview, decodeTerrainTile,
  TERRAIN_TILE_SIZE, chunkKey,
} from '../src/chunk-format.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { MOUNTAIN_DECKS } from '../src/props/mountain-decks.js';
import { proceduralTrunks } from '../src/props/park-props-placement.js';
import './lib/world-static.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const readJson = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const r6 = v => Math.round(v * 1e6) / 1e6;
const r7 = v => Math.round(v * 1e7) / 1e7;
const r2 = v => Math.round(v * 100) / 100;

const WAVE16_KEYS = ['f', 'w', 'p', 'd', 'b', 't'];
const BATCH2_KEYS = ['g', 's', 'a', 'r', 'h', 'u', 'l', 'o', 'e', 'n'];
const BATCH3_KEYS = ['k', 'C', 'v', 'q', 'x', 'i', 'm', 'j', 'y', 'z', 'B', 'D'];
const BATCH4_KEYS = ['F', 'S', 'K', 'H', 'R', 'P', 'G', 'W', 'U', 'L', 'T', 'M'];
const BATCH5_KEYS = ['O', 'E', 'A', 'Z', 'V', 'X', 'I', 'Q', 'N', 'Y', 'J', 'S5'];
const BATCH6_KEYS = ['E6', 'F6', 'S6', 'W6', 'D6', 'B6', 'T6', 'P6'];
const BATCH7_KEYS = ['L7', 'H7', 'C7', 'G7', 'M7', 'N7', 'P7', 'D7'];
const BATCH8_KEYS = ['W8', 'T8', 'C8', 'G8', 'S8', 'M8', 'L8', 'R8'];
const BATCH9_KEYS = ['M9', 'H9', 'T9', 'G9', 'B9'];
const PRESERVED_KEYS = [...WAVE16_KEYS, ...BATCH2_KEYS, ...BATCH3_KEYS, ...BATCH4_KEYS, ...BATCH5_KEYS, ...BATCH6_KEYS, ...BATCH7_KEYS, ...BATCH8_KEYS, ...BATCH9_KEYS];
const BATCH10_KEYS = ['C0', 'Q0', 'B0', 'V0', 'D0', 'T0'];
const ALL_KEYS = [...PRESERVED_KEYS, ...BATCH10_KEYS];

const SPECS = {
  C0: { slot: 124, file: 'seoul-market-cable-ramp-illustrative',             hx: 0.36, hz: 0.17, rS: 0.36, maxSlope: 0.025, mode: 'ground',      minY: 0,     yOff: 0.01,  selfR: 2.5 },
  Q0: { slot: 125, file: 'seoul-market-floor-squeegee-illustrative',         hx: 0.23, hz: 0.18, rS: 0.23, maxSlope: 0.06,  mode: 'wall-ground', backZ: 0.325, frontZ: 0.04,  minY: 0, yOff: 0, selfR: 2.5 },
  B0: { slot: 126, file: 'seoul-market-twig-broom-illustrative',             hx: 0.15, hz: 0.05, rS: 0.15, maxSlope: 0.06,  mode: 'wall-ground', backZ: 0.045, frontZ: 0.045, minY: 0, yOff: 0, selfR: 2.5 },
  V0: { slot: 127, file: 'seoul-park-valve-box-illustrative',                hx: 0.16, hz: 0.16, rS: 0.16, maxSlope: 0.025, mode: 'ground',      minY: -0.24, yOff: 0.025, selfR: 2.5 },
  D0: { slot: 128, file: 'seoul-service-dustpan-illustrative-hanging-eye',   hx: 0.18, hz: 0.16, rS: 0.18, maxSlope: 0.06,  mode: 'wall-ground', backZ: 0.175, frontZ: 0.135, minY: 0, yOff: 0, selfR: 2.5 },
  T0: { slot: 129, file: 'seoul-trail-culvert-illustrative-recessed-joint',  hx: 0.50, hz: 0.16, rS: 0.50, maxSlope: 0.025, mode: 'ground',      minY: 0,     yOff: 0,     selfR: 2.8 },
};

const man = readJson('public/chunks/manifest.json');
const { lat: LAT, lon: LON, kx, kz } = man.origin;
const toX = lo => (lo - LON) * kx;
const toZ = la => (LAT - la) * kz;
const toLon = x => LON + x / kx;
const toLat = z => LAT - z / kz;

// Wave 25 + Wave 26 + Wave 27 + Wave 28 hero exclusion zones (+5m placement safety margin)
// W25: A57 Lotte Hotel Jamsil r=130m, A58 Sarang Church Seocho r=90m, A59 Shinsegae Main Store Myeongdong r=90m
// W26: A60 Kyobo Gwanghwamun r=85m, A61 Bank of Korea Museum r=85m, A62 Jongno Tower r=85m
// W27: A63 Seodaemun Prison r=110m, A64 Samsung Seocho r=110m, A65 KBS Yeouido r=110m
// W28: A66 Dongdaemun Pyunghwa/Doota r=85m, A67a Seoul Arts Center Hangaram r=110m, A67b COEX Starfield/Trade Tower r=120m,
//      A68 Noryangjin Fish Market r=120m, A69 Yeouido 63/LG Twin Towers r=120m, A70 Seoul Museum of Art / Deoksugung Stonewall r=85m
const HERO_EXCLUSIONS = [
  { id: 'A57',  x: toX(127.0992),  z: toZ(37.5117),  r: 135 },
  { id: 'A58',  x: toX(127.0079),  z: toZ(37.4910),  r: 95 },
  { id: 'A59',  x: toX(126.9810),  z: toZ(37.56095), r: 95 },
  { id: 'A60',  x: toX(126.97790), z: toZ(37.57095), r: 90 },
  { id: 'A61',  x: toX(126.98105), z: toZ(37.56212), r: 90 },
  { id: 'A62',  x: toX(126.98350), z: toZ(37.57042), r: 90 },
  { id: 'A63',  x: toX(126.9562),  z: toZ(37.5743),  r: 115 },
  { id: 'A63b', x: toX(126.95599), z: toZ(37.57454), r: 115 },
  { id: 'A64',  x: toX(127.0268),  z: toZ(37.4969),  r: 115 },
  { id: 'A64b', x: toX(127.02637), z: toZ(37.49656), r: 115 },
  { id: 'A65',  x: toX(126.9163),  z: toZ(37.5249),  r: 115 },
  { id: 'A65b', x: toX(126.91677), z: toZ(37.52463), r: 115 },
  { id: 'A66',  x: toX(127.0088),  z: toZ(37.5688),  r: 90 },
  { id: 'A67a', x: toX(127.0118),  z: toZ(37.4785),  r: 115 },
  { id: 'A67b', x: toX(127.0595),  z: toZ(37.5116),  r: 125 },
  { id: 'A68',  x: toX(126.9408),  z: toZ(37.5150),  r: 125 },
  { id: 'A69',  x: toX(126.9295),  z: toZ(37.5280),  r: 125 },
  { id: 'A70',  x: toX(126.9738),  z: toZ(37.5641),  r: 90 },
];

const inWaveExclusion = (la, lo) => {
  if (
    (la >= 37.570 && la <= 37.574 && lo >= 126.974 && lo <= 126.979) ||
    (la >= 37.527 && la <= 37.529 && lo >= 127.039 && lo <= 127.041) ||
    (la >= 37.514 && la <= 37.517 && lo >= 127.056 && lo <= 127.059) ||
    (la >= 37.550 && la <= 37.552 && lo >= 126.920 && lo <= 126.922) ||
    (la >= 37.580 && la <= 37.583 && lo >= 126.977 && lo <= 126.981) ||
    (la >= 37.502 && la <= 37.506 && lo >= 127.022 && lo <= 127.026) ||
    (la >= 37.528 && la <= 37.532 && lo >= 126.962 && lo <= 126.967)
  ) return true;
  const x = toX(lo), z = toZ(la);
  for (const h of HERO_EXCLUSIONS) {
    if (Math.hypot(x - h.x, z - h.z) < h.r) return true;
  }
  return false;
};

const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', man.terrain.overview)));
const tiles = new Map();
const getTile = (tx, tz) => {
  const k = `${tx},${tz}`;
  if (!tiles.has(k)) {
    const f = path.join(ROOT, 'public', man.terrain.template.replace('{tx}', tx).replace('{tz}', tz));
    tiles.set(k, fs.existsSync(f) ? decodeTerrainTile(ab(f)) : null);
  }
  return tiles.get(k);
};

function sampleTri(H, nx, nz, x0, z0, cell, x, z) {
  const fx = Math.min(Math.max((x - x0) / cell, 0), nx - 1.0001);
  const fz = Math.min(Math.max((z - z0) / cell, 0), nz - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const ha = H[j * nx + i], hb = H[j * nx + i + 1], hc = H[(j + 1) * nx + i], hd = H[(j + 1) * nx + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
}
const heightAt = (x, z) => {
  const t = getTile(Math.floor(x / TERRAIN_TILE_SIZE), Math.floor(z / TERRAIN_TILE_SIZE));
  if (t && x >= t.x0 && z >= t.z0 && x <= t.x0 + (t.n - 1.0001) * t.cell && z <= t.z0 + (t.n - 1.0001) * t.cell) {
    return sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z);
  }
  return sampleTri(OV.heights, OV.nx, OV.nz, OV.x0, OV.z0, OV.cell, x, z);
};
const coverAt = (x, z) => {
  const t = getTile(Math.floor(x / TERRAIN_TILE_SIZE), Math.floor(z / TERRAIN_TILE_SIZE));
  if (t) {
    const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell);
    if (i >= 0 && j >= 0 && i < t.n && j < t.n) return t.cover[j * t.n + i];
  }
  const i = Math.round((x - OV.x0) / OV.cell), j = Math.round((z - OV.z0) / OV.cell);
  return i < 0 || j < 0 || i >= OV.nx || j >= OV.nz ? 0 : OV.cover[j * OV.nx + i];
};

const pip = (x, z, P) => {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi) c = !c;
  }
  return c;
};
const segD = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)) : 0;
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
};
const polyEdgeDist = (px, pz, P) => {
  let best = Infinity;
  for (let i = 0; i < P.length; i += 2) {
    const j = (i + 2) % P.length;
    best = Math.min(best, segD(px, pz, P[i], P[i + 1], P[j], P[j + 1]));
  }
  return best;
};

const chunkCache = new Map();
function getChunk(tx, tz) {
  const k = chunkKey(tx, tz);
  if (chunkCache.has(k)) return chunkCache.get(k);
  const m = man.chunks[k];
  if (!m) { chunkCache.set(k, null); return null; }
  const dec = decodeChunk(ab(path.join(ROOT, 'public/chunks', m.file)));
  const archSet = new Set();
  const archFile = path.join(ROOT, 'public/data/arch-inst', `${tx}_${tz}.bin`);
  if (fs.existsSync(archFile)) {
    const buf = fs.readFileSync(archFile);
    const n = buf.readUInt16LE(12);
    for (let off = 48; off < 48 + n * 28; off += 28) archSet.add(buf.readUInt16LE(off + 26));
  }
  for (let bi = 0; bi < dec.buildings.length; bi++) {
    const b = dec.buildings[bi];
    b.isArch = archSet.has(bi);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < b.pts.length; i += 2) {
      if (b.pts[i] < x0) x0 = b.pts[i];
      if (b.pts[i] > x1) x1 = b.pts[i];
      if (b.pts[i + 1] < z0) z0 = b.pts[i + 1];
      if (b.pts[i + 1] > z1) z1 = b.pts[i + 1];
    }
    b.x0 = x0; b.x1 = x1; b.z0 = z0; b.z1 = z1;
  }
  chunkCache.set(k, dec);
  return dec;
}

const bakeCache = new Map();
function getBake(x, z) {
  const out = [];
  for (let tx = Math.floor((x - 25) / 1000); tx <= Math.floor((x + 25) / 1000); tx++) {
    for (let tz = Math.floor((z - 25) / 1000); tz <= Math.floor((z + 25) / 1000); tz++) {
      const k = `${tx}_${tz}`;
      if (!bakeCache.has(k)) {
        const f = path.join(ROOT, `public/chunks/bake_${k}.json`);
        bakeCache.set(k, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : []);
      }
      for (const r of bakeCache.get(k)) out.push(r);
    }
  }
  return out;
}

function getNearbyChunks(x, z, pad = 50) {
  const out = [];
  for (let cx = Math.floor((x - pad) / 500); cx <= Math.floor((x + pad) / 500); cx++) {
    for (let cz = Math.floor((z - pad) / 500); cz <= Math.floor((z + pad) / 500); cz++) {
      const dec = getChunk(cx, cz);
      if (dec) out.push(dec);
    }
  }
  return out;
}

const lms = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
const zones = (man.zones || []).map(z => z.poly).filter(p => p?.length > 5);
const hasTree = proceduralTrunks(man.grid, coverAt);

const existingPts = [];
for (const p of readJson('public/data/seoul-parks.json')) for (const [la, lo] of [...p.p, ...p.b]) existingPts.push([toX(lo), toZ(la), 3.5]);
for (const p of readJson('public/data/hanriver-parks.json')) for (const [la, lo] of [...p.r, ...p.g, ...p.k]) existingPts.push([toX(lo), toZ(la), 3.5]);
for (const s of readJson('public/data/seoul-streams.json')) for (const [la, lo] of [...s.s, ...s.l]) existingPts.push([toX(lo), toZ(la), 4.0]);
for (const m of readJson('public/data/seoul-markets.json')) for (const [la, lo] of [...m.a, ...m.m, ...m.s]) existingPts.push([toX(lo), toZ(la), 3.5]);
for (const [la, lo] of readJson('public/data/ddareungi-parks.json')) existingPts.push([toX(lo), toZ(la), 3.5]);
for (const [, la, lo] of MOUNTAIN_DECKS) existingPts.push([toX(lo), toZ(la), 5.0]);
for (const st of readJson('public/data/subway-stations.json').stations || []) existingPts.push([toX(st.lon), toZ(st.lat), 6.0]);

// Preserve ALL 1,221 existing placements (Wave 16 + Batch 2..9) 100% verbatim
const existingCommunity = readJson('public/data/seoul-community-props.json');
const placed = [];
const sitesById = new Map();
const sites = [];

for (const s of existingCommunity) {
  const copy = { id: s.id, name: s.name, c: s.c };
  for (const k of PRESERVED_KEYS) {
    copy[k] = (s[k] || []).map(e => e.slice());
    for (const [la, lo] of copy[k]) placed.push([toX(lo), toZ(la), k, 2.35]);
  }
  for (const k of BATCH10_KEYS) copy[k] = [];
  sites.push(copy);
  sitesById.set(copy.id, copy);
}

function footprintPts(x, z, yaw, spec) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const { hx, hz } = spec;
  if (spec.mode === 'wall' || spec.mode === 'wall-ground') {
    const zBack = spec.flipZ ? 0 : -(spec.backZ || 0);
    const zFront = spec.flipZ ? -spec.frontZ : spec.frontZ;
    return [
      [x, z],
      [x + hx * cos + zBack * sin, z - hx * sin + zBack * cos],
      [x - hx * cos + zBack * sin, z + hx * sin + zBack * cos],
      [x + hx * cos + zFront * sin, z - hx * sin + zFront * cos],
      [x - hx * cos + zFront * sin, z + hx * sin + zFront * cos],
    ];
  }
  return [
    [x, z],
    [x + hx * cos + hz * sin, z - hx * sin + hz * cos],
    [x - hx * cos + hz * sin, z + hx * sin + hz * cos],
    [x + hx * cos - hz * sin, z - hx * sin - hz * cos],
    [x - hx * cos - hz * sin, z + hx * sin - hz * cos],
  ];
}

function hitsAnyBldg(px, pz, chunks, minEdge = 0.0, skipBldg = null) {
  for (const dec of chunks) {
    for (const b of dec.buildings) {
      if (b === skipBldg) continue;
      if (px < b.x0 - minEdge - 1 || px > b.x1 + minEdge + 1 || pz < b.z0 - minEdge - 1 || pz > b.z1 + minEdge + 1) continue;
      if (pip(px, pz, b.pts)) return true;
      if (minEdge > 0 && polyEdgeDist(px, pz, b.pts) < minEdge) return true;
    }
  }
  return false;
}

function roadClearance(px, pz, chunks, { carPad = 1.4, bridgePad = 4.5, avoidSidewalkZone = true } = {}) {
  for (const dec of chunks) {
    for (const r of dec.roads) {
      const bridge = !!(r.flags & 1);
      if (r.c > 4 && !bridge) continue;
      const swFull = r.c <= 1 ? 4.0 : r.c <= 3 ? 3.0 : 1.8;
      const pad = r.w * 0.5 + (bridge ? bridgePad : (avoidSidewalkZone ? swFull + 1.0 : carPad));
      for (let i = 0; i + 3 < r.pts.length; i += 2) {
        if (segD(px, pz, r.pts[i], r.pts[i + 1], r.pts[i + 2], r.pts[i + 3]) < pad) return false;
      }
    }
  }
  return true;
}

function nearExistingOrSelf(x, z, minSelf = 2.4, minBake = 3.55, minTree = 3.05, extraExisting = 0) {
  if (minTree > 0 && hasTree(x, z, minTree)) return true;
  for (const [ex, ez, rad] of existingPts) if (Math.hypot(x - ex, z - ez) < rad + extraExisting) return true;
  if (minBake > 0) for (const r of getBake(x, z)) if (Math.hypot(x - r[1], z - r[3]) < minBake) return true;
  for (const [ox, oz, , orad] of placed) if (Math.hypot(x - ox, z - oz) < Math.max(minSelf, orad || 2.35)) return true;
  return false;
}

function checkGroundSpot(key, x, z, yaw, { minSelf = 2.4, minBldg = 0.95, avoidSidewalkZone = true, minTree = 3.05, minBake = 3.55, extraExisting = 0 } = {}) {
  const la = toLat(z), lo = toLon(x);
  if (inWaveExclusion(la, lo)) return false;
  const spec = SPECS[key];
  const pts = footprintPts(x, z, yaw, spec);
  const hs = pts.map(([px, pz]) => heightAt(px, pz));
  const minH = Math.min(...hs), maxH = Math.max(...hs);
  if (maxH - minH > spec.maxSlope) return false;
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const h0 = heightAt(x, z), h1 = heightAt(x + cos * spec.rS, z - sin * spec.rS), h2 = heightAt(x - cos * spec.rS, z + sin * spec.rS);
  const yPlaced = Math.min(h0, h1, h2) - 0.015;
  if (yPlaced > minH + 0.005) return false;
  if (spec.yOff && (yPlaced + spec.yOff + Math.min(0, spec.minY)) > minH + 0.005) return false;
  if (nearExistingOrSelf(x, z, Math.max(minSelf, spec.selfR), minBake, minTree, extraExisting)) return false;
  const chunks = getNearbyChunks(x, z, 55);
  for (const [px, pz] of pts) {
    if (coverAt(px, pz) === 3) return false;
    if (lms.some(l => inHeroLandmarkExclusion(l, px, pz, 2.5))) return false;
    if (zones.some(p => pip(px, pz, p))) return false;
    if (hitsAnyBldg(px, pz, chunks, minBldg)) return false;
    if (!roadClearance(px, pz, chunks, { carPad: 1.4, bridgePad: 4.5, avoidSidewalkZone })) return false;
  }
  return true;
}

function checkWallSpot(key, c, tAlong, { minSelf = 2.5, minTree = 2.65, minBake = 3.6 } = {}) {
  const spec = SPECS[key];
  const endMargin = Math.max(0.65, spec.hx + 0.35);
  if (tAlong * c.L < endMargin || (1 - tAlong) * c.L < endMargin) return null;
  const wx0 = c.ax + c.ex * tAlong, wz0 = c.az + c.ez * tAlong;
  const standoff = (spec.backZ || 0) + 0.02;
  const rawX = wx0 + c.nx * standoff, rawZ = wz0 + c.nz * standoff;
  const la = r7(toLat(rawZ)), lo = r7(toLon(rawX));
  if (inWaveExclusion(la, lo)) return null;
  const wx = toX(lo), wz = toZ(la);
  const yaw = r2(spec.flipZ ? Math.atan2(-c.nx, -c.nz) : Math.atan2(c.nx, c.nz));
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const dir = spec.flipZ ? -1 : 1;
  const contactX = wx - (spec.backZ || 0) * dir * sin;
  const contactZ = wz - (spec.backZ || 0) * dir * cos;
  if (pip(contactX, contactZ, c.P) || pip(wx, wz, c.P)) return null;
  if (polyEdgeDist(contactX, contactZ, c.P) > 0.035) return null;

  const pts = footprintPts(wx, wz, yaw, spec);
  if (pts.some(([px, pz]) => pip(px, pz, c.P))) return null;
  const hs = pts.map(([px, pz]) => heightAt(px, pz));
  const minH = Math.min(...hs), maxH = Math.max(...hs);
  if (maxH - minH > spec.maxSlope) return null;

  if (spec.mode === 'wall-ground') {
    const h0 = heightAt(wx, wz), h1 = heightAt(wx + cos * spec.rS, wz - sin * spec.rS), h2 = heightAt(wx - cos * spec.rS, wz + sin * spec.rS);
    const yPlaced = Math.min(h0, h1, h2) - 0.015;
    if (yPlaced > minH + 0.005) return null;
    if (spec.yOff && (yPlaced + spec.yOff + Math.min(0, spec.minY)) > minH + 0.005) return null;
  }

  if (nearExistingOrSelf(wx, wz, Math.max(minSelf, spec.selfR), minBake, minTree)) return null;
  const localChunks = getNearbyChunks(wx, wz, 45);

  for (const d of [0.25, 0.75, 1.35, 2.0]) {
    const fx = contactX + c.nx * d, fz = contactZ + c.nz * d;
    if (coverAt(fx, fz) === 3 || lms.some(l => inHeroLandmarkExclusion(l, fx, fz, 2.5)) || zones.some(p => pip(fx, fz, p))) return null;
    if (hitsAnyBldg(fx, fz, localChunks, 0.0, null)) return null;
  }

  for (const [px, pz] of pts) {
    if (coverAt(px, pz) === 3 || lms.some(l => inHeroLandmarkExclusion(l, px, pz, 2.5)) || zones.some(p => pip(px, pz, p))) return null;
    if (hitsAnyBldg(px, pz, localChunks, 1.0, c.b)) return null;
    if (!roadClearance(px, pz, localChunks, { carPad: 1.4, bridgePad: 4.5, avoidSidewalkZone: true })) return null;
  }

  return {
    entry: spec.yOff ? [la, lo, yaw, spec.yOff] : [la, lo, yaw],
    wx, wz, la, lo, yaw,
  };
}

function collectWallEdges(site, radius, { minH = 4.0, maxH = 22.0, minLen = 3.4 } = {}) {
  const sx = toX(site.c[1]), sz = toZ(site.c[0]);
  const chunks = getNearbyChunks(sx, sz, radius + 50);
  const edgeCands = [];
  for (const dec of chunks) {
    for (const b of dec.buildings) {
      if (b.isArch || b.h < minH || b.h > maxH || (b.flags & 1)) continue;
      const P = b.pts, n = P.length >> 1;
      if (n < 3) continue;
      const bcx = (b.x0 + b.x1) * 0.5, bcz = (b.z0 + b.z1) * 0.5;
      const distC = Math.hypot(bcx - sx, bcz - sz);
      if (distC > radius) continue;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const ax = P[i * 2], az = P[i * 2 + 1], bx = P[j * 2], bz = P[j * 2 + 1];
        const ex = bx - ax, ez = bz - az, L = Math.hypot(ex, ez);
        if (L < minLen) continue;
        let nx = ez / L, nz = -ex / L;
        const mx = ax + ex * 0.5, mz = az + ez * 0.5;
        if (pip(mx + nx * 0.2, mz + nz * 0.2, P)) { nx = -nx; nz = -nz; }
        edgeCands.push({ b, P, ax, az, ex, ez, nx, nz, L, distC });
      }
    }
  }
  edgeCands.sort((a, b) => a.distC - b.distC);
  return edgeCands;
}

function findGroundSpots(site, key, want, radius, { anchors = null, minSelf = 3.0, minBldg = 1.0, avoidSidewalkZone = true, minTree = 3.05, minBake = 3.55, extraExisting = 0, stepR = 4.0 } = {}) {
  const spec = SPECS[key];
  const origins = anchors && anchors.length ? anchors : [[toX(site.c[1]), toZ(site.c[0])]];
  for (const [ox, oz] of origins) {
    if (site[key].length >= want) break;
    for (let rad = 5; rad <= radius && site[key].length < want; rad += stepR) {
      const steps = Math.max(14, Math.round(rad * 0.9));
      for (let i = 0; i < steps && site[key].length < want; i++) {
        const ang = (i / steps) * Math.PI * 2 + spec.slot * 0.41;
        const rawX = ox + Math.cos(ang) * rad, rawZ = oz + Math.sin(ang) * rad;
        const la = r6(toLat(rawZ)), lo = r6(toLon(rawX));
        const x = toX(lo), z = toZ(la);
        const yaw = r2(((i * 0.785398 + spec.slot * 0.5) % (Math.PI * 2)) - Math.PI);
        if (checkGroundSpot(key, x, z, yaw, { minSelf, minBldg, avoidSidewalkZone, minTree, minBake, extraExisting })) {
          site[key].push(spec.yOff ? [la, lo, yaw, spec.yOff] : [la, lo, yaw]);
          placed.push([x, z, key, spec.selfR]);
        }
      }
    }
  }
}

// ── Hero 1: Market Twig Broom (B0) + Floor Squeegee (Q0) leaning on sunlit wall + Cable Ramp (C0) flush in front ──
{
  let heroMarketPlaced = false;
  for (const sid of ['gwangjang-market', 'namdaemun-market', 'seongsu-alley', 'euljiro-alley', 'mangwon-market']) {
    if (heroMarketPlaced) break;
    const site = sitesById.get(sid);
    const edges = collectWallEdges(site, 240, { minH: 4.0, maxH: 20.0, minLen: 8.0 });
    // Prefer sunlit south-facing walls near existing upgraded M9/L7 if available
    const nearAnchors = [...(site.M9 || []), ...(site.L7 || [])].map(([la, lo]) => [toX(lo), toZ(la)]);
    const anchorDist = c => {
      if (!nearAnchors.length) return c.distC;
      const mx = c.ax + c.ex * 0.5, mz = c.az + c.ez * 0.5;
      return Math.min(...nearAnchors.map(([ax, az]) => Math.hypot(mx - ax, mz - az)));
    };
    edges.sort((a, b) => (a.nz > 0.45 ? 0 : 1) - (b.nz > 0.45 ? 0 : 1) || anchorDist(a) - anchorDist(b));
    for (const c of edges) {
      if (heroMarketPlaced) break;
      if (c.nz < 0.35) continue;
      const tx = c.ex / c.L, tz = c.ez / c.L;
      // Pick two wall offsets separated by ~2.6m..3.4m and clear of t=0.5 villa entries
      const pairs = c.L >= 11.0 ? [[0.20, 0.20 + 2.7 / c.L], [0.78 - 2.7 / c.L, 0.78]] : [[0.22, 0.78]];
      for (const [t1, t2] of pairs) {
        if (heroMarketPlaced) break;
        if (Math.abs(t2 - t1) * c.L < 2.55) continue;
        if (c.L >= 5.8 && (Math.abs((t1 - 0.5) * c.L) < 2.4 || Math.abs((t2 - 0.5) * c.L) < 2.4)) continue;
        const b0Hit = checkWallSpot('B0', c, t1, { minSelf: 2.5 });
        if (!b0Hit) continue;
        const q0Hit = checkWallSpot('Q0', c, t2, { minSelf: 2.5 });
        if (!q0Hit) continue;
        if (Math.hypot(b0Hit.wx - q0Hit.wx, b0Hit.wz - q0Hit.wz) < 2.5) continue;
        const midX = (b0Hit.wx + q0Hit.wx) * 0.5, midZ = (b0Hit.wz + q0Hit.wz) * 0.5;
        if ([2.5, 4.5, 6.5].some(d => hasTree(midX + c.nx * d, midZ + c.nz * d, 3.0))) continue;
        let c0Pick = null;
        for (const [fwd, side] of [[2.6, 0.0], [3.0, 0.0], [2.8, -0.8], [2.8, 0.8], [3.4, 0.0], [3.6, -1.2], [3.6, 1.2], [4.2, 0.0]]) {
          const rx = midX + c.nx * fwd + tx * side;
          const rz = midZ + c.nz * fwd + tz * side;
          const la = r6(toLat(rz)), lo = r6(toLon(rx));
          const x = toX(lo), z = toZ(la);
          if (Math.hypot(x - b0Hit.wx, z - b0Hit.wz) < 2.5 || Math.hypot(x - q0Hit.wx, z - q0Hit.wz) < 2.5) continue;
          const yaw = r2(Math.atan2(c.nx, c.nz));
          if (checkGroundSpot('C0', x, z, yaw, { minSelf: 2.5, minBldg: 0.95, avoidSidewalkZone: true })) {
            c0Pick = { la, lo, yaw, x, z, fwd, side };
            break;
          }
        }
        if (c0Pick) {
          site.B0.push(b0Hit.entry);
          placed.push([b0Hit.wx, b0Hit.wz, 'B0', SPECS.B0.selfR]);
          site.Q0.push(q0Hit.entry);
          placed.push([q0Hit.wx, q0Hit.wz, 'Q0', SPECS.Q0.selfR]);
          site.C0.push([c0Pick.la, c0Pick.lo, c0Pick.yaw, SPECS.C0.yOff]);
          placed.push([c0Pick.x, c0Pick.z, 'C0', SPECS.C0.selfR]);
          heroMarketPlaced = true;
          console.log(`[hero-b10-market] ${sid} wall L=${c.L.toFixed(1)}m nz=${c.nz.toFixed(2)}:`);
          console.log(`  B0=(${b0Hit.la}, ${b0Hit.lo}, yaw=${b0Hit.yaw})`);
          console.log(`  Q0=(${q0Hit.la}, ${q0Hit.lo}, yaw=${q0Hit.yaw})`);
          console.log(`  C0=(${c0Pick.la}, ${c0Pick.lo}, yaw=${c0Pick.yaw}, yOff=${SPECS.C0.yOff}) fwd=${c0Pick.fwd}m side=${c0Pick.side}m`);
        }
      }
    }
  }
}

// ── Hero 2: Park Valve Box (V0) + Trail Culvert (T0) right beside Upgraded Rain Shelter (e) / Scoreboard (M) ──
{
  let heroParkPlaced = false;
  for (const sid of ['yeouido-park', 'seoul-forest', 'olympic-park', 'boramae-park']) {
    if (heroParkPlaced) break;
    const site = sitesById.get(sid);
    // Prefer anchoring right beside upgraded rain shelter (e) or scoreboard (M)
    const anchors = [
      ...(site.e || []).map(a => ({ tag: 'e', la: a[0], lo: a[1], yaw: a[2] })),
      ...(site.M || []).map(a => ({ tag: 'M', la: a[0], lo: a[1], yaw: a[2] })),
    ];
    for (const anc of anchors) {
      if (heroParkPlaced) break;
      const ax = toX(anc.lo), az = toZ(anc.la);
      // Search flat sunlit spots on south/east side of shelter/scoreboard
      const candOffsets = [
        [2.8, 2.2], [3.4, 1.8], [2.4, 3.2], [3.8, 2.8], [4.4, 1.5],
        [-2.8, 2.4], [-3.4, 2.0], [1.5, 3.8], [-1.5, 3.8], [4.2, -1.2],
        [-3.8, -1.2], [3.2, -2.6], [-3.2, -2.6], [5.0, 2.2], [-5.0, 2.2],
        [0.0, 4.2], [2.2, 4.4], [-2.2, 4.4], [5.2, 0.0], [-5.2, 0.0],
      ];
      let v0Pick = null, t0Pick = null;
      for (const [dx, dz] of candOffsets) {
        const la = r6(toLat(az + dz)), lo = r6(toLon(ax + dx));
        const x = toX(lo), z = toZ(la);
        const yaw = r2(0.25);
        if (!v0Pick && checkGroundSpot('V0', x, z, yaw, { minSelf: 2.5, minBldg: 1.0, avoidSidewalkZone: true })) {
          v0Pick = { la, lo, yaw, x, z, dx, dz };
          continue;
        }
        if (v0Pick && !t0Pick) {
          if (Math.hypot(x - v0Pick.x, z - v0Pick.z) < 2.8) continue;
          const tYaw = r2(0.45);
          if (checkGroundSpot('T0', x, z, tYaw, { minSelf: 2.8, minBldg: 1.0, avoidSidewalkZone: true })) {
            t0Pick = { la, lo, yaw: tYaw, x, z, dx, dz };
            break;
          }
        }
      }
      if (v0Pick && t0Pick) {
        site.V0.push([v0Pick.la, v0Pick.lo, v0Pick.yaw, SPECS.V0.yOff]);
        placed.push([v0Pick.x, v0Pick.z, 'V0', SPECS.V0.selfR]);
        site.T0.push([t0Pick.la, t0Pick.lo, t0Pick.yaw]);
        placed.push([t0Pick.x, t0Pick.z, 'T0', SPECS.T0.selfR]);
        heroParkPlaced = true;
        console.log(`[hero-b10-park] ${sid} beside upgraded ${anc.tag}=(${anc.la}, ${anc.lo}, yaw=${anc.yaw}):`);
        console.log(`  V0=(${v0Pick.la}, ${v0Pick.lo}, yaw=${v0Pick.yaw}, yOff=${SPECS.V0.yOff}) d=(${v0Pick.dx}, ${v0Pick.dz})`);
        console.log(`  T0=(${t0Pick.la}, ${t0Pick.lo}, yaw=${t0Pick.yaw}) d=(${t0Pick.dx}, ${t0Pick.dz})`);
      }
    }
  }
}

// ── Hero 3: Hanok / Alley Service Dustpan (D0) right beside Upgraded Shoulder-Band Onggi (O) ──
{
  let heroHanokPlaced = false;
  for (const sid of ['ikseon-alley', 'bukchon-slope', 'seongbuk-slope', 'gwangjang-market']) {
    if (heroHanokPlaced) break;
    const site = sitesById.get(sid);
    const edges = collectWallEdges(site, 200, { minH: 3.0, maxH: 18.0, minLen: 3.4 });
    for (const oEnt of site.O || []) {
      if (heroHanokPlaced) break;
      const [ola, olo] = oEnt;
      const ox = toX(olo), oz = toZ(ola);
      // Sort edges by distance to this upgraded onggi
      const ranked = edges.map(c => {
        const mx = c.ax + c.ex * 0.5, mz = c.az + c.ez * 0.5;
        return { c, d: Math.hypot(mx - ox, mz - oz) };
      }).filter(e => e.d < 16).sort((a, b) => a.d - b.d);
      for (const { c } of ranked) {
        if (heroHanokPlaced) break;
        const ts = c.L >= 9.0 ? [0.22, 0.35, 0.65, 0.78] : [0.3, 0.5, 0.7];
        for (const t of ts) {
          if (heroHanokPlaced) break;
          if (c.L >= 5.8 && Math.abs((t - 0.5) * c.L) < 2.2) continue;
          const hit = checkWallSpot('D0', c, t, { minSelf: 2.4 });
          if (!hit) continue;
          const distO = Math.hypot(hit.wx - ox, hit.wz - oz);
          if (distO < 2.4 || distO > 10.5) continue;
          site.D0.push(hit.entry);
          placed.push([hit.wx, hit.wz, 'D0', SPECS.D0.selfR]);
          heroHanokPlaced = true;
          console.log(`[hero-b10-hanok] ${sid} beside upgraded O=(${ola}, ${olo}) dist=${distO.toFixed(1)}m:`);
          console.log(`  D0=(${hit.la}, ${hit.lo}, yaw=${hit.yaw})`);
        }
      }
    }
  }
}

// ── Helper: distributed wall-ground placement across sites ──
function fillWallGround(key, plan, fallbackSites, targetTotal = 15) {
  const spec = SPECS[key];
  for (const item of plan) {
    const site = sitesById.get(item.id);
    if (!site || site[key].length >= item.want) continue;
    const edges = collectWallEdges(site, item.radius || 260, { minH: 3.5, maxH: 22.0, minLen: 3.8 });
    for (const c of edges) {
      if (site[key].length >= item.want) break;
      const t = (c.L >= 3.8 && c.L < 5.8) ? 0.5 : (c.L >= 9.5 ? 0.22 : -1);
      if (t < 0 || (c.L >= 5.8 && Math.abs((t - 0.5) * c.L) < 2.6 + spec.hx)) continue;
      const hit = checkWallSpot(key, c, t, { minSelf: 3.2 });
      if (hit) {
        site[key].push(hit.entry);
        placed.push([hit.wx, hit.wz, key, spec.selfR]);
      }
    }
  }
  let cur = sites.reduce((acc, s) => acc + s[key].length, 0);
  for (const sid of fallbackSites) {
    if (cur >= targetTotal) break;
    const site = sitesById.get(sid);
    if (!site) continue;
    const edges = collectWallEdges(site, 280, { minH: 3.5, maxH: 22.0, minLen: 3.8 });
    for (const c of edges) {
      if (cur >= targetTotal) break;
      const ts = (c.L >= 3.8 && c.L < 5.8) ? [0.5] : (c.L >= 9.5 ? [0.22, 0.78] : []);
      for (const t of ts) {
        if (cur >= targetTotal) break;
        if (c.L >= 5.8 && Math.abs((t - 0.5) * c.L) < 2.6 + spec.hx) continue;
        const hit = checkWallSpot(key, c, t, { minSelf: 3.0 });
        if (hit) {
          site[key].push(hit.entry);
          placed.push([hit.wx, hit.wz, key, spec.selfR]);
          cur++;
        }
      }
    }
  }
}

// ── 1. Market Cable Ramps (C0, 15 ground-flush instances in markets & alleys) ──
const MARKET_C0 = [
  { id: 'gwangjang-market', want: 3, radius: 250 },
  { id: 'namdaemun-market', want: 3, radius: 250 },
  { id: 'mangwon-market',   want: 2, radius: 250 },
  { id: 'tongin-market',    want: 2, radius: 250 },
  { id: 'euljiro-alley',    want: 2, radius: 260 },
  { id: 'seongsu-alley',    want: 2, radius: 260 },
  { id: 'ikseon-alley',     want: 1, radius: 250 },
];
for (const mt of MARKET_C0) {
  const site = sitesById.get(mt.id);
  if (mt.want > site.C0.length) findGroundSpots(site, 'C0', mt.want, mt.radius, { minSelf: 3.4, minBldg: 1.0 });
}

// ── 2. Market Floor Squeegees (Q0, 15 wall-ground instances in markets & alleys) ──
fillWallGround('Q0', [
  { id: 'gwangjang-market', want: 3, radius: 250 },
  { id: 'namdaemun-market', want: 3, radius: 250 },
  { id: 'mangwon-market',   want: 2, radius: 250 },
  { id: 'tongin-market',    want: 2, radius: 250 },
  { id: 'euljiro-alley',    want: 2, radius: 260 },
  { id: 'seongsu-alley',    want: 2, radius: 260 },
  { id: 'yeonnam-alley',    want: 1, radius: 260 },
], ['gwangjang-market', 'namdaemun-market', 'mangwon-market', 'tongin-market', 'euljiro-alley', 'seongsu-alley', 'ikseon-alley', 'yeonnam-alley', 'hannam-alley']);

// ── 3. Market & Hanok Twig Brooms (B0, 15 wall-ground instances) ──
fillWallGround('B0', [
  { id: 'gwangjang-market', want: 3, radius: 250 },
  { id: 'bukchon-slope',    want: 2, radius: 250 },
  { id: 'ikseon-alley',     want: 2, radius: 250 },
  { id: 'namdaemun-market', want: 2, radius: 250 },
  { id: 'mangwon-market',   want: 2, radius: 250 },
  { id: 'tongin-market',    want: 2, radius: 250 },
  { id: 'seongbuk-slope',   want: 1, radius: 250 },
  { id: 'euljiro-alley',    want: 1, radius: 260 },
], ['gwangjang-market', 'bukchon-slope', 'ikseon-alley', 'namdaemun-market', 'mangwon-market', 'tongin-market', 'seongbuk-slope', 'euljiro-alley', 'seongsu-alley']);

// ── 4. Park Irrigation Valve Boxes (V0, 15 ground-flush instances in parks & lawns) ──
const PARK_V0 = [
  { id: 'yeouido-park',      want: 3, radius: 260 },
  { id: 'seoul-forest',      want: 3, radius: 260 },
  { id: 'olympic-park',      want: 2, radius: 260 },
  { id: 'boramae-park',      want: 2, radius: 260 },
  { id: 'children-grand',    want: 2, radius: 260 },
  { id: 'dream-forest',      want: 1, radius: 260 },
  { id: 'yeouido-hanriver',  want: 1, radius: 260 },
  { id: 'banpo-hanriver',    want: 1, radius: 260 },
];
for (const pt of PARK_V0) {
  const site = sitesById.get(pt.id);
  if (pt.want > site.V0.length) findGroundSpots(site, 'V0', pt.want, pt.radius, { minSelf: 3.5, minBldg: 1.0 });
}

// ── 5. Service Dustpans with Hanging Eye (D0, 15 wall-ground instances in hanok, alleys & markets) ──
fillWallGround('D0', [
  { id: 'ikseon-alley',     want: 3, radius: 250 },
  { id: 'bukchon-slope',    want: 2, radius: 250 },
  { id: 'euljiro-alley',    want: 2, radius: 260 },
  { id: 'seongsu-alley',    want: 2, radius: 260 },
  { id: 'gwangjang-market', want: 2, radius: 250 },
  { id: 'namdaemun-market', want: 2, radius: 250 },
  { id: 'hannam-alley',     want: 1, radius: 260 },
  { id: 'yeonnam-alley',    want: 1, radius: 260 },
], ['ikseon-alley', 'bukchon-slope', 'euljiro-alley', 'seongsu-alley', 'gwangjang-market', 'namdaemun-market', 'hannam-alley', 'yeonnam-alley', 'seongbuk-slope']);

// ── 6. Trail Culverts with Recessed Joint (T0, 15 ground-flush instances on parks, trails & streams) ──
const TRAIL_T0 = [
  { id: 'yeouido-park',    want: 2, radius: 260 },
  { id: 'seoul-forest',    want: 2, radius: 260 },
  { id: 'namsan-trail',    want: 2, radius: 260 },
  { id: 'inwangsan-trail', want: 2, radius: 260 },
  { id: 'cheonggyecheon',  want: 2, radius: 260 },
  { id: 'yangjaecheon',    want: 2, radius: 260 },
  { id: 'olympic-park',    want: 1, radius: 260 },
  { id: 'boramae-park',    want: 1, radius: 260 },
  { id: 'dream-forest',    want: 1, radius: 260 },
];
for (const tt of TRAIL_T0) {
  const site = sitesById.get(tt.id);
  if (tt.want > site.T0.length) findGroundSpots(site, 'T0', tt.want, tt.radius, { minSelf: 3.6, minBldg: 1.0 });
}

// Top-up fallback for any ground prop still under 15
const GROUND_FALLBACK_SITES = {
  C0: ['gwangjang-market', 'namdaemun-market', 'mangwon-market', 'tongin-market', 'euljiro-alley', 'seongsu-alley', 'ikseon-alley', 'yeonnam-alley'],
  V0: ['yeouido-park', 'seoul-forest', 'olympic-park', 'boramae-park', 'children-grand', 'dream-forest', 'yeouido-hanriver', 'banpo-hanriver', 'ttukseom-hanriver'],
  T0: ['yeouido-park', 'seoul-forest', 'olympic-park', 'boramae-park', 'children-grand', 'dream-forest', 'cheonggyecheon', 'yangjaecheon', 'yeouido-hanriver', 'banpo-hanriver'],
};
for (const key of ['C0', 'V0', 'T0']) {
  let cur = sites.reduce((acc, s) => acc + s[key].length, 0);
  if (cur >= 15) continue;
  for (const sid of GROUND_FALLBACK_SITES[key]) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const before = site[key].length;
    findGroundSpots(site, key, before + (15 - cur), 300, { minSelf: 3.2, minBldg: 1.0 });
    cur += site[key].length - before;
  }
}

const finalSites = sites.filter(s => ALL_KEYS.some(k => s[k].length > 0));
const outPath = path.join(ROOT, 'public/data/seoul-community-props.json');
fs.writeFileSync(outPath, JSON.stringify(finalSites));

const totals = {};
for (const k of ALL_KEYS) totals[k] = finalSites.reduce((acc, s) => acc + s[k].length, 0);
const w16Total = WAVE16_KEYS.reduce((a, k) => a + totals[k], 0);
const b2Total = BATCH2_KEYS.reduce((a, k) => a + totals[k], 0);
const b3Total = BATCH3_KEYS.reduce((a, k) => a + totals[k], 0);
const b4Total = BATCH4_KEYS.reduce((a, k) => a + totals[k], 0);
const b5Total = BATCH5_KEYS.reduce((a, k) => a + totals[k], 0);
const b6Total = BATCH6_KEYS.reduce((a, k) => a + totals[k], 0);
const b7Total = BATCH7_KEYS.reduce((a, k) => a + totals[k], 0);
const b8Total = BATCH8_KEYS.reduce((a, k) => a + totals[k], 0);
const b9Total = BATCH9_KEYS.reduce((a, k) => a + totals[k], 0);
const b10Total = BATCH10_KEYS.reduce((a, k) => a + totals[k], 0);
console.log(`Wrote ${outPath} (${finalSites.length} sites):`);
console.log(`  Wave 16 (6 GLBs): ${w16Total}`, Object.fromEntries(WAVE16_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 20 Batch 2 (10 GLBs): ${b2Total}`, Object.fromEntries(BATCH2_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 21 Batch 3 (12 GLBs): ${b3Total}`, Object.fromEntries(BATCH3_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 22 Batch 4 (12 GLBs): ${b4Total}`, Object.fromEntries(BATCH4_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 23 Batch 5 (12 GLBs): ${b5Total}`, Object.fromEntries(BATCH5_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 24 Batch 6 (8 GLBs): ${b6Total}`, Object.fromEntries(BATCH6_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 25 Batch 7 (8 GLBs): ${b7Total}`, Object.fromEntries(BATCH7_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 26 Batch 8 (8 GLBs): ${b8Total}`, Object.fromEntries(BATCH8_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 27 Batch 9 (5 GLBs): ${b9Total}`, Object.fromEntries(BATCH9_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 28 Batch 10 (6 GLBs): ${b10Total}`, Object.fromEntries(BATCH10_KEYS.map(k => [k, totals[k]])));
console.log(`  Grand Total (87 GLBs): ${w16Total + b2Total + b3Total + b4Total + b5Total + b6Total + b7Total + b8Total + b9Total + b10Total}`);
