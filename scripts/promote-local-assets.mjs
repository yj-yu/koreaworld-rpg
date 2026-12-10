// Wave 29 Batch 11: Deterministic placement & exhaustive conflict-audit script
// Promotes 4 verified brand-new unpromoted Korean market, hillside & embankment Blender GLBs (slots 130..133)
// into public/data/seoul-community-props.json while preserving ALL 1,311 existing
// (85 Wave 16 + 151 Batch 2 + 188 Batch 3 + 180 Batch 4 + 182 Batch 5 + 120 Batch 6 + 120 Batch 7 + 120 Batch 8 + 75 Batch 9 + 90 Batch 10) instances 100% verbatim.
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
const PRESERVED_KEYS = [
  ...WAVE16_KEYS, ...BATCH2_KEYS, ...BATCH3_KEYS, ...BATCH4_KEYS, ...BATCH5_KEYS,
  ...BATCH6_KEYS, ...BATCH7_KEYS, ...BATCH8_KEYS, ...BATCH9_KEYS, ...BATCH10_KEYS,
];
const BATCH11_KEYS = ['P1', 'N1', 'H1', 'R1'];
const ALL_KEYS = [...PRESERVED_KEYS, ...BATCH11_KEYS];

const SPECS = {
  P1: { slot: 130, file: 'seoul-market-pallet-illustrative',               hx: 0.55, hz: 0.55, rS: 0.55, maxSlope: 0.025, mode: 'ground',      minY: 0,      yOff: 0,     selfR: 2.8 },
  N1: { slot: 131, file: 'seoul-stair-nosing-illustrative',                hx: 0.45, hz: 0.04, rS: 0.45, maxSlope: 0.025, mode: 'wall-ground', backZ: 0.058, frontZ: 0.004, minY: -0.026, yOff: 0.018, selfR: 2.5 },
  H1: { slot: 132, file: 'seoul-stair-handrail-illustrative',              xMin: -0.40, xMax: 2.00, hx: 1.20, hz: 0.06, rS: 0.15, maxSlope: 1.15, mode: 'wall', backZ: 0, frontZ: 0.11, minY: 0.83, yOff: 0, selfR: 3.0 },
  R1: { slot: 133, file: 'seoul-bicycle-runnel-illustrative-folded-lugs',  xMin: 0, xMax: 1.80, hx: 0.90, hz: 0.14, rS: 0.05, maxSlope: 1.05, mode: 'slope', slopeRate: 0.50, minY: 0, selfR: 3.2 },
};

const man = readJson('public/chunks/manifest.json');
const { lat: LAT, lon: LON, kx, kz } = man.origin;
const toX = lo => (lo - LON) * kx;
const toZ = la => (LAT - la) * kz;
const toLon = x => LON + x / kx;
const toLat = z => LAT - z / kz;

// Wave 25 + Wave 26 + Wave 27 + Wave 28 + Wave 29 hero exclusion zones (+5m placement safety margin)
// W25: A57 Lotte Hotel Jamsil r=130m, A58 Sarang Church Seocho r=90m, A59 Shinsegae Main Store Myeongdong r=90m
// W26: A60 Kyobo Gwanghwamun r=85m, A61 Bank of Korea Museum r=85m, A62 Jongno Tower r=85m
// W27: A63 Seodaemun Prison r=110m, A64 Samsung Seocho r=110m, A65 KBS Yeouido r=110m
// W28: A68 Noryangjin Fish Market r=120m, A69 Yeouido 63/LG Twin Towers r=120m, A70 Seoul Museum of Art / Deoksugung Stonewall r=85m
// W29: Seoul Arts Center r=120m, COEX Starfield r=125m, Doota/Dongdaemun r=95m, National Palace Museum r=100m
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

// Preserve ALL 1,311 existing placements (Wave 16 + Batch 2..10) 100% verbatim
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
  for (const k of BATCH11_KEYS) copy[k] = [];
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

