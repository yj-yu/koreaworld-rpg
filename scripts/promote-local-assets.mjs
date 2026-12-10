// Wave 24 Batch 6: Deterministic placement & exhaustive conflict-audit script
// Promotes 8 verified Korean alley, market, playground, trail & park Blender GLBs (slots 95..102)
// into public/data/seoul-community-props.json while preserving ALL 786 existing
// (85 Wave 16 + 151 Batch 2 + 188 Batch 3 + 180 Batch 4 + 182 Batch 5) instances 100% verbatim.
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
const PRESERVED_KEYS = [...WAVE16_KEYS, ...BATCH2_KEYS, ...BATCH3_KEYS, ...BATCH4_KEYS, ...BATCH5_KEYS];
const BATCH6_KEYS = ['E6', 'F6', 'S6', 'W6', 'D6', 'B6', 'T6', 'P6'];
const ALL_KEYS = [...PRESERVED_KEYS, ...BATCH6_KEYS];

const SPECS = {
  E6: { slot: 95,  file: 'seoul-alley-electric-meter-bank-illustrative', hx: 0.28, hz: 0.06, rS: 0.28, maxSlope: 0.12, mode: 'wall',        backZ: 0, frontZ: 0.11, minY: -0.175, yOff: 1.55 },
  F6: { slot: 96,  file: 'seoul-market-foam-box-illustrative',           hx: 0.31, hz: 0.20, rS: 0.30, maxSlope: 0.06, mode: 'ground',      minY: 0,     yOff: 0 },
  S6: { slot: 97,  file: 'seoul-spring-rider-illustrative',              hx: 0.39, hz: 0.18, rS: 0.38, maxSlope: 0.06, mode: 'ground',      minY: 0,     yOff: 0 },
  W6: { slot: 98,  file: 'seoul-wall-wash-sink-illustrative',            hx: 0.29, hz: 0.22, rS: 0.29, maxSlope: 0.12, mode: 'wall',        backZ: 0, frontZ: 0.42, minY: 0.63,   yOff: 0 },
  D6: { slot: 99,  file: 'seoul-door-wedge-illustrative',                hx: 0.05, hz: 0.12, rS: 0.08, maxSlope: 0.06, mode: 'wall-ground', backZ: 0, frontZ: 0.12, minY: 0,      yOff: 0 },
  B6: { slot: 100, file: 'seoul-trail-water-bar-illustrative',           hx: 0.78, hz: 0.09, rS: 0.78, maxSlope: 0.04, mode: 'ground',      minY: -0.11, yOff: 0.02 },
  T6: { slot: 101, file: 'seoul-tree-brace-illustrative-through-bolts',  hx: 0.53, hz: 0.21, rS: 0.52, maxSlope: 0.06, mode: 'ground',      minY: 0,     yOff: 0 },
  P6: { slot: 102, file: 'park-trail-sign-illustrative-retaining-rim',   hx: 0.35, hz: 0.08, rS: 0.34, maxSlope: 0.06, mode: 'ground',      minY: -0.26, yOff: 0 },
};

// Keep Track 2 A54-A56 (National Folk Museum, Kyobo Tower Sinnonhyeon, Yongsan Station) & prior hero zones clear
const inWaveExclusion = (la, lo) =>
  (la >= 37.570 && la <= 37.574 && lo >= 126.974 && lo <= 126.979) ||
  (la >= 37.527 && la <= 37.529 && lo >= 127.039 && lo <= 127.041) ||
  (la >= 37.514 && la <= 37.517 && lo >= 127.056 && lo <= 127.059) ||
  (la >= 37.550 && la <= 37.552 && lo >= 126.920 && lo <= 126.922) ||
  (la >= 37.580 && la <= 37.583 && lo >= 126.977 && lo <= 126.981) ||
  (la >= 37.502 && la <= 37.506 && lo >= 127.022 && lo <= 127.026) ||
  (la >= 37.528 && la <= 37.532 && lo >= 126.962 && lo <= 126.967);

const man = readJson('public/chunks/manifest.json');
const { lat: LAT, lon: LON, kx, kz } = man.origin;
const toX = lo => (lo - LON) * kx;
const toZ = la => (LAT - la) * kz;
const toLon = x => LON + x / kx;
const toLat = z => LAT - z / kz;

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

