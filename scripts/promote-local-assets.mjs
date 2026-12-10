// Wave 25 Batch 7: Deterministic placement & exhaustive conflict-audit script
// Promotes 8 verified Korean market, street, alley, park & trail Blender GLBs (slots 103..110)
// into public/data/seoul-community-props.json while preserving ALL 906 existing
// (85 Wave 16 + 151 Batch 2 + 188 Batch 3 + 180 Batch 4 + 182 Batch 5 + 120 Batch 6) instances 100% verbatim.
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
const PRESERVED_KEYS = [...WAVE16_KEYS, ...BATCH2_KEYS, ...BATCH3_KEYS, ...BATCH4_KEYS, ...BATCH5_KEYS, ...BATCH6_KEYS];
const BATCH7_KEYS = ['L7', 'H7', 'C7', 'G7', 'M7', 'N7', 'P7', 'D7'];
const ALL_KEYS = [...PRESERVED_KEYS, ...BATCH7_KEYS];

const SPECS = {
  L7: { slot: 103, file: 'seoul-market-foam-lid-illustrative',        hx: 0.31, hz: 0.20, rS: 0.30, maxSlope: 0.025, mode: 'ground',      minY: -0.015, yOff: 0.02, selfR: 2.35 },
  H7: { slot: 104, file: 'seoul-market-shutter-illustrative',         hx: 1.28, hz: 0.24, rS: 0.80, maxSlope: 0.06,  mode: 'wall-ground', backZ: 0, frontZ: 0.24, minY: 0, yOff: 0, selfR: 3.2 },
  C7: { slot: 105, file: 'seoul-market-canopy-illustrative',          hx: 1.20, hz: 0.57, rS: 0.80, maxSlope: 0.12,  mode: 'wall',        backZ: 0, frontZ: 1.14, minY: 2.35, yOff: 0, selfR: 3.2 },
  G7: { slot: 106, file: 'seoul-tree-grate-illustrative-slotted',     hx: 0.72, hz: 0.72, rS: 0.72, maxSlope: 0.025, mode: 'ground',      minY: -0.22,  yOff: 0.03, selfR: 2.6 },
  M7: { slot: 107, file: 'seoul-hydrant-marker-illustrative',         hx: 0.16, hz: 0.06, rS: 0.16, maxSlope: 0.06,  mode: 'ground',      minY: 0,      yOff: 0,    selfR: 2.4 },
  N7: { slot: 108, file: 'park-lantern-illustrative-formed-diffuser', hx: 0.23, hz: 0.20, rS: 0.23, maxSlope: 0.06,  mode: 'ground',      minY: -0.25,  yOff: 0,    selfR: 2.6 },
  P7: { slot: 109, file: 'park-pavilion-illustrative-tile-ends',      hx: 2.93, hz: 2.79, rS: 2.50, maxSlope: 0.06,  mode: 'ground',      minY: -0.45,  yOff: 0,    selfR: 5.0 },
  D7: { slot: 110, file: 'seoul-trail-deck-illustrative',             hx: 0.75, hz: 0.90, rS: 0.75, maxSlope: 0.025, mode: 'ground',      minY: -0.26,  yOff: 0.05, selfR: 2.8 },
};

const man = readJson('public/chunks/manifest.json');
const { lat: LAT, lon: LON, kx, kz } = man.origin;
const toX = lo => (lo - LON) * kx;
const toZ = la => (LAT - la) * kz;
const toLon = x => LON + x / kx;
const toLat = z => LAT - z / kz;

// Wave 25 Track 1 hero exclusion zones (A57 Lotte Hotel Jamsil r=130m, A58 Sarang Church Seocho r=90m, A59 Shinsegae Main Store Myeongdong r=90m)
// Plus +5m safety buffer in placement so zero Batch 7 props enter any Track 1 hero footprint.
const W25_HERO_EXCLUSIONS = [
  { id: 'A57', x: toX(127.0992), z: toZ(37.5117),  r: 135 },
  { id: 'A58', x: toX(127.0079), z: toZ(37.4910),  r: 95 },
  { id: 'A59', x: toX(126.9810), z: toZ(37.56095), r: 95 },
];