// ── Hero 1: Market Pallet (P1) + Stair Nosing (N1) right beside Upgraded Approach-Tread Cable Ramp (C0) / Carry-Grip Stool (s) ──
{
  let heroMarketPlaced = false;
  for (const sid of ['gwangjang-market', 'namdaemun-market', 'seongsu-alley', 'euljiro-alley']) {
    if (heroMarketPlaced) break;
    const site = sitesById.get(sid);
    // Anchor near Batch 10 hero C0[0] (now upgraded to approach-tread!) or s (upgraded to carry-grip!)
    const anchors = [
      ...(site.C0 || []).slice(0, 2).map(a => ({ tag: 'C0', la: a[0], lo: a[1], yaw: a[2] })),
      ...(site.s || []).slice(0, 3).map(a => ({ tag: 's', la: a[0], lo: a[1], yaw: a[2] })),
    ];
    const edges = collectWallEdges(site, 240, { minH: 3.5, maxH: 20.0, minLen: 4.0 });
    for (const anc of anchors) {
      if (heroMarketPlaced) break;
      const ax = toX(anc.lo), az = toZ(anc.la);
      // Find a clean ground spot for P1 within 2.8..5.5m of anchor
      let p1Pick = null;
      for (const [dx, dz] of [
        [2.8, 0.5], [-2.8, 0.5], [2.4, 2.0], [-2.4, 2.0], [3.2, -1.0], [-3.2, -1.0],
        [0.0, 3.0], [1.8, 2.6], [-1.8, 2.6], [3.5, 1.5], [-3.5, 1.5], [4.0, 0.0], [-4.0, 0.0],
      ]) {
        const la = r6(toLat(az + dz)), lo = r6(toLon(ax + dx));
        const x = toX(lo), z = toZ(la);
        const yaw = r2(anc.yaw || 0.25);
        if (checkGroundSpot('P1', x, z, yaw, { minSelf: 2.8, minBldg: 1.0 })) {
          p1Pick = { la, lo, yaw, x, z };
          break;
        }
      }
      if (!p1Pick) continue;
      // Also find a wall-ground spot for N1 within 14m of P1
      const rankedEdges = edges.map(c => {
        const mx = c.ax + c.ex * 0.5, mz = c.az + c.ez * 0.5;
        return { c, d: Math.hypot(mx - p1Pick.x, mz - p1Pick.z) };
      }).filter(e => e.d < 16).sort((a, b) => (a.c.nz > 0.35 ? 0 : 1) - (b.c.nz > 0.35 ? 0 : 1) || a.d - b.d);
      let n1Pick = null;
      for (const { c } of rankedEdges) {
        if (n1Pick) break;
        const ts = c.L >= 9.0 ? [0.22, 0.35, 0.65, 0.78] : [0.3, 0.5, 0.7];
        for (const t of ts) {
          if (c.L >= 5.8 && Math.abs((t - 0.5) * c.L) < 2.2) continue;
          const hit = checkWallSpot('N1', c, t, { minSelf: 2.5 });
          if (!hit) continue;
          const dp = Math.hypot(hit.wx - p1Pick.x, hit.wz - p1Pick.z);
          if (dp >= 2.6 && dp <= 12.0) { n1Pick = hit; break; }
        }
      }
      if (p1Pick && n1Pick) {
        site.P1.push([p1Pick.la, p1Pick.lo, p1Pick.yaw]);
        placed.push([p1Pick.x, p1Pick.z, 'P1', SPECS.P1.selfR]);
        site.N1.push(n1Pick.entry);
        placed.push([n1Pick.wx, n1Pick.wz, 'N1', SPECS.N1.selfR]);
        heroMarketPlaced = true;
        console.log(`[hero-b11-market] ${sid} beside upgraded ${anc.tag}=(${anc.la}, ${anc.lo}):`);
        console.log(`  P1=(${p1Pick.la}, ${p1Pick.lo}, yaw=${p1Pick.yaw})`);
        console.log(`  N1=(${n1Pick.la}, ${n1Pick.lo}, yaw=${n1Pick.yaw}, yOff=${SPECS.N1.yOff})`);
      }
    }
  }
}

// ── Hero 2: Hillside Wall-Mounted Stair Handrail (H1) on sunlit uphill Bukchon/Seongbuk/Hannam facade ──
{
  let heroHillsidePlaced = false;
  for (const sid of ['bukchon-slope', 'seongbuk-slope', 'hannam-alley', 'hyehwa-slope', 'itaewon-slope']) {
    if (heroHillsidePlaced) break;
    const site = sitesById.get(sid);
    const edges = collectWallEdges(site, 240, { minH: 4.0, maxH: 18.0, minLen: 5.0 });
    // Prefer sunlit south/east-facing walls
    edges.sort((a, b) => (a.nz > 0.35 ? 0 : 1) - (b.nz > 0.35 ? 0 : 1) || a.distC - b.distC);
    for (const c of edges) {
      if (heroHillsidePlaced) break;
      if (c.nz < 0.20) continue;
      for (const t of [0.35, 0.5, 0.65, 0.25, 0.75]) {
        const hit = checkHandrailWallSpot(c, t, { minSelf: 3.0 });
        if (!hit) continue;
        if ([2.5, 4.5, 6.5].some(d => hasTree(hit.midX + c.nx * d, hit.midZ + c.nz * d, 3.0))) continue;
        site.H1.push(hit.entry);
        placed.push([hit.wx, hit.wz, 'H1', SPECS.H1.selfR]);
        heroHillsidePlaced = true;
        console.log(`[hero-b11-hillside] ${sid} wall L=${c.L.toFixed(1)}m nz=${c.nz.toFixed(2)} rise=${hit.rise.toFixed(2)}m:`);
        console.log(`  H1=(${hit.la}, ${hit.lo}, yaw=${hit.yaw})`);
        break;
      }
    }
  }
}

