// Wave 27 Batch 9: Deterministic placement & exhaustive conflict-audit script
// Promotes 5 verified Push 75 & unpromoted Korean market, service-yard & transit Blender GLBs (slots 119..123)
// into public/data/seoul-community-props.json while preserving ALL 1,146 existing
// (85 Wave 16 + 151 Batch 2 + 188 Batch 3 + 180 Batch 4 + 182 Batch 5 + 120 Batch 6 + 120 Batch 7 + 120 Batch 8) instances 100% verbatim.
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
const PRESERVED_KEYS = [...WAVE16_KEYS, ...BATCH2_KEYS, ...BATCH3_KEYS, ...BATCH4_KEYS, ...BATCH5_KEYS, ...BATCH6_KEYS, ...BATCH7_KEYS, ...BATCH8_KEYS];
const BATCH9_KEYS = ['M9', 'H9', 'T9', 'G9', 'B9'];
const ALL_KEYS = [...PRESERVED_KEYS, ...BATCH9_KEYS];

const SPECS = {
  M9: { slot: 119, file: 'market-trestle-illustrative',                        hx: 0.45, hz: 0.25, rS: 0.44, maxSlope: 0.025, mode: 'ground', minY: 0, yOff: 0,    selfR: 2.5 },
  H9: { slot: 120, file: 'seoul-roof-access-hatch-illustrative-pintle-hinges', hx: 0.50, hz: 0.55, rS: 0.50, maxSlope: 0.025, mode: 'ground', minY: 0, yOff: 0,    selfR: 2.8 },
  T9: { slot: 121, file: 'seoul-rooftop-turbine-illustrative-lapped-neck',     hx: 0.26, hz: 0.26, rS: 0.26, maxSlope: 0.025, mode: 'ground', minY: 0, yOff: 0,    selfR: 2.5 },
  G9: { slot: 122, file: 'seoul-roof-gooseneck-illustrative',                  hx: 0.40, hz: 0.18, rS: 0.35, maxSlope: 0.025, mode: 'ground', minY: 0, yOff: 0,    selfR: 2.5 },
  B9: { slot: 123, file: 'seoul-bus-terminal-illustrative',                    hx: 0.52, hz: 0.08, rS: 0.50, maxSlope: 0.12,  mode: 'wall',   backZ: 0.075, frontZ: 0.075, minY: 0, yOff: 1.95, selfR: 2.6 },
};

const man = readJson('public/chunks/manifest.json');
const { lat: LAT, lon: LON, kx, kz } = man.origin;
const toX = lo => (lo - LON) * kx;
const toZ = la => (LAT - la) * kz;
const toLon = x => LON + x / kx;
const toLat = z => LAT - z / kz;