// Keep prior hero zones & Wave 25 Track 1 A57-A59 zones clear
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
  for (const h of W25_HERO_EXCLUSIONS) {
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

// Preserve ALL 906 existing placements (Wave 16 + Batch 2..6) 100% verbatim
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
  for (const k of BATCH7_KEYS) copy[k] = [];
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
  const base = [
    [x, z],
    [x + hx * cos + hz * sin, z - hx * sin + hz * cos],
    [x - hx * cos + hz * sin, z + hx * sin + hz * cos],
    [x + hx * cos - hz * sin, z - hx * sin - hz * cos],
    [x - hx * cos - hz * sin, z + hx * sin - hz * cos],
  ];
  if (hx >= 2.0) {
    // Extra mid-edge samples for wide pavilions
    base.push(
      [x + hx * cos, z - hx * sin],
      [x - hx * cos, z + hx * sin],
      [x + hz * sin, z + hz * cos],
      [x - hz * sin, z - hz * cos],
    );
  }
  return base;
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

function checkWallSpot(key, c, tAlong, { minSelf = 3.2, minTree = 2.65, minBake = 3.6 } = {}) {
  const spec = SPECS[key];
  const endMargin = Math.max(0.7, spec.hx + 0.35);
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
    if (hitsAnyBldg(px, pz, localChunks, 1.1, c.b)) return null;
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

function findGroundSpots(site, key, want, radius, { anchors = null, minSelf = 3.2, minBldg = 1.0, avoidSidewalkZone = true, minTree = 3.05, minBake = 3.55, extraExisting = 0, stepR = 4.0 } = {}) {
  const spec = SPECS[key];
  const origins = anchors && anchors.length ? anchors : [[toX(site.c[1]), toZ(site.c[0])]];
  for (const [ox, oz] of origins) {
    if (site[key].length >= want) break;
    for (let rad = 5; rad <= radius && site[key].length < want; rad += stepR) {
      const steps = Math.max(14, Math.round(rad * 0.9));
      for (let i = 0; i < steps && site[key].length < want; i++) {
        const ang = (i / steps) * Math.PI * 2 + spec.slot * 0.37;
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

// ── Hero 1: Gwangjang Market Foam Lid (L7) beside upgraded Foam Box (F6), Hand Truck (v), Scale (k) & Crate (C) ──
{
  const site = sitesById.get('gwangjang-market');
  const f6 = site.F6[0], v0 = site.v[0];
  const ax = (toX(f6[1]) + toX(v0[1])) * 0.5;
  const az = (toZ(f6[0]) + toZ(v0[0])) * 0.5;
  let found = 0;
  for (let rad = 2.4; rad <= 7.5 && found < 2; rad += 0.3) {
    for (let i = 0; i < 36 && found < 2; i++) {
      const ang = (i / 36) * Math.PI * 2 + 0.3;
      const rx = ax + Math.cos(ang) * rad, rz = az + Math.sin(ang) * rad;
      const la = r6(toLat(rz)), lo = r6(toLon(rx));
      const x = toX(lo), z = toZ(la);
      const yaw = r2(0.22 + found * 0.65);
      if (checkGroundSpot('L7', x, z, yaw, { minSelf: 2.35, minBldg: 0.95, avoidSidewalkZone: true })) {
        site.L7.push([la, lo, yaw, SPECS.L7.yOff]);
        placed.push([x, z, 'L7', SPECS.L7.selfR]);
        found++;
        console.log(`[hero-b7-market] gwangjang-market L7[${found - 1}]=(${la}, ${lo}) beside F6=(${f6[0]},${f6[1]}) v=(${v0[0]},${v0[1]})`);
      }
    }
  }
}

// ── Hero 2: Sunlit Seongsu Alley Service Wall + Slotted Tree Grate (G7), Hydrant Marker (M7), Market Shutter (H7) & Canopy (C7) ──
{
  const site = sitesById.get('seongsu-alley');
  const e6 = site.E6[0], w6 = site.W6[0];
  const ax = (toX(e6[1]) + toX(w6[1])) * 0.5;
  const az = (toZ(e6[0]) + toZ(w6[0])) * 0.5;
  const wallYaw = e6[2];
  const nx = Math.sin(wallYaw), nz = Math.cos(wallYaw);
  // Tangent along wall
  const tx = Math.cos(wallYaw), tz = -Math.sin(wallYaw);
  const heroDefs = [
    { key: 'G7', dOut: 2.9, dAlong: -1.6, yaw: wallYaw },
    { key: 'M7', dOut: 2.7, dAlong: 2.2,  yaw: wallYaw },
  ];
  for (const hd of heroDefs) {
    let ok = false;
    for (const dOut of [hd.dOut, hd.dOut + 0.7, hd.dOut + 1.4, hd.dOut - 0.4]) {
      if (ok) break;
      for (const dAl of [hd.dAlong, hd.dAlong + 1.2, hd.dAlong - 1.2, 0, 3.0, -3.0]) {
        if (ok) break;
        const rx = ax + nx * dOut + tx * dAl;
        const rz = az + nz * dOut + tz * dAl;
        const la = r6(toLat(rz)), lo = r6(toLon(rx));
        const x = toX(lo), z = toZ(la);
        const yw = r2(hd.yaw);
        if (checkGroundSpot(hd.key, x, z, yw, { minSelf: 2.4, minBldg: 0.95, avoidSidewalkZone: true })) {
          const spec = SPECS[hd.key];
          site[hd.key].push(spec.yOff ? [la, lo, yw, spec.yOff] : [la, lo, yw]);
          placed.push([x, z, hd.key, spec.selfR]);
          ok = true;
          console.log(`[hero-b7-alley] seongsu-alley ${hd.key}=(${la}, ${lo}) in front of upgraded E6=(${e6[0]},${e6[1]})`);
        }
      }
    }
  }
  // Also place a sunlit paired Market Shutter (H7) + Market Canopy (C7) on a clean wall in seongsu-alley / gwangjang-market
  for (const sid of ['gwangjang-market', 'seongsu-alley', 'euljiro-alley']) {
    const s = sitesById.get(sid);
    const edges = collectWallEdges(s, 260, { minH: 4.5, maxH: 18.0, minLen: 12.0 });
    edges.sort((a, b) => (a.nz > 0.35 ? 0 : 1) - (b.nz > 0.35 ? 0 : 1) || a.distC - b.distC);
    let paired = false;
    for (const c of edges) {
      if (paired) break;
      const t1 = 2.0 / c.L, t2 = (c.L - 2.0) / c.L;
      if (Math.abs((t1 - 0.5) * c.L) < 4.5 || Math.abs((t2 - 0.5) * c.L) < 4.5) continue;
      const hHit = checkWallSpot('H7', c, t1, { minSelf: 3.4 });
      if (!hHit) continue;
      const cHit = checkWallSpot('C7', c, t2, { minSelf: 3.4 });
      if (!cHit) continue;
      if (Math.hypot(hHit.wx - cHit.wx, hHit.wz - cHit.wz) < 3.4) continue;
      s.H7.push(hHit.entry);
      placed.push([hHit.wx, hHit.wz, 'H7', SPECS.H7.selfR]);
      s.C7.push(cHit.entry);
      placed.push([cHit.wx, cHit.wz, 'C7', SPECS.C7.selfR]);
      paired = true;
      console.log(`[hero-b7-storefront] ${sid} H7=(${hHit.la},${hHit.lo}) & C7=(${cHit.la},${cHit.lo}) L=${c.L.toFixed(1)}m yaw=${hHit.yaw}`);
    }
  }
}

// ── Hero 3: Sunlit Park Pavilion (P7), Path Lanterns (N7) & Trail Deck (D7) in Seoul Forest beside upgraded Fountain (f) & Seat Block (B) ──
{
  const site = sitesById.get('seoul-forest');
  const f0 = site.f[0], b0 = site.B[0];
  const ax = (toX(f0[1]) + toX(b0[1])) * 0.5;
  const az = (toZ(f0[0]) + toZ(b0[0])) * 0.5;
  let foundPav = null;
  for (let rad = 7.5; rad <= 45 && !foundPav; rad += 1.5) {
    for (let i = 0; i < 36 && !foundPav; i++) {
      const ang = (i / 36) * Math.PI * 2 + 0.4;
      const rx = ax + Math.cos(ang) * rad, rz = az + Math.sin(ang) * rad;
      const la = r6(toLat(rz)), lo = r6(toLon(rx));
      const x = toX(lo), z = toZ(la);
      const yaw = r2(0.25);
      if (checkGroundSpot('P7', x, z, yaw, { minSelf: 6.5, minBldg: 3.5, avoidSidewalkZone: true, minTree: 4.5, minBake: 6.0, extraExisting: 3.0 })) {
        site.P7.push([la, lo, yaw]);
        placed.push([x, z, 'P7', SPECS.P7.selfR]);
        foundPav = { x, z, la, lo, yaw };
        console.log(`[hero-b7-park] seoul-forest P7=(${la}, ${lo}) rad=${rad.toFixed(1)}m from f0/B0`);
      }
    }
  }
  if (foundPav) {
    // Place two lanterns (N7) and a trail deck (D7) framing the pavilion
    const ringDefs = [
      { key: 'N7', angOff: 0.55, rMin: 5.2, rMax: 8.0 },
      { key: 'N7', angOff: -0.55, rMin: 5.2, rMax: 8.0 },
      { key: 'D7', angOff: 0.0,  rMin: 5.4, rMax: 8.5 },
    ];
    for (const rd of ringDefs) {
      let ok = false;
      for (let rad = rd.rMin; rad <= rd.rMax && !ok; rad += 0.4) {
        for (const da of [0, 0.25, -0.25, 0.5, -0.5, 1.0, -1.0, 2.0, -2.0, Math.PI]) {
          if (ok) break;
          const ang = foundPav.yaw + rd.angOff + da;
          const rx = foundPav.x + Math.sin(ang) * rad, rz = foundPav.z + Math.cos(ang) * rad;
          const la = r6(toLat(rz)), lo = r6(toLon(rx));
          const x = toX(lo), z = toZ(la);
          const yaw = r2(foundPav.yaw);
          if (checkGroundSpot(rd.key, x, z, yaw, { minSelf: 2.6, minBldg: 1.4, avoidSidewalkZone: true })) {
            const spec = SPECS[rd.key];
            site[rd.key].push(spec.yOff ? [la, lo, yaw, spec.yOff] : [la, lo, yaw]);
            placed.push([x, z, rd.key, spec.selfR]);
            ok = true;
            console.log(`[hero-b7-park] seoul-forest ${rd.key}=(${la}, ${lo}) dist=${Math.hypot(x - foundPav.x, z - foundPav.z).toFixed(1)}m from P7`);
          }
        }
      }
    }
  }
}

// ── 1. Distributed Market Foam Lids (L7) ──
const MARKET_L7 = [
  { id: 'gwangjang-market', L7: 4, radius: 240 },
  { id: 'namdaemun-market', L7: 4, radius: 240 },
  { id: 'mangwon-market',   L7: 4, radius: 240 },
  { id: 'tongin-market',    L7: 3, radius: 240 },
];
for (const mt of MARKET_L7) {
  const site = sitesById.get(mt.id);
  if (mt.L7 > site.L7.length) findGroundSpots(site, 'L7', mt.L7, mt.radius, { minSelf: 3.0, minBldg: 0.95 });
}

// ── 2. Distributed Market Storefront Shutters (H7) & Canopies (C7) ──
const WALL_B7 = [
  { id: 'gwangjang-market', H7: 3, C7: 3, radius: 250 },
  { id: 'namdaemun-market', H7: 2, C7: 2, radius: 250 },
  { id: 'mangwon-market',   H7: 2, C7: 2, radius: 250 },
  { id: 'tongin-market',    H7: 2, C7: 2, radius: 250 },
  { id: 'euljiro-alley',    H7: 2, C7: 2, radius: 260 },
  { id: 'ikseon-alley',     H7: 2, C7: 2, radius: 250 },
  { id: 'seongsu-alley',    H7: 2, C7: 2, radius: 260 },
];
const WALL_T7 = { H7: 0.16, C7: 0.84 };

for (const wt of WALL_B7) {
  const site = sitesById.get(wt.id);
  const edges = collectWallEdges(site, wt.radius, { minH: 4.0, maxH: 22.0, minLen: 3.4 });
  for (const key of ['H7', 'C7']) {
    const spec = SPECS[key];
    for (const c of edges) {
      if (site[key].length >= wt[key]) break;
      const t = (c.L >= 3.4 && c.L < 5.35) ? 0.5 : (c.L >= 11.0 ? WALL_T7[key] : -1);
      if (t < 0 || (c.L >= 5.35 && Math.abs((t - 0.5) * c.L) < 3.0 + spec.hx)) continue;
      const hit = checkWallSpot(key, c, t, { minSelf: 4.5 });
      if (hit) {
        site[key].push(hit.entry);
        placed.push([hit.wx, hit.wz, key, spec.selfR]);
      }
    }
  }
}

const WALL_FALLBACK_SITES = ['euljiro-alley', 'seongsu-alley', 'ikseon-alley', 'yeonnam-alley', 'hannam-alley', 'jongno-corridor', 'gangnam-plaza', 'gwangjang-market', 'namdaemun-market'];
for (const key of ['H7', 'C7']) {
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
        const hit = checkWallSpot(key, c, t, { minSelf: 4.5 });
        if (hit) {
          site[key].push(hit.entry);
          placed.push([hit.wx, hit.wz, key, spec.selfR]);
          cur++;
        }
      }
    }
  }
}

// ── 3. Distributed Slotted Sidewalk Tree Grates (G7) & Hydrant Markers (M7) ──
const STREET_B7 = [
  { id: 'seongsu-alley',    G7: 3, M7: 3, radius: 260 },
  { id: 'euljiro-alley',    G7: 3, M7: 3, radius: 260 },
  { id: 'ikseon-alley',     G7: 2, M7: 2, radius: 250 },
  { id: 'yeonnam-alley',    G7: 2, M7: 2, radius: 260 },
  { id: 'hannam-alley',     G7: 2, M7: 2, radius: 260 },
  { id: 'gangnam-plaza',    G7: 2, M7: 2, radius: 260 },
  { id: 'jongno-corridor',  G7: 1, M7: 1, radius: 260 },
];
for (const st of STREET_B7) {
  const site = sitesById.get(st.id);
  if (st.G7 > site.G7.length) findGroundSpots(site, 'G7', st.G7, st.radius, { minSelf: 4.0, minBldg: 1.0 });
  if (st.M7 > site.M7.length) findGroundSpots(site, 'M7', st.M7, st.radius, { minSelf: 4.0, minBldg: 1.0 });
}

// ── 4. Distributed Park Path Lanterns (N7) ──
const LANTERN_B7 = [
  { id: 'seoul-forest',     N7: 3, radius: 260 },
  { id: 'yeouido-park',     N7: 3, radius: 260 },
  { id: 'olympic-park',     N7: 3, radius: 270 },
  { id: 'boramae-park',     N7: 2, radius: 260 },
  { id: 'children-grand',   N7: 2, radius: 260 },
  { id: 'dream-forest',     N7: 2, radius: 260 },
];
for (const lt of LANTERN_B7) {
  const site = sitesById.get(lt.id);
  if (lt.N7 > site.N7.length) findGroundSpots(site, 'N7', lt.N7, lt.radius, { minSelf: 4.5, minBldg: 1.4 });
}

// ── 5. Distributed Sculpted Tile-End Park Pavilions (P7) ──
const PAVILION_B7 = [
  { id: 'seoul-forest',      P7: 2, radius: 280 },
  { id: 'yeouido-park',      P7: 2, radius: 280 },
  { id: 'olympic-park',      P7: 2, radius: 290 },
  { id: 'boramae-park',      P7: 2, radius: 280 },
  { id: 'children-grand',    P7: 2, radius: 280 },
  { id: 'dream-forest',      P7: 2, radius: 280 },
  { id: 'yeouido-hanriver',  P7: 1, radius: 280 },
  { id: 'banpo-hanriver',    P7: 1, radius: 280 },
  { id: 'ttukseom-hanriver', P7: 1, radius: 280 },
];
for (const pt of PAVILION_B7) {
  const site = sitesById.get(pt.id);
  if (pt.P7 > site.P7.length) {
    findGroundSpots(site, 'P7', pt.P7, pt.radius, { minSelf: 10.0, minBldg: 3.5, minTree: 4.5, minBake: 6.0, extraExisting: 3.0, stepR: 6.0 });
  }
}

// ── 6. Distributed Park & Mountain Trail Decks (D7) ──
const DECK_B7 = [
  { id: 'seoul-forest',     D7: 3, radius: 260 },
  { id: 'yeouido-park',     D7: 2, radius: 260 },
  { id: 'olympic-park',     D7: 2, radius: 270 },
  { id: 'boramae-park',     D7: 2, radius: 260 },
  { id: 'dream-forest',     D7: 2, radius: 260 },
  { id: 'namsan-trail',     D7: 1, radius: 280 },
  { id: 'cheonggyecheon',   D7: 2, radius: 260 },
  { id: 'yangjaecheon',     D7: 1, radius: 260 },
];
for (const dt of DECK_B7) {
  const site = sitesById.get(dt.id);
  if (dt.D7 > site.D7.length) findGroundSpots(site, 'D7', dt.D7, dt.radius, { minSelf: 4.5, minBldg: 1.4 });
}

// Top-up fallback for any ground prop still under 15
const GROUND_FALLBACK_SITES = {
  L7: ['gwangjang-market', 'namdaemun-market', 'mangwon-market', 'tongin-market', 'euljiro-alley', 'seongsu-alley'],
  G7: ['seongsu-alley', 'euljiro-alley', 'yeouido-plaza', 'gangnam-plaza', 'jongno-corridor', 'seoul-forest'],
  M7: ['seongsu-alley', 'euljiro-alley', 'yeouido-plaza', 'gangnam-plaza', 'jongno-corridor', 'hannam-alley'],
  N7: ['seoul-forest', 'yeouido-park', 'olympic-park', 'boramae-park', 'children-grand', 'dream-forest'],
  P7: ['seoul-forest', 'yeouido-park', 'olympic-park', 'boramae-park', 'children-grand', 'dream-forest', 'yeouido-hanriver', 'banpo-hanriver', 'ttukseom-hanriver', 'jamwon-hanriver'],
  D7: ['seoul-forest', 'yeouido-park', 'olympic-park', 'boramae-park', 'dream-forest', 'banpo-hanriver', 'ttukseom-hanriver'],
};
for (const key of ['L7', 'G7', 'M7', 'N7', 'P7', 'D7']) {
  let cur = sites.reduce((acc, s) => acc + s[key].length, 0);
  if (cur >= 15) continue;
  const isPav = key === 'P7';
  for (const sid of GROUND_FALLBACK_SITES[key]) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const before = site[key].length;
    findGroundSpots(site, key, before + (15 - cur), 300, isPav
      ? { minSelf: 10.0, minBldg: 3.5, minTree: 4.5, minBake: 6.0, extraExisting: 3.0, stepR: 6.0 }
      : { minSelf: 3.5, minBldg: 1.0 });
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
console.log(`Wrote ${outPath} (${finalSites.length} sites):`);
console.log(`  Wave 16 (6 GLBs): ${w16Total}`, Object.fromEntries(WAVE16_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 20 Batch 2 (10 GLBs): ${b2Total}`, Object.fromEntries(BATCH2_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 21 Batch 3 (12 GLBs): ${b3Total}`, Object.fromEntries(BATCH3_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 22 Batch 4 (12 GLBs): ${b4Total}`, Object.fromEntries(BATCH4_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 23 Batch 5 (12 GLBs): ${b5Total}`, Object.fromEntries(BATCH5_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 24 Batch 6 (8 GLBs): ${b6Total}`, Object.fromEntries(BATCH6_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 25 Batch 7 (8 GLBs): ${b7Total}`, Object.fromEntries(BATCH7_KEYS.map(k => [k, totals[k]])));
console.log(`  Grand Total (68 GLBs): ${w16Total + b2Total + b3Total + b4Total + b5Total + b6Total + b7Total}`);