// ── Hero 3: Slope-Matched Bicycle Runnel (R1) on clean 26-deg park/embankment near upgraded park props ──
{
  let heroRunnelPlaced = false;
  for (const sid of ['seoul-forest', 'olympic-park', 'boramae-park', 'yeouido-hanriver', 'yangjaecheon']) {
    if (heroRunnelPlaced) break;
    const site = sitesById.get(sid);
    const sx = toX(site.c[1]), sz = toZ(site.c[0]);
    const parkAnchors = [
      ...(site.u || []), ...(site.z || []), ...(site.P6 || []), ...(site.r || []),
    ].map(([la, lo]) => [toX(lo), toZ(la)]);
    const cands = [];
    for (let dx = -250; dx <= 250; dx += 6) {
      for (let dz = -250; dz <= 250; dz += 6) {
        const hit = checkSlopeSpot(sx + dx, sz + dz, { minSelf: 3.2 });
        if (!hit) continue;
        const distA = parkAnchors.length ? Math.min(...parkAnchors.map(([ax, az]) => Math.hypot(hit.x - ax, hit.z - az))) : Math.hypot(dx, dz);
        cands.push({ hit, score: distA + hit.spanErr * 200 });
      }
    }
    cands.sort((a, b) => a.score - b.score);
    if (cands.length > 0) {
      const best = cands[0].hit;
      site.R1.push(best.entry);
      placed.push([best.x, best.z, 'R1', SPECS.R1.selfR]);
      heroRunnelPlaced = true;
      console.log(`[hero-b11-runnel] ${sid} spanErr=${best.spanErr.toFixed(3)}m:`);
      console.log(`  R1=(${best.la}, ${best.lo}, yaw=${best.yaw}, yOff=${best.yOff})`);
    }
  }
}

// ── 1. Market Pallets (P1, 15 ground-flush instances in markets & alleys) ──
const MARKET_P1 = [
  { id: 'gwangjang-market', want: 3, radius: 250 },
  { id: 'namdaemun-market', want: 3, radius: 250 },
  { id: 'mangwon-market',   want: 2, radius: 250 },
  { id: 'tongin-market',    want: 2, radius: 250 },
  { id: 'euljiro-alley',    want: 2, radius: 260 },
  { id: 'seongsu-alley',    want: 2, radius: 260 },
  { id: 'ikseon-alley',     want: 1, radius: 250 },
];
for (const mt of MARKET_P1) {
  const site = sitesById.get(mt.id);
  if (mt.want > site.P1.length) findGroundSpots(site, 'P1', mt.want, mt.radius, { minSelf: 3.4, minBldg: 1.0 });
}
{
  let cur = sites.reduce((acc, s) => acc + s.P1.length, 0);
  for (const sid of ['gwangjang-market', 'namdaemun-market', 'mangwon-market', 'tongin-market', 'euljiro-alley', 'seongsu-alley', 'ikseon-alley', 'yeonnam-alley']) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const before = site.P1.length;
    findGroundSpots(site, 'P1', before + (15 - cur), 300, { minSelf: 3.2, minBldg: 1.0 });
    cur += site.P1.length - before;
  }
}

// ── 2. Stair Nosings (N1, 15 wall-ground doorway/step threshold instances) ──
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

fillWallGround('N1', [
  { id: 'gwangjang-market', want: 2, radius: 250 },
  { id: 'bukchon-slope',    want: 2, radius: 250 },
  { id: 'seongbuk-slope',   want: 2, radius: 250 },
  { id: 'ikseon-alley',     want: 2, radius: 250 },
  { id: 'euljiro-alley',    want: 2, radius: 260 },
  { id: 'seongsu-alley',    want: 2, radius: 260 },
  { id: 'hannam-alley',     want: 2, radius: 260 },
  { id: 'namdaemun-market', want: 1, radius: 250 },
], ['gwangjang-market', 'bukchon-slope', 'seongbuk-slope', 'ikseon-alley', 'euljiro-alley', 'seongsu-alley', 'hannam-alley', 'namdaemun-market', 'yeonnam-alley']);

