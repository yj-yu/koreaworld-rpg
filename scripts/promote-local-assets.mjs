// Wave 22 Batch 4: Deterministic placement & exhaustive conflict-audit script
// Promotes 12 verified Korean alley, parking, stream, trail & park Blender GLBs (slots 71..82)
// into public/data/seoul-community-props.json while preserving ALL 424 existing
// (85 Wave 16 + 151 Batch 2 + 188 Batch 3) instances 100% verbatim.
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
const PRESERVED_KEYS = [...WAVE16_KEYS, ...BATCH2_KEYS, ...BATCH3_KEYS];
const BATCH4_KEYS = ['F', 'S', 'K', 'H', 'R', 'P', 'G', 'W', 'U', 'L', 'T', 'M'];
const ALL_KEYS = [...PRESERVED_KEYS, ...BATCH4_KEYS];

const SPECS = {
  // 1. Korean Alleys & Wall-Mounted Infrastructure
  // Note: seoul-alley-mirror-illustrative.glb is 3-primitive PBR without COLOR_0 (incompatible with glb-lite),
  // so slot 71 promotes seoul-facade-downspout-illustrative (712 tris, 1-prim vertex-colored Korean alley downspout).
  F: { slot: 71, file: 'seoul-facade-downspout-illustrative', hx: 0.08, hz: 0.12, rS: 0.10, maxSlope: 0.12, mode: 'wall', backZ: 0, yOff: 0 },
  S: { slot: 72, file: 'seoul-alley-service-box-illustrative', hx: 0.19, hz: 0.09, rS: 0.18, maxSlope: 0.12, mode: 'wall', backZ: 0, yOff: 1.55 },
  K: { slot: 73, file: 'seoul-alley-conduit-illustrative', hx: 0.36, hz: 0.04, rS: 0.20, maxSlope: 0.12, mode: 'wall', backZ: 0, yOff: 1.85 },
  H: { slot: 74, file: 'seoul-hose-bib-illustrative', hx: 0.05, hz: 0.06, rS: 0.08, maxSlope: 0.12, mode: 'wall', backZ: 0, yOff: 0.58 },
  R: { slot: 75, file: 'seoul-hose-reel-illustrative', hx: 0.23, hz: 0.19, rS: 0.22, maxSlope: 0.12, mode: 'wall', backZ: 0, yOff: 0.92 },
  // 2. Korean Urban Streets & Parking
  P: { slot: 76, file: 'seoul-parking-hoop-illustrative', hx: 0.44, hz: 0.08, rS: 0.43, maxSlope: 0.06, mode: 'ground', yOff: 0 },
  G: { slot: 77, file: 'seoul-parking-corner-guard-illustrative', hx: 0.09, hz: 0.09, rS: 0.08, maxSlope: 0.06, mode: 'corner', yOff: 0 },
  W: { slot: 78, file: 'seoul-wheel-stop-illustrative', hx: 0.38, hz: 0.09, rS: 0.37, maxSlope: 0.06, mode: 'ground', yOff: 0 },
  U: { slot: 79, file: 'seoul-utility-cover-illustrative', hx: 0.36, hz: 0.36, rS: 0.36, maxSlope: 0.025, mode: 'ground', yOff: 0.025 },
  // 3. Seoul Streams, Trails & Neighborhood Parks
  L: { slot: 80, file: 'seoul-stream-path-light-illustrative', hx: 0.11, hz: 0.12, rS: 0.11, maxSlope: 0.06, mode: 'ground', yOff: 0 },
  T: { slot: 81, file: 'seoul-trail-rope-barrier-illustrative', hx: 0.82, hz: 0.07, rS: 0.80, maxSlope: 0.06, mode: 'ground', yOff: 0 },
  M: { slot: 82, file: 'park-scoreboard-illustrative', hx: 0.33, hz: 0.14, rS: 0.32, maxSlope: 0.06, mode: 'ground', yOff: 0 },
};

// Keep Track 2 A49-A50 hero zones clear of any new Batch 4 props
const inTrack2Exclusion = (la, lo) =>
  (la >= 37.570 && la <= 37.574 && lo >= 126.974 && lo <= 126.979) ||
  (la >= 37.527 && la <= 37.529 && lo >= 127.039 && lo <= 127.041);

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

// Preserve ALL 424 existing placements (85 Wave 16 + 151 Batch 2 + 188 Batch 3) 100% verbatim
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
  for (const k of BATCH4_KEYS) copy[k] = [];
  sites.push(copy);
  sitesById.set(copy.id, copy);
}

