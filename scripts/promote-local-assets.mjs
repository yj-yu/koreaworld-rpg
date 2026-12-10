// Wave 26 Batch 8: Deterministic placement & exhaustive conflict-audit script
// Promotes 8 verified Push 71-73 Korean street, alley, park, parking & drainage Blender GLBs (slots 111..118)
// into public/data/seoul-community-props.json while preserving ALL 1,026 existing
// (85 Wave 16 + 151 Batch 2 + 188 Batch 3 + 180 Batch 4 + 182 Batch 5 + 120 Batch 6 + 120 Batch 7) instances 100% verbatim.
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
const PRESERVED_KEYS = [...WAVE16_KEYS, ...BATCH2_KEYS, ...BATCH3_KEYS, ...BATCH4_KEYS, ...BATCH5_KEYS, ...BATCH6_KEYS, ...BATCH7_KEYS];
const BATCH8_KEYS = ['W8', 'T8', 'C8', 'G8', 'S8', 'M8', 'L8', 'R8'];
const ALL_KEYS = [...PRESERVED_KEYS, ...BATCH8_KEYS];

const SPECS = {
  W8: { slot: 111, file: 'seoul-tree-watering-bag-illustrative',             hx: 0.33, hz: 0.32, rS: 0.32, maxSlope: 0.05,  mode: 'ground',      minY: 0,     yOff: 0,     selfR: 2.5 },
  T8: { slot: 112, file: 'seoul-alley-threshold-illustrative',               hx: 0.44, hz: 0.07, rS: 0.44, maxSlope: 0.025, mode: 'wall-ground', backZ: 0.065, frontZ: 0.065, minY: 0, yOff: 0.012, selfR: 2.4 },
  C8: { slot: 113, file: 'seoul-concrete-wheel-stop-illustrative',           hx: 0.38, hz: 0.09, rS: 0.37, maxSlope: 0.025, mode: 'ground',      minY: 0,     yOff: 0,     selfR: 2.4 },
  G8: { slot: 114, file: 'seoul-downspout-guard-illustrative',               hx: 0.15, hz: 0.08, rS: 0.15, maxSlope: 0.06,  mode: 'wall-ground', backZ: 0,     frontZ: 0.15,  minY: 0, yOff: 0,     selfR: 2.4 },
  S8: { slot: 115, file: 'seoul-round-downspout-shoe-illustrative',          hx: 0.04, hz: 0.06, rS: 0.06, maxSlope: 0.12,  mode: 'wall',        backZ: 0,     frontZ: 0.13,  minY: 0.01, yOff: 0.015, selfR: 2.4 },
  M8: { slot: 116, file: 'seoul-entry-drainage-mat-illustrative-raised-sole', hx: 0.37, hz: 0.23, rS: 0.36, maxSlope: 0.025, mode: 'wall-ground', backZ: 0.225, frontZ: 0.225, minY: 0, yOff: 0.012, selfR: 2.4 },
  L8: { slot: 117, file: 'seoul-rooftop-clothesline-illustrative-sagged',    hx: 1.24, hz: 0.28, rS: 1.20, maxSlope: 0.04,  mode: 'ground',      minY: 0,     yOff: 0,     selfR: 3.2 },
  R8: { slot: 118, file: 'seoul-roof-drain-illustrative-clamp-bolts',        hx: 0.15, hz: 0.15, rS: 0.15, maxSlope: 0.025, mode: 'ground',      minY: 0,     yOff: 0.012, selfR: 2.4 },
};

const man = readJson('public/chunks/manifest.json');
const { lat: LAT, lon: LON, kx, kz } = man.origin;
const toX = lo => (lo - LON) * kx;
const toZ = la => (LAT - la) * kz;
const toLon = x => LON + x / kx;
const toLat = z => LAT - z / kz;