// Wave 25 + Wave 26 + Wave 27 Track 1 hero exclusion zones (+5m placement safety margin)
// W25: A57 Lotte Hotel Jamsil r=130m, A58 Sarang Church Seocho r=90m, A59 Shinsegae Main Store Myeongdong r=90m
// W26: A60 Kyobo Gwanghwamun r=85m, A61 Bank of Korea Museum r=85m, A62 Jongno Tower r=85m
// W27: A63 Seodaemun Prison r=110m, A64 Samsung Seocho r=110m, A65 KBS Yeouido r=110m
const HERO_EXCLUSIONS = [
  { id: 'A57', x: toX(127.0992),  z: toZ(37.5117),  r: 135 },
  { id: 'A58', x: toX(127.0079),  z: toZ(37.4910),  r: 95 },
  { id: 'A59', x: toX(126.9810),  z: toZ(37.56095), r: 95 },
  { id: 'A60', x: toX(126.97790), z: toZ(37.57095), r: 90 },
  { id: 'A61', x: toX(126.98105), z: toZ(37.56212), r: 90 },
  { id: 'A62', x: toX(126.98350), z: toZ(37.57042), r: 90 },
  { id: 'A63', x: toX(126.9562),  z: toZ(37.5743),  r: 115 },
  { id: 'A64', x: toX(127.0268),  z: toZ(37.4969),  r: 115 },
  { id: 'A65', x: toX(126.9163),  z: toZ(37.5249),  r: 115 },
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

// Preserve ALL 1,146 existing placements (Wave 16 + Batch 2..8) 100% verbatim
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
  for (const k of BATCH9_KEYS) copy[k] = [];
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

// ── Hero 1: Market Folding Trestle Tables (M9) right beside Upgraded Bottom-Rail-Lock Market Shutter (H7) ──
{
  let heroMarketPlaced = false;
  for (const sid of ['gwangjang-market', 'seongsu-alley', 'euljiro-alley', 'namdaemun-market', 'mangwon-market']) {
    if (heroMarketPlaced) break;
    const site = sitesById.get(sid);
    for (const h7 of site.H7 || []) {
      if (heroMarketPlaced) break;
      const [hla, hlo, hyaw] = h7;
      const hx0 = toX(hlo), hz0 = toZ(hla);
      const nx = Math.sin(hyaw), nz = Math.cos(hyaw);
      if (nz < 0.5) continue; // prefer sunlit south-facing shutter wall
      const tx = Math.cos(hyaw), tz = -Math.sin(hyaw);
      // Verify 6m camera corridor in front of shutter is clear of procedural tree trunks
      if ([2.5, 4.5, 6.5].some(d => hasTree(hx0 + nx * d, hz0 + nz * d, 3.0))) continue;
      const picks = [];
      for (const forward of [2.5, 3.0, 3.6, 4.2, 4.8]) {
        for (const side of [-1.4, 1.4, -2.2, 2.2, 0.0, -3.0, 3.0]) {
          if (picks.length >= 2) break;
          const rx = hx0 + nx * forward + tx * side;
          const rz = hz0 + nz * forward + tz * side;
          const la = r6(toLat(rz)), lo = r6(toLon(rx));
          const x = toX(lo), z = toZ(la);
          if (picks.some(p => Math.hypot(x - p.x, z - p.z) < 2.6)) continue;
          const yaw = r2(hyaw);
          if (checkGroundSpot('M9', x, z, yaw, { minSelf: 2.5, minBldg: 0.95, avoidSidewalkZone: true })) {
            picks.push({ la, lo, yaw, x, z, forward, side });
          }
        }
      }
      if (picks.length >= 1) {
        for (const p of picks) {
          site.M9.push([p.la, p.lo, p.yaw]);
          placed.push([p.x, p.z, 'M9', SPECS.M9.selfR]);
        }
        heroMarketPlaced = true;
        console.log(`[hero-b9-market] ${sid} beside upgraded H7=(${hla}, ${hlo}, yaw=${hyaw}):`);
        for (const p of picks) console.log(`  M9=(${p.la}, ${p.lo}, yaw=${p.yaw}) fwd=${p.forward}m side=${p.side}m`);
      }
    }
  }
}

// ── Hero 2: Sunlit Service Yard Pad with Roof Access Hatch (H9), Whirlybird Turbine (T9), Gooseneck Vent (G9) & Wall Bus Terminal (B9) ──
{
  let heroYardPlaced = false;
  for (const sid of ['seongsu-alley', 'euljiro-alley', 'gangnam-plaza', 'yeouido-plaza']) {
    if (heroYardPlaced) break;
    const site = sitesById.get(sid);
    const edges = collectWallEdges(site, 280, { minH: 4.5, maxH: 20.0, minLen: 10.0 });
    edges.sort((a, b) => (a.nz > 0.45 ? 0 : 1) - (b.nz > 0.45 ? 0 : 1) || a.distC - b.distC);
    for (const c of edges) {
      if (heroYardPlaced) break;
      if (c.nz < 0.35) continue;
      // Pick wall position clear of t=0.5 villa entries
      const tCands = c.L >= 12.0 ? [0.22, 0.78] : [0.24, 0.76];
      for (const t of tCands) {
        if (heroYardPlaced) break;
        if (Math.abs((t - 0.5) * c.L) < 2.6) continue;
        const b9Hit = checkWallSpot('B9', c, t, { minSelf: 2.5 });
        if (!b9Hit) continue;
        const tx = c.ex / c.L, tz = c.ez / c.L;
        const wx0 = c.ax + c.ex * t, wz0 = c.az + c.ez * t;
        if ([3.0, 5.5, 8.0].some(d => hasTree(wx0 + c.nx * d, wz0 + c.nz * d, 3.2))) continue;
        const yardKeys = ['H9', 'T9', 'G9'];
        const yardPicks = [];
        const offsets = [
          [2.8, -1.8], [2.8, 0.0], [2.8, 1.8],
          [3.6, -2.4], [3.6, 0.0], [3.6, 2.4],
          [4.6, -2.6], [4.6, 0.0], [4.6, 2.6],
          [5.6, -2.8], [5.6, 0.0], [5.6, 2.8],
          [3.2, -3.4], [3.2, 3.4], [4.2, -1.3], [4.2, 1.3],
        ];
        for (const k of yardKeys) {
          for (const [fwd, side] of offsets) {
            const rx = wx0 + c.nx * fwd + tx * side;
            const rz = wz0 + c.nz * fwd + tz * side;
            const la = r6(toLat(rz)), lo = r6(toLon(rx));
            const x = toX(lo), z = toZ(la);
            if (Math.hypot(x - b9Hit.wx, z - b9Hit.wz) < 2.6) continue;
            if (yardPicks.some(p => Math.hypot(x - p.x, z - p.z) < 2.75)) continue;
            const yaw = r2(Math.atan2(c.nx, c.nz) + (k === 'G9' ? 0.35 : 0));
            if (checkGroundSpot(k, x, z, yaw, { minSelf: 2.6, minBldg: 1.0, avoidSidewalkZone: true })) {
              yardPicks.push({ key: k, la, lo, yaw, x, z, fwd, side });
              break;
            }
          }
        }
        if (yardPicks.length === 3) {
          site.B9.push(b9Hit.entry);
          placed.push([b9Hit.wx, b9Hit.wz, 'B9', SPECS.B9.selfR]);
          for (const p of yardPicks) {
            site[p.key].push([p.la, p.lo, p.yaw]);
            placed.push([p.x, p.z, p.key, SPECS[p.key].selfR]);
          }
          heroYardPlaced = true;
          console.log(`[hero-b9-yard] ${sid} wall L=${c.L.toFixed(1)}m yaw=${b9Hit.yaw} nz=${c.nz.toFixed(2)}:`);
          console.log(`  B9=(${b9Hit.la}, ${b9Hit.lo}, yaw=${b9Hit.yaw}, yOff=${SPECS.B9.yOff})`);
          for (const p of yardPicks) console.log(`  ${p.key}=(${p.la}, ${p.lo}, yaw=${p.yaw}) fwd=${p.fwd}m side=${p.side}m`);
        }
      }
    }
  }
}

// ── 1. Distributed Market Folding Trestle Tables (M9) ──
const MARKET_M9 = [
  { id: 'gwangjang-market', M9: 3, radius: 250 },
  { id: 'namdaemun-market', M9: 3, radius: 250 },
  { id: 'mangwon-market',   M9: 2, radius: 250 },
  { id: 'tongin-market',    M9: 2, radius: 250 },
  { id: 'euljiro-alley',    M9: 2, radius: 260 },
  { id: 'seongsu-alley',    M9: 2, radius: 260 },
  { id: 'ikseon-alley',     M9: 1, radius: 250 },
];
for (const mt of MARKET_M9) {
  const site = sitesById.get(mt.id);
  if (mt.M9 > site.M9.length) findGroundSpots(site, 'M9', mt.M9, mt.radius, { minSelf: 3.4, minBldg: 1.0 });
}

// ── 2. Distributed Service-Yard Roof Access Hatches (H9) ──
const YARD_H9 = [
  { id: 'seongsu-alley', H9: 3, radius: 260 },
  { id: 'euljiro-alley', H9: 3, radius: 260 },
  { id: 'gangnam-plaza', H9: 2, radius: 260 },
  { id: 'yeouido-plaza', H9: 2, radius: 260 },
  { id: 'ikseon-alley',  H9: 2, radius: 250 },
  { id: 'hannam-alley',  H9: 2, radius: 260 },
  { id: 'yeonnam-alley', H9: 1, radius: 260 },
];
for (const ht of YARD_H9) {
  const site = sitesById.get(ht.id);
  if (ht.H9 > site.H9.length) findGroundSpots(site, 'H9', ht.H9, ht.radius, { minSelf: 3.8, minBldg: 1.1 });
}

// ── 3. Distributed Service-Yard Whirlybird Turbines (T9) & Gooseneck Vents (G9) ──
const YARD_VENTS = [
  { id: 'seongsu-alley',    T9: 3, G9: 3, radius: 260 },
  { id: 'euljiro-alley',    T9: 3, G9: 3, radius: 260 },
  { id: 'gwangjang-market', T9: 2, G9: 2, radius: 250 },
  { id: 'gangnam-plaza',    T9: 2, G9: 2, radius: 260 },
  { id: 'ikseon-alley',     T9: 2, G9: 2, radius: 250 },
  { id: 'hannam-alley',     T9: 2, G9: 2, radius: 260 },
  { id: 'yeonnam-alley',    T9: 1, G9: 1, radius: 260 },
];
for (const vt of YARD_VENTS) {
  const site = sitesById.get(vt.id);
  if (vt.T9 > site.T9.length) findGroundSpots(site, 'T9', vt.T9, vt.radius, { minSelf: 3.5, minBldg: 1.0 });
  if (vt.G9 > site.G9.length) findGroundSpots(site, 'G9', vt.G9, vt.radius, { minSelf: 3.5, minBldg: 1.0 });
}

// ── 4. Distributed Wall-Mounted Bus Information Terminals (B9) ──
const WALL_B9 = [
  { id: 'jongno-corridor',  B9: 3, radius: 270 },
  { id: 'gangnam-plaza',    B9: 3, radius: 260 },
  { id: 'euljiro-alley',    B9: 3, radius: 260 },
  { id: 'seongsu-alley',    B9: 2, radius: 260 },
  { id: 'myeongdong-plaza', B9: 2, radius: 260 },
  { id: 'yeouido-plaza',    B9: 2, radius: 260 },
];
for (const wt of WALL_B9) {
  const site = sitesById.get(wt.id);
  if (site.B9.length >= wt.B9) continue;
  const edges = collectWallEdges(site, wt.radius, { minH: 4.5, maxH: 24.0, minLen: 4.0 });
  for (const c of edges) {
    if (site.B9.length >= wt.B9) break;
    const t = (c.L >= 4.0 && c.L < 5.8) ? 0.5 : (c.L >= 11.0 ? 0.22 : -1);
    if (t < 0 || (c.L >= 5.8 && Math.abs((t - 0.5) * c.L) < 3.0 + SPECS.B9.hx)) continue;
    const hit = checkWallSpot('B9', c, t, { minSelf: 3.4 });
    if (hit) {
      site.B9.push(hit.entry);
      placed.push([hit.wx, hit.wz, 'B9', SPECS.B9.selfR]);
    }
  }
}

// Fallback top-up for wall prop B9 if under 15
const WALL_FALLBACK_SITES = ['jongno-corridor', 'gangnam-plaza', 'euljiro-alley', 'seongsu-alley', 'myeongdong-plaza', 'yeouido-plaza', 'gwangjang-market', 'namdaemun-market', 'ikseon-alley', 'yeonnam-alley', 'hannam-alley'];
{
  let cur = sites.reduce((acc, s) => acc + s.B9.length, 0);
  for (const sid of WALL_FALLBACK_SITES) {
    if (cur >= 15) break;
    const site = sitesById.get(sid);
    const edges = collectWallEdges(site, 280, { minH: 4.5, maxH: 24.0, minLen: 4.0 });
    for (const c of edges) {
      if (cur >= 15) break;
      const ts = (c.L >= 4.0 && c.L < 5.8) ? [0.5] : (c.L >= 11.0 ? [0.22, 0.78] : []);
      for (const t of ts) {
        if (cur >= 15) break;
        if (c.L >= 5.8 && Math.abs((t - 0.5) * c.L) < 3.0 + SPECS.B9.hx) continue;
        const hit = checkWallSpot('B9', c, t, { minSelf: 3.0 });
        if (hit) {
          site.B9.push(hit.entry);
          placed.push([hit.wx, hit.wz, 'B9', SPECS.B9.selfR]);
          cur++;
        }
      }
    }
  }
}

// Top-up fallback for any ground prop still under 15
const GROUND_FALLBACK_SITES = {
  M9: ['gwangjang-market', 'namdaemun-market', 'mangwon-market', 'tongin-market', 'euljiro-alley', 'seongsu-alley', 'ikseon-alley', 'yeonnam-alley'],
  H9: ['seongsu-alley', 'euljiro-alley', 'gangnam-plaza', 'yeouido-plaza', 'ikseon-alley', 'hannam-alley', 'yeonnam-alley', 'gwangjang-market'],
  T9: ['seongsu-alley', 'euljiro-alley', 'gwangjang-market', 'gangnam-plaza', 'ikseon-alley', 'hannam-alley', 'yeonnam-alley', 'yeouido-plaza'],
  G9: ['seongsu-alley', 'euljiro-alley', 'gwangjang-market', 'gangnam-plaza', 'ikseon-alley', 'hannam-alley', 'yeonnam-alley', 'yeouido-plaza'],
};
for (const key of ['M9', 'H9', 'T9', 'G9']) {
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
console.log(`  Grand Total (81 GLBs): ${w16Total + b2Total + b3Total + b4Total + b5Total + b6Total + b7Total + b8Total + b9Total}`);
