// Wave 20 Batch 2: Deterministic placement & exhaustive conflict-audit script
// Promotes 10 verified Korean street & park Blender GLBs (slots 49..58) into
// public/data/seoul-community-props.json while preserving all 85 Wave 16 instances intact.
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
const r5 = v => Math.round(v * 1e5) / 1e5;
const r6 = v => Math.round(v * 1e6) / 1e6;
const r7 = v => Math.round(v * 1e7) / 1e7;
const r2 = v => Math.round(v * 100) / 100;
const r3 = v => Math.round(v * 1000) / 1000;

const SW_Y = [0.5, 0.495, 0.482, 0.47, 0.46];
const WAVE16_KEYS = ['f', 'w', 'p', 'd', 'b', 't'];
const BATCH2_KEYS = ['g', 's', 'a', 'r', 'h', 'u', 'l', 'o', 'e', 'n'];
const ALL_KEYS = [...WAVE16_KEYS, ...BATCH2_KEYS];

const SPECS = {
  g: { slot: 49, file: 'seoul-grit-bin-illustrative', hx: 0.52, hz: 0.35, rS: 0.50, maxSlope: 0.06, mode: 'sidewalk' },
  s: { slot: 50, file: 'seoul-market-stool-illustrative', hx: 0.17, hz: 0.17, rS: 0.20, maxSlope: 0.06, mode: 'ground' },
  a: { slot: 51, file: 'seoul-alley-gas-meter-illustrative', hx: 0.12, hz: 0.08, rS: 0.15, maxSlope: 0.12, mode: 'wall', yOff: 1.40 },
  r: { slot: 52, file: 'seoul-pedestrian-railing-illustrative', hx: 1.03, hz: 0.07, rS: 0.95, maxSlope: 0.16, mode: 'curb' },
  h: { slot: 53, file: 'seoul-wall-hip-rest-illustrative', hx: 0.60, hz: 0.12, rS: 0.55, maxSlope: 0.06, mode: 'wall', yOff: 0.015 },
  u: { slot: 54, file: 'park-situp-bench-illustrative', hx: 0.24, hz: 0.70, rS: 0.65, maxSlope: 0.06, mode: 'ground' },
  l: { slot: 55, file: 'park-pull-up-bar-illustrative', hx: 1.35, hz: 0.10, rS: 1.25, maxSlope: 0.06, mode: 'ground' },
  o: { slot: 56, file: 'park-table-tennis-illustrative', hx: 1.38, hz: 0.92, rS: 1.30, maxSlope: 0.06, mode: 'ground' },
  e: { slot: 57, file: 'park-rain-shelter-illustrative', hx: 1.66, hz: 1.19, rS: 1.50, maxSlope: 0.06, mode: 'ground' },
  n: { slot: 58, file: 'park-litter-bin-illustrative-side-entry', hx: 0.31, hz: 0.24, rS: 0.30, maxSlope: 0.06, mode: 'ground' },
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

// Preserve all existing Wave 16 sites & placements verbatim
const existingCommunity = readJson('public/data/seoul-community-props.json');
const placed = [];
const sitesById = new Map();
const sites = [];

for (const s of existingCommunity) {
  const copy = { id: s.id, name: s.name, c: s.c };
  for (const k of WAVE16_KEYS) {
    copy[k] = (s[k] || []).map(e => e.slice());
    for (const [la, lo] of copy[k]) placed.push([toX(lo), toZ(la), k]);
  }
  for (const k of BATCH2_KEYS) copy[k] = [];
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

// New Batch 2 neighborhood / hillside / market / alley / corridor sites
const NEW_SITES = [
  ['bukchon-slope', '북촌,삼청동 언덕', [37.5824, 126.9835]],
  ['hyehwa-slope', '혜화,낙산 언덕', [37.5815, 127.0045]],
  ['itaewon-slope', '이태원,경리단길 언덕', [37.5375, 126.9905]],
  ['sillim-slope', '신림,봉천 언덕', [37.4810, 126.9355]],
  ['seongbuk-slope', '성북동 언덕', [37.5935, 126.9980]],
  ['gwangjang-market', '광장시장', [37.5701, 126.9997]],
  ['namdaemun-market', '남대문시장', [37.5592, 126.9776]],
  ['mangwon-market', '망원시장', [37.5562, 126.9056]],
  ['tongin-market', '통인시장', [37.5808, 126.9699]],
  ['euljiro-alley', '을지로 골목', [37.5656, 126.9885]],
  ['ikseon-alley', '익선동 골목', [37.5742, 126.9897]],
  ['yeonnam-alley', '연남동 골목', [37.5625, 126.9245]],
  ['seongsu-alley', '성수동 골목', [37.5446, 127.0558]],
  ['hannam-alley', '한남동 골목', [37.5355, 127.0020]],
  ['jongno-corridor', '종로 대로변', [37.5704, 126.9860]],
];
for (const [id, name, c] of NEW_SITES) ensureSite(id, name, c);

function footprintPts(x, z, yaw, hx, hz, wallFrontOnly = false) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  if (wallFrontOnly) {
    // Wall-mounted prop: back at local z = 0, front at local z = +2*hz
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

function roadClearance(px, pz, chunks, { carPad = 1.3, bridgePad = 4.0, skipRoad = null, avoidSidewalkZone = false } = {}) {
  for (const dec of chunks) {
    for (const r of dec.roads) {
      if (r === skipRoad) continue;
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

function nearExistingOrSelf(x, z, minSelf = 2.4, minBake = 3.5, minTree = 3.0, selfOverrides = null) {
  if (minTree > 0 && hasTree(x, z, minTree)) return true;
  for (const [ex, ez, rad] of existingPts) if (Math.hypot(x - ex, z - ez) < rad) return true;
  if (minBake > 0) for (const r of getBake(x, z)) if (Math.hypot(x - r[1], z - r[3]) < minBake) return true;
  for (const [ox, oz, ok] of placed) {
    const lim = selfOverrides && selfOverrides[ok] !== undefined ? selfOverrides[ok] : minSelf;
    if (Math.hypot(x - ox, z - oz) < lim) return true;
  }
  return false;
}

// Verify whether chunk-worker.js builds a continuous raised sidewalk ribbon on side s of segment (ax,az)->(bx,bz)
function verifySidewalkRibbon(r, ax, az, bx, bz, s, chunks) {
  if (r.c > 4 || (r.flags & 1) || (r.flags & 2)) return 0;
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
  if (L < 12) return 0;
  const tx = dx / L, tz = dz / L, nx = tz * s, nz = -tx * s;
  const hw = r.w * 0.5;
  const swFull = r.c <= 1 ? 4.0 : r.c <= 3 ? 3.0 : 1.8;
  const cands = swFull > 1.8 ? [swFull, 1.8] : [swFull];

  for (const sw of cands) {
    let ok = true;
    // Sample 7 points along the middle 60% of the segment to be 100% sure sidewalk is continuous & away from junctions
    for (let k = 0; k <= 6; k++) {
      const t = 0.2 + 0.6 * (k / 6);
      const px = ax + dx * t, pz = az + dz * t;
      const pCurb = [px + nx * (hw + 0.35), pz + nz * (hw + 0.35)];
      const pMid = [px + nx * (hw + sw * 0.5), pz + nz * (hw + sw * 0.5)];
      const pOut = [px + nx * (hw + sw), pz + nz * (hw + sw)];
      if (hitsAnyBldg(pOut[0], pOut[1], chunks, 0.25) || hitsAnyBldg(pMid[0], pMid[1], chunks, 0.25)) { ok = false; break; }
      // No other c<=4 road may intersect near this sidewalk stretch (junction guard)
      for (const dec of chunks) {
        for (const o of dec.roads) {
          if (o === r || o.c > 4) continue;
          const opad = o.w * 0.5 + 2.2;
          for (let i = 0; i + 3 < o.pts.length; i += 2) {
            if (
              segD(pCurb[0], pCurb[1], o.pts[i], o.pts[i + 1], o.pts[i + 2], o.pts[i + 3]) < opad
              || segD(pMid[0], pMid[1], o.pts[i], o.pts[i + 1], o.pts[i + 2], o.pts[i + 3]) < opad
              || segD(pOut[0], pOut[1], o.pts[i], o.pts[i + 1], o.pts[i + 2], o.pts[i + 3]) < opad
            ) { ok = false; break; }
          }
          if (!ok) break;
        }
        if (!ok) break;
      }
      if (!ok) break;
    }
    if (ok) return sw;
  }
  return 0;
}

function checkGroundSpot(key, x, z, yaw, { minSelf = 2.8, minBldg = 1.1, avoidSidewalkZone = true, minTree = 3.0, minBake = 3.5, selfOverrides = null } = {}) {
  const spec = SPECS[key];
  const pts = footprintPts(x, z, yaw, spec.hx, spec.hz);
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

// ── 1. Park Fitness, Table Tennis, Rain Shelter & Litter Bin placement ──
const PARK_TARGETS = [
  { id: 'yeouido-park', u: 2, l: 2, o: 2, e: 2, n: 2, radius: 220, heroCluster: true },
  { id: 'seoul-forest', u: 2, l: 2, o: 2, e: 2, n: 2, radius: 220 },
  { id: 'olympic-park', u: 2, l: 2, o: 2, e: 1, n: 2, radius: 240 },
  { id: 'boramae-park', u: 2, l: 2, o: 2, e: 1, n: 2, radius: 200 },
  { id: 'children-grand', u: 2, l: 2, o: 1, e: 1, n: 1, radius: 200 },
  { id: 'dream-forest', u: 1, l: 1, o: 1, e: 1, n: 1, radius: 200 },
  { id: 'yeouido-hanriver', u: 1, l: 1, o: 1, e: 1, n: 1, radius: 180 },
  { id: 'banpo-hanriver', u: 1, l: 1, o: 1, e: 1, n: 1, radius: 180 },
  { id: 'ttukseom-hanriver', u: 0, l: 0, o: 1, e: 1, n: 1, radius: 180 },
  { id: 'jamwon-hanriver', u: 0, l: 0, o: 0, e: 1, n: 0, radius: 180 },
  { id: 'namsan-trail', u: 0, l: 0, o: 0, e: 1, n: 1, radius: 160 },
  { id: 'inwangsan-trail', u: 0, l: 0, o: 0, e: 1, n: 0, radius: 160 },
];

// Deterministic spiral candidate search around (cx, cz)
function findParkSpots(site, key, count, maxR, anchorPts = null, minSep = 4.2) {
  let added = 0;
  const origins = anchorPts && anchorPts.length ? anchorPts : [[toX(site.c[1]), toZ(site.c[0])]];
  for (const [ox, oz] of origins) {
    if (added >= count) break;
    for (let rad = 5; rad <= maxR && added < count; rad += 4.5) {
      const steps = Math.max(12, Math.round(rad * 0.9));
      for (let i = 0; i < steps && added < count; i++) {
        const ang = (i / steps) * Math.PI * 2 + (SPECS[key].slot * 0.37);
        const x = ox + Math.cos(ang) * rad;
        const z = oz + Math.sin(ang) * rad;
        const yaw = r2(((i * 0.785398) % (Math.PI * 2)) - Math.PI);
        if (checkGroundSpot(key, x, z, yaw, { minSelf: minSep, minBldg: 1.5, avoidSidewalkZone: true })) {
          site[key].push([r6(toLat(z)), r6(toLon(x)), yaw]);
          placed.push([x, z, key]);
          added++;
        }
      }
    }
  }
  return added;
}

// Special hero park cluster in Yeouido Park (for Shot 2: shelter + table tennis + situp + pullup + litter bin within ~14m!)
{
  const ySite = sitesById.get('yeouido-park');
  const cx0 = toX(ySite.c[1]), cz0 = toZ(ySite.c[0]);
  let clusterFound = false;
  for (let rad = 12; rad <= 180 && !clusterFound; rad += 6) {
    for (let i = 0; i < 24 && !clusterFound; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const bx = cx0 + Math.cos(ang) * rad, bz = cz0 + Math.sin(ang) * rad;
      const baseYaw = -0.5;
      const cos = Math.cos(baseYaw), sin = Math.sin(baseYaw);
      const local = [
        ['e', 0, 0, baseYaw],
        ['o', 5.2, 1.2, baseYaw],
        ['l', -4.8, 0.8, baseYaw + 0.15],
        ['u', -2.6, 3.6, baseYaw + Math.PI * 0.5],
        ['n', 2.8, 2.2, baseYaw],
      ];
      const worldPts = local.map(([k, lx, lz, yw]) => [k, bx + lx * cos + lz * sin, bz - lx * sin + lz * cos, r2(yw)]);
      let ok = true;
      for (const [k, wx, wz, yw] of worldPts) {
        if (!checkGroundSpot(k, wx, wz, yw, { minSelf: 3.5, minBldg: 2.0, avoidSidewalkZone: true })) { ok = false; break; }
      }
      if (ok) {
        for (const [k, wx, wz, yw] of worldPts) {
          ySite[k].push([r6(toLat(wz)), r6(toLon(wx)), yw]);
          placed.push([wx, wz, k]);
        }
        clusterFound = true;
        console.log(`[hero-cluster] Yeouido Park fitness/shelter cluster placed at (${r6(toLat(bz))}, ${r6(toLon(bx))})`);
      }
    }
  }
}

for (const pt of PARK_TARGETS) {
  const site = sitesById.get(pt.id);
  const anchors = [];
  if (site.w.length) anchors.push([toX(site.w[0][1]), toZ(site.w[0][0])]);
  anchors.push([toX(site.c[1]), toZ(site.c[0])]);
  for (const k of ['e', 'o', 'l', 'u', 'n']) {
    const need = pt[k] - site[k].length;
    if (need > 0) findParkSpots(site, k, need, pt.radius, anchors, k === 'n' ? 4.0 : 5.0);
  }
}

// Add plaza litter bins (`n`) at major plazas
for (const [id, want] of [['gwanghwamun-plaza', 1], ['yeouido-plaza', 1], ['myeongdong-plaza', 1], ['gangnam-plaza', 1]]) {
  const site = sitesById.get(id);
  findParkSpots(site, 'n', want, 180, [[toX(site.c[1]), toZ(site.c[0])]], 6.0);
}

// ── 2. Hillside Grit Bins (`g`) & Pedestrian Railings (`r`) on verified sidewalks ──
const SIDEWALK_TARGETS = [
  // Hillside slopes: grit bins + pedestrian railings (hero pair in namsan-trail / bukchon-slope!)
  { id: 'namsan-trail', g: 3, r: 3, radius: 280, pairHero: true },
  { id: 'bukchon-slope', g: 3, r: 3, radius: 280, pairHero: true },
  { id: 'hyehwa-slope', g: 2, r: 2, radius: 280 },
  { id: 'itaewon-slope', g: 2, r: 2, radius: 280 },
  { id: 'sillim-slope', g: 2, r: 1, radius: 280 },
  { id: 'seongbuk-slope', g: 2, r: 2, radius: 280 },
  // Major downtown corridors: pedestrian railings
  { id: 'jongno-corridor', g: 0, r: 2, radius: 260 },
  { id: 'yeouido-plaza', g: 0, r: 1, radius: 260 },
  { id: 'myeongdong-plaza', g: 0, r: 1, radius: 260 },
  { id: 'gangnam-plaza', g: 0, r: 1, radius: 260 },
];

function findSidewalkProps(target) {
  const site = sitesById.get(target.id);
  const sx = toX(site.c[1]), sz = toZ(site.c[0]);
  const chunks = getNearbyChunks(sx, sz, target.radius + 60);

  // Collect candidate verified sidewalk stretches on 6m <= w < 13.8m (no procedural bollard-fence conflict!)
  const candidates = [];
  const seenSeg = new Set();
  for (const dec of chunks) {
    for (const r of dec.roads) {
      if (r.c < 2 || r.c > 4 || (r.flags & 1) || (r.flags & 2)) continue;
      if (r.w < 6 || r.w >= 13.8) continue;
      for (let i = 0; i + 3 < r.pts.length; i += 2) {
        const ax = r.pts[i], az = r.pts[i + 1], bx = r.pts[i + 2], bz = r.pts[i + 3];
        const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
        const distC = Math.hypot(mx - sx, mz - sz);
        if (distC > target.radius) continue;
        const L = Math.hypot(bx - ax, bz - az);
        if (L < 14) continue;
        const segKey = `${Math.round(mx)}_${Math.round(mz)}`;
        if (seenSeg.has(segKey)) continue;
        seenSeg.add(segKey);
        const tx = (bx - ax) / L, tz = (bz - az) / L;
        for (const s of [1, -1]) {
          const sw = verifySidewalkRibbon(r, ax, az, bx, bz, s, chunks);
          if (sw < 1.8) continue;
          const nx = tz * s, nz = -tx * s;
          candidates.push({ r, ax, az, bx, bz, mx, mz, tx, tz, nx, nz, sw, L, distC });
        }
      }
    }
  }
  candidates.sort((a, b) => a.distC - b.distC);

  // Mirror src/props/rooftop-props.js curve chevron (slot 8) & guardrail (slot 9) placement so railings/grit bins never clip them
  const nearCurveFurniture = (px, pz, localChunks) => {
    for (const dec of localChunks) {
      for (const w of dec.roads) {
        if (w.c > 4 || (w.flags & 1) || w.pts.length < 6) continue;
        const hw = w.w * 0.5;
        const nPts = w.pts.length >> 1;
        for (let i = 1; i + 1 < nPts; i++) {
          const x0 = w.pts[(i - 1) * 2], z0 = w.pts[(i - 1) * 2 + 1];
          const x1 = w.pts[i * 2], z1 = w.pts[i * 2 + 1];
          const x2 = w.pts[(i + 1) * 2], z2 = w.pts[(i + 1) * 2 + 1];
          const aX = x1 - x0, aZ = z1 - z0, bX = x2 - x1, bZ = z2 - z1;
          const lA = Math.hypot(aX, aZ), lB = Math.hypot(bX, bZ);
          if (lA < 4 || lB < 4) continue;
          let ux = aX / lA, uz = aZ / lA, vx = bX / lB, vz = bZ / lB;
          const dot = Math.max(-1, Math.min(1, ux * vx + uz * vz));
          const deg = Math.acos(dot) * 57.2958;
          if (deg < (w.w >= 10 ? 12 : 20) || deg > 85) continue;
          if (ux * vz - uz * vx > 0) { const tx = ux, tz = uz; ux = -vx; uz = -vz; vx = -tx; vz = -tz; }
          let ox = -(uz + vz), oz = ux + vx;
          const oL = Math.hypot(ox, oz) || 1;
          ox /= oL; oz /= oL;
          const cx = x1 + ox * (hw + 1), cz = z1 + oz * (hw + 1);
          if (Math.hypot(px - cx, pz - cz) < 3.2) return true;
          if (w.w >= 10 && lB >= 6.5) {
            const mx = (x1 + x2) * 0.5, mz = (z1 + z2) * 0.5;
            const bx = bX / lB, bz = bZ / lB;
            let rx = -bz, rz = bx;
            if (rx * ox + rz * oz < 0) { rx = -rx; rz = -rz; }
            const gx = mx + rx * (hw + 0.85), gz = mz + rz * (hw + 0.85);
            if (segD(px, pz, gx - bx * 3.6, gz - bz * 3.6, gx + bx * 3.6, gz + bz * 3.6) < 2.8) return true;
          }
        }
      }
    }
    return false;
  };

  const tryPlaceOnSidewalk = (key, cand, tAlong, offsetFromCurb, dyExtra = 0, minSelf = 3.2, selfOverrides = null) => {
    const spec = SPECS[key];
    const hw = cand.r.w * 0.5;
    const rawX = cand.ax + (cand.bx - cand.ax) * tAlong + cand.nx * (hw + offsetFromCurb);
    const rawZ = cand.az + (cand.bz - cand.az) * tAlong + cand.nz * (hw + offsetFromCurb);
    const la = r6(toLat(rawZ)), lo = r6(toLon(rawX));
    const px = toX(lo), pz = toZ(la);
    const yaw = r2(Math.atan2(-cand.nx, -cand.nz));
    const pts = footprintPts(px, pz, yaw, spec.hx, spec.hz);
    const hs = pts.map(([qx, qz]) => heightAt(qx, qz));
    const minH = Math.min(...hs), maxH = Math.max(...hs);
    if (maxH - minH > spec.maxSlope) return null;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const h0 = heightAt(px, pz), h1 = heightAt(px + cos * spec.rS, pz - sin * spec.rS), h2 = heightAt(px - cos * spec.rS, pz + sin * spec.rS);
    const yBase = Math.min(h0, h1, h2) - 0.015;
    if (key !== 'r' && yBase > minH + 0.005) return null;
    if (nearExistingOrSelf(px, pz, minSelf, 3.5, 2.8, selfOverrides)) return null;
    const localChunks = getNearbyChunks(px, pz, 45);
    if (nearCurveFurniture(px, pz, localChunks)) return null;
    const roadPad = key === 'r' ? 0.36 : 1.06;
    for (const [qx, qz] of pts) {
      if (coverAt(qx, qz) === 3) return null;
      if (lms.some(l => inHeroLandmarkExclusion(l, qx, qz, 2.5))) return null;
      if (zones.some(p => pip(qx, qz, p))) return null;
      if (hitsAnyBldg(qx, qz, localChunks, 0.85)) return null;
      if (!roadClearance(qx, qz, localChunks, { carPad: roadPad, bridgePad: 4.5, avoidSidewalkZone: false })) return null;
    }
    const dy = r3(SW_Y[cand.r.c] + dyExtra);
    return [la, lo, yaw, dy, px, pz];
  };

  // First try hero pair (grit bin + 2 pedestrian railing panels along same wide 3m sidewalk!)
  if (target.pairHero) {
    for (const cand of candidates) {
      if (cand.sw < 3.0 || cand.L < 18) continue;
      const r1 = tryPlaceOnSidewalk('r', cand, 0.42, 0.50, 0.015, 3.5);
      if (!r1) continue;
      const g1 = tryPlaceOnSidewalk('g', cand, 0.56, 1.85, 0, 2.4, { r: 1.5 });
      if (!g1) continue;
      if (Math.hypot(r1[4] - g1[4], r1[5] - g1[5]) < 2.3) continue;
      site.r.push(r1.slice(0, 4));
      placed.push([r1[4], r1[5], 'r']);
      site.g.push(g1.slice(0, 4));
      placed.push([g1[4], g1[5], 'g']);
      const dt2 = 2.6 / cand.L;
      const r2p = tryPlaceOnSidewalk('r', cand, 0.42 - dt2, 0.50, 0.015, 2.3, { r: 2.25, g: 2.3 });
      if (r2p && site.r.length < target.r) {
        site.r.push(r2p.slice(0, 4));
        placed.push([r2p[4], r2p[5], 'r']);
      }
      console.log(`[hero-hillside] ${target.id} grit+railing pair at (${g1[0]}, ${g1[1]}) sw=${cand.sw}m c=${cand.r.c} w=${cand.r.w.toFixed(1)}m`);
      break;
    }
  }

  for (const cand of candidates) {
    if (site.r.length < target.r) {
      const res = tryPlaceOnSidewalk('r', cand, 0.50, 0.50, 0.015, 6.0);
      if (res) {
        site.r.push(res.slice(0, 4));
        placed.push([res[4], res[5], 'r']);
      }
    }
    if (site.g.length < target.g && cand.sw >= 3.0) {
      const res = tryPlaceOnSidewalk('g', cand, 0.50, 1.85, 0, 8.0);
      if (res) {
        site.g.push(res.slice(0, 4));
        placed.push([res[4], res[5], 'g']);
      }
    }
    if (site.r.length >= target.r && site.g.length >= target.g) break;
  }

  // Fallback for hillside grit bins on narrow hillside alleys/shoulders (flat terrain outside c<=4 sidewalks, dy=0)
  if (site.g.length < target.g) {
    for (let rad = 10; rad <= target.radius && site.g.length < target.g; rad += 6) {
      const steps = Math.max(12, Math.round(rad * 0.7));
      for (let i = 0; i < steps && site.g.length < target.g; i++) {
        const ang = (i / steps) * Math.PI * 2;
        const x = sx + Math.cos(ang) * rad, z = sz + Math.sin(ang) * rad;
        const yaw = r2(((i * 0.9) % (Math.PI * 2)) - Math.PI);
        if (checkGroundSpot('g', x, z, yaw, { minSelf: 8.0, minBldg: 1.0, avoidSidewalkZone: true, minTree: 2.8, minBake: 3.5 })) {
          site.g.push([r6(toLat(z)), r6(toLon(x)), yaw]);
          placed.push([x, z, 'g']);
        }
      }
    }
  }
}

for (const t of SIDEWALK_TARGETS) findSidewalkProps(t);

// ── 3. Wall-mounted Alley Gas Meters (`a`), Market Stools (`s`) & Wall Hip Rests (`h`) ──
const ALLEY_TARGETS = [
  { id: 'euljiro-alley', a: 4, s: 3, radius: 180, heroAlley: true },
  { id: 'ikseon-alley', a: 3, s: 2, radius: 160, heroAlley: true },
  { id: 'yeonnam-alley', a: 3, s: 0, radius: 220 },
  { id: 'seongsu-alley', a: 3, s: 0, radius: 220 },
  { id: 'hannam-alley', a: 3, s: 0, radius: 220 },
  { id: 'gwangjang-market', a: 0, s: 3, radius: 160 },
  { id: 'namdaemun-market', a: 0, s: 3, radius: 160 },
  { id: 'mangwon-market', a: 0, s: 3, radius: 160 },
  { id: 'tongin-market', a: 0, s: 3, radius: 160 },
];

function findWallMount(site, key, want, radius, { minH = 4.0, maxH = 18.0, minLen = 3.5, requireNearRoad = false, avoidAllMainRoads = true, heroWithStools = false } = {}) {
  const spec = SPECS[key];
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
        // Avoid placeFacade midpoint attachment: either edge < 5.4m (placeFacade never uses it) or t=0.24 on L >= 7.5m
        let t;
        if (L < 5.35) t = 0.5;
        else if (L >= 7.5) t = 0.24;
        else continue;
        let nx = ez / L, nz = -ex / L;
        const wx0 = ax + ex * t, wz0 = az + ez * t;
        if (pip(wx0 + nx * 0.2, wz0 + nz * 0.2, P)) { nx = -nx; nz = -nz; }
        edgeCands.push({ b, P, wx0, wz0, nx, nz, ex, ez, L, distC });
      }
    }
  }
  edgeCands.sort((a, b) => a.distC - b.distC);

  for (const c of edgeCands) {
    if (site[key].length >= want) break;
    const rawX = c.wx0 + c.nx * 0.02, rawZ = c.wz0 + c.nz * 0.02;
    const la = r7(toLat(rawZ)), lo = r7(toLon(rawX));
    const wx = toX(lo), wz = toZ(la);
    const yaw = r2(Math.atan2(c.nx, c.nz));
    if (pip(wx, wz, c.P)) continue;
    if (polyEdgeDist(wx, wz, c.P) > 0.035) continue;
    // Check wall span flatness & ground contact (all corners strictly outside host building!)
    const pts = footprintPts(wx, wz, yaw, spec.hx, spec.hz, true);
    if (pts.some(([px, pz]) => pip(px, pz, c.P))) continue;
    const hs = pts.map(([px, pz]) => heightAt(px, pz));
    if (Math.max(...hs) - Math.min(...hs) > spec.maxSlope) continue;
    if (nearExistingOrSelf(wx, wz, 5.5, 3.5, 2.5)) continue;
    const localChunks = getNearbyChunks(wx, wz, 45);

    // Front walkway clearance along outward normal (+nx, +nz)
    let clearFront = true;
    const frontProbes = [0.2, 0.6, 1.2, 1.8];
    for (const d of frontProbes) {
      const fx = wx + c.nx * d, fz = wz + c.nz * d;
      if (coverAt(fx, fz) === 3 || lms.some(l => inHeroLandmarkExclusion(l, fx, fz, 2.5)) || zones.some(p => pip(fx, fz, p))) { clearFront = false; break; }
      if (hitsAnyBldg(fx, fz, localChunks, 0.0, null)) { clearFront = false; break; }
    }
    if (!clearFront) continue;

    // Non-host building clearance
    let otherBldgOk = true;
    for (const [px, pz] of pts) {
      if (coverAt(px, pz) === 3 || lms.some(l => inHeroLandmarkExclusion(l, px, pz, 2.5)) || zones.some(p => pip(px, pz, p))) { otherBldgOk = false; break; }
      if (hitsAnyBldg(px, pz, localChunks, 1.2, c.b)) { otherBldgOk = false; break; }
      if (!roadClearance(px, pz, localChunks, { carPad: 1.4, bridgePad: 4.5, avoidSidewalkZone: avoidAllMainRoads })) { otherBldgOk = false; break; }
    }
    if (!otherBldgOk) continue;

    // For hip-rest: require facing within 18m of a c <= 3 transit corridor road (but strictly behind the sidewalk!)
    if (requireNearRoad) {
      let nearTransit = false;
      for (const dec of localChunks) {
        for (const r of dec.roads) {
          if (r.c > 3 || (r.flags & 1)) continue;
          for (let i = 0; i + 3 < r.pts.length; i += 2) {
            const d0 = segD(wx, wz, r.pts[i], r.pts[i + 1], r.pts[i + 2], r.pts[i + 3]);
            const d1 = segD(wx + c.nx * 1.5, wz + c.nz * 1.5, r.pts[i], r.pts[i + 1], r.pts[i + 2], r.pts[i + 3]);
            if (d0 < r.w * 0.5 + 18 && d1 < d0) { nearTransit = true; break; }
          }
          if (nearTransit) break;
        }
        if (nearTransit) break;
      }
      if (!nearTransit) continue;
    }

    site[key].push([la, lo, yaw, spec.yOff]);
    placed.push([wx, wz, key]);

    // If hero alley gas meter, try placing 2 market stools right outside along the same alley!
    if (heroWithStools && site.s.length < 2) {
      const tx = c.ex / c.L, tz = c.ez / c.L;
      const stoolOffsets = [
        [1.15, 0.95],
        [1.95, 1.15],
        [-1.15, 0.95],
        [0.45, 1.35],
      ];
      let stoolsAdded = 0;
      for (const [along, out] of stoolOffsets) {
        if (stoolsAdded >= 2) break;
        const stRawX = wx + tx * along + c.nx * out;
        const stRawZ = wz + tz * along + c.nz * out;
        const sLa = r6(toLat(stRawZ)), sLo = r6(toLon(stRawX));
        const stX = toX(sLo), stZ = toZ(sLa);
        const stYaw = r2(yaw + stoolsAdded * 0.7);
        if (checkGroundSpot('s', stX, stZ, stYaw, { minSelf: 0.75, minBldg: 0.85, avoidSidewalkZone: true, minTree: 2.5, minBake: 2.5, selfOverrides: { a: 1.0, s: 0.75 } })) {
          site.s.push([sLa, sLo, stYaw]);
          placed.push([stX, stZ, 's']);
          stoolsAdded++;
        }
      }
      if (stoolsAdded > 0) {
        console.log(`[hero-alley] ${site.id} gas meter + ${stoolsAdded} stools at (${la}, ${lo})`);
      }
    }
  }
}

for (const at of ALLEY_TARGETS) {
  const site = sitesById.get(at.id);
  if (at.a > 0) {
    findWallMount(site, 'a', at.a, at.radius, {
      minH: 4.0, maxH: 18.0, minLen: 3.5, avoidAllMainRoads: true, heroWithStools: !!at.heroAlley,
    });
  }
  if (at.s > site.s.length) {
    // Place remaining market stools along market/alley open edges
    const sx = toX(site.c[1]), sz = toZ(site.c[0]);
    for (let rad = 6; rad <= at.radius && site.s.length < at.s; rad += 4.5) {
      const steps = Math.max(12, Math.round(rad * 0.8));
      for (let i = 0; i < steps && site.s.length < at.s; i++) {
        const ang = (i / steps) * Math.PI * 2 + 0.3;
        const rawX = sx + Math.cos(ang) * rad, rawZ = sz + Math.sin(ang) * rad;
        const sLa = r6(toLat(rawZ)), sLo = r6(toLon(rawX));
        const x = toX(sLo), z = toZ(sLa);
        const yaw = r2((i * 1.1) % (Math.PI * 2) - Math.PI);
        if (checkGroundSpot('s', x, z, yaw, { minSelf: 3.0, minBldg: 0.90, avoidSidewalkZone: true, minTree: 2.5, minBake: 3.0 })) {
          site.s.push([sLa, sLo, yaw]);
          placed.push([x, z, 's']);
        }
      }
    }
  }
}

// Wall hip-rests (`h`) on transit plaza & bus corridor building facades
const HIP_REST_TARGETS = [
  ['gwanghwamun-plaza', 3, 240],
  ['myeongdong-plaza', 3, 220],
  ['gangnam-plaza', 3, 240],
  ['yeouido-plaza', 2, 240],
  ['jongno-corridor', 2, 240],
  ['seongsu-alley', 2, 240],
];
for (const [id, want, rad] of HIP_REST_TARGETS) {
  const site = sitesById.get(id);
  findWallMount(site, 'h', want, rad, {
    minH: 6.0, maxH: 80.0, minLen: 4.0, requireNearRoad: true, avoidAllMainRoads: true,
  });
}

// Filter out any new sites that somehow ended up with 0 entries
const finalSites = sites.filter(s => ALL_KEYS.some(k => s[k].length > 0));

const outPath = path.join(ROOT, 'public/data/seoul-community-props.json');
fs.writeFileSync(outPath, JSON.stringify(finalSites));

const totals = {};
for (const k of ALL_KEYS) totals[k] = finalSites.reduce((acc, s) => acc + s[k].length, 0);
const w16Total = WAVE16_KEYS.reduce((a, k) => a + totals[k], 0);
const b2Total = BATCH2_KEYS.reduce((a, k) => a + totals[k], 0);
console.log(`Wrote ${outPath} (${finalSites.length} sites):`);
console.log(`  Wave 16 (6 GLBs): ${w16Total}`, Object.fromEntries(WAVE16_KEYS.map(k => [k, totals[k]])));
console.log(`  Wave 20 Batch 2 (10 GLBs): ${b2Total}`, Object.fromEntries(BATCH2_KEYS.map(k => [k, totals[k]])));
console.log(`  Grand Total (16 GLBs): ${w16Total + b2Total}`);