// ── 3. Wall-Mounted Uphill Stair Handrails (H1, 15 hillside wall instances) ──
const HILLSIDE_H1 = [
  { id: 'bukchon-slope',   want: 3, radius: 260 },
  { id: 'seongbuk-slope',  want: 3, radius: 260 },
  { id: 'hannam-alley',    want: 3, radius: 260 },
  { id: 'hyehwa-slope',    want: 2, radius: 260 },
  { id: 'itaewon-slope',   want: 2, radius: 260 },
  { id: 'inwangsan-trail', want: 1, radius: 260 },
  { id: 'namsan-trail',    want: 1, radius: 260 },
];
for (const hs of HILLSIDE_H1) {
  const site = sitesById.get(hs.id);
  if (!site || site.H1.length >= hs.want) continue;
  const edges = collectWallEdges(site, hs.radius, { minH: 4.0, maxH: 22.0, minLen: 4.2 });
  for (const c of edges) {
    if (site.H1.length >= hs.want) break;
    for (const t of [0.35, 0.5, 0.65, 0.25, 0.75]) {
      const hit = checkHandrailWallSpot(c, t, { minSelf: 3.5 });
      if (hit) {
        site.H1.push(hit.entry);
        placed.push([hit.wx, hit.wz, 'H1', SPECS.H1.selfR]);
        break;
      }
    }
  }
}
{
  let cur = sites.reduce((acc, s) => acc + s.H1.length, 0);
  for (const sid of ['bukchon-slope', 'seongbuk-slope', 'hannam-alley', 'hyehwa-slope', 'itaewon-slope', 'sillim-slope', 'inwangsan-trail', 'namsan-trail']) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const edges = collectWallEdges(site, 280, { minH: 4.0, maxH: 22.0, minLen: 4.2 });
    for (const c of edges) {
      if (cur >= 15) break;
      for (const t of [0.3, 0.5, 0.7]) {
        const hit = checkHandrailWallSpot(c, t, { minSelf: 3.2 });
        if (hit) {
          site.H1.push(hit.entry);
          placed.push([hit.wx, hit.wz, 'H1', SPECS.H1.selfR]);
          cur++;
          break;
        }
      }
    }
  }
}

// ── 4. Slope-Matched Bicycle Runnels (R1, 15 embankment instances) ──
const SLOPE_R1 = [
  { id: 'seoul-forest',      want: 2, radius: 260 },
  { id: 'olympic-park',      want: 2, radius: 260 },
  { id: 'boramae-park',      want: 2, radius: 260 },
  { id: 'yeouido-hanriver',  want: 2, radius: 260 },
  { id: 'ttukseom-hanriver', want: 2, radius: 260 },
  { id: 'jamwon-hanriver',   want: 1, radius: 260 },
  { id: 'yangjaecheon',      want: 2, radius: 260 },
  { id: 'dream-forest',      want: 1, radius: 260 },
  { id: 'hyehwa-slope',      want: 1, radius: 260 },
];
for (const sr of SLOPE_R1) {
  const site = sitesById.get(sr.id);
  if (!site || site.R1.length >= sr.want) continue;
  const sx = toX(site.c[1]), sz = toZ(site.c[0]);
  for (let rad = 8; rad <= sr.radius && site.R1.length < sr.want; rad += 6) {
    const steps = Math.max(16, Math.round(rad * 0.9));
    for (let i = 0; i < steps && site.R1.length < sr.want; i++) {
      const ang = (i / steps) * Math.PI * 2 + 0.37;
      const hit = checkSlopeSpot(sx + Math.cos(ang) * rad, sz + Math.sin(ang) * rad, { minSelf: 4.5 });
      if (hit) {
        site.R1.push(hit.entry);
        placed.push([hit.x, hit.z, 'R1', SPECS.R1.selfR]);
      }
    }
  }
}
{
  let cur = sites.reduce((acc, s) => acc + s.R1.length, 0);
  for (const sid of ['olympic-park', 'seoul-forest', 'boramae-park', 'dream-forest', 'yeouido-hanriver', 'ttukseom-hanriver', 'jamwon-hanriver', 'yangjaecheon', 'hyehwa-slope', 'namsan-trail']) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const sx = toX(site.c[1]), sz = toZ(site.c[0]);
    for (let rad = 8; rad <= 290 && cur < 15; rad += 6) {
      const steps = Math.max(16, Math.round(rad * 0.9));
      for (let i = 0; i < steps && cur < 15; i++) {
        const ang = (i / steps) * Math.PI * 2 + 0.71;
        const hit = checkSlopeSpot(sx + Math.cos(ang) * rad, sz + Math.sin(ang) * rad, { minSelf: 4.0 });
        if (hit) {
          site.R1.push(hit.entry);
          placed.push([hit.x, hit.z, 'R1', SPECS.R1.selfR]);
          cur++;
        }
      }
    }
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
console.log(`  Grand Total (91 GLBs): ${w16Total + b2Total + b3Total + b4Total + b5Total + b6Total + b7Total + b8Total + b9Total + b10Total + b11Total}`);
