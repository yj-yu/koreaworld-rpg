// Wave 23 Batch 5: Deterministic placement & exhaustive conflict-audit script
// Promotes 12 verified Korean hanok, alley, street-drainage, tactile & stream Blender GLBs (slots 83..94)
// into public/data/seoul-community-props.json while preserving ALL 604 existing
// (85 Wave 16 + 151 Batch 2 + 188 Batch 3 + 180 Batch 4) instances 100% verbatim.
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
const PRESERVED_KEYS = [...WAVE16_KEYS, ...BATCH2_KEYS, ...BATCH3_KEYS, ...BATCH4_KEYS];
const BATCH5_KEYS = ['O', 'E', 'A', 'Z', 'V', 'X', 'I', 'Q', 'N', 'Y', 'J', 'S5'];
const ALL_KEYS = [...PRESERVED_KEYS, ...BATCH5_KEYS];

const SPECS = {
  // 1. Korean Hanok & Alley Heritage
  O:  { slot: 83, file: 'seoul-onggi-illustrative',                  hx: 0.28, hz: 0.28, rS: 0.28, maxSlope: 0.06,  mode: 'ground',      minY: 0,      yOff: 0 },
  E:  { slot: 84, file: 'seoul-eave-rain-chain-illustrative',        hx: 0.05, hz: 0.06, rS: 0.06, maxSlope: 0.12,  mode: 'wall',        backZ: 0.06, frontZ: 0.06, minY: -1.91, yOff: 2.15 },
  A:  { slot: 85, file: 'seoul-rainwater-hopper-illustrative',       hx: 0.15, hz: 0.11, rS: 0.15, maxSlope: 0.12,  mode: 'wall',        backZ: 0,    frontZ: 0.22, flipZ: true, minY: 0, yOff: 1.90 },
  Z:  { slot: 86, file: 'seoul-splash-block-illustrative',           hx: 0.14, hz: 0.58, rS: 0.14, maxSlope: 0.06,  mode: 'wall-ground', backZ: 0,    frontZ: 0.58, minY: 0,     yOff: 0 },
  V:  { slot: 87, file: 'seoul-wall-weep-illustrative',              hx: 0.14, hz: 0.055,rS: 0.14, maxSlope: 0.12,  mode: 'wall',        backZ: 0.10, frontZ: 0.01, minY: -0.14, yOff: 0.45 },
  X:  { slot: 88, file: 'seoul-dock-bumper-illustrative',            hx: 0.26, hz: 0.06, rS: 0.26, maxSlope: 0.12,  mode: 'wall',        backZ: 0,    frontZ: 0.12, minY: 0,     yOff: 0.85 },
  // 2. Korean Street, Curb, Drainage & Accessibility Micro-Infrastructure
  I:  { slot: 89, file: 'seoul-curb-inlet-illustrative',             hx: 0.32, hz: 0.18, rS: 0.32, maxSlope: 0.025, mode: 'ground',      minY: -0.08,  yOff: 0.025 },
  Q:  { slot: 90, file: 'seoul-curb-ramp-illustrative',              hx: 0.30, hz: 0.18, rS: 0.30, maxSlope: 0.06,  mode: 'ground',      minY: 0,      yOff: 0 },
  N:  { slot: 91, file: 'seoul-trench-drain-illustrative',           hx: 0.52, hz: 0.11, rS: 0.52, maxSlope: 0.025, mode: 'ground',      minY: -0.11,  yOff: 0.025 },
  Y:  { slot: 92, file: 'seoul-tactile-warning-tile-illustrative',   hx: 0.15, hz: 0.15, rS: 0.15, maxSlope: 0.025, mode: 'ground',      minY: -0.04,  yOff: 0.025 },
  J:  { slot: 93, file: 'seoul-tactile-directional-tile-illustrative', hx: 0.15, hz: 0.15, rS: 0.15, maxSlope: 0.025, mode: 'ground',    minY: -0.04,  yOff: 0.025 },
  // 3. Seoul Streams & Park Stepping Stone
  S5: { slot: 94, file: 'seoul-stream-stepping-stone-illustrative',  hx: 0.45, hz: 0.34, rS: 0.45, maxSlope: 0.06,  mode: 'ground',      minY: 0,      yOff: 0 },
};

