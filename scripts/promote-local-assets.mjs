// Batch 14: Deterministic placement & exhaustive conflict-audit script
// Promotes 6 verified brand-new Korean Blender GLBs (slots 143..148 -> 106 Promoted GLBs!)
// into public/data/seoul-community-props.json while preserving ALL 1,506 existing
// (85 + 151 Batch 2 + 188 Batch 3 + 180 Batch 4 + 182 Batch 5 + 120 Batch 6 + 120 Batch 7 + 120 Batch 8 + 75 Batch 9 + 90 Batch 10 + 60 Batch 11 + 60 Batch 12 + 75 Batch 13) instances 100% verbatim.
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
const r3 = v => Math.round(v * 1000) / 1000;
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
const BATCH10_KEYS = ['C0', 'Q0', 'B0', 'V0', 'D0', 'T0'];
const BATCH11_KEYS = ['P1', 'N1', 'H1', 'R1'];
const BATCH12_KEYS = ['B2', 'S2', 'M2', 'C2'];
const BATCH13_KEYS = ['K3', 'B3', 'W3', 'R3', 'S3'];
const PRESERVED_KEYS = [
  ...WAVE16_KEYS, ...BATCH2_KEYS, ...BATCH3_KEYS, ...BATCH4_KEYS, ...BATCH5_KEYS,
  ...BATCH6_KEYS, ...BATCH7_KEYS, ...BATCH8_KEYS, ...BATCH9_KEYS, ...BATCH10_KEYS, ...BATCH11_KEYS, ...BATCH12_KEYS, ...BATCH13_KEYS,
];
const BATCH14_KEYS = ['W4', 'G4', 'T4', 'C4', 'B4', 'P4'];
const ALL_KEYS = [...PRESERVED_KEYS, ...BATCH14_KEYS];

const SPECS = {
  W4: { slot: 143, file: 'seoul-trail-waymarker-illustrative-vc',                   hx: 0.07, hz: 0.06, rS: 0.09, maxSlope: 0.04,  mode: 'ground', minY: 0, yOff: 0, selfR: 2.5 },
  G4: { slot: 144, file: 'seoul-market-grain-scoop-illustrative',                   hx: 0.17, hz: 0.07, rS: 0.15, maxSlope: 0.025, mode: 'ground', minY: 0, yOff: 0, selfR: 2.5 },
  T4: { slot: 145, file: 'seoul-market-serving-tongs-illustrative',                 hx: 0.24, hz: 0.05, rS: 0.14, maxSlope: 0.025, mode: 'ground', minY: 0, yOff: 0, selfR: 2.5 },
  C4: { slot: 146, file: 'seoul-market-cutting-board-illustrative',                 hx: 0.22, hz: 0.14, rS: 0.22, maxSlope: 0.025, mode: 'ground', minY: 0, yOff: 0, selfR: 2.5 },
  B4: { slot: 147, file: 'seoul-market-cleaning-bucket-illustrative-pour-spout-vc', hx: 0.16, hz: 0.18, rS: 0.17, maxSlope: 0.03,  mode: 'ground', minY: 0, yOff: 0, selfR: 2.5 },
  P4: { slot: 148, file: 'park-bench-illustrative-front-stretcher-gussets-vc',      hx: 0.90, hz: 0.34, rS: 0.85, maxSlope: 0.04,  mode: 'ground', minY: 0, yOff: 0, selfR: 2.8 },
};

const man = readJson('public/chunks/manifest.json');
const { lat: LAT, lon: LON, kx, kz } = man.origin;
const toX = lo => (lo - LON) * kx;
const toZ = la => (LAT - la) * kz;
const toLon = x => LON + x / kx;
const toLat = z => LAT - z / kz;

