// Wave 21 Batch 3: Deterministic placement & exhaustive conflict-audit script
// Promotes 12 verified Korean market, alley, storefront, park & trail Blender GLBs (slots 59..70)
// into public/data/seoul-community-props.json while preserving ALL 85 Wave 16 + 151 Batch 2 = 236
// existing instances 100% verbatim.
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
const PRESERVED_KEYS = [...WAVE16_KEYS, ...BATCH2_KEYS];
const BATCH3_KEYS = ['k', 'C', 'v', 'q', 'x', 'i', 'm', 'j', 'y', 'z', 'B', 'D'];
const ALL_KEYS = [...PRESERVED_KEYS, ...BATCH3_KEYS];

const SPECS = {
  // Traditional Markets & Storefronts
  k: { slot: 59, file: 'market-counter-scale-illustrative', hx: 0.16, hz: 0.13, rS: 0.18, maxSlope: 0.06, mode: 'ground' },
  C: { slot: 60, file: 'seoul-market-crate-illustrative', hx: 0.31, hz: 0.21, rS: 0.30, maxSlope: 0.06, mode: 'ground' },
  v: { slot: 61, file: 'seoul-market-hand-truck-illustrative', hx: 0.27, hz: 0.23, rS: 0.26, maxSlope: 0.06, mode: 'ground' },
  q: { slot: 62, file: 'seoul-storefront-chalkboard-illustrative', hx: 0.28, hz: 0.25, rS: 0.28, maxSlope: 0.06, mode: 'ground' },
  // Alleys & Commercial Storefronts (wall-mounted & wall-flush ground units)
  x: { slot: 63, file: 'seoul-alley-condenser-illustrative', hx: 0.39, hz: 0.19, rS: 0.38, maxSlope: 0.06, mode: 'wall-ground', backZ: 0.185, yOff: 0 },
  i: { slot: 64, file: 'seoul-alley-wall-light-illustrative', hx: 0.15, hz: 0.08, rS: 0.15, maxSlope: 0.12, mode: 'wall', backZ: 0, yOff: 2.45 },
  m: { slot: 65, file: 'seoul-umbrella-stand-illustrative', hx: 0.26, hz: 0.13, rS: 0.25, maxSlope: 0.06, mode: 'wall-ground', backZ: 0.125, yOff: 0 },
  // Parks, Han River, Streams & Trails
  j: { slot: 66, file: 'seoul-park-picnic-table-illustrative', hx: 0.87, hz: 0.75, rS: 0.86, maxSlope: 0.06, mode: 'ground' },
  y: { slot: 67, file: 'trail-boot-scraper-illustrative', hx: 0.28, hz: 0.17, rS: 0.27, maxSlope: 0.06, mode: 'ground' },
  z: { slot: 68, file: 'seoul-bike-pump-illustrative-molded-grips', hx: 0.25, hz: 0.14, rS: 0.25, maxSlope: 0.06, mode: 'ground' },
  B: { slot: 69, file: 'seoul-park-seat-block-illustrative', hx: 0.81, hz: 0.23, rS: 0.80, maxSlope: 0.06, mode: 'ground' },
  D: { slot: 70, file: 'park-bag-dispenser-illustrative', hx: 0.16, hz: 0.14, rS: 0.18, maxSlope: 0.06, mode: 'ground' },
};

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

// Preserve ALL 85 Wave 16 + 151 Batch 2 = 236 existing placements 100% verbatim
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
  for (const k of BATCH3_KEYS) copy[k] = [];
  sites.push(copy);
  sitesById.set(copy.id, copy);
}

function ensureSite(id, name, c) {
  if (sitesById.has(id)) return sitesById.get(id);
  const s = { id, name, c };
  for (const k of ALL_KEYS) s[k] = [];
  sites.push(s);
  sitesById.set(id, s);
  return s;
}

// Add Wave 21 stream promenade sites (Cheonggyecheon & Yangjaecheon)
const NEW_SITES = [
  ['cheonggyecheon', '청계천', [37.5689, 126.9935]],
  ['yangjaecheon', '양재천', [37.4875, 127.0565]],
];
for (const [id, name, c] of NEW_SITES) ensureSite(id, name, c);