// Keep Track 1 A51-A53 (Gwanghwamun, Bongeunsa, Hongdae Sangsangmadang) and prior Track 2 hero zones clear
const inWaveExclusion = (la, lo) =>
  (la >= 37.570 && la <= 37.574 && lo >= 126.974 && lo <= 126.979) ||
  (la >= 37.527 && la <= 37.529 && lo >= 127.039 && lo <= 127.041) ||
  (la >= 37.514 && la <= 37.517 && lo >= 127.056 && lo <= 127.059) ||
  (la >= 37.550 && la <= 37.552 && lo >= 126.920 && lo <= 126.922);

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
  for (const b of dec.buildings) {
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

// Preserve ALL 604 existing placements (85 Wave 16 + 151 Batch 2 + 188 Batch 3 + 180 Batch 4) 100% verbatim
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
  for (const k of BATCH5_KEYS) copy[k] = [];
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
      if (b.h < minH || b.h > maxH || (b.flags & 1)) continue;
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

// ── Hero 1: Bukchon / Ikseon sunlit Hanok & Alley Wall Heritage (E, A, Z, V + grounded O) ──
{
  const wallHeroKeys = ['E', 'A', 'Z', 'V'];
  const allEdges = [];
  for (const siteId of ['bukchon-slope', 'ikseon-alley', 'seongbuk-slope', 'euljiro-alley', 'seongsu-alley']) {
    const site = sitesById.get(siteId);
    for (const c of collectWallEdges(site, 260, { minH: 3.5, maxH: 18.0, minLen: 15.0 })) {
      allEdges.push({ siteId, site, c });
    }
  }
  allEdges.sort((a, b) => (a.c.nz > 0.35 ? 0 : 1) - (b.c.nz > 0.35 ? 0 : 1) || a.c.distC - b.c.distC);
  let found = false;
  for (const { siteId, site, c } of allEdges) {
    if (found) break;
    // Place all 4 wall props cleanly on one unobstructed side of the midpoint (clear of any hanok-gate/facade prop)
    const step = 2.35;
    const candidateStarts = [0.9, c.L - 0.9 - 3 * step];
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
      // Ensure open unobstructed 7m sightline in front of the cluster
      const midX = (hits[1].wx + hits[2].wx) * 0.5, midZ = (hits[1].wz + hits[2].wz) * 0.5;
      const sightChunks = getNearbyChunks(midX, midZ, 40);
      let clearSight = true;
      for (const d of [3.5, 5.0, 6.5, 7.5]) {
        if (hitsAnyBldg(midX + c.nx * d, midZ + c.nz * d, sightChunks, 0.5, null)) { clearSight = false; break; }
      }
      if (!clearSight) continue;
      // Place Korean Onggi earthenware jar (O) in sunlit courtyard right in front of the wall
      let onggi = null;
      for (const [dOut, dAlong] of [[2.55, 0.0], [2.55, 0.8], [2.55, -0.8], [2.8, 1.2], [2.8, -1.2]]) {
        const tx = c.ex / c.L, tz = c.ez / c.L;
        const rx = midX + c.nx * dOut + tx * dAlong;
        const rz = midZ + c.nz * dOut + tz * dAlong;
        const la = r6(toLat(rz)), lo = r6(toLon(rx));
        const ox = toX(lo), oz = toZ(la);
        if (hits.some(h => Math.hypot(ox - h.wx, oz - h.wz) < 2.35)) continue;
        const yw = r2(Math.atan2(c.nx, c.nz));
        if (checkGroundSpot('O', ox, oz, yw, { minSelf: 2.35, minBldg: 0.95, avoidSidewalkZone: true })) {
          onggi = { key: 'O', wx: ox, wz: oz, la, lo, yaw: yw, entry: [la, lo, yw] };
          break;
        }
      }
      if (!onggi) continue;
      for (const h of hits) {
        site[h.key].push(h.entry);
        placed.push([h.wx, h.wz, h.key]);
      }
      site.O.push(onggi.entry);
      placed.push([onggi.wx, onggi.wz, 'O']);
      found = true;
      console.log(`[hero-b5-hanok] ${siteId} 5-prop hanok wall+onggi (E,A,Z,V,O) on L=${c.L.toFixed(1)}m nz=${c.nz.toFixed(2)} mid=(${r6(toLat(midZ))}, ${r6(toLon(midX))}) onggi=(${onggi.la}, ${onggi.lo}) yaw=${hits[0].yaw}`);
    }
  }
}