// .30 hero exclusion zones (+5m placement safety margin)
// W25: Lotte Hotel Jamsil r=130m, Sarang Church Seocho r=90m, Shinsegae Main Store Myeongdong r=90m
// W26: Kyobo Gwanghwamun r=85m, Bank of Korea Museum r=85m, Jongno Tower r=85m
// W27: Seodaemun Prison r=110m, Samsung Seocho r=110m, KBS Yeouido r=110m
// W28: Noryangjin Fish Market r=120m, Yeouido 63/LG Twin Towers r=120m, Seoul Museum of Art / Deoksugung Stonewall r=85m
// W29: Seoul Arts Center r=120m, COEX Starfield r=125m, Doota/Dongdaemun r=95m, National Palace Museum r=100m
// W30: Express Bus Terminal/Shinsegae Gangnam r=140m, Seongsu Cafe/E-Mart/SM r=100m
const HERO_EXCLUSIONS = [
  { id: 'A57',     x: toX(127.0992),  z: toZ(37.5117),  r: 135 },
  { id: 'A58',     x: toX(127.0079),  z: toZ(37.4910),  r: 95 },
  { id: 'A59',     x: toX(126.9810),  z: toZ(37.56095), r: 95 },
  { id: 'A60',     x: toX(126.97790), z: toZ(37.57095), r: 90 },
  { id: 'A61',     x: toX(126.98105), z: toZ(37.56212), r: 90 },
  { id: 'A62',     x: toX(126.98350), z: toZ(37.57042), r: 90 },
  { id: 'A63',     x: toX(126.9562),  z: toZ(37.5743),  r: 115 },
  { id: 'A63b',    x: toX(126.95599), z: toZ(37.57454), r: 115 },
  { id: 'A64',     x: toX(127.0268),  z: toZ(37.4969),  r: 115 },
  { id: 'A64b',    x: toX(127.02637), z: toZ(37.49656), r: 115 },
  { id: 'A65',     x: toX(126.9163),  z: toZ(37.5249),  r: 115 },
  { id: 'A65b',    x: toX(126.91677), z: toZ(37.52463), r: 115 },
  { id: 'A66',     x: toX(127.0088),  z: toZ(37.5688),  r: 100 },
  { id: 'A67a',    x: toX(127.0118),  z: toZ(37.4785),  r: 125 },
  { id: 'A67b',    x: toX(127.0595),  z: toZ(37.5116),  r: 130 },
  { id: 'A68',     x: toX(126.9408),  z: toZ(37.5150),  r: 125 },
  { id: 'A69',     x: toX(126.9295),  z: toZ(37.5280),  r: 125 },
  { id: 'A70',     x: toX(126.9738),  z: toZ(37.5641),  r: 90 },
  { id: 'W29_NPM', x: toX(126.9749),  z: toZ(37.5760),  r: 105 },
  { id: 'W30_EBT', x: toX(127.0049),  z: toZ(37.5049),  r: 145 },
  { id: 'W30_SSU', x: toX(127.0560),  z: toZ(37.5446),  r: 105 },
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
// The worker plants no tree inside these circles.
const treeClear = readJson('public/data/landmark-tree-clear.json').circles
  .map(([lat, lon, r]) => [(lon - man.origin.lon) * man.origin.kx, (man.origin.lat - lat) * man.origin.kz, r * r]);
const hasTree = proceduralTrunks(man.grid, coverAt, treeClear);

const existingPts = [];
for (const p of readJson('public/data/seoul-parks.json')) for (const [la, lo] of [...p.p, ...p.b]) existingPts.push([toX(lo), toZ(la), 3.5]);
for (const p of readJson('public/data/hanriver-parks.json')) for (const [la, lo] of [...p.r, ...p.g, ...p.k]) existingPts.push([toX(lo), toZ(la), 3.5]);
for (const s of readJson('public/data/seoul-streams.json')) for (const [la, lo] of [...s.s, ...s.l]) existingPts.push([toX(lo), toZ(la), 4.0]);
for (const m of readJson('public/data/seoul-markets.json')) for (const [la, lo] of [...m.a, ...m.m, ...m.s]) existingPts.push([toX(lo), toZ(la), 3.5]);
for (const [la, lo] of readJson('public/data/ddareungi-parks.json')) existingPts.push([toX(lo), toZ(la), 3.5]);
for (const [, la, lo] of MOUNTAIN_DECKS) existingPts.push([toX(lo), toZ(la), 5.0]);
for (const st of readJson('public/data/subway-stations.json').stations || []) existingPts.push([toX(st.lon), toZ(st.lat), 6.0]);

// Preserve ALL 1,506 existing placements (Wave 16 + Batch 2..13) 100% verbatim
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
  for (const k of BATCH14_KEYS) copy[k] = [];
  sites.push(copy);
  sitesById.set(copy.id, copy);
}