// Preserve ALL 786 existing placements (85 Wave 16 + 151 Batch 2 + 188 Batch 3 + 180 Batch 4 + 182 Batch 5) 100% verbatim
const existingCommunity = readJson('public/data/seoul-community-props.json');
const placed = [];
const sitesById = new Map();
const sites = [];

for (const s of existingCommunity) {
  const copy = { id: s.id, name: s.name, c: s.c };
  for (const k of PRESERVED_KEYS) {
    copy[k] = (s[k] || []).map(e => e.slice());
    for (const [la, lo] of copy[k]) placed.push([toX(lo), toZ(la), k]);
  }
  for (const k of BATCH6_KEYS) copy[k] = [];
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

function nearExistingOrSelf(x, z, minSelf = 2.4, minBake = 3.55, minTree = 3.05) {
  if (minTree > 0 && hasTree(x, z, minTree)) return true;
  for (const [ex, ez, rad] of existingPts) if (Math.hypot(x - ex, z - ez) < rad) return true;
  if (minBake > 0) for (const r of getBake(x, z)) if (Math.hypot(x - r[1], z - r[3]) < minBake) return true;
  for (const [ox, oz] of placed) if (Math.hypot(x - ox, z - oz) < minSelf) return true;
  return false;
}

function checkGroundSpot(key, x, z, yaw, { minSelf = 2.4, minBldg = 0.95, avoidSidewalkZone = true, minTree = 3.05, minBake = 3.55 } = {}) {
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
  if (nearExistingOrSelf(x, z, minSelf, minBake, minTree)) return false;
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

function checkWallSpot(key, c, tAlong, { minSelf = 2.4, minTree = 2.55, minBake = 3.55 } = {}) {
  const spec = SPECS[key];
  if (tAlong * c.L < 0.7 || (1 - tAlong) * c.L < 0.7) return null;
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

  if (nearExistingOrSelf(wx, wz, minSelf, minBake, minTree)) return null;
  const localChunks = getNearbyChunks(wx, wz, 45);

  for (const d of [0.25, 0.75, 1.35, 1.95]) {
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

function collectWallEdges(site, radius, { minH = 4.0, maxH = 22.0, minLen = 3.5 } = {}) {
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

function findGroundSpots(site, key, want, radius, { anchors = null, minSelf = 3.2, minBldg = 1.0, avoidSidewalkZone = true } = {}) {
  const spec = SPECS[key];
  const origins = anchors && anchors.length ? anchors : [[toX(site.c[1]), toZ(site.c[0])]];
  for (const [ox, oz] of origins) {
    if (site[key].length >= want) break;
    for (let rad = 5; rad <= radius && site[key].length < want; rad += 4.0) {
      const steps = Math.max(14, Math.round(rad * 0.9));
      for (let i = 0; i < steps && site[key].length < want; i++) {
        const ang = (i / steps) * Math.PI * 2 + spec.slot * 0.37;
        const rawX = ox + Math.cos(ang) * rad, rawZ = oz + Math.sin(ang) * rad;
        const la = r6(toLat(rawZ)), lo = r6(toLon(rawX));
        const x = toX(lo), z = toZ(la);
        const yaw = r2(((i * 0.785398 + spec.slot * 0.5) % (Math.PI * 2)) - Math.PI);
        if (checkGroundSpot(key, x, z, yaw, { minSelf, minBldg, avoidSidewalkZone })) {
          site[key].push(spec.yOff ? [la, lo, yaw, spec.yOff] : [la, lo, yaw]);
          placed.push([x, z, key]);
        }
      }
    }
  }
}

// ── Hero 1: Sunlit Flat Alley Service Wall (E6 electric meter bank, W6 wall wash sink, D6 door wedge) ──
{
  const wallHeroKeys = ['E6', 'W6', 'D6'];
  const allEdges = [];
  for (const siteId of ['euljiro-alley', 'ikseon-alley', 'seongsu-alley', 'yeonnam-alley']) {
    const site = sitesById.get(siteId);
    for (const c of collectWallEdges(site, 260, { minH: 4.0, maxH: 18.0, minLen: 12.5 })) {
      allEdges.push({ siteId, site, c });
    }
  }
  allEdges.sort((a, b) => (a.c.nz > 0.45 ? 0 : 1) - (b.c.nz > 0.45 ? 0 : 1) || a.c.distC - b.c.distC);
  let found = false;
  for (const { siteId, site, c } of allEdges) {
    if (found) break;
    const step = 2.35;
    const candidateStarts = [0.95, c.L - 0.95 - 2 * step];
    for (const startOff of candidateStarts) {
      if (found) break;
      const ts = wallHeroKeys.map((_, idx) => (startOff + idx * step) / c.L);
      if (ts[0] < 0.04 || ts[ts.length - 1] > 0.96) continue;
      if (ts.some(t => Math.abs((t - 0.5) * c.L) < 3.2)) continue;
      const hits = [];
      let ok = true;
      for (let i = 0; i < wallHeroKeys.length; i++) {
        const hit = checkWallSpot(wallHeroKeys[i], c, ts[i], { minSelf: 2.30 });
        if (!hit) { ok = false; break; }
        if (hits.some(h => Math.hypot(h.wx - hit.wx, h.wz - hit.wz) < 2.30)) { ok = false; break; }
        hits.push({ key: wallHeroKeys[i], ...hit });
      }
      if (!ok) continue;
      const midX = hits[1].wx, midZ = hits[1].wz;
      const baseH = heightAt(midX, midZ);
      // Require flat ground across all 3 props and clear, road-free 7m camera sightline in front of the wall
      if (hits.some(h => Math.abs(heightAt(h.wx, h.wz) - baseH) > 0.08)) continue;
      const sightChunks = getNearbyChunks(midX, midZ, 45);
      let clearSight = true;
      for (const d of [2.0, 3.5, 5.0, 6.5]) {
        const sx = midX + c.nx * d, sz = midZ + c.nz * d;
        if (Math.abs(heightAt(sx, sz) - baseH) > 0.12) { clearSight = false; break; }
        if (hitsAnyBldg(sx, sz, sightChunks, 0.8, null)) { clearSight = false; break; }
        if (!roadClearance(sx, sz, sightChunks, { carPad: 2.0, bridgePad: 6.0, avoidSidewalkZone: true })) { clearSight = false; break; }
      }
      if (!clearSight) continue;
      for (const h of hits) {
        site[h.key].push(h.entry);
        placed.push([h.wx, h.wz, h.key]);
      }
      found = true;
      console.log(`[hero-b6-alley] ${siteId} 3-prop service wall (E6,W6,D6) on L=${c.L.toFixed(1)}m nz=${c.nz.toFixed(2)} mid=(${hits[1].la}, ${hits[1].lo}) yaw=${hits[1].yaw} nx=${c.nx.toFixed(2)}`);
    }
  }
}

// ── Hero 2: Gwangjang Market Styrofoam Box (F6) beside existing upgraded scale (k) & crate (C) ──
{
  const site = sitesById.get('gwangjang-market');
  const k0 = site.k[0], c0 = site.C[0];
  const midX = (toX(k0[1]) + toX(c0[1])) * 0.5;
  const midZ = (toZ(k0[0]) + toZ(c0[0])) * 0.5;
  let found = false;
  for (let rad = 2.4; rad <= 5.5 && !found; rad += 0.25) {
    for (let i = 0; i < 36 && !found; i++) {
      const ang = (i / 36) * Math.PI * 2 + 0.5;
      const rx = midX + Math.cos(ang) * rad, rz = midZ + Math.sin(ang) * rad;
      const la = r6(toLat(rz)), lo = r6(toLon(rx));
      const x = toX(lo), z = toZ(la);
      const yaw = 0.22;
      if (checkGroundSpot('F6', x, z, yaw, { minSelf: 2.35, minBldg: 0.95, avoidSidewalkZone: true })) {
        site.F6.push([la, lo, yaw]);
        placed.push([x, z, 'F6']);
        found = true;
        console.log(`[hero-b6-market] gwangjang-market F6=(${la}, ${lo}) beside k0=(${k0[0]}, ${k0[1]}) C0=(${c0[0]}, ${c0[1]})`);
      }
    }
  }
}

// ── Hero 3: Seoul Forest Playground Spring Rider (S6), Water Bar (B6), Tree Brace (T6), Trail Sign (P6) beside upgraded picnic (j) & seat block (B) ──
{
  const site = sitesById.get('seoul-forest');
  const j0 = site.j[0], b0 = site.B[0];
  const ax = (toX(j0[1]) + toX(b0[1])) * 0.5;
  const az = (toZ(j0[0]) + toZ(b0[0])) * 0.5;
  const baseYaw = -0.35;
  const cos = Math.cos(baseYaw), sin = Math.sin(baseYaw);
  const candidateOffsets = [
    [[0, 3.6], [2.8, 3.6], [-2.8, 3.6], [0, 6.2]],
    [[0, -3.6], [2.8, -3.6], [-2.8, -3.6], [0, -6.2]],
    [[3.6, 2.2], [6.2, 2.2], [3.6, -1.2], [6.2, -1.2]],
    [[-3.6, 2.2], [-6.2, 2.2], [-3.6, -1.2], [-6.2, -1.2]],
  ];
  const heroKeys = ['S6', 'B6', 'T6', 'P6'];
  let found = false;
  for (const offs of candidateOffsets) {
    if (found) break;
    const picks = [];
    let ok = true;
    for (let i = 0; i < heroKeys.length; i++) {
      const k = heroKeys[i];
      const [lx, lz] = offs[i];
      const rx = ax + lx * cos + lz * sin, rz = az - lx * sin + lz * cos;
      const la = r6(toLat(rz)), lo = r6(toLon(rx));
      const x = toX(lo), z = toZ(la);
      const yw = r2(baseYaw + (k === 'S6' ? 0.35 : 0));
      if (picks.some(p => Math.hypot(x - p.x, z - p.z) < 2.35)) { ok = false; break; }
      if (!checkGroundSpot(k, x, z, yw, { minSelf: 2.35, minBldg: 1.4, avoidSidewalkZone: true })) { ok = false; break; }
      const spec = SPECS[k];
      picks.push({ k, x, z, la, lo, entry: spec.yOff ? [la, lo, yw, spec.yOff] : [la, lo, yw] });
    }
    if (ok) {
      for (const p of picks) { site[p.k].push(p.entry); placed.push([p.x, p.z, p.k]); }
      found = true;
      console.log(`[hero-b6-park] seoul-forest 4-prop cluster (S6,B6,T6,P6) beside j0=(${j0[0]}, ${j0[1]}) B0=(${b0[0]}, ${b0[1]}):`, picks.map(p => `${p.k}=(${p.la},${p.lo})`).join(' '));
    }
  }
  if (!found) {
    // Radial fallback near j0/B0 in seoul-forest
    for (const k of heroKeys) {
      let hit = false;
      for (let rad = 2.6; rad <= 14 && !hit; rad += 0.5) {
        for (let i = 0; i < 36 && !hit; i++) {
          const ang = (i / 36) * Math.PI * 2 + SPECS[k].slot * 0.21;
          const rx = ax + Math.cos(ang) * rad, rz = az + Math.sin(ang) * rad;
          const la = r6(toLat(rz)), lo = r6(toLon(rx));
          const x = toX(lo), z = toZ(la);
          const yw = r2(baseYaw + (k === 'S6' ? 0.35 : 0));
          if (checkGroundSpot(k, x, z, yw, { minSelf: 2.4, minBldg: 1.4, avoidSidewalkZone: true })) {
            const spec = SPECS[k];
            site[k].push(spec.yOff ? [la, lo, yw, spec.yOff] : [la, lo, yw]);
            placed.push([x, z, k]);
            hit = true;
            console.log(`[hero-b6-park-radial] seoul-forest ${k}=(${la}, ${lo}) rad=${rad.toFixed(1)}m`);
          }
        }
      }
    }
  }
}

// ── 1. Distributed Alley & Market Wall Props (E6, W6, D6) ──
const WALL_B6 = [
  { id: 'euljiro-alley',    E6: 3, W6: 3, D6: 3, radius: 260 },
  { id: 'ikseon-alley',     E6: 3, W6: 3, D6: 2, radius: 250 },
  { id: 'yeonnam-alley',    E6: 3, W6: 2, D6: 2, radius: 260 },
  { id: 'seongsu-alley',    E6: 3, W6: 3, D6: 3, radius: 260 },
  { id: 'hannam-alley',     E6: 2, W6: 2, D6: 2, radius: 260 },
  { id: 'myeongdong-plaza', E6: 1, W6: 0, D6: 1, radius: 260 },
  { id: 'gwangjang-market', E6: 0, W6: 1, D6: 1, radius: 240 },
  { id: 'namdaemun-market', E6: 0, W6: 1, D6: 1, radius: 240 },
];
const WALL_T = { E6: 0.17, W6: 0.83, D6: 0.21 };

for (const wt of WALL_B6) {
  const site = sitesById.get(wt.id);
  const edges = collectWallEdges(site, wt.radius, { minH: 3.5, maxH: 24.0, minLen: 3.5 });
  for (const key of ['E6', 'W6', 'D6']) {
    if (!wt[key]) continue;
    for (const c of edges) {
      if (site[key].length >= wt[key]) break;
      const t = c.L < 5.35 ? 0.5 : (c.L >= 8.5 ? WALL_T[key] : -1);
      if (t < 0 || (c.L >= 5.35 && Math.abs((t - 0.5) * c.L) < 3.0)) continue;
      const hit = checkWallSpot(key, c, t, { minSelf: 4.5 });
      if (hit) {
        site[key].push(hit.entry);
        placed.push([hit.wx, hit.wz, key]);
      }
    }
  }
}

const WALL_FALLBACK_SITES = ['euljiro-alley', 'ikseon-alley', 'seongsu-alley', 'yeonnam-alley', 'hannam-alley', 'myeongdong-plaza', 'gangnam-plaza', 'jongno-corridor'];
for (const key of ['E6', 'W6', 'D6']) {
  let cur = sites.reduce((acc, s) => acc + s[key].length, 0);
  if (cur >= 15) continue;
  for (const sid of WALL_FALLBACK_SITES) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const edges = collectWallEdges(site, 280, { minH: 3.5, maxH: 24.0, minLen: 3.5 });
    for (const c of edges) {
      if (cur >= 15) break;
      const ts = c.L < 5.35 ? [0.5] : [0.15, 0.85];
      for (const t of ts) {
        if (cur >= 15) break;
        if (c.L >= 5.35 && Math.abs((t - 0.5) * c.L) < 3.0) continue;
        const hit = checkWallSpot(key, c, t, { minSelf: 4.5 });
        if (hit) {
          site[key].push(hit.entry);
          placed.push([hit.wx, hit.wz, key]);
          cur++;
        }
      }
    }
  }
}

// ── 2. Distributed Market Styrofoam Boxes (F6) ──
const MARKET_B6 = [
  { id: 'gwangjang-market', F6: 4, radius: 240 },
  { id: 'namdaemun-market', F6: 4, radius: 240 },
  { id: 'mangwon-market',   F6: 4, radius: 240 },
  { id: 'tongin-market',    F6: 3, radius: 240 },
];
for (const mt of MARKET_B6) {
  const site = sitesById.get(mt.id);
  if (mt.F6 > site.F6.length) findGroundSpots(site, 'F6', mt.F6, mt.radius, { minSelf: 3.2, minBldg: 0.95 });
}

// ── 3. Distributed Park Playground Spring Riders (S6) ──
const SPRING_B6 = [
  { id: 'yeouido-park',   S6: 3, radius: 250 },
  { id: 'seoul-forest',   S6: 3, radius: 250 },
  { id: 'olympic-park',   S6: 3, radius: 260 },
  { id: 'boramae-park',   S6: 2, radius: 250 },
  { id: 'children-grand', S6: 2, radius: 260 },
  { id: 'dream-forest',   S6: 2, radius: 250 },
];
for (const st of SPRING_B6) {
  const site = sitesById.get(st.id);
  const anchors = [];
  if (site.j.length) anchors.push([toX(site.j[0][1]), toZ(site.j[0][0])]);
  anchors.push([toX(site.c[1]), toZ(site.c[0])]);
  if (st.S6 > site.S6.length) findGroundSpots(site, 'S6', st.S6, st.radius, { anchors, minSelf: 4.0, minBldg: 1.4 });
}

// ── 4. Distributed Trail Water Bars (B6) ──
const WATERBAR_B6 = [
  { id: 'namsan-trail',    B6: 3, radius: 280 },
  { id: 'inwangsan-trail', B6: 2, radius: 280 },
  { id: 'bukhansan-trail', B6: 2, radius: 280 },
  { id: 'gwanaksan-trail', B6: 2, radius: 280 },
  { id: 'dobongsan-trail', B6: 2, radius: 280 },
  { id: 'seoul-forest',    B6: 3, radius: 260 },
  { id: 'dream-forest',    B6: 1, radius: 260 },
];
for (const wt of WATERBAR_B6) {
  const site = sitesById.get(wt.id);
  if (wt.B6 > site.B6.length) findGroundSpots(site, 'B6', wt.B6, wt.radius, { minSelf: 4.5, minBldg: 1.2 });
}

// ── 5. Distributed Park & Promenade Tree Braces (T6) ──
const TREEBRACE_B6 = [
  { id: 'seoul-forest',     T6: 3, radius: 250 },
  { id: 'yeouido-park',     T6: 3, radius: 250 },
  { id: 'olympic-park',     T6: 2, radius: 260 },
  { id: 'boramae-park',     T6: 2, radius: 250 },
  { id: 'children-grand',   T6: 1, radius: 250 },
  { id: 'cheonggyecheon',   T6: 2, radius: 260 },
  { id: 'yangjaecheon',     T6: 1, radius: 260 },
  { id: 'yeouido-hanriver', T6: 1, radius: 250 },
];
for (const tt of TREEBRACE_B6) {
  const site = sitesById.get(tt.id);
  if (tt.T6 > site.T6.length) findGroundSpots(site, 'T6', tt.T6, tt.radius, { minSelf: 4.2, minBldg: 1.4 });
}

// ── 6. Distributed Park & Mountain Trail Signs (P6) ──
const TRAILSIGN_B6 = [
  { id: 'namsan-trail',    P6: 3, radius: 280 },
  { id: 'inwangsan-trail', P6: 2, radius: 280 },
  { id: 'bukhansan-trail', P6: 2, radius: 280 },
  { id: 'gwanaksan-trail', P6: 2, radius: 280 },
  { id: 'dobongsan-trail', P6: 2, radius: 280 },
  { id: 'seoul-forest',    P6: 2, radius: 250 },
  { id: 'yeouido-park',    P6: 1, radius: 250 },
  { id: 'olympic-park',    P6: 1, radius: 250 },
];
for (const pt of TRAILSIGN_B6) {
  const site = sitesById.get(pt.id);
  if (pt.P6 > site.P6.length) findGroundSpots(site, 'P6', pt.P6, pt.radius, { minSelf: 4.5, minBldg: 1.2 });
}

// Top-up fallback for any ground prop still under 15
const GROUND_FALLBACK_SITES = {
  F6: ['gwangjang-market', 'namdaemun-market', 'mangwon-market', 'tongin-market', 'euljiro-alley', 'seongsu-alley'],
  S6: ['seoul-forest', 'yeouido-park', 'olympic-park', 'boramae-park', 'children-grand', 'dream-forest'],
  B6: ['seoul-forest', 'yeouido-park', 'olympic-park', 'dream-forest', 'boramae-park', 'namsan-trail'],
  T6: ['seoul-forest', 'yeouido-park', 'olympic-park', 'boramae-park', 'banpo-hanriver', 'ttukseom-hanriver'],
  P6: ['seoul-forest', 'yeouido-park', 'olympic-park', 'dream-forest', 'boramae-park', 'namsan-trail'],
};
for (const key of ['F6', 'S6', 'B6', 'T6', 'P6']) {
  let cur = sites.reduce((acc, s) => acc + s[key].length, 0);
  if (cur >= 15) continue;
  for (const sid of GROUND_FALLBACK_SITES[key]) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const before = site[key].length;
    findGroundSpots(site, key, before + (15 - cur), 280, { minSelf: 3.5, minBldg: 1.0 });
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
console.log(`Wrote ${outPath} (${finalSites.length} sites):`);
console.log(`  Wave 16 (6 GLBs): ${w16Total}`, Object.fromEntries(WAVE16_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 20 Batch 2 (10 GLBs): ${b2Total}`, Object.fromEntries(BATCH2_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 21 Batch 3 (12 GLBs): ${b3Total}`, Object.fromEntries(BATCH3_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 22 Batch 4 (12 GLBs): ${b4Total}`, Object.fromEntries(BATCH4_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 23 Batch 5 (12 GLBs): ${b5Total}`, Object.fromEntries(BATCH5_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 24 Batch 6 (8 GLBs): ${b6Total}`, Object.fromEntries(BATCH6_KEYS.map(k => [k, totals[k]])));
console.log(`  Grand Total (60 GLBs): ${w16Total + b2Total + b3Total + b4Total + b5Total + b6Total}`);