// ── Hero 2: Street Tactile, Drainage & Loading Dock Showcase (X wall + Y, J, N, I, Q) ──
{
  const allEdges = [];
  for (const siteId of ['seongsu-alley', 'euljiro-alley', 'gangnam-plaza', 'yeonnam-alley', 'myeongdong-plaza']) {
    const site = sitesById.get(siteId);
    for (const c of collectWallEdges(site, 250, { minH: 4.0, maxH: 24.0, minLen: 9.0 })) {
      allEdges.push({ siteId, site, c });
    }
  }
  allEdges.sort((a, b) => (a.c.nz > 0.35 ? 0 : 1) - (b.c.nz > 0.35 ? 0 : 1) || a.c.distC - b.c.distC);
  const layouts = [
    [['N', -1.4, 2.55, 0], ['I', 1.4, 2.55, 0], ['Y', -2.6, 5.05, 0], ['J', 0.0, 5.05, 0], ['Q', 2.6, 5.05, 0]],
    [['N', 0.0, 2.55, 0], ['I', 2.6, 2.55, 0], ['Y', -2.5, 2.75, 0], ['J', -1.2, 5.15, 0], ['Q', 1.4, 5.15, 0]],
    [['N', -2.5, 2.55, 0], ['I', 0.0, 2.55, 0], ['Q', 2.5, 2.55, 0], ['Y', -1.25, 5.0, 0], ['J', 1.25, 5.0, 0]],
  ];
  let found = false;
  for (const { siteId, site, c } of allEdges) {
    if (found) break;
    // Mount dock bumper X away from midpoint facade props (|t-0.5|*L >= 3.2m)
    const tX = (c.L * 0.5 - 3.4) / c.L;
    if (tX < 0.08) continue;
    const xHit = checkWallSpot('X', c, tX, { minSelf: 2.35 });
    if (!xHit) continue;
    const baseYaw = xHit.yaw;
    const cos = Math.cos(baseYaw), sin = Math.sin(baseYaw);
    for (const layout of layouts) {
      if (found) break;
      const gPts = [];
      let ok = true;
      for (const [k, lx, lz, dYaw] of layout) {
        const yw = r2(baseYaw + dYaw);
        const rx = xHit.wx + lx * cos + lz * sin, rz = xHit.wz - lx * sin + lz * cos;
        const la = r6(toLat(rz)), lo = r6(toLon(rx));
        const wx = toX(lo), wz = toZ(la);
        if (Math.hypot(wx - xHit.wx, wz - xHit.wz) < 2.35) { ok = false; break; }
        if (gPts.some(p => Math.hypot(wx - p.wx, wz - p.wz) < 2.35)) { ok = false; break; }
        if (!checkGroundSpot(k, wx, wz, yw, { minSelf: 2.35, minBldg: 0.95, avoidSidewalkZone: true })) { ok = false; break; }
        const spec = SPECS[k];
        gPts.push({ key: k, wx, wz, la, lo, entry: spec.yOff ? [la, lo, yw, spec.yOff] : [la, lo, yw] });
      }
      if (ok) {
        site.X.push(xHit.entry); placed.push([xHit.wx, xHit.wz, 'X']);
        for (const p of gPts) { site[p.key].push(p.entry); placed.push([p.wx, p.wz, p.key]); }
        found = true;
        console.log(`[hero-b5-street] ${siteId} 6-prop dock+tactile+drainage (X,N,I,Y,J,Q) at (${xHit.la}, ${xHit.lo}) yaw=${xHit.yaw} nz=${c.nz.toFixed(2)}`);
      }
    }
  }
}