function footprintPts(x, z, yaw, spec) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const { hx, hz } = spec;
  if (spec.mode === 'wall' || spec.mode === 'wall-ground') {
    const x0 = spec.xMin !== undefined ? spec.xMin : -hx;
    const x1 = spec.xMax !== undefined ? spec.xMax : hx;
    const zBack = spec.flipZ ? 0 : -(spec.backZ || 0);
    const zFront = spec.flipZ ? -spec.frontZ : spec.frontZ;
    return [
      [x, z],
      [x + x1 * cos + zBack * sin, z - x1 * sin + zBack * cos],
      [x + x0 * cos + zBack * sin, z - x0 * sin + zBack * cos],
      [x + x1 * cos + zFront * sin, z - x1 * sin + zFront * cos],
      [x + x0 * cos + zFront * sin, z - x0 * sin + zFront * cos],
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
  if (spec.yOff > 0 && (yPlaced + spec.yOff) < maxH + 0.004) return false;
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

// Asymmetric uphill wall check for H1 (seoul-stair-handrail-illustrative: x in [-0.398, 1.998], z in [0, 0.108])
function checkHandrailWallSpot(c, tAlong, { minSelf = 3.0, minTree = 2.65, minBake = 3.6 } = {}) {
  const spec = SPECS.H1;
  if (c.L < 4.2 || c.b.h < 4.0) return null;
  const wx0 = c.ax + c.ex * tAlong, wz0 = c.az + c.ez * tAlong;
  const rawX = wx0 + c.nx * 0.02, rawZ = wz0 + c.nz * 0.02;
  const la = r7(toLat(rawZ)), lo = r7(toLon(rawX));
  if (inWaveExclusion(la, lo)) return null;
  const wx = toX(lo), wz = toZ(la);
  const yaw = r3(Math.atan2(c.nx, c.nz));
  const cos = Math.cos(yaw), sin = Math.sin(yaw);

  // Verify ALL 3 wall-contact points along [-0.398, 0.80, 1.998] stay flush on the SAME wall segment
  const exU = c.ex / c.L, ezU = c.ez / c.L;
  const endPts = [];
  for (const lx of [-0.398, 0.80, 1.998]) {
    const cx = wx + lx * cos, cz = wz - lx * sin;
    const proj = (cx - c.ax) * exU + (cz - c.az) * ezU;
    if (proj < 0.45 || proj > c.L - 0.45) return null;
    if (pip(cx, cz, c.P) || polyEdgeDist(cx, cz, c.P) > 0.032) return null;
    endPts.push([cx, cz]);
  }
  const hStart = heightAt(endPts[0][0], endPts[0][1]);
  const hMid = heightAt(endPts[1][0], endPts[1][1]);
  const hEnd = heightAt(endPts[2][0], endPts[2][1]);
  const rise = hEnd - hStart;
  if (rise < 0.50 || rise > 1.00) return null;
  if (Math.abs(hMid - (hStart + hEnd) * 0.5) > 0.10) return null;

  const pts = footprintPts(wx, wz, yaw, spec);
  if (pts.some(([px, pz]) => pip(px, pz, c.P))) return null;
  const hs = pts.map(([px, pz]) => heightAt(px, pz));
  if (Math.max(...hs) - Math.min(...hs) > spec.maxSlope) return null;

  const midX = endPts[1][0], midZ = endPts[1][1];
  if (nearExistingOrSelf(wx, wz, Math.max(minSelf, spec.selfR), minBake, minTree)) return null;
  if (nearExistingOrSelf(midX, midZ, Math.max(minSelf, spec.selfR), minBake, minTree)) return null;
  const localChunks = getNearbyChunks(midX, midZ, 50);

  for (const [cx, cz] of endPts) {
    for (const d of [0.25, 0.75, 1.35, 2.0]) {
      const fx = cx + c.nx * d, fz = cz + c.nz * d;
      if (coverAt(fx, fz) === 3 || lms.some(l => inHeroLandmarkExclusion(l, fx, fz, 2.5)) || zones.some(p => pip(fx, fz, p))) return null;
      if (hitsAnyBldg(fx, fz, localChunks, 0.0, null)) return null;
    }
  }
  for (const [px, pz] of pts) {
    if (coverAt(px, pz) === 3 || lms.some(l => inHeroLandmarkExclusion(l, px, pz, 2.5)) || zones.some(p => pip(px, pz, p))) return null;
    if (hitsAnyBldg(px, pz, localChunks, 1.0, c.b)) return null;
    if (!roadClearance(px, pz, localChunks, { carPad: 1.4, bridgePad: 4.5, avoidSidewalkZone: true })) return null;
  }

  return { entry: [la, lo, yaw], wx, wz, midX, midZ, la, lo, yaw, rise };
}

// Embankment slope-matched check for R1 (seoul-bicycle-runnel-illustrative-folded-lugs: x in [0, 1.80], y = 0.50*x, z in [-0.138, 0.138])
function checkSlopeSpot(rawX, rawZ, { minSelf = 3.2, minBldg = 1.05, minTree = 3.05, minBake = 3.55 } = {}) {
  const spec = SPECS.R1;
  const la = r6(toLat(rawZ)), lo = r6(toLon(rawX));
  if (inWaveExclusion(la, lo)) return null;
  const x = toX(lo), z = toZ(la);
  const gx = (heightAt(x + 0.9, z) - heightAt(x - 0.9, z)) / 1.8;
  const gz = (heightAt(x, z + 0.9) - heightAt(x, z - 0.9)) / 1.8;
  const slope = Math.hypot(gx, gz);
  if (slope < 0.46 || slope > 0.54) return null;
  const ux = gx / slope, uz = gz / slope;
  const yaw = r3(Math.atan2(-uz, ux));
  const cos = Math.cos(yaw), sin = Math.sin(yaw);

  const h0 = heightAt(x, z), h1 = heightAt(x + cos * spec.rS, z - sin * spec.rS), h2 = heightAt(x - cos * spec.rS, z + sin * spec.rS);
  const yPlaced = Math.min(h0, h1, h2) - 0.015;

  const pts = [];
  let minDiff = Infinity, maxDiff = -Infinity;
  for (const lx of [0, 0.45, 0.90, 1.35, 1.80]) {
    for (const lz of [-0.138, 0, 0.138]) {
      const px = x + lx * cos + lz * sin, pz = z - lx * sin + lz * cos;
      pts.push([px, pz, lx]);
      const diff = (yPlaced + spec.slopeRate * lx) - heightAt(px, pz);
      if (diff < minDiff) minDiff = diff;
      if (diff > maxDiff) maxDiff = diff;
    }
  }
  if (maxDiff - minDiff > 0.010) return null;
  // Model underside/lugs extend to dy = -0.0112m below 0.50*lx; channel floor/grip liner sits at +0.005..+0.010m.
  // Placing 0.50*lx at +0.006m at maxDiff keeps underside embedded (-0.005m..-0.015m, 0 float) and channel floor 100% visible (+0.001m..+0.016m).
  const yOff = r3(0.006 - maxDiff);
  // Re-verify after rounding
  for (const [px, pz, lx] of pts) {
    const d = (yPlaced + yOff + spec.slopeRate * lx) - heightAt(px, pz);
    if (d - 0.011 > 0.002 || d + 0.005 < 0.000) return null;
  }
  const midX = x + 0.90 * cos, midZ = z - 0.90 * sin;
  if (nearExistingOrSelf(x, z, Math.max(minSelf, spec.selfR), minBake, minTree)) return null;
  if (nearExistingOrSelf(midX, midZ, Math.max(minSelf, spec.selfR), minBake, minTree)) return null;
  const chunks = getNearbyChunks(midX, midZ, 55);
  for (const [px, pz] of pts) {
    if (coverAt(px, pz) === 3) return null;
    if (lms.some(l => inHeroLandmarkExclusion(l, px, pz, 2.5))) return null;
    if (zones.some(p => pip(px, pz, p))) return null;
    if (hitsAnyBldg(px, pz, chunks, minBldg)) return null;
    if (!roadClearance(px, pz, chunks, { carPad: 1.4, bridgePad: 4.5, avoidSidewalkZone: true })) return null;
  }
  return { entry: [la, lo, yaw, yOff], x, z, midX, midZ, la, lo, yaw, yOff, spanErr: maxDiff - minDiff };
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
    for (let rad = 4; rad <= radius && site[key].length < want; rad += stepR) {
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

// ── Hero 1: Trail Waymarker beside Upgraded Boot Scraper (y) & Frame-Fastener Trail Sign at Namsan / Inwangsan Trail ──
{
  let heroTrailPlaced = false;
  for (const sid of ['namsan-trail', 'inwangsan-trail']) {
    if (heroTrailPlaced) break;
    const site = sitesById.get(sid);
    const anchors = [
      ...(site.y || []).slice(0, 3).map(a => ({ tag: 'y', la: a[0], lo: a[1], yaw: a[2] })),
      ...(site.P6 || []).slice(0, 3).map(a => ({ tag: 'P6', la: a[0], lo: a[1], yaw: a[2] })),
      ...(site.T0 || []).slice(0, 2).map(a => ({ tag: 'T0', la: a[0], lo: a[1], yaw: a[2] })),
    ];
    for (const anc of anchors) {
      if (heroTrailPlaced) break;
      const ax = toX(anc.lo), az = toZ(anc.la);
      for (let rad = 2.5; rad <= 7.5 && !heroTrailPlaced; rad += 0.9) {
        for (let i = 0; i < 16 && !heroTrailPlaced; i++) {
          const ang = (i / 16) * Math.PI * 2 + 0.18;
          const la = r6(toLat(az + Math.sin(ang) * rad)), lo = r6(toLon(ax + Math.cos(ang) * rad));
          const x = toX(lo), z = toZ(la);
          const yaw = r2((anc.yaw || 0) + 0.5);
          if (checkGroundSpot('W4', x, z, yaw, { minSelf: 2.5, minBldg: 1.0 })) {
            site.W4.push([la, lo, yaw]);
            placed.push([x, z, 'W4', SPECS.W4.selfR]);
            heroTrailPlaced = true;
            console.log(`[hero-b14-trail] ${sid} beside upgraded ${anc.tag}=(${anc.la}, ${anc.lo}): W4=(${la}, ${lo}, yaw=${yaw})`);
          }
        }
      }
    }
  }
}

// ── Hero 2: Market Grain Scoop + Serving Tongs + Cutting Board + Pour-Spout Bucket beside Upgraded Foot-Ring Basin / Molded-Feet Trestle at Gwangjang Market ──
{
  let heroMarketPlaced = false;
  for (const sid of ['gwangjang-market', 'namdaemun-market', 'mangwon-market']) {
    if (heroMarketPlaced) break;
    const site = sitesById.get(sid);
    const anchors = [
      ...(site.B3 || []).slice(0, 3).map(a => ({ tag: 'B3', la: a[0], lo: a[1], yaw: a[2] })),
      ...(site.M9 || []).slice(0, 3).map(a => ({ tag: 'M9', la: a[0], lo: a[1], yaw: a[2] })),
    ];
    for (const anc of anchors) {
      if (heroMarketPlaced) break;
      const ax = toX(anc.lo), az = toZ(anc.la);
      const picks = { G4: null, T4: null, C4: null, B4: null };
      const cands = [];
      for (let rad = 2.6; rad <= 10.5; rad += 0.9) {
        for (let i = 0; i < 20; i++) {
          const ang = (i / 20) * Math.PI * 2 + 0.21;
          cands.push([Math.cos(ang) * rad, Math.sin(ang) * rad]);
        }
      }
      for (const [dx, dz] of cands) {
        const la = r6(toLat(az + dz)), lo = r6(toLon(ax + dx));
        const x = toX(lo), z = toZ(la);
        const yaw = r2((anc.yaw || 0) + 0.35);
        const chosen = Object.values(picks).filter(Boolean);
        if (chosen.some(p => Math.hypot(x - p.x, z - p.z) < 2.55)) continue;
        for (const key of ['G4', 'B4', 'C4', 'T4']) {
          if (picks[key]) continue;
          if (checkGroundSpot(key, x, z, yaw, { minSelf: 2.5, minBldg: 0.95 })) {
            picks[key] = { la, lo, yaw, x, z };
            break;
          }
        }
        if (picks.G4 && picks.T4 && picks.C4 && picks.B4) break;
      }
      if (picks.G4 && picks.T4 && picks.C4 && picks.B4) {
        for (const key of ['G4', 'T4', 'C4', 'B4']) {
          const p = picks[key];
          site[key].push([p.la, p.lo, p.yaw]);
          placed.push([p.x, p.z, key, SPECS[key].selfR]);
        }
        heroMarketPlaced = true;
        console.log(`[hero-b14-market] ${sid} beside upgraded ${anc.tag}=(${anc.la}, ${anc.lo}):`);
        for (const key of ['G4', 'T4', 'C4', 'B4']) console.log(`  ${key}=(${picks[key].la}, ${picks[key].lo}, yaw=${picks[key].yaw})`);
      }
    }
  }
}

// ── Hero 3: Front-Stretcher-Gussets Park Bench beside Upgraded Split-Clamp Rain Shelter (e) / Aperture-Hood Light (L) / Mottled-Tread Stepping Stone ──
{
  let heroParkPlaced = false;
  for (const sid of ['seoul-forest', 'yeouido-park', 'cheonggyecheon']) {
    if (heroParkPlaced) break;
    const site = sitesById.get(sid);
    // Prefer anchor 'e' closest to 'L' and 'S5'
    const anchors = [
      ...(site.e || []).map(a => ({ tag: 'e', la: a[0], lo: a[1], yaw: a[2] })),
      ...(site.L || []).map(a => ({ tag: 'L', la: a[0], lo: a[1], yaw: a[2] })),
      ...(site.S5 || []).map(a => ({ tag: 'S5', la: a[0], lo: a[1], yaw: a[2] })),
    ];
    anchors.sort((a, b) => {
      const score = x => {
        const ax = toX(x.lo), az = toZ(x.la);
        const dL = Math.min(999, ...(site.L || []).map(p => Math.hypot(ax - toX(p[1]), az - toZ(p[0]))));
        const dS = Math.min(999, ...(site.S5 || []).map(p => Math.hypot(ax - toX(p[1]), az - toZ(p[0]))));
        return dL + dS;
      };
      return score(a) - score(b);
    });
    for (const anc of anchors) {
      if (heroParkPlaced) break;
      const ax = toX(anc.lo), az = toZ(anc.la);
      for (let rad = 2.9; rad <= 8.5 && !heroParkPlaced; rad += 0.8) {
        for (let i = 0; i < 18 && !heroParkPlaced; i++) {
          const ang = (i / 18) * Math.PI * 2 + 0.31;
          const la = r6(toLat(az + Math.sin(ang) * rad)), lo = r6(toLon(ax + Math.cos(ang) * rad));
          const x = toX(lo), z = toZ(la);
          const yaw = r2(anc.yaw || 0.45);
          if (checkGroundSpot('P4', x, z, yaw, { minSelf: 2.8, minBldg: 1.05 })) {
            site.P4.push([la, lo, yaw]);
            placed.push([x, z, 'P4', SPECS.P4.selfR]);
            heroParkPlaced = true;
            console.log(`[hero-b14-park] ${sid} beside upgraded ${anc.tag}=(${anc.la}, ${anc.lo}): P4=(${la}, ${lo}, yaw=${yaw})`);
          }
        }
      }
    }
  }
}

// ── 1. Trail Waymarkers (W4, 15 mountain trail & park footpath instances) ──
const WAYMARKER_W4 = [
  { id: 'namsan-trail',    want: 3, radius: 260 },
  { id: 'inwangsan-trail', want: 3, radius: 260 },
  { id: 'bukhansan-trail', want: 2, radius: 280 },
  { id: 'gwanaksan-trail', want: 2, radius: 280 },
  { id: 'seoul-forest',    want: 2, radius: 250 },
  { id: 'dream-forest',    want: 1, radius: 260 },
  { id: 'olympic-park',    want: 1, radius: 260 },
  { id: 'boramae-park',    want: 1, radius: 260 },
];
for (const item of WAYMARKER_W4) {
  const site = sitesById.get(item.id);
  if (site && item.want > site.W4.length) findGroundSpots(site, 'W4', item.want, item.radius, { minSelf: 3.4, minBldg: 1.0 });
}
{
  let cur = sites.reduce((acc, s) => acc + s.W4.length, 0);
  for (const sid of ['namsan-trail', 'inwangsan-trail', 'bukhansan-trail', 'gwanaksan-trail', 'dobongsan-trail', 'seoul-forest', 'dream-forest', 'olympic-park', 'boramae-park', 'yeouido-park', 'yangjaecheon']) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const before = site.W4.length;
    findGroundSpots(site, 'W4', before + (15 - cur), 300, { minSelf: 3.0, minBldg: 1.0 });
    cur += site.W4.length - before;
  }
}

// ── 2. Market Grain Scoops (G4, 15 traditional market dry-goods instances) ──
const SCOOP_G4 = [
  { id: 'gwangjang-market', want: 3, radius: 250 },
  { id: 'namdaemun-market', want: 3, radius: 250 },
  { id: 'mangwon-market',   want: 3, radius: 250 },
  { id: 'tongin-market',    want: 2, radius: 250 },
  { id: 'euljiro-alley',    want: 2, radius: 260 },
  { id: 'ikseon-alley',     want: 2, radius: 250 },
];
for (const item of SCOOP_G4) {
  const site = sitesById.get(item.id);
  if (site && item.want > site.G4.length) findGroundSpots(site, 'G4', item.want, item.radius, { minSelf: 3.2, minBldg: 1.0 });
}
{
  let cur = sites.reduce((acc, s) => acc + s.G4.length, 0);
  for (const sid of ['gwangjang-market', 'namdaemun-market', 'mangwon-market', 'tongin-market', 'euljiro-alley', 'ikseon-alley', 'yeonnam-alley', 'seongsu-alley']) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const before = site.G4.length;
    findGroundSpots(site, 'G4', before + (15 - cur), 300, { minSelf: 3.0, minBldg: 1.0 });
    cur += site.G4.length - before;
  }
}

// ── 3. Market Serving Tongs (T4, 15 traditional market food-stall instances) ──
const TONGS_T4 = [
  { id: 'gwangjang-market', want: 3, radius: 250 },
  { id: 'namdaemun-market', want: 3, radius: 250 },
  { id: 'mangwon-market',   want: 3, radius: 250 },
  { id: 'tongin-market',    want: 2, radius: 250 },
  { id: 'euljiro-alley',    want: 2, radius: 260 },
  { id: 'ikseon-alley',     want: 2, radius: 250 },
];
for (const item of TONGS_T4) {
  const site = sitesById.get(item.id);
  if (site && item.want > site.T4.length) findGroundSpots(site, 'T4', item.want, item.radius, { minSelf: 3.2, minBldg: 1.0 });
}
{
  let cur = sites.reduce((acc, s) => acc + s.T4.length, 0);
  for (const sid of ['gwangjang-market', 'namdaemun-market', 'mangwon-market', 'tongin-market', 'euljiro-alley', 'ikseon-alley', 'yeonnam-alley', 'seongsu-alley']) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const before = site.T4.length;
    findGroundSpots(site, 'T4', before + (15 - cur), 300, { minSelf: 3.0, minBldg: 1.0 });
    cur += site.T4.length - before;
  }
}

// ── 4. Market Cutting Boards (C4, 15 traditional market food-prep instances) ──
const BOARD_C4 = [
  { id: 'gwangjang-market', want: 3, radius: 250 },
  { id: 'namdaemun-market', want: 3, radius: 250 },
  { id: 'mangwon-market',   want: 3, radius: 250 },
  { id: 'tongin-market',    want: 2, radius: 250 },
  { id: 'euljiro-alley',    want: 2, radius: 260 },
  { id: 'ikseon-alley',     want: 2, radius: 250 },
];
for (const item of BOARD_C4) {
  const site = sitesById.get(item.id);
  if (site && item.want > site.C4.length) findGroundSpots(site, 'C4', item.want, item.radius, { minSelf: 3.2, minBldg: 1.0 });
}
{
  let cur = sites.reduce((acc, s) => acc + s.C4.length, 0);
  for (const sid of ['gwangjang-market', 'namdaemun-market', 'mangwon-market', 'tongin-market', 'euljiro-alley', 'ikseon-alley', 'yeonnam-alley', 'seongsu-alley']) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const before = site.C4.length;
    findGroundSpots(site, 'C4', before + (15 - cur), 300, { minSelf: 3.0, minBldg: 1.0 });
    cur += site.C4.length - before;
  }
}