const CORNER_LOCAL_PTS = [
  [0, 0],
  [0.08, 0],
  [0.08, 0.022],
  [0, -0.08],
  [-0.022, -0.08],
  [-0.022, 0.022],
];

function footprintPts(x, z, yaw, spec) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  if (spec.mode === 'corner') {
    return CORNER_LOCAL_PTS.map(([lx, lz]) => [x + lx * cos + lz * sin, z - lx * sin + lz * cos]);
  }
  const { hx, hz } = spec;
  if (spec.mode === 'wall') {
    return [
      [x, z],
      [x + hx * cos + 0.01 * sin, z - hx * sin + 0.01 * cos],
      [x - hx * cos + 0.01 * sin, z + hx * sin + 0.01 * cos],
      [x + hx * cos + (2 * hz) * sin, z - hx * sin + (2 * hz) * cos],
      [x - hx * cos + (2 * hz) * sin, z + hx * sin + (2 * hz) * cos],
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
  if (inTrack2Exclusion(la, lo)) return false;
  const spec = SPECS[key];
  const pts = footprintPts(x, z, yaw, spec);
  const hs = pts.map(([px, pz]) => heightAt(px, pz));
  const minH = Math.min(...hs), maxH = Math.max(...hs);
  if (maxH - minH > spec.maxSlope) return false;
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const h0 = heightAt(x, z), h1 = heightAt(x + cos * spec.rS, z - sin * spec.rS), h2 = heightAt(x - cos * spec.rS, z + sin * spec.rS);
  const yPlaced = Math.min(h0, h1, h2) - 0.015;
  if (yPlaced > minH + 0.005) return false;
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
  if (tAlong * c.L < 0.65 || (1 - tAlong) * c.L < 0.65) return null;
  const wx0 = c.ax + c.ex * tAlong, wz0 = c.az + c.ez * tAlong;
  const standoff = (spec.backZ || 0) + 0.02;
  const rawX = wx0 + c.nx * standoff, rawZ = wz0 + c.nz * standoff;
  const la = r7(toLat(rawZ)), lo = r7(toLon(rawX));
  if (inTrack2Exclusion(la, lo)) return null;
  const wx = toX(lo), wz = toZ(la);
  const yaw = r2(Math.atan2(c.nx, c.nz));
  if (pip(wx, wz, c.P)) return null;
  if (polyEdgeDist(wx, wz, c.P) > 0.035) return null;

  const pts = footprintPts(wx, wz, yaw, spec);
  if (pts.some(([px, pz]) => pip(px, pz, c.P))) return null;
  const hs = pts.map(([px, pz]) => heightAt(px, pz));
  if (Math.max(...hs) - Math.min(...hs) > spec.maxSlope) return null;

  if (nearExistingOrSelf(wx, wz, minSelf, minBake, minTree)) return null;
  const localChunks = getNearbyChunks(wx, wz, 45);

  // Ensure open walkway in front of wall along outward normal
  for (const d of [0.25, 0.7, 1.3, 1.9]) {
    const fx = wx + c.nx * d, fz = wz + c.nz * d;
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

function checkCornerSpot(c, { minSelf = 2.4, minTree = 2.55, minBake = 3.55 } = {}) {
  const spec = SPECS.G;
  const standoff = 0.022;
  const rawX = c.vx + c.outX * standoff, rawZ = c.vz + c.outZ * standoff;
  const la = r7(toLat(rawZ)), lo = r7(toLon(rawX));
  if (inTrack2Exclusion(la, lo)) return null;
  const wx = toX(lo), wz = toZ(la);
  const yaw = c.yaw;
  if (pip(wx, wz, c.P)) return null;
  if (polyEdgeDist(wx, wz, c.P) > 0.035) return null;

  const pts = footprintPts(wx, wz, yaw, spec);
  if (pts.some(([px, pz]) => pip(px, pz, c.P))) return null;
  const hs = pts.map(([px, pz]) => heightAt(px, pz));
  const minH = Math.min(...hs), maxH = Math.max(...hs);
  if (maxH - minH > spec.maxSlope) return null;

  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const h0 = heightAt(wx, wz), h1 = heightAt(wx + cos * spec.rS, wz - sin * spec.rS), h2 = heightAt(wx - cos * spec.rS, wz + sin * spec.rS);
  const yPlaced = Math.min(h0, h1, h2) - 0.015;
  if (yPlaced > minH + 0.005) return null;

  if (nearExistingOrSelf(wx, wz, minSelf, minBake, minTree)) return null;
  const localChunks = getNearbyChunks(wx, wz, 45);

  for (const d of [0.35, 0.9, 1.6]) {
    const fx = wx + c.outX * d, fz = wz + c.outZ * d;
    if (coverAt(fx, fz) === 3 || lms.some(l => inHeroLandmarkExclusion(l, fx, fz, 2.5)) || zones.some(p => pip(fx, fz, p))) return null;
    if (hitsAnyBldg(fx, fz, localChunks, 0.0, null)) return null;
  }

  for (const [px, pz] of pts) {
    if (coverAt(px, pz) === 3 || lms.some(l => inHeroLandmarkExclusion(l, px, pz, 2.5)) || zones.some(p => pip(px, pz, p))) return null;
    if (hitsAnyBldg(px, pz, localChunks, 1.1, c.b)) return null;
    if (!roadClearance(px, pz, localChunks, { carPad: 1.4, bridgePad: 4.5, avoidSidewalkZone: true })) return null;
  }

  return { entry: [la, lo, yaw], wx, wz, la, lo, yaw };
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

function collectConvexCorners(site, radius, { minH = 4.0, maxH = 24.0, minEdgeLen = 3.0 } = {}) {
  const sx = toX(site.c[1]), sz = toZ(site.c[0]);
  const chunks = getNearbyChunks(sx, sz, radius + 50);
  const out = [];
  for (const dec of chunks) {
    for (const b of dec.buildings) {
      if (b.h < minH || b.h > maxH || (b.flags & 1)) continue;
      const P = b.pts, n = P.length >> 1;
      if (n < 4) continue;
      const bcx = (b.x0 + b.x1) * 0.5, bcz = (b.z0 + b.z1) * 0.5;
      const distC = Math.hypot(bcx - sx, bcz - sz);
      if (distC > radius) continue;
      for (let i = 0; i < n; i++) {
        const ip = (i - 1 + n) % n, inx = (i + 1) % n;
        const vx = P[i * 2], vz = P[i * 2 + 1];
        const e1x = P[inx * 2] - vx, e1z = P[inx * 2 + 1] - vz;
        const e2x = P[ip * 2] - vx, e2z = P[ip * 2 + 1] - vz;
        const L1 = Math.hypot(e1x, e1z), L2 = Math.hypot(e2x, e2z);
        if (L1 < minEdgeLen || L2 < minEdgeLen) continue;
        const u1x = e1x / L1, u1z = e1z / L1, u2x = e2x / L2, u2z = e2z / L2;
        if (Math.abs(u1x * u2x + u1z * u2z) > 0.06) continue; // ~90 deg corner
        const inX = u1x + u2x, inZ = u1z + u2z, inL = Math.hypot(inX, inZ);
        if (inL < 0.5) continue;
        const dirInX = inX / inL, dirInZ = inZ / inL;
        if (!pip(vx + dirInX * 0.25, vz + dirInZ * 0.25, P)) continue;
        if (pip(vx - dirInX * 0.25, vz - dirInZ * 0.25, P)) continue;
        const cross = u1x * u2z - u1z * u2x;
        const uxX = cross < 0 ? u1x : u2x, uxZ = cross < 0 ? u1z : u2z;
        const yaw = r2(Math.atan2(-uxZ, uxX));
        out.push({ b, P, vx, vz, outX: -dirInX, outZ: -dirInZ, uxX, uxZ, yaw, distC });
      }
    }
  }
  out.sort((a, b) => a.distC - b.distC);
  return out;
}

function findGroundSpots(site, key, want, radius, { anchors = null, minSelf = 3.2, minBldg = 1.0, avoidSidewalkZone = true } = {}) {
  const spec = SPECS[key];
  const origins = anchors && anchors.length ? anchors : [[toX(site.c[1]), toZ(site.c[0])]];
  for (const [ox, oz] of origins) {
    if (site[key].length >= want) break;
    for (let rad = 5; rad <= radius && site[key].length < want; rad += 4.2) {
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

// ── 1. Korean Alleys & Wall-Mounted Infrastructure (F, S, K, H, R) ──
// Hero 5-prop sunlit wall showcase across alley hubs on a single long facade
{
  const heroKeys = ['F', 'S', 'K', 'H', 'R'];
  const allEdges = [];
  for (const siteId of ['seongsu-alley', 'euljiro-alley', 'yeonnam-alley', 'ikseon-alley']) {
    const site = sitesById.get(siteId);
    for (const c of collectWallEdges(site, 240, { minH: 4.5, maxH: 20.0, minLen: 13.5 })) {
      allEdges.push({ siteId, site, c });
    }
  }
  allEdges.sort((a, b) => (a.c.nz > 0.35 ? 0 : 1) - (b.c.nz > 0.35 ? 0 : 1) || a.c.distC - b.c.distC);
  let found = false;
  for (const { siteId, site, c } of allEdges) {
    if (found) break;
    const startOff = 1.2;
    const step = 2.4;
    const ts = heroKeys.map((_, idx) => (startOff + idx * step) / c.L);
    if (ts[ts.length - 1] > 0.94) continue;
    if (ts.some(t => Math.abs((t - 0.5) * c.L) < 1.6)) continue;
    const hits = [];
    let ok = true;
    for (let i = 0; i < heroKeys.length; i++) {
      const hit = checkWallSpot(heroKeys[i], c, ts[i], { minSelf: 2.35 });
      if (!hit) { ok = false; break; }
      if (hits.some(h => Math.hypot(h.wx - hit.wx, h.wz - hit.wz) < 2.35)) { ok = false; break; }
      hits.push({ key: heroKeys[i], ...hit });
    }
    if (ok) {
      for (const h of hits) {
        site[h.key].push(h.entry);
        placed.push([h.wx, h.wz, h.key]);
      }
      found = true;
      console.log(`[hero-b4-wall] ${siteId} 5-prop alley wall (F,S,K,H,R) on L=${c.L.toFixed(1)}m nz=${c.nz.toFixed(2)} at (${hits[2].la}, ${hits[2].lo}) yaw=${hits[2].yaw}`);
    }
  }
}

const ALLEY_WALL_B4 = [
  { id: 'euljiro-alley', F: 3, S: 3, K: 3, H: 3, R: 3, radius: 240 },
  { id: 'ikseon-alley', F: 3, S: 3, K: 3, H: 3, R: 3, radius: 220 },
  { id: 'yeonnam-alley', F: 3, S: 3, K: 3, H: 3, R: 3, radius: 250 },
  { id: 'seongsu-alley', F: 3, S: 3, K: 3, H: 3, R: 3, radius: 250 },
  { id: 'hannam-alley', F: 2, S: 2, K: 2, H: 2, R: 2, radius: 250 },
  { id: 'myeongdong-plaza', F: 1, S: 1, K: 1, H: 1, R: 1, radius: 250 },
];
const WALL_T = { F: 0.16, S: 0.28, K: 0.72, H: 0.84, R: 0.22 };

for (const at of ALLEY_WALL_B4) {
  const site = sitesById.get(at.id);
  const edges = collectWallEdges(site, at.radius, { minH: 4.0, maxH: 24.0, minLen: 3.5 });
  for (const key of ['F', 'S', 'K', 'H', 'R']) {
    for (const c of edges) {
      if (site[key].length >= at[key]) break;
      const t = c.L < 5.35 ? 0.5 : (c.L >= 7.5 ? WALL_T[key] : -1);
      if (t < 0) continue;
      const hit = checkWallSpot(key, c, t, { minSelf: 4.5 });
      if (hit) {
        site[key].push(hit.entry);
        placed.push([hit.wx, hit.wz, key]);
      }
    }
  }
}

// ── 2. Korean Urban Streets & Parking (G, P, W, U) ──
// Hero 4-prop parking/street showcase anchored at a real sunlit 90 deg building corner
{
  const allCorners = [];
  for (const siteId of ['seongsu-alley', 'euljiro-alley', 'yeonnam-alley', 'gangnam-plaza', 'yeouido-plaza', 'hannam-alley']) {
    const site = sitesById.get(siteId);
    for (const c of collectConvexCorners(site, 250, { minH: 4.0, maxH: 24.0, minEdgeLen: 3.5 })) {
      allCorners.push({ siteId, site, c });
    }
  }
  allCorners.sort((a, b) => (a.c.outZ > 0.2 ? 0 : 1) - (b.c.outZ > 0.2 ? 0 : 1) || a.c.distC - b.c.distC);
  const candidateLayouts = [
    [['P', 0.0, 2.75, 0], ['W', 2.45, 2.55, 0], ['U', -1.85, 3.85, 0.35]],
    [['P', -1.2, 2.7, 0], ['W', 1.35, 2.7, 0], ['U', 0.0, 5.1, 0.2]],
    [['P', 1.8, 2.6, 0], ['W', 4.3, 2.6, 0], ['U', 2.9, 5.0, 0.2]],
    [['P', -1.8, 2.6, 0], ['W', -4.3, 2.6, 0], ['U', -2.9, 5.0, 0.2]],
  ];
  let found = false;
  for (const { siteId, site, c } of allCorners) {
    if (found) break;
    const gHit = checkCornerSpot(c, { minSelf: 2.4 });
    if (!gHit) continue;
    const baseYaw = r2(Math.atan2(c.outX, c.outZ));
    const cos = Math.cos(baseYaw), sin = Math.sin(baseYaw);
    for (const layout of candidateLayouts) {
      if (found) break;
      const gPts = [];
      let ok = true;
      for (const [k, lx, lz, dYaw] of layout) {
        const yw = r2(baseYaw + dYaw);
        const rx = gHit.wx + lx * cos + lz * sin, rz = gHit.wz - lx * sin + lz * cos;
        const la = r6(toLat(rz)), lo = r6(toLon(rx));
        const wx = toX(lo), wz = toZ(la);
        if (Math.hypot(wx - gHit.wx, wz - gHit.wz) < 2.35) { ok = false; break; }
        if (gPts.some(p => Math.hypot(wx - p.wx, wz - p.wz) < 2.35)) { ok = false; break; }
        if (!checkGroundSpot(k, wx, wz, yw, { minSelf: 2.35, minBldg: 0.95, avoidSidewalkZone: true })) { ok = false; break; }
        const spec = SPECS[k];
        gPts.push({ key: k, wx, wz, entry: spec.yOff ? [la, lo, yw, spec.yOff] : [la, lo, yw] });
      }
      if (ok) {
        site.G.push(gHit.entry); placed.push([gHit.wx, gHit.wz, 'G']);
        for (const p of gPts) { site[p.key].push(p.entry); placed.push([p.wx, p.wz, p.key]); }
        found = true;
        console.log(`[hero-b4-parking] ${siteId} 4-prop corner+parking (G,P,W,U) at (${gHit.la}, ${gHit.lo}) outZ=${c.outZ.toFixed(2)}`);
      }
    }
  }
}

const CORNER_TARGETS = [
  { id: 'seongsu-alley', G: 3, radius: 250 },
  { id: 'euljiro-alley', G: 3, radius: 240 },
  { id: 'ikseon-alley', G: 2, radius: 220 },
  { id: 'yeonnam-alley', G: 2, radius: 250 },
  { id: 'hannam-alley', G: 2, radius: 250 },
  { id: 'myeongdong-plaza', G: 1, radius: 250 },
  { id: 'gangnam-plaza', G: 2, radius: 250 },
];
for (const ct of CORNER_TARGETS) {
  const site = sitesById.get(ct.id);
  const corners = collectConvexCorners(site, ct.radius, { minH: 4.0, maxH: 24.0, minEdgeLen: 3.0 });
  for (const c of corners) {
    if (site.G.length >= ct.G) break;
    const hit = checkCornerSpot(c, { minSelf: 4.5 });
    if (hit) {
      site.G.push(hit.entry);
      placed.push([hit.wx, hit.wz, 'G']);
    }
  }
}

const URBAN_PARKING_TARGETS = [
  { id: 'seongsu-alley', P: 3, W: 3, U: 2, radius: 240 },
  { id: 'euljiro-alley', P: 3, W: 3, U: 2, radius: 240 },
  { id: 'ikseon-alley', P: 2, W: 2, U: 2, radius: 220 },
  { id: 'yeonnam-alley', P: 2, W: 2, U: 2, radius: 240 },
  { id: 'hannam-alley', P: 2, W: 2, U: 2, radius: 240 },
  { id: 'gangnam-plaza', P: 2, W: 2, U: 2, radius: 240 },
  { id: 'yeouido-plaza', P: 1, W: 1, U: 1, radius: 240 },
  { id: 'gwangjang-market', P: 0, W: 0, U: 1, radius: 200 },
  { id: 'namdaemun-market', P: 0, W: 0, U: 1, radius: 200 },
];
for (const ut of URBAN_PARKING_TARGETS) {
  const site = sitesById.get(ut.id);
  for (const key of ['P', 'W', 'U']) {
    if (ut[key] > site[key].length) {
      findGroundSpots(site, key, ut[key], ut.radius, { minSelf: 3.5, minBldg: 0.95 });
    }
  }
}

// ── 3. Seoul Streams, Trails & Neighborhood Parks (L, T, M) ──
// Hero 3-prop park/stream/trail cluster in Seoul Forest on flat open lawn/path
{
  const sf = sitesById.get('seoul-forest');
  const cx0 = toX(sf.c[1]), cz0 = toZ(sf.c[0]);
  let found = false;
  for (let rad = 10; rad <= 120 && !found; rad += 4) {
    const steps = Math.max(16, Math.round(rad * 0.9));
    for (let i = 0; i < steps && !found; i++) {
      const ang = (i / steps) * Math.PI * 2;
      const bx = cx0 + Math.cos(ang) * rad, bz = cz0 + Math.sin(ang) * rad;
      const baseYaw = 0.25;
      const cos = Math.cos(baseYaw), sin = Math.sin(baseYaw);
      const layout = [
        ['T', 0, 0, baseYaw],
        ['L', -2.55, 0.55, baseYaw],
        ['M', 2.65, 0.45, r2(baseYaw - 0.15)],
      ];
      const pts = layout.map(([k, lx, lz, yw]) => {
        const rx = bx + lx * cos + lz * sin, rz = bz - lx * sin + lz * cos;
        const la = r6(toLat(rz)), lo = r6(toLon(rx));
        return [k, la, lo, toX(lo), toZ(la), yw];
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
        console.log(`[hero-b4-park] seoul-forest 3-prop stream+trail+park (L,T,M) at (${r6(toLat(bz))}, ${r6(toLon(bx))})`);
      }
    }
  }
}

const STREAM_TRAIL_PARK_B4 = [
  { id: 'cheonggyecheon', L: 4, T: 0, M: 0, radius: 280 },
  { id: 'yangjaecheon', L: 4, T: 0, M: 0, radius: 280 },
  { id: 'yeouido-hanriver', L: 2, T: 0, M: 0, radius: 220 },
  { id: 'banpo-hanriver', L: 2, T: 0, M: 0, radius: 220 },
  { id: 'seoul-forest', L: 2, T: 2, M: 3, radius: 240 },
  { id: 'yeouido-park', L: 1, T: 0, M: 3, radius: 240 },
  { id: 'olympic-park', L: 0, T: 0, M: 3, radius: 250 },
  { id: 'boramae-park', L: 0, T: 0, M: 2, radius: 240 },
  { id: 'children-grand', L: 0, T: 0, M: 2, radius: 240 },
  { id: 'dream-forest', L: 0, T: 2, M: 2, radius: 240 },
  { id: 'namsan-trail', L: 0, T: 3, M: 0, radius: 220 },
  { id: 'inwangsan-trail', L: 0, T: 2, M: 0, radius: 220 },
  { id: 'bukhansan-trail', L: 0, T: 2, M: 0, radius: 240 },
  { id: 'gwanaksan-trail', L: 0, T: 2, M: 0, radius: 240 },
  { id: 'dobongsan-trail', L: 0, T: 2, M: 0, radius: 240 },
];

for (const pt of STREAM_TRAIL_PARK_B4) {
  const site = sitesById.get(pt.id);
  const anchors = [];
  if (site.f.length) anchors.push([toX(site.f[0][1]), toZ(site.f[0][0])]);
  if (site.d.length) anchors.push([toX(site.d[0][1]), toZ(site.d[0][0])]);
  anchors.push([toX(site.c[1]), toZ(site.c[0])]);
  for (const key of ['L', 'T', 'M']) {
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
const b4Total = BATCH4_KEYS.reduce((a, k) => a + totals[k], 0);
console.log(`Wrote ${outPath} (${finalSites.length} sites):`);
console.log(`  Wave 16 (6 GLBs): ${w16Total}`, Object.fromEntries(WAVE16_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 20 Batch 2 (10 GLBs): ${b2Total}`, Object.fromEntries(BATCH2_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 21 Batch 3 (12 GLBs): ${b3Total}`, Object.fromEntries(BATCH3_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 22 Batch 4 (12 GLBs): ${b4Total}`, Object.fromEntries(BATCH4_KEYS.map(k => [k, totals[k]])));
console.log(`  Grand Total (40 GLBs): ${w16Total + b2Total + b3Total + b4Total}`);