// ── Hero 3: Seoul Forest / Park Stepping Stone + Curb Ramp + Drainage + Onggi Showcase (S5, O, Q, N, Y) ──
{
  let found = false;
  for (const siteId of ['seoul-forest', 'yeouido-park', 'cheonggyecheon']) {
    if (found) break;
    const site = sitesById.get(siteId);
    const cx0 = toX(site.c[1]), cz0 = toZ(site.c[0]);
    for (let rad = 10; rad <= 140 && !found; rad += 4) {
      const steps = Math.max(16, Math.round(rad * 0.9));
      for (let i = 0; i < steps && !found; i++) {
        const ang = (i / steps) * Math.PI * 2;
        const bx = cx0 + Math.cos(ang) * rad, bz = cz0 + Math.sin(ang) * rad;
        const baseYaw = 0.25;
        const cos = Math.cos(baseYaw), sin = Math.sin(baseYaw);
        const layout = [
          ['S5', 0, 0, baseYaw],
          ['Q', -2.55, 0.35, baseYaw],
          ['N', 2.55, 0.35, baseYaw],
          ['Y', -1.25, 2.75, baseYaw],
          ['J', 1.35, 2.75, baseYaw],
        ];
        const pts = layout.map(([k, lx, lz, yw]) => {
          const rx = bx + lx * cos + lz * sin, rz = bz - lx * sin + lz * cos;
          const la = r6(toLat(rz)), lo = r6(toLon(rx));
          return [k, la, lo, toX(lo), toZ(la), yw];
        });
        let ok = true;
        for (const [k, , , wx, wz, yw] of pts) {
          if (!checkGroundSpot(k, wx, wz, yw, { minSelf: 2.35, minBldg: 1.4, avoidSidewalkZone: true })) {
            ok = false; break;
          }
        }
        if (ok) {
          for (const [k, la, lo, wx, wz, yw] of pts) {
            const spec = SPECS[k];
            site[k].push(spec.yOff ? [la, lo, yw, spec.yOff] : [la, lo, yw]);
            placed.push([wx, wz, k]);
          }
          found = true;
          console.log(`[hero-b5-park] ${siteId} 5-prop stepping-stone+walkway (S5,Q,N,Y,J) at (${r6(toLat(bz))}, ${r6(toLon(bx))})`);
        }
      }
    }
  }
}

// ── 1. Distributed Hanok & Alley Wall Props (E, A, Z, V, X) ──
const WALL_B5 = [
  { id: 'bukchon-slope',    E: 3, A: 3, Z: 3, V: 3, X: 0, radius: 260 },
  { id: 'ikseon-alley',     E: 3, A: 3, Z: 3, V: 2, X: 0, radius: 240 },
  { id: 'seongbuk-slope',   E: 3, A: 0, Z: 0, V: 2, X: 0, radius: 260 },
  { id: 'euljiro-alley',    E: 0, A: 3, Z: 3, V: 0, X: 3, radius: 250 },
  { id: 'seongsu-alley',    E: 2, A: 2, Z: 2, V: 0, X: 3, radius: 260 },
  { id: 'yeonnam-alley',    E: 2, A: 2, Z: 2, V: 0, X: 0, radius: 260 },
  { id: 'hannam-alley',     E: 2, A: 2, Z: 2, V: 2, X: 0, radius: 260 },
  { id: 'hyehwa-slope',     E: 0, A: 0, Z: 0, V: 2, X: 0, radius: 260 },
  { id: 'itaewon-slope',    E: 0, A: 0, Z: 0, V: 2, X: 0, radius: 260 },
  { id: 'sillim-slope',     E: 0, A: 0, Z: 0, V: 2, X: 0, radius: 260 },
  { id: 'gwangjang-market', E: 0, A: 0, Z: 0, V: 0, X: 3, radius: 240 },
  { id: 'namdaemun-market', E: 0, A: 0, Z: 0, V: 0, X: 2, radius: 240 },
  { id: 'myeongdong-plaza', E: 0, A: 0, Z: 0, V: 0, X: 2, radius: 260 },
  { id: 'gangnam-plaza',    E: 0, A: 0, Z: 0, V: 0, X: 2, radius: 260 },
];
const WALL_T = { E: 0.14, A: 0.19, Z: 0.81, V: 0.86, X: 0.16 };