// ── 5. Market Cleaning Buckets with Pour Spout (B4, 15 traditional market & alley instances) ──
const BUCKET_B4 = [
  { id: 'gwangjang-market', want: 3, radius: 250 },
  { id: 'namdaemun-market', want: 3, radius: 250 },
  { id: 'mangwon-market',   want: 3, radius: 250 },
  { id: 'tongin-market',    want: 2, radius: 250 },
  { id: 'euljiro-alley',    want: 2, radius: 260 },
  { id: 'ikseon-alley',     want: 2, radius: 250 },
];
for (const item of BUCKET_B4) {
  const site = sitesById.get(item.id);
  if (site && item.want > site.B4.length) findGroundSpots(site, 'B4', item.want, item.radius, { minSelf: 3.2, minBldg: 1.0 });
}
{
  let cur = sites.reduce((acc, s) => acc + s.B4.length, 0);
  for (const sid of ['gwangjang-market', 'namdaemun-market', 'mangwon-market', 'tongin-market', 'euljiro-alley', 'ikseon-alley', 'yeonnam-alley', 'seongsu-alley']) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const before = site.B4.length;
    findGroundSpots(site, 'B4', before + (15 - cur), 300, { minSelf: 3.0, minBldg: 1.0 });
    cur += site.B4.length - before;
  }
}