// Wave 25 + Wave 26 Track 1 hero exclusion zones (+5m placement safety margin)
// W25: A57 Lotte Hotel Jamsil r=130m, A58 Sarang Church Seocho r=90m, A59 Shinsegae Main Store Myeongdong r=90m
// W26: A60 Kyobo Gwanghwamun r=85m, A61 Bank of Korea Museum r=85m, A62 Jongno Tower r=85m
const HERO_EXCLUSIONS = [
  { id: 'A57', x: toX(127.0992),  z: toZ(37.5117),  r: 135 },
  { id: 'A58', x: toX(127.0079),  z: toZ(37.4910),  r: 95 },
  { id: 'A59', x: toX(126.9810),  z: toZ(37.56095), r: 95 },
  { id: 'A60', x: toX(126.97790), z: toZ(37.57095), r: 90 },
  { id: 'A61', x: toX(126.98105), z: toZ(37.56212), r: 90 },
  { id: 'A62', x: toX(126.98350), z: toZ(37.57042), r: 90 },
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

// Preserve ALL 1,026 existing placements (Wave 16 + Batch 2..7) 100% verbatim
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
  for (const k of BATCH8_KEYS) copy[k] = [];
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

// ── Hero 1: Sunlit Seongsu Alley Wall (clear of t=0.5 procedural entries & foreground trees) with G8, S8, T8, M8 & R8 ──
{
  const site = sitesById.get('seongsu-alley');
  const edges = collectWallEdges(site, 280, { minH: 4.5, maxH: 18.0, minLen: 16.0 });
  // Prefer sunlit south-facing walls (nz > 0.35) whose camera corridor 6m out is clear of trees & car roads
  edges.sort((a, b) => (a.nz > 0.35 ? 0 : 1) - (b.nz > 0.35 ? 0 : 1) || a.distC - b.distC);
  let heroPlaced = false;
  for (const c of edges) {
    if (heroPlaced) break;
    // Try placing 4 props on the left half (dist < mid - 3.0) or right half (dist > mid + 3.0) so ZERO touch t=0.5 villa entries
    const halves = [
      [1.2, 3.6, 6.0, 8.4],
      [c.L - 8.4, c.L - 6.0, c.L - 3.6, c.L - 1.2],
    ];
    for (const ds of halves) {
      if (heroPlaced) break;
      const mid = c.L * 0.5;
      if (ds.some(d => d < 0.9 || d > c.L - 0.9 || Math.abs(d - mid) < 2.8)) continue;
      const centerD = (ds[0] + ds[3]) * 0.5;
      const cx0 = c.ax + c.ex * (centerD / c.L), cz0 = c.az + c.ez * (centerD / c.L);
      // Ensure 6m camera view cone in front of this bay has no procedural tree trunk blocking it
      let blockedView = false;
      for (const distOut of [2.5, 4.5, 6.5]) {
        const vx = cx0 + c.nx * distOut, vz = cz0 + c.nz * distOut;
        if (hasTree(vx, vz, 3.2)) { blockedView = true; break; }
      }
      if (blockedView) continue;
      const keys = ['G8', 'S8', 'T8', 'M8'];
      const hits = [];
      let ok = true;
      for (let i = 0; i < 4; i++) {
        const h = checkWallSpot(keys[i], c, ds[i] / c.L, { minSelf: 2.3 });
        if (!h) { ok = false; break; }
        for (const prev of hits) if (Math.hypot(h.wx - prev.wx, h.wz - prev.wz) < 2.3) { ok = false; break; }
        if (!ok) break;
        hits.push({ key: keys[i], ...h });
      }
      if (!ok) continue;
      for (const h of hits) {
        site[h.key].push(h.entry);
        placed.push([h.wx, h.wz, h.key, SPECS[h.key].selfR]);
      }
      // Also place a cast-iron drain (R8) in front of the alley bay if clear
      for (const dOut of [2.5, 3.0, 3.5]) {
        const rx = cx0 + c.nx * dOut, rz = cz0 + c.nz * dOut;
        const la = r6(toLat(rz)), lo = r6(toLon(rx));
        const x = toX(lo), z = toZ(la);
        const yaw = r2(Math.atan2(c.nx, c.nz));
        if (checkGroundSpot('R8', x, z, yaw, { minSelf: 2.4, minBldg: 0.95, avoidSidewalkZone: true })) {
          site.R8.push([la, lo, yaw, SPECS.R8.yOff]);
          placed.push([x, z, 'R8', SPECS.R8.selfR]);
          console.log(`[hero-b8-alley] seongsu-alley R8=(${la}, ${lo}) dOut=${dOut}m`);
          break;
        }
      }
      heroPlaced = true;
      console.log(`[hero-b8-alley] seongsu-alley wall L=${c.L.toFixed(1)}m yaw=${hits[0].yaw} nz=${c.nz.toFixed(2)} nx=${c.nx.toFixed(2)}:`);
      for (const h of hits) console.log(`  ${h.key}=(${h.la}, ${h.lo})`);
    }
  }
}

// ── Hero 2: Seoul Forest Tree Watering Bags (W8) beside Pavilion (P7), Upgraded Picnic Table (j) & Bag Dispenser (D) ──
{
  const site = sitesById.get('seoul-forest');
  const p7 = site.P7[0], j0 = site.j[0], d0 = site.D[0];
  const ax = (toX(p7[1]) + toX(j0[1])) * 0.5;
  const az = (toZ(p7[0]) + toZ(j0[0])) * 0.5;
  let found = 0;
  for (let rad = 2.5; rad <= 12.0 && found < 2; rad += 0.4) {
    for (let i = 0; i < 36 && found < 2; i++) {
      const ang = (i / 36) * Math.PI * 2 + 0.6;
      const rx = ax + Math.cos(ang) * rad, rz = az + Math.sin(ang) * rad;
      const la = r6(toLat(rz)), lo = r6(toLon(rx));
      const x = toX(lo), z = toZ(la);
      const yaw = r2(0.4 + found * 1.1);
      if (checkGroundSpot('W8', x, z, yaw, { minSelf: 2.6, minBldg: 1.2, avoidSidewalkZone: true })) {
        site.W8.push([la, lo, yaw]);
        placed.push([x, z, 'W8', SPECS.W8.selfR]);
        found++;
        console.log(`[hero-b8-park] seoul-forest W8[${found - 1}]=(${la}, ${lo}) between P7=(${p7[0]},${p7[1]}) j=(${j0[0]},${j0[1]}) D=(${d0[0]},${d0[1]})`);
      }
    }
  }
}

// ── Hero 3: Sunlit Parking Bay Concrete Wheel Stops (C8) beside Upgraded Retained-Pivots Parking Hoop (P) ──
for (const sid of ['gangnam-plaza', 'yeouido-plaza', 'seongsu-alley']) {
  const site = sitesById.get(sid);
  const p0 = site.P[0];
  if (!p0) continue;
  const px = toX(p0[1]), pz = toZ(p0[0]);
  const baseYaw = p0[2];
  let found = 0;
  for (let rad = 2.5; rad <= 6.0 && found < 2; rad += 0.35) {
    for (let i = 0; i < 24 && found < 2; i++) {
      const ang = (i / 24) * Math.PI * 2 + baseYaw;
      const rx = px + Math.cos(ang) * rad, rz = pz + Math.sin(ang) * rad;
      const la = r6(toLat(rz)), lo = r6(toLon(rx));
      const x = toX(lo), z = toZ(la);
      const yaw = r2(baseYaw);
      if (checkGroundSpot('C8', x, z, yaw, { minSelf: 2.45, minBldg: 0.95, avoidSidewalkZone: true })) {
        site.C8.push([la, lo, yaw]);
        placed.push([x, z, 'C8', SPECS.C8.selfR]);
        found++;
        console.log(`[hero-b8-parking] ${sid} C8[${found - 1}]=(${la}, ${lo}) beside upgraded P=(${p0[0]},${p0[1]}) yaw=${yaw}`);
      }
    }
  }
}

// ── 1. Distributed Park Tree Watering Bags (W8) ──
const PARK_W8 = [
  { id: 'seoul-forest',     W8: 3, radius: 260 },
  { id: 'yeouido-park',     W8: 3, radius: 260 },
  { id: 'olympic-park',     W8: 2, radius: 270 },
  { id: 'boramae-park',     W8: 2, radius: 260 },
  { id: 'children-grand',   W8: 2, radius: 260 },
  { id: 'dream-forest',     W8: 2, radius: 260 },
  { id: 'yeouido-hanriver', W8: 1, radius: 260 },
];
for (const pt of PARK_W8) {
  const site = sitesById.get(pt.id);
  if (pt.W8 > site.W8.length) findGroundSpots(site, 'W8', pt.W8, pt.radius, { minSelf: 4.0, minBldg: 1.4 });
}

// ── 2. Distributed Alley Wall-Base Props: Threshold (T8), Downspout Guard (G8), Downspout Shoe (S8), Entry Drainage Mat (M8) ──
const WALL_B8 = [
  { id: 'seongsu-alley',    T8: 3, G8: 3, S8: 3, M8: 3, radius: 260 },
  { id: 'euljiro-alley',    T8: 3, G8: 3, S8: 3, M8: 3, radius: 260 },
  { id: 'ikseon-alley',     T8: 2, G8: 2, S8: 2, M8: 2, radius: 250 },
  { id: 'yeonnam-alley',    T8: 2, G8: 2, S8: 2, M8: 2, radius: 260 },
  { id: 'hannam-alley',     T8: 2, G8: 2, S8: 2, M8: 2, radius: 260 },
  { id: 'gwangjang-market', T8: 2, G8: 2, S8: 2, M8: 2, radius: 250 },
  { id: 'namdaemun-market', T8: 1, G8: 1, S8: 1, M8: 1, radius: 250 },
];
const WALL_T8 = { T8: 0.16, G8: 0.24, S8: 0.76, M8: 0.84 };

for (const wt of WALL_B8) {
  const site = sitesById.get(wt.id);
  const edges = collectWallEdges(site, wt.radius, { minH: 4.0, maxH: 22.0, minLen: 3.4 });
  for (const key of ['T8', 'G8', 'S8', 'M8']) {
    const spec = SPECS[key];
    for (const c of edges) {
      if (site[key].length >= wt[key]) break;
      const t = (c.L >= 3.4 && c.L < 5.35) ? 0.5 : (c.L >= 11.0 ? WALL_T8[key] : -1);
      if (t < 0 || (c.L >= 5.35 && Math.abs((t - 0.5) * c.L) < 3.0 + spec.hx)) continue;
      const hit = checkWallSpot(key, c, t, { minSelf: 3.2 });
      if (hit) {
        site[key].push(hit.entry);
        placed.push([hit.wx, hit.wz, key, spec.selfR]);
      }
    }
  }
}

const WALL_FALLBACK_SITES = ['seongsu-alley', 'euljiro-alley', 'ikseon-alley', 'yeonnam-alley', 'hannam-alley', 'gwangjang-market', 'namdaemun-market', 'mangwon-market', 'tongin-market', 'gangnam-plaza', 'jongno-corridor'];
for (const key of ['T8', 'G8', 'S8', 'M8']) {
  const spec = SPECS[key];
  let cur = sites.reduce((acc, s) => acc + s[key].length, 0);
  if (cur >= 15) continue;
  for (const sid of WALL_FALLBACK_SITES) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const edges = collectWallEdges(site, 280, { minH: 4.0, maxH: 22.0, minLen: 3.4 });
    for (const c of edges) {
      if (cur >= 15) break;
      const ts = (c.L >= 3.4 && c.L < 5.35) ? [0.5] : (c.L >= 11.0 ? [0.16, 0.84] : []);
      for (const t of ts) {
        if (cur >= 15) break;
        if (c.L >= 5.35 && Math.abs((t - 0.5) * c.L) < 3.0 + spec.hx) continue;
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

// ── 3. Distributed Concrete Wheel Stops (C8) ──
const PARKING_C8 = [
  { id: 'seongsu-alley',   C8: 3, radius: 260 },
  { id: 'gangnam-plaza',   C8: 3, radius: 260 },
  { id: 'euljiro-alley',   C8: 3, radius: 260 },
  { id: 'yeouido-plaza',   C8: 2, radius: 260 },
  { id: 'hannam-alley',    C8: 2, radius: 260 },
  { id: 'yeonnam-alley',   C8: 2, radius: 260 },
];
for (const pt of PARKING_C8) {
  const site = sitesById.get(pt.id);
  if (pt.C8 > site.C8.length) findGroundSpots(site, 'C8', pt.C8, pt.radius, { minSelf: 3.5, minBldg: 1.0 });
}

// ── 4. Distributed Neighborhood Clotheslines (L8) ──
const ALLEY_L8 = [
  { id: 'bukchon-slope',   L8: 2, radius: 260 },
  { id: 'ikseon-alley',    L8: 3, radius: 260 },
  { id: 'yeonnam-alley',   L8: 2, radius: 260 },
  { id: 'seongsu-alley',   L8: 2, radius: 260 },
  { id: 'euljiro-alley',   L8: 2, radius: 260 },
  { id: 'hannam-alley',    L8: 2, radius: 260 },
  { id: 'tongin-market',   L8: 2, radius: 260 },
];
for (const lt of ALLEY_L8) {
  const site = sitesById.get(lt.id);
  if (lt.L8 > site.L8.length) findGroundSpots(site, 'L8', lt.L8, lt.radius, { minSelf: 4.5, minBldg: 1.3 });
}

// ── 5. Distributed Cast-Iron Clamped Drains (R8) ──
const DRAIN_R8 = [
  { id: 'seongsu-alley',    R8: 3, radius: 260 },
  { id: 'euljiro-alley',    R8: 3, radius: 260 },
  { id: 'gwangjang-market', R8: 2, radius: 250 },
  { id: 'gangnam-plaza',    R8: 2, radius: 260 },
  { id: 'yeouido-plaza',    R8: 2, radius: 260 },
  { id: 'cheonggyecheon',   R8: 2, radius: 260 },
  { id: 'ikseon-alley',     R8: 1, radius: 250 },
];
for (const dt of DRAIN_R8) {
  const site = sitesById.get(dt.id);
  if (dt.R8 > site.R8.length) findGroundSpots(site, 'R8', dt.R8, dt.radius, { minSelf: 3.5, minBldg: 1.0 });
}

// Top-up fallback for any ground prop still under 15
const GROUND_FALLBACK_SITES = {
  W8: ['seoul-forest', 'yeouido-park', 'olympic-park', 'boramae-park', 'children-grand', 'dream-forest', 'yeouido-hanriver', 'banpo-hanriver'],
  C8: ['seongsu-alley', 'gangnam-plaza', 'euljiro-alley', 'yeouido-plaza', 'hannam-alley', 'yeonnam-alley', 'jongno-corridor'],
  L8: ['ikseon-alley', 'yeonnam-alley', 'seongsu-alley', 'euljiro-alley', 'hannam-alley', 'bukchon-slope', 'tongin-market', 'mangwon-market', 'seoul-forest'],
  R8: ['seongsu-alley', 'euljiro-alley', 'gwangjang-market', 'gangnam-plaza', 'yeouido-plaza', 'cheonggyecheon', 'ikseon-alley', 'yeonnam-alley'],
};
for (const key of ['W8', 'C8', 'L8', 'R8']) {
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
console.log(`Wrote ${outPath} (${finalSites.length} sites):`);
console.log(`  Wave 16 (6 GLBs): ${w16Total}`, Object.fromEntries(WAVE16_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 20 Batch 2 (10 GLBs): ${b2Total}`, Object.fromEntries(BATCH2_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 21 Batch 3 (12 GLBs): ${b3Total}`, Object.fromEntries(BATCH3_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 22 Batch 4 (12 GLBs): ${b4Total}`, Object.fromEntries(BATCH4_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 23 Batch 5 (12 GLBs): ${b5Total}`, Object.fromEntries(BATCH5_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 24 Batch 6 (8 GLBs): ${b6Total}`, Object.fromEntries(BATCH6_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 25 Batch 7 (8 GLBs): ${b7Total}`, Object.fromEntries(BATCH7_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 26 Batch 8 (8 GLBs): ${b8Total}`, Object.fromEntries(BATCH8_KEYS.map(k => [k, totals[k]])));
console.log(`  Grand Total (76 GLBs): ${w16Total + b2Total + b3Total + b4Total + b5Total + b6Total + b7Total + b8Total}`);