function footprintPts(x, z, yaw, spec) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const { hx, hz } = spec;
  if (spec.mode === 'wall') {
    // Back mounted at local z = 0, front projects to local z = +2*hz
    return [
      [x, z],
      [x + hx * cos + 0.01 * sin, z - hx * sin + 0.01 * cos],
      [x - hx * cos + 0.01 * sin, z + hx * sin + 0.01 * cos],
      [x + hx * cos + (2 * hz) * sin, z - hx * sin + (2 * hz) * cos],
      [x - hx * cos + (2 * hz) * sin, z + hx * sin + (2 * hz) * cos],
    ];
  }
  const backZ = spec.mode === 'wall-ground' ? spec.backZ : hz;
  return [
    [x, z],
    [x + hx * cos + hz * sin, z - hx * sin + hz * cos],
    [x - hx * cos + hz * sin, z + hx * sin + hz * cos],
    [x + hx * cos - backZ * sin, z - hx * sin - backZ * cos],
    [x - hx * cos - backZ * sin, z + hx * sin - backZ * cos],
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

function nearExistingOrSelf(x, z, minSelf = 2.4, minBake = 3.55, minTree = 3.05, selfOverrides = null) {
  if (minTree > 0 && hasTree(x, z, minTree)) return true;
  for (const [ex, ez, rad] of existingPts) if (Math.hypot(x - ex, z - ez) < rad) return true;
  if (minBake > 0) for (const r of getBake(x, z)) if (Math.hypot(x - r[1], z - r[3]) < minBake) return true;
  for (const [ox, oz, ok] of placed) {
    const lim = selfOverrides && selfOverrides[ok] !== undefined ? selfOverrides[ok] : minSelf;
    if (Math.hypot(x - ox, z - oz) < lim) return true;
  }
  return false;
}

function checkGroundSpot(key, x, z, yaw, { minSelf = 2.4, minBldg = 0.95, avoidSidewalkZone = true, minTree = 3.05, minBake = 3.55, selfOverrides = null } = {}) {
  const spec = SPECS[key];
  const pts = footprintPts(x, z, yaw, spec);
  const hs = pts.map(([px, pz]) => heightAt(px, pz));
  const minH = Math.min(...hs), maxH = Math.max(...hs);
  if (maxH - minH > spec.maxSlope) return false;
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const h0 = heightAt(x, z), h1 = heightAt(x + cos * spec.rS, z - sin * spec.rS), h2 = heightAt(x - cos * spec.rS, z + sin * spec.rS);
  const yPlaced = Math.min(h0, h1, h2) - 0.015;
  if (yPlaced > minH + 0.005) return false;
  if (nearExistingOrSelf(x, z, minSelf, minBake, minTree, selfOverrides)) return false;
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
  const wx0 = c.ax + c.ex * tAlong, wz0 = c.az + c.ez * tAlong;
  const standoff = (spec.backZ || 0) + 0.02;
  const rawX = wx0 + c.nx * standoff, rawZ = wz0 + c.nz * standoff;
  const la = r7(toLat(rawZ)), lo = r7(toLon(rawX));
  const wx = toX(lo), wz = toZ(la);
  const yaw = r2(Math.atan2(c.nx, c.nz));
  if (pip(wx, wz, c.P)) return null;

  // Verify back-contact point sits strictly outside host wall within <= 0.035m
  const backX = wx - (spec.backZ || 0) * Math.sin(yaw);
  const backZ = wz - (spec.backZ || 0) * Math.cos(yaw);
  if (pip(backX, backZ, c.P)) return null;
  if (polyEdgeDist(backX, backZ, c.P) > 0.035) return null;

  const pts = footprintPts(wx, wz, yaw, spec);
  if (pts.some(([px, pz]) => pip(px, pz, c.P))) return null;
  const hs = pts.map(([px, pz]) => heightAt(px, pz));
  const minH = Math.min(...hs), maxH = Math.max(...hs);
  if (maxH - minH > spec.maxSlope) return null;

  if (spec.mode === 'wall-ground') {
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const h0 = heightAt(wx, wz), h1 = heightAt(wx + cos * spec.rS, wz - sin * spec.rS), h2 = heightAt(wx - cos * spec.rS, wz + sin * spec.rS);
    const yPlaced = Math.min(h0, h1, h2) - 0.015;
    if (yPlaced > minH + 0.005) return null;
  }

  if (nearExistingOrSelf(wx, wz, minSelf, minBake, minTree)) return null;
  const localChunks = getNearbyChunks(wx, wz, 45);

  // Clear open walkway along outward normal (+nx, +nz)
  for (const d of [0.25, 0.7, 1.3, 1.9]) {
    const fx = backX + c.nx * d, fz = backZ + c.nz * d;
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

// ── 1. Traditional Markets: Gwangjang Hero Cluster + 4 Markets (`k`, `C`, `v`, `q`) ──
{
  const gw = sitesById.get('gwangjang-market');
  const cx0 = toX(gw.c[1]), cz0 = toZ(gw.c[0]);
  let found = false;
  for (let rad = 6; rad <= 140 && !found; rad += 4) {
    const steps = Math.max(16, Math.round(rad * 1.1));
    for (let i = 0; i < steps && !found; i++) {
      const ang = (i / steps) * Math.PI * 2;
      const bx = cx0 + Math.cos(ang) * rad, bz = cz0 + Math.sin(ang) * rad;
      const baseYaw = r2(((i * 0.65) % (Math.PI * 2)) - Math.PI);
      const cos = Math.cos(baseYaw), sin = Math.sin(baseYaw);
      // Cohesive 4-prop market bay (all >= 2.35m apart so zero self-overlap!)
      const layout = [
        ['C', 0, 0, baseYaw],
        ['v', 2.45, 0.3, baseYaw - 0.35],
        ['k', -2.45, 0.25, baseYaw + 0.15],
        ['q', 0.15, 2.55, baseYaw + 0.20],
      ];
      const pts = layout.map(([k, lx, lz, yw]) => {
        const rx = bx + lx * cos + lz * sin, rz = bz - lx * sin + lz * cos;
        const la = r6(toLat(rz)), lo = r6(toLon(rx));
        return [k, la, lo, toX(lo), toZ(la), r2(yw)];
      });
      let ok = true;
      for (const [k, , , wx, wz, yw] of pts) {
        if (!checkGroundSpot(k, wx, wz, yw, { minSelf: 2.35, minBldg: 0.90, avoidSidewalkZone: true, minTree: 3.05, minBake: 3.55 })) {
          ok = false; break;
        }
      }
      if (ok) {
        for (const [k, la, lo, wx, wz, yw] of pts) {
          gw[k].push([la, lo, yw]);
          placed.push([wx, wz, k]);
        }
        found = true;
        console.log(`[hero-market] Gwangjang Market cluster (C, v, k, q) at (${r6(toLat(bz))}, ${r6(toLon(bx))})`);
      }
    }
  }
}

function findGroundSpots(site, key, want, radius, { anchors = null, minSelf = 3.2, minBldg = 1.0, avoidSidewalkZone = true } = {}) {
  const origins = anchors && anchors.length ? anchors : [[toX(site.c[1]), toZ(site.c[0])]];
  for (const [ox, oz] of origins) {
    if (site[key].length >= want) break;
    for (let rad = 5; rad <= radius && site[key].length < want; rad += 4.2) {
      const steps = Math.max(14, Math.round(rad * 0.9));
      for (let i = 0; i < steps && site[key].length < want; i++) {
        const ang = (i / steps) * Math.PI * 2 + SPECS[key].slot * 0.41;
        const rawX = ox + Math.cos(ang) * rad, rawZ = oz + Math.sin(ang) * rad;
        const la = r6(toLat(rawZ)), lo = r6(toLon(rawX));
        const x = toX(lo), z = toZ(la);
        const yaw = r2(((i * 0.785398 + SPECS[key].slot * 0.5) % (Math.PI * 2)) - Math.PI);
        if (checkGroundSpot(key, x, z, yaw, { minSelf, minBldg, avoidSidewalkZone })) {
          site[key].push([la, lo, yaw]);
          placed.push([x, z, key]);
        }
      }
    }
  }
}

const MARKET_TARGETS = [
  { id: 'gwangjang-market', k: 4, C: 4, v: 4, q: 2, radius: 190 },
  { id: 'namdaemun-market', k: 4, C: 4, v: 4, q: 2, radius: 190 },
  { id: 'mangwon-market', k: 4, C: 4, v: 4, q: 2, radius: 190 },
  { id: 'tongin-market', k: 4, C: 4, v: 4, q: 2, radius: 190 },
];
for (const mt of MARKET_TARGETS) {
  const site = sitesById.get(mt.id);
  for (const key of ['C', 'v', 'k', 'q']) {
    findGroundSpots(site, key, mt[key], mt.radius, { minSelf: 3.0, minBldg: 0.95 });
  }
}

// Additional storefront chalkboards (`q`) in commercial alleys
for (const [id, want, rad] of [
  ['euljiro-alley', 2, 180],
  ['ikseon-alley', 2, 180],
  ['yeonnam-alley', 2, 220],
  ['seongsu-alley', 2, 220],
]) {
  findGroundSpots(sitesById.get(id), 'q', want, rad, { minSelf: 3.5, minBldg: 0.95 });
}

// ── 2. Alleys & Storefronts: Euljiro Hero Wall Trio (`i`, `x`, `m`) + 6 Alley Hubs ──
{
  const eul = sitesById.get('euljiro-alley');
  const edges = collectWallEdges(eul, 200, { minH: 4.5, maxH: 20.0, minLen: 8.0 });
  let found = false;
  for (const c of edges) {
    if (found) break;
    // Avoid placeFacade midpoint (t=0.5) on walls >= 5.4m by choosing a cluster strictly on one side or well away
    const ts = c.L >= 12.5
      ? [0.12, 0.12 + 2.45 / c.L, 0.12 + 4.9 / c.L]
      : [0.16, 0.16 + 2.45 / c.L, 0.84];
    if (ts.some(t => t < 0.08 || t > 0.92)) continue;
    if (c.L >= 5.4 && ts.some(t => Math.abs((t - 0.5) * c.L) < 1.8)) continue;
    const pI = checkWallSpot('i', c, ts[0], { minSelf: 2.4 });
    if (!pI) continue;
    const pX = checkWallSpot('x', c, ts[1], { minSelf: 2.4 });
    if (!pX || Math.hypot(pI.wx - pX.wx, pI.wz - pX.wz) < 2.35) continue;
    const pM = checkWallSpot('m', c, ts[2], { minSelf: 2.4 });
    if (!pM || Math.hypot(pM.wx - pI.wx, pM.wz - pI.wz) < 2.35 || Math.hypot(pM.wx - pX.wx, pM.wz - pX.wz) < 2.35) continue;

    eul.i.push(pI.entry); placed.push([pI.wx, pI.wz, 'i']);
    eul.x.push(pX.entry); placed.push([pX.wx, pX.wz, 'x']);
    eul.m.push(pM.entry); placed.push([pM.wx, pM.wz, 'm']);
    found = true;
    console.log(`[hero-alley-wall] Euljiro Alley wall trio (i, x, m) on L=${c.L.toFixed(1)}m facade at (${pX.la}, ${pX.lo}) yaw=${pX.yaw}`);
  }
}

const ALLEY_WALL_TARGETS = [
  { id: 'euljiro-alley', x: 3, i: 3, m: 3, radius: 220 },
  { id: 'ikseon-alley', x: 3, i: 3, m: 3, radius: 200 },
  { id: 'yeonnam-alley', x: 3, i: 3, m: 3, radius: 240 },
  { id: 'seongsu-alley', x: 3, i: 3, m: 3, radius: 240 },
  { id: 'hannam-alley', x: 3, i: 3, m: 3, radius: 240 },
  { id: 'myeongdong-plaza', x: 1, i: 1, m: 2, radius: 240 },
];

for (const at of ALLEY_WALL_TARGETS) {
  const site = sitesById.get(at.id);
  const edges = collectWallEdges(site, at.radius, { minH: 4.0, maxH: 24.0, minLen: 3.5 });
  for (const key of ['i', 'x', 'm']) {
    for (const c of edges) {
      if (site[key].length >= at[key]) break;
      let t;
      if (c.L < 5.35) t = 0.5;
      else if (c.L >= 7.5) t = key === 'i' ? 0.22 : key === 'x' ? 0.76 : 0.26;
      else continue;
      const hit = checkWallSpot(key, c, t, { minSelf: 4.5 });
      if (hit) {
        site[key].push(hit.entry);
        placed.push([hit.wx, hit.wz, key]);
      }
    }
  }
}

// ── 3. Parks, Han River, Streams & Trails (`j`, `y`, `z`, `B`, `D`) ──
// Hero cluster in Seoul Forest anchored right next to Wave 16 drinking fountain `f` & parallel bars `p`!
{
  const sf = sitesById.get('seoul-forest');
  const f0 = sf.f[0]; // [37.5443, 127.03804, 0]
  const anchorX = toX(f0[1]), anchorZ = toZ(f0[0]);
  let found = false;
  for (let rad = 3.5; rad <= 22 && !found; rad += 1.5) {
    for (let i = 0; i < 24 && !found; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const bx = anchorX + Math.cos(ang) * rad, bz = anchorZ + Math.sin(ang) * rad;
      const baseYaw = -0.35;
      const cos = Math.cos(baseYaw), sin = Math.sin(baseYaw);
      const layout = [
        ['j', 0, 0, baseYaw],
        ['z', 3.1, -0.4, baseYaw + 0.3],
        ['B', -3.2, 0.8, baseYaw],
        ['D', 2.2, 2.5, baseYaw - 0.2],
      ];
      const pts = layout.map(([k, lx, lz, yw]) => {
        const rx = bx + lx * cos + lz * sin, rz = bz - lx * sin + lz * cos;
        const la = r6(toLat(rz)), lo = r6(toLon(rx));
        return [k, la, lo, toX(lo), toZ(la), r2(yw)];
      });
      let ok = true;
      for (const [k, , , wx, wz, yw] of pts) {
        if (!checkGroundSpot(k, wx, wz, yw, { minSelf: 2.4, minBldg: 1.5, avoidSidewalkZone: true })) {
          ok = false; break;
        }
      }
      if (ok) {
        for (const [k, la, lo, wx, wz, yw] of pts) {
          sf[k].push([la, lo, yw]);
          placed.push([wx, wz, k]);
        }
        found = true;
        console.log(`[hero-park] Seoul Forest cluster (j, z, B, D) near f/p at (${r6(toLat(bz))}, ${r6(toLon(bx))}) distFromF=${rad.toFixed(1)}m`);
      }
    }
  }
}

const PARK_STREAM_TRAIL_TARGETS = [
  { id: 'seoul-forest', j: 3, y: 2, z: 2, B: 3, D: 2, radius: 230 },
  { id: 'yeouido-park', j: 3, y: 0, z: 2, B: 2, D: 2, radius: 230 },
  { id: 'olympic-park', j: 3, y: 0, z: 2, B: 2, D: 2, radius: 240 },
  { id: 'boramae-park', j: 2, y: 0, z: 2, B: 2, D: 2, radius: 220 },
  { id: 'children-grand', j: 2, y: 0, z: 1, B: 2, D: 2, radius: 220 },
  { id: 'dream-forest', j: 1, y: 1, z: 0, B: 0, D: 1, radius: 220 },
  { id: 'yeouido-hanriver', j: 1, y: 0, z: 1, B: 0, D: 0, radius: 200 },
  { id: 'banpo-hanriver', j: 1, y: 0, z: 1, B: 0, D: 0, radius: 200 },
  { id: 'ttukseom-hanriver', j: 0, y: 0, z: 1, B: 0, D: 0, radius: 200 },
  { id: 'cheonggyecheon', j: 0, y: 0, z: 1, B: 2, D: 1, radius: 260 },
  { id: 'yangjaecheon', j: 0, y: 1, z: 2, B: 2, D: 2, radius: 260 },
  { id: 'namsan-trail', j: 0, y: 3, z: 0, B: 0, D: 0, radius: 200 },
  { id: 'inwangsan-trail', j: 0, y: 2, z: 0, B: 0, D: 0, radius: 200 },
  { id: 'bukhansan-trail', j: 0, y: 2, z: 0, B: 0, D: 0, radius: 220 },
  { id: 'gwanaksan-trail', j: 0, y: 2, z: 0, B: 0, D: 0, radius: 220 },
  { id: 'dobongsan-trail', j: 0, y: 2, z: 0, B: 0, D: 0, radius: 220 },
];

for (const pt of PARK_STREAM_TRAIL_TARGETS) {
  const site = sitesById.get(pt.id);
  const anchors = [];
  if (site.f.length) anchors.push([toX(site.f[0][1]), toZ(site.f[0][0])]);
  if (site.d.length) anchors.push([toX(site.d[0][1]), toZ(site.d[0][0])]);
  anchors.push([toX(site.c[1]), toZ(site.c[0])]);
  for (const key of ['j', 'B', 'z', 'D', 'y']) {
    if (pt[key] > site[key].length) {
      findGroundSpots(site, key, pt[key], pt.radius, { anchors, minSelf: 4.5, minBldg: 1.4 });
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
console.log(`Wrote ${outPath} (${finalSites.length} sites):`);
console.log(`  Wave 16 (6 GLBs): ${w16Total}`, Object.fromEntries(WAVE16_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 20 Batch 2 (10 GLBs): ${b2Total}`, Object.fromEntries(BATCH2_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 21 Batch 3 (12 GLBs): ${b3Total}`, Object.fromEntries(BATCH3_KEYS.map(k => [k, totals[k]])));
console.log(`  Grand Total (28 GLBs): ${w16Total + b2Total + b3Total}`);