// ── 6. Park Benches with Front Stretcher Gussets (P4, 15 park & stream promenade instances) ──
const BENCH_P4 = [
  { id: 'seoul-forest',     want: 2, radius: 240 },
  { id: 'yeouido-park',     want: 2, radius: 240 },
  { id: 'olympic-park',     want: 2, radius: 260 },
  { id: 'boramae-park',     want: 2, radius: 260 },
  { id: 'children-grand',   want: 2, radius: 260 },
  { id: 'dream-forest',     want: 2, radius: 260 },
  { id: 'cheonggyecheon',   want: 1, radius: 250 },
  { id: 'yangjaecheon',     want: 1, radius: 260 },
  { id: 'yeouido-hanriver', want: 1, radius: 260 },
];
for (const item of BENCH_P4) {
  const site = sitesById.get(item.id);
  if (site && item.want > site.P4.length) findGroundSpots(site, 'P4', item.want, item.radius, { minSelf: 3.5, minBldg: 1.05 });
}
{
  let cur = sites.reduce((acc, s) => acc + s.P4.length, 0);
  for (const sid of ['seoul-forest', 'yeouido-park', 'olympic-park', 'boramae-park', 'children-grand', 'dream-forest', 'cheonggyecheon', 'yangjaecheon', 'yeouido-hanriver', 'banpo-hanriver']) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const before = site.P4.length;
    findGroundSpots(site, 'P4', before + (15 - cur), 300, { minSelf: 3.2, minBldg: 1.05 });
    cur += site.P4.length - before;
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
const b11Total = BATCH11_KEYS.reduce((a, k) => a + totals[k], 0);
const b12Total = BATCH12_KEYS.reduce((a, k) => a + totals[k], 0);
const b13Total = BATCH13_KEYS.reduce((a, k) => a + totals[k], 0);
const b14Total = BATCH14_KEYS.reduce((a, k) => a + totals[k], 0);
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
console.log(`  Wave 29 Batch 11 (4 GLBs): ${b11Total}`, Object.fromEntries(BATCH11_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 30 Batch 12 (4 GLBs): ${b12Total}`, Object.fromEntries(BATCH12_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 31 Batch 13 (5 GLBs): ${b13Total}`, Object.fromEntries(BATCH13_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 32 Batch 14 (6 GLBs): ${b14Total}`, Object.fromEntries(BATCH14_KEYS.map(k => [k, totals[k]])));
console.log(`  Grand Total (106 GLBs): ${w16Total + b2Total + b3Total + b4Total + b5Total + b6Total + b7Total + b8Total + b9Total + b10Total + b11Total + b12Total + b13Total + b14Total}`);