for (const wt of WALL_B5) {
  const site = sitesById.get(wt.id);
  const edges = collectWallEdges(site, wt.radius, { minH: 3.5, maxH: 24.0, minLen: 3.5 });
  for (const key of ['E', 'A', 'Z', 'V', 'X']) {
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

// Top-up fallback for any wall prop still under 15 across flat alley hubs
const WALL_FALLBACK_SITES = ['ikseon-alley', 'euljiro-alley', 'seongsu-alley', 'yeonnam-alley', 'hannam-alley', 'myeongdong-plaza', 'gangnam-plaza', 'jongno-corridor'];
for (const key of ['E', 'A', 'Z', 'V', 'X']) {
  let cur = sites.reduce((acc, s) => acc + s[key].length, 0);
  if (cur >= 15) continue;
  for (const sid of WALL_FALLBACK_SITES) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const edges = collectWallEdges(site, 280, { minH: 3.5, maxH: 24.0, minLen: 3.5 });
    for (const c of edges) {
      if (cur >= 15) break;
      const ts = c.L < 5.35 ? [0.5] : [0.14, 0.86];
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

// ── 2. Distributed Korean Onggi Jars (O) ──
const ONGGI_TARGETS = [
  { id: 'bukchon-slope',    O: 3, radius: 260 },
  { id: 'ikseon-alley',     O: 3, radius: 240 },
  { id: 'seongbuk-slope',   O: 3, radius: 260 },
  { id: 'tongin-market',    O: 2, radius: 240 },
  { id: 'namdaemun-market', O: 2, radius: 240 },
  { id: 'gwangjang-market', O: 1, radius: 220 },
  { id: 'hannam-alley',     O: 1, radius: 240 },
];
for (const ot of ONGGI_TARGETS) {
  const site = sitesById.get(ot.id);
  if (ot.O > site.O.length) findGroundSpots(site, 'O', ot.O, ot.radius, { minSelf: 3.5, minBldg: 0.95 });
}

// ── 3. Distributed Street Drainage, Curb & Tactile Micro-Infrastructure (I, Q, N, Y, J) ──
const STREET_B5 = [
  { id: 'myeongdong-plaza', I: 2, Q: 2, N: 2, Y: 2, J: 2, radius: 250 },
  { id: 'gangnam-plaza',    I: 2, Q: 2, N: 2, Y: 2, J: 2, radius: 250 },
  { id: 'yeouido-plaza',    I: 2, Q: 2, N: 0, Y: 2, J: 2, radius: 250 },
  { id: 'jongno-corridor',  I: 2, Q: 2, N: 0, Y: 2, J: 2, radius: 250 },
  { id: 'euljiro-alley',    I: 2, Q: 1, N: 2, Y: 2, J: 2, radius: 250 },
  { id: 'seongsu-alley',    I: 2, Q: 2, N: 2, Y: 2, J: 2, radius: 250 },
  { id: 'yeonnam-alley',    I: 2, Q: 0, N: 0, Y: 2, J: 2, radius: 250 },
  { id: 'ikseon-alley',     I: 0, Q: 0, N: 2, Y: 0, J: 0, radius: 240 },
  { id: 'gwangjang-market', I: 1, Q: 0, N: 2, Y: 0, J: 0, radius: 240 },
  { id: 'cheonggyecheon',   I: 0, Q: 0, N: 2, Y: 0, J: 0, radius: 260 },
  { id: 'seoul-forest',     I: 0, Q: 2, N: 1, Y: 1, J: 1, radius: 250 },
  { id: 'yeouido-park',     I: 0, Q: 2, N: 0, Y: 0, J: 0, radius: 250 },
];
for (const st of STREET_B5) {
  const site = sitesById.get(st.id);
  for (const key of ['I', 'Q', 'N', 'Y', 'J']) {
    if (st[key] > site[key].length) {
      findGroundSpots(site, key, st[key], st.radius, { minSelf: 3.5, minBldg: 0.95 });
    }
  }
}

// ── 4. Distributed Stream & Park Stepping Stones (S5) ──
const STEPPING_B5 = [
  { id: 'cheonggyecheon',   S5: 3, radius: 280 },
  { id: 'yangjaecheon',     S5: 3, radius: 280 },
  { id: 'seoul-forest',     S5: 3, radius: 250 },
  { id: 'yeouido-park',     S5: 2, radius: 250 },
  { id: 'olympic-park',     S5: 2, radius: 260 },
  { id: 'dream-forest',     S5: 1, radius: 250 },
  { id: 'yeouido-hanriver', S5: 1, radius: 240 },
];
for (const pt of STEPPING_B5) {
  const site = sitesById.get(pt.id);
  const anchors = [];
  if (site.f.length) anchors.push([toX(site.f[0][1]), toZ(site.f[0][0])]);
  anchors.push([toX(site.c[1]), toZ(site.c[0])]);
  if (pt.S5 > site.S5.length) {
    findGroundSpots(site, 'S5', pt.S5, pt.radius, { anchors, minSelf: 4.5, minBldg: 1.4 });
  }
}

// Top-up fallback for any ground prop still under 15
const GROUND_FALLBACK_SITES = {
  O:  ['ikseon-alley', 'euljiro-alley', 'yeonnam-alley', 'seongsu-alley', 'tongin-market', 'namdaemun-market'],
  I:  ['seongsu-alley', 'gangnam-plaza', 'yeouido-plaza', 'yeouido-park', 'seoul-forest'],
  Q:  ['seoul-forest', 'yeouido-park', 'olympic-park', 'gangnam-plaza', 'yeouido-plaza'],
  N:  ['seongsu-alley', 'euljiro-alley', 'seoul-forest', 'yeouido-park', 'gangnam-plaza'],
  Y:  ['seoul-forest', 'yeouido-park', 'gangnam-plaza', 'yeouido-plaza', 'seongsu-alley'],
  J:  ['seoul-forest', 'yeouido-park', 'gangnam-plaza', 'yeouido-plaza', 'seongsu-alley'],
  S5: ['seoul-forest', 'yeouido-park', 'olympic-park', 'boramae-park', 'banpo-hanriver'],
};
for (const key of ['O', 'I', 'Q', 'N', 'Y', 'J', 'S5']) {
  let cur = sites.reduce((acc, s) => acc + s[key].length, 0);
  if (cur >= 15) continue;
  for (const sid of GROUND_FALLBACK_SITES[key]) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const before = site[key].length;
    findGroundSpots(site, key, before + (15 - cur), 280, { minSelf: 3.5, minBldg: 0.95 });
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
console.log(`Wrote ${outPath} (${finalSites.length} sites):`);
console.log(`  Wave 16 (6 GLBs): ${w16Total}`, Object.fromEntries(WAVE16_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 20 Batch 2 (10 GLBs): ${b2Total}`, Object.fromEntries(BATCH2_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 21 Batch 3 (12 GLBs): ${b3Total}`, Object.fromEntries(BATCH3_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 22 Batch 4 (12 GLBs): ${b4Total}`, Object.fromEntries(BATCH4_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 23 Batch 5 (12 GLBs): ${b5Total}`, Object.fromEntries(BATCH5_KEYS.map(k => [k, totals[k]])));
console.log(`  Grand Total (52 GLBs): ${w16Total + b2Total + b3Total + b4Total + b5Total}`);
