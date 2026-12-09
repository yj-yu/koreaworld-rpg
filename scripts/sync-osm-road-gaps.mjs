#!/usr/bin/env node
// [ROAD-OSM-1TO1] OpenFreeMap z14 Live OSM Road Gap & Urban Underpass Synchronizer
// Compares all 2,624 Seoul public/chunks/c_*.bin against OpenFreeMap z14 MVT (ODbL)
// and restores:
//   (a) Missing real OSM surface & bridge roads/ramps (motorway, trunk, primary, secondary, tertiary, minor)
//   (b) Missing urban underpasses (brunnel=tunnel, span <= 280m, terrain rise above portal chord <= 18m)
// Strictly enforces:
//   - Zero campus interior intrusions (manifest.zones / public/zones/*.json + 1.0m buffer)
//   - Zero hero landmark building overlaps (world-static.json)
//   - Zero non-bridge building centerline penetrations (all 658k buildings, 0.75m sampling + 0.35m margin)
//   - Exact 500m chunk-boundary clipping with shared boundary vertices (0.0m chunk seam gaps)
//   - Exact SHA-256 sync for public/data/arch-inst/*.bin (bytes 16..48) and public/data/arch-map/index.json
// Usage: node scripts/sync-osm-road-gaps.mjs [--dry-run]
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import './lib/world-static.mjs';
import {
  CHUNK_SIZE, chunkCoords, chunkKey, encodeChunk, decodeChunk,
  decodeTerrainTile, decodeTerrainOverview, terrainTileCoords,
  RFLAG_BRIDGE, RFLAG_ONEWAY,
} from '../src/chunk-format.js';
import { decodeMVT } from '../src/korea-stream.js';
import { SEOUL_HERO_LANDMARKS, inHeroLandmarkExclusion } from '../src/districts.js';
import { heroConflictExclusions, CONFLICT_CELL_M, conflictCellKey, indexConflictBounds } from './lib/conflict-geometry.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CH = path.join(ROOT, 'public/chunks');
const MANIFEST_PATH = path.join(CH, 'manifest.json');
const INST_DIR = path.join(ROOT, 'public/data/arch-inst');
const ARCH_MAP_INDEX = path.join(ROOT, 'public/data/arch-map/index.json');
const CACHE_DIR = process.env.OFM_CACHE_DIR || '/tmp/ofm-seoul-z14-cache';
const DRY_RUN = process.argv.includes('--dry-run');

const ab = f => {
  const b = fs.readFileSync(f);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
const O = manifest.origin;
const chunkSet = new Set(Object.keys(manifest.chunks));

const toLL = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx];
const l2x = (lo, z) => (lo + 180) / 360 * (1 << z);
const l2y = (la, z) => {
  const r = la * Math.PI / 180;
  return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * (1 << z);
};
const t2lo = (x, z) => x / (1 << z) * 360 - 180;
const t2la = (y, z) => {
  const n = Math.PI - 2 * Math.PI * y / (1 << z);
  return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
};
const q1 = v => Math.round(v * 10) / 10;

// Geometry helpers
function pip(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi) c = !c;
  }
  return c;
}
function segDistPt(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)) : 0;
  const cx = ax + t * dx, cz = az + t * dz;
  return [Math.hypot(px - cx, pz - cz), cx, cz, t];
}
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)) : 0;
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
}
function polyEdgeDist(px, pz, P) {
  let best = Infinity;
  for (let i = 0; i < P.length; i += 2) {
    const j = (i + 2) % P.length;
    const d = segDist(px, pz, P[i], P[i + 1], P[j], P[j + 1]);
    if (d < best) best = d;
  }
  return best;
}

// 1) Load DEM overview + 10m tiles
const OV = decodeTerrainOverview(ab(path.join(CH, path.basename(manifest.terrain.overview))));
const tileCache = new Map();
function tileAt(x, z) {
  const [tx, tz] = terrainTileCoords(x, z), k = tx + ',' + tz;
  if (!tileCache.has(k)) {
    const f = path.join(CH, `height_${tx}_${tz}.bin`);
    tileCache.set(k, fs.existsSync(f) ? decodeTerrainTile(ab(f), true) : null);
  }
  return tileCache.get(k);
}
function H(x, z) {
  const t = tileAt(x, z);
  const g = t
    ? { x0: t.x0, z0: t.z0, cell: t.cell, nx: t.n, nz: t.n, h: t.heights }
    : { x0: OV.x0, z0: OV.z0, cell: OV.cell, nx: OV.nx, nz: OV.nz, h: OV.heights };
  const fx = Math.min(Math.max((x - g.x0) / g.cell, 0), g.nx - 1.0001);
  const fz = Math.min(Math.max((z - g.z0) / g.cell, 0), g.nz - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = g.nx, A = g.h;
  return u + v <= 1
    ? A[j * n + i] + (A[j * n + i + 1] - A[j * n + i]) * u + (A[(j + 1) * n + i] - A[j * n + i]) * v
    : A[(j + 1) * n + i + 1] + (A[(j + 1) * n + i] - A[(j + 1) * n + i + 1]) * (1 - u) + (A[j * n + i + 1] - A[(j + 1) * n + i + 1]) * (1 - v);
}
function coverAt(x, z) {
  const t = tileAt(x, z);
  if (t) {
    const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell);
    if (i >= 0 && j >= 0 && i < t.n && j < t.n) return t.cover[j * t.n + i];
  }
  const i = Math.round((x - OV.x0) / OV.cell), j = Math.round((z - OV.z0) / OV.cell);
  return i < 0 || j < 0 || i >= OV.nx || j >= OV.nz ? 0 : OV.cover[j * OV.nx + i];
}

// 2) Load campus zones & hero landmark exclusions
const campusZones = [];
for (const z of manifest.zones || []) {
  let poly = z.poly;
  const zf = path.join(ROOT, 'public/zones', `${z.id}.json`);
  if ((!poly || poly.length < 6) && fs.existsSync(zf)) {
    const doc = JSON.parse(fs.readFileSync(zf, 'utf8'));
    if (doc.origin && doc.poly?.length >= 6) {
      const [lon0, lat0] = doc.origin;
      const lkx = 111320 * Math.cos((lat0 * Math.PI) / 180), lkz = 111327.28;
      const ox = (lon0 - O.lon) * O.kx, oz = -(lat0 - O.lat) * O.kz;
      const sx = lkx / O.kx, sz = lkz / O.kz;
      poly = [];
      for (let i = 0; i < doc.poly.length; i += 2) poly.push(ox + doc.poly[i] * sx, oz + doc.poly[i + 1] * sz);
    }
  }
  if (!poly || poly.length < 6) continue;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < poly.length; i += 2) {
    if (poly[i] < x0) x0 = poly[i]; if (poly[i] > x1) x1 = poly[i];
    if (poly[i + 1] < z0) z0 = poly[i + 1]; if (poly[i + 1] > z1) z1 = poly[i + 1];
  }
  campusZones.push({ id: z.id, poly, x0, z0, x1, z1 });
}
function inCampusPad(x, z, pad = 1.5) {
  for (const cz of campusZones) {
    if (x < cz.x0 - pad || x > cz.x1 + pad || z < cz.z0 - pad || z > cz.z1 + pad) continue;
    if (pip(x, z, cz.poly) || polyEdgeDist(x, z, cz.poly) <= pad) return true;
  }
  return false;
}

const lmExclusions = heroConflictExclusions(O, SEOUL_HERO_LANDMARKS);
function inHeroLandmark(x, z) {
  for (const lm of lmExclusions) {
    // Only exclude hero building footprints / tight building cores (avoid clipping arterial roads past park landmarks)
    if (lm.r > 130 && !lm.poly) continue;
    if (inHeroLandmarkExclusion(lm, x, z)) return true;
  }
  return false;
}

// 3) Decode all 2,624 chunks and index ALL buildings (30m grid) and ALL existing roads (25m grid)
const decodedChunks = new Map();
const bGrid = new Map();
const RG = 25, gk = (i, j) => i * 100003 + j;
const roadGrid = new Map();
const addedGrid = new Map();

function indexRoadSeg(grid, ax, az, bx, bz, c, isBr) {
  const L = Math.hypot(bx - ax, bz - az);
  if (L < 0.1) return;
  const seg = [ax, az, bx, bz, (bx - ax) / L, (bz - az) / L, c, isBr ? 1 : 0];
  for (let i = Math.floor(Math.min(ax, bx) / RG); i <= Math.floor(Math.max(ax, bx) / RG); i++) {
    for (let j = Math.floor(Math.min(az, bz) / RG); j <= Math.floor(Math.max(az, bz) / RG); j++) {
      const k = gk(i, j);
      let a = grid.get(k); if (!a) grid.set(k, a = []);
      a.push(seg);
    }
  }
}

let origTotalRoads = 0;
for (const [ck, meta] of Object.entries(manifest.chunks)) {
  const dec = decodeChunk(ab(path.join(CH, meta.file)));
  decodedChunks.set(ck, { ck, meta, dec, addedRoads: [] });
  origTotalRoads += dec.roads.length;
  for (const b of dec.buildings) {
    const P = b.pts;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < P.length; i += 2) {
      if (P[i] < x0) x0 = P[i]; if (P[i] > x1) x1 = P[i];
      if (P[i + 1] < z0) z0 = P[i + 1]; if (P[i + 1] > z1) z1 = P[i + 1];
    }
    indexConflictBounds(bGrid, { P, h: b.h, x0, z0, x1, z1 });
  }
  for (const r of dec.roads) {
    if (r.c > 5 || r.pts.length < 4) continue;
    const isBr = !!(r.flags & RFLAG_BRIDGE);
    const P = r.pts;
    for (let i = 0; i + 3 < P.length; i += 2) {
      indexRoadSeg(roadGrid, P[i], P[i + 1], P[i + 2], P[i + 3], r.c, isBr);
    }
  }
}

function hitsBuilding(x, z, margin = 0.4, minHeight = 0) {
  const i0 = Math.floor((x - margin) / CONFLICT_CELL_M), i1 = Math.floor((x + margin) / CONFLICT_CELL_M);
  const j0 = Math.floor((z - margin) / CONFLICT_CELL_M), j1 = Math.floor((z + margin) / CONFLICT_CELL_M);
  for (let i = i0; i <= i1; i++) {
    for (let j = j0; j <= j1; j++) {
      for (const b of bGrid.get(conflictCellKey(i, j)) || []) {
        if (b.h < minHeight) continue;
        if (x < b.x0 - margin || x > b.x1 + margin || z < b.z0 - margin || z > b.z1 + margin) continue;
        if (pip(x, z, b.P) || (margin > 0 && polyEdgeDist(x, z, b.P) <= margin)) return true;
      }
    }
  }
  return false;
}

function isCoveredBy(grid, x, z, ux, uz, isBr, isTun) {
  const i0 = Math.floor(x / RG), j0 = Math.floor(z / RG);
  for (let di = -1; di <= 1; di++) {
    for (let dj = -1; dj <= 1; dj++) {
      for (const s of grid.get(gk(i0 + di, j0 + dj)) || []) {
        const d = segDist(x, z, s[0], s[1], s[2], s[3]);
        const dot = Math.abs(ux * s[4] + uz * s[5]);
        if (isBr) {
          // Bridges are covered by parallel bridges within 10m, or identical ground roads within 4.5m
          if (s[7] && d <= 10.0 && dot >= 0.58) return true;
          if (!s[7] && d <= 4.5 && dot >= 0.75) return true;
        } else if (isTun) {
          // Urban underpasses are covered only if a parallel ground road already bridges the gap within 8.5m
          if (!s[7] && d <= 8.5 && dot >= 0.60) return true;
        } else {
          // Surface roads: parallel road within 10m
          if (d <= 10.0 && dot >= 0.58) return true;
        }
      }
    }
  }
  return false;
}

function snapToRoad(x, z, maxDist = 4.0) {
  let bestD = maxDist, bx = x, bz = z;
  const i0 = Math.floor(x / RG), j0 = Math.floor(z / RG);
  for (let di = -1; di <= 1; di++) {
    for (let dj = -1; dj <= 1; dj++) {
      for (const s of roadGrid.get(gk(i0 + di, j0 + dj)) || []) {
        const [d, cx, cz] = segDistPt(x, z, s[0], s[1], s[2], s[3]);
        if (d < bestD) { bestD = d; bx = cx; bz = cz; }
      }
    }
  }
  return bestD < maxDist ? [bx, bz] : null;
}

// 4) Fetch/read all OpenFreeMap z14 tiles covering Seoul's 2,624 chunks
fs.mkdirSync(CACHE_DIR, { recursive: true });
let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
for (const ck of chunkSet) {
  const [tx, tz] = ck.split(',').map(Number);
  minX = Math.min(minX, tx * CHUNK_SIZE); maxX = Math.max(maxX, (tx + 1) * CHUNK_SIZE);
  minZ = Math.min(minZ, tz * CHUNK_SIZE); maxZ = Math.max(maxZ, (tz + 1) * CHUNK_SIZE);
}
const [latN, lonW] = toLL(minX, minZ), [latS, lonE] = toLL(maxX, maxZ);
const tx0 = Math.floor(l2x(lonW, 14)), tx1 = Math.floor(l2x(lonE, 14));
const ty0 = Math.floor(l2y(latN, 14)), ty1 = Math.floor(l2y(latS, 14));
const mvtTiles = [];
for (let mx = tx0; mx <= tx1; mx++) {
  for (let my = ty0; my <= ty1; my++) {
    const lo0 = t2lo(mx, 14), lo1 = t2lo(mx + 1, 14);
    const la1 = t2la(my, 14), la0 = t2la(my + 1, 14);
    const wx0 = (lo0 - O.lon) * O.kx, wx1 = (lo1 - O.lon) * O.kx;
    const wz0 = -(la1 - O.lat) * O.kz, wz1 = -(la0 - O.lat) * O.kz;
    let hits = false;
    for (let tx = Math.floor(wx0 / CHUNK_SIZE); tx <= Math.floor(wx1 / CHUNK_SIZE) && !hits; tx++)
      for (let tz = Math.floor(wz0 / CHUNK_SIZE); tz <= Math.floor(wz1 / CHUNK_SIZE) && !hits; tz++)
        if (chunkSet.has(`${tx},${tz}`)) hits = true;
    if (hits) mvtTiles.push([mx, my]);
  }
}

const missingTiles = mvtTiles.filter(([mx, my]) => {
  const fp = path.join(CACHE_DIR, `${mx}_${my}.pbf`);
  return !fs.existsSync(fp) || fs.statSync(fp).size === 0;
});
if (missingTiles.length > 0) {
  const meta = await (await fetch('https://tiles.openfreemap.org/planet')).json();
  const tpl = meta.tiles[0];
  let idx = 0;
  await Promise.all(Array.from({ length: 16 }, async () => {
    while (idx < missingTiles.length) {
      const [mx, my] = missingTiles[idx++];
      const fp = path.join(CACHE_DIR, `${mx}_${my}.pbf`);
      const url = tpl.replace('{z}', 14).replace('{x}', mx).replace('{y}', my);
      for (let a = 0; a < 3; a++) {
        try {
          const res = await fetch(url);
          if (res.ok) { fs.writeFileSync(fp, Buffer.from(await res.arrayBuffer())); break; }
        } catch {}
      }
    }
  }));
}

// Liang-Barsky clip to [0, ext] x [0, ext]
function clipSegBox(x0, y0, x1, y1, ext) {
  let t0 = 0, t1 = 1;
  const dx = x1 - x0, dy = y1 - y0;
  for (const [p, q] of [[-dx, x0], [dx, ext - x0], [-dy, y0], [dy, ext - y0]]) {
    if (p === 0) { if (q < 0) return null; }
    else {
      const r = q / p;
      if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; }
      else { if (r < t0) return null; if (r < t1) t1 = r; }
    }
  }
  return [x0 + t0 * dx, y0 + t0 * dy, x0 + t1 * dx, y0 + t1 * dy];
}
function clipPolyBox(ring, ext) {
  const runs = [];
  let cur = null;
  for (let i = 0; i + 3 < ring.length; i += 2) {
    const c = clipSegBox(ring[i], ring[i + 1], ring[i + 2], ring[i + 3], ext);
    if (!c) { cur = null; continue; }
    const [ax, ay, bx, by] = c;
    if (Math.hypot(bx - ax, by - ay) < 0.01) continue;
    if (cur && Math.hypot(cur[cur.length - 2] - ax, cur[cur.length - 1] - ay) < 0.05) {
      cur.push(bx, by);
    } else {
      cur = [ax, ay, bx, by];
      runs.push(cur);
    }
  }
  return runs;
}

const RAMP_W = [7.5, 7.0, 6.8, 6.5, 6.0];
const ONEWAY_W = [12.5, 11.0, 9.0, 7.0, 5.8];
const TWOWAY_W = [21.0, 17.5, 14.0, 10.0, 7.2];

function mapCls(cls, ramp, oneway) {
  let c = -1;
  if (cls === 'motorway' || cls === 'trunk') c = 0;
  else if (cls === 'primary') c = 1;
  else if (cls === 'secondary') c = 2;
  else if (cls === 'tertiary') c = 3;
  else if (cls === 'minor') c = 4;
  if (c < 0) return null;
  const w = ramp ? RAMP_W[c] : oneway ? ONEWAY_W[c] : TWOWAY_W[c];
  return [c, w];
}

// 5) Decode all MVT tiles into candidate surface, bridge, and tunnel polylines + OSM attribute grid (for calibrating existing road widths)
const rawTunnels = [];
const candidates = [];
const osmAttrGrid = new Map();
function indexOsmAttr(pts, c, ramp, ow) {
  if (c > 3) return;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3];
    const L = Math.hypot(bx - ax, bz - az);
    if (L < 0.2) continue;
    const seg = [ax, az, bx, bz, (bx - ax) / L, (bz - az) / L, c, ramp ? 1 : 0, ow ? 1 : 0];
    for (let gx = Math.floor(Math.min(ax, bx) / RG); gx <= Math.floor(Math.max(ax, bx) / RG); gx++) {
      for (let gz = Math.floor(Math.min(az, bz) / RG); gz <= Math.floor(Math.max(az, bz) / RG); gz++) {
        const k = gk(gx, gz);
        let a = osmAttrGrid.get(k); if (!a) osmAttrGrid.set(k, a = []);
        a.push(seg);
      }
    }
  }
}

for (const [mx, my] of mvtTiles) {
  const fp = path.join(CACHE_DIR, `${mx}_${my}.pbf`);
  if (!fs.existsSync(fp)) continue;
  const rd = decodeMVT(ab(fp));
  for (const feat of rd('transportation')) {
    if (feat.type !== 2) continue;
    const p = feat.props;
    const ramp = p.ramp ? 1 : 0;
    const ow = p.oneway ? 1 : 0;
    const sp = mapCls(p.class, !!ramp, !!ow);
    if (!sp) continue;
    const [c, w] = sp;
    const br = p.brunnel || 'surface';
    for (const ring of feat.rings) {
      for (const clipped of clipPolyBox(ring, feat.extent)) {
        const pts = [];
        let inSeoul = false;
        for (let i = 0; i < clipped.length; i += 2) {
          const wx = (t2lo(mx + clipped[i] / feat.extent, 14) - O.lon) * O.kx;
          const wz = -(t2la(my + clipped[i + 1] / feat.extent, 14) - O.lat) * O.kz;
          pts.push(wx, wz);
          if (!inSeoul && chunkSet.has(`${Math.floor(wx / CHUNK_SIZE)},${Math.floor(wz / CHUNK_SIZE)}`)) inSeoul = true;
        }
        if (!inSeoul || pts.length < 4) continue;
        indexOsmAttr(pts, c, ramp, ow);
        if (br === 'tunnel') rawTunnels.push({ c, w, ow, ramp, pts });
        else candidates.push({ c, w, ow, ramp, isBr: br === 'bridge', isTun: false, pts });
      }
    }
  }
}

// 5b) Calibrate widths of EXISTING Seoul chunk roads (c <= 3) using live OSM ramp=1 & oneway=1
let calibratedRamp = 0, calibratedOneway = 0;
function matchOsmAttr(x, z, ux, uz) {
  let bestD = 9.0, best = null;
  const i0 = Math.floor(x / RG), j0 = Math.floor(z / RG);
  for (let di = -1; di <= 1; di++) {
    for (let dj = -1; dj <= 1; dj++) {
      for (const s of osmAttrGrid.get(gk(i0 + di, j0 + dj)) || []) {
        if (Math.abs(ux * s[4] + uz * s[5]) < 0.65) continue;
        const d = segDist(x, z, s[0], s[1], s[2], s[3]);
        if (d < bestD) { bestD = d; best = s; }
      }
    }
  }
  return best;
}

for (const rec of decodedChunks.values()) {
  for (const r of rec.dec.roads) {
    if (r.c > 3 || r.pts.length < 4) continue;
    const P = r.pts, nSeg = (P.length >> 1) - 1;
    let rampVotes = 0, owVotes = 0, matched = 0;
    const stride = Math.max(1, Math.floor(nSeg / 5));
    for (let s = 0; s < nSeg; s += stride) {
      const ax = P[s * 2], az = P[s * 2 + 1], bx = P[(s + 1) * 2], bz = P[(s + 1) * 2 + 1];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 0.3) continue;
      const hit = matchOsmAttr((ax + bx) * 0.5, (az + bz) * 0.5, (bx - ax) / L, (bz - az) / L);
      if (hit) {
        matched++;
        if (hit[7]) rampVotes++;
        if (hit[8]) owVotes++;
      }
    }
    const isRamp = matched > 0 && rampVotes * 2 >= matched;
    const isOw = !!(r.flags & RFLAG_ONEWAY) || (matched > 0 && owVotes * 2 >= matched);
    if (isRamp) {
      const tw = RAMP_W[r.c];
      if (Math.abs(r.w - tw) > 0.25) {
        r.w = tw;
        if (owVotes > 0) r.flags |= RFLAG_ONEWAY;
        rec.dirtyWidth = true;
        calibratedRamp++;
      }
    } else if (isOw) {
      const tw = ONEWAY_W[r.c];
      if (r.w > tw + 0.5) {
        r.w = tw;
        r.flags |= RFLAG_ONEWAY;
        rec.dirtyWidth = true;
        calibratedOneway++;
      }
    }
  }
}

// 6) Classify tunnels: accept ONLY urban underpasses (span <= 280m & terrain rise above portal chord <= 18m)
const tEnds = new Map();
const TEG = 4;
const addTEnd = (x, z, ti) => {
  const k = gk(Math.floor(x / TEG), Math.floor(z / TEG));
  let a = tEnds.get(k); if (!a) tEnds.set(k, a = []);
  a.push({ ti, x, z });
};
rawTunnels.forEach((t, ti) => {
  addTEnd(t.pts[0], t.pts[1], ti);
  addTEnd(t.pts[t.pts.length - 2], t.pts[t.pts.length - 1], ti);
});
const nearTEnds = (x, z) => {
  const i0 = Math.floor(x / TEG), j0 = Math.floor(z / TEG), out = [];
  for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++)
    for (const o of tEnds.get(gk(i0 + di, j0 + dj)) || []) if (Math.hypot(o.x - x, o.z - z) <= 3.0) out.push(o);
  return out;
};
const tVisited = new Uint8Array(rawTunnels.length);
let acceptedUnderpassComps = 0, rejectedMountainComps = 0;
for (let i = 0; i < rawTunnels.length; i++) {
  if (tVisited[i]) continue;
  const q = [i], mem = [];
  tVisited[i] = 1;
  while (q.length) {
    const u = q.pop(); mem.push(u);
    const P = rawTunnels[u].pts;
    for (const [x, z] of [[P[0], P[1]], [P[P.length - 2], P[P.length - 1]]]) {
      for (const o of nearTEnds(x, z)) if (!tVisited[o.ti]) { tVisited[o.ti] = 1; q.push(o.ti); }
    }
  }
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  const portals = [];
  for (const id of mem) {
    const P = rawTunnels[id].pts;
    for (let k = 0; k < P.length; k += 2) {
      if (P[k] < x0) x0 = P[k]; if (P[k] > x1) x1 = P[k];
      if (P[k + 1] < z0) z0 = P[k + 1]; if (P[k + 1] > z1) z1 = P[k + 1];
    }
    for (const [x, z] of [[P[0], P[1]], [P[P.length - 2], P[P.length - 1]]]) {
      if (nearTEnds(x, z).filter(o => o.ti !== id).length === 0) portals.push([x, z, H(x, z)]);
    }
  }
  const span = Math.hypot(x1 - x0, z1 - z0);
  if (span > 280) { rejectedMountainComps++; continue; }
  // Evaluate terrain rise above portal chord along all segments
  let maxRise = 0, forestN = 0, sampN = 0;
  for (const id of mem) {
    const P = rawTunnels[id].pts;
    for (let k = 0; k + 3 < P.length; k += 2) {
      const ax = P[k], az = P[k + 1], bx = P[k + 2], bz = P[k + 3];
      const L = Math.hypot(bx - ax, bz - az) || 1, m = Math.max(1, Math.ceil(L / 8));
      for (let s = 0; s <= m; s++) {
        const x = ax + (bx - ax) * s / m, z = az + (bz - az) * s / m;
        // Inverse-distance weighted portal chord height
        let chordH;
        if (portals.length >= 2) {
          let ws = 0, hs = 0;
          for (const [px, pz, ph] of portals) {
            const d = Math.hypot(x - px, z - pz);
            if (d < 0.5) { ws = 1; hs = ph; break; }
            const w = 1 / d; ws += w; hs += w * ph;
          }
          chordH = hs / ws;
        } else if (portals.length === 1) {
          chordH = portals[0][2];
        } else {
          chordH = Math.min(H(P[0], P[1]), H(P[P.length - 2], P[P.length - 1]));
        }
        maxRise = Math.max(maxRise, H(x, z) - chordH);
        if (coverAt(x, z) === 1) forestN++;
        sampN++;
      }
    }
  }
  const forestPct = forestN / Math.max(1, sampN);
  if (maxRise <= 18 && !(maxRise > 12 && forestPct >= 0.5)) {
    acceptedUnderpassComps++;
    for (const id of mem) {
      const t = rawTunnels[id];
      candidates.push({ c: t.c, w: t.w, ow: t.ow, ramp: t.ramp, isBr: false, isTun: true, pts: t.pts });
    }
  } else {
    rejectedMountainComps++;
  }
}

// Sort candidates: arterials first (c=0..4), underpasses & bridges before general surface
candidates.sort((a, b) => (a.c - b.c) || ((b.isTun ? 2 : b.isBr ? 1 : 0) - (a.isTun ? 2 : a.isBr ? 1 : 0)));

// Exact 500m chunk clipper: emits exact shared boundary vertices on x=tx*500 & z=tz*500
function clipPolylineToChunks(pts) {
  const out = [];
  let curTx = null, curTz = null, curPts = null;
  const flush = () => {
    if (curPts && curPts.length >= 4) out.push({ tx: curTx, tz: curTz, pts: curPts });
    curTx = null; curTz = null; curPts = null;
  };
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3];
    const dx = bx - ax, dz = bz - az;
    const ts = [0, 1];
    if (Math.abs(dx) > 1e-6) {
      const i0 = Math.floor(Math.min(ax, bx) / CHUNK_SIZE) + 1;
      const i1 = Math.floor(Math.max(ax, bx) / CHUNK_SIZE);
      for (let g = i0; g <= i1; g++) {
        const t = (g * CHUNK_SIZE - ax) / dx;
        if (t > 1e-6 && t < 1 - 1e-6) ts.push(t);
      }
    }
    if (Math.abs(dz) > 1e-6) {
      const j0 = Math.floor(Math.min(az, bz) / CHUNK_SIZE) + 1;
      const j1 = Math.floor(Math.max(az, bz) / CHUNK_SIZE);
      for (let g = j0; g <= j1; g++) {
        const t = (g * CHUNK_SIZE - az) / dz;
        if (t > 1e-6 && t < 1 - 1e-6) ts.push(t);
      }
    }
    ts.sort((u, v) => u - v);
    for (let k = 0; k + 1 < ts.length; k++) {
      const t0 = ts[k], t1 = ts[k + 1];
      if (t1 - t0 < 1e-6) continue;
      const x0 = q1(ax + dx * t0), z0 = q1(az + dz * t0);
      const x1 = q1(ax + dx * t1), z1 = q1(az + dz * t1);
      if (x0 === x1 && z0 === z1) continue;
      const mx = ax + dx * (t0 + t1) * 0.5, mz = az + dz * (t0 + t1) * 0.5;
      const tx = Math.floor(mx / CHUNK_SIZE), tz = Math.floor(mz / CHUNK_SIZE);
      if (tx !== curTx || tz !== curTz) {
        flush();
        curTx = tx; curTz = tz; curPts = [x0, z0, x1, z1];
      } else {
        if (curPts[curPts.length - 2] !== x0 || curPts[curPts.length - 1] !== z0) curPts.push(x0, z0);
        curPts.push(x1, z1);
      }
    }
  }
  flush();
  return out;
}

// Simplify colinear intermediate densified points (preserve chunk/junction endpoints)
function simplifyPts(pts, eps = 0.25) {
  if (pts.length <= 4) return pts;
  const keep = [pts[0], pts[1]];
  for (let i = 2; i + 2 < pts.length; i += 2) {
    const ax = keep[keep.length - 2], az = keep[keep.length - 1];
    const px = pts[i], pz = pts[i + 1];
    const bx = pts[i + 2], bz = pts[i + 3];
    if (segDist(px, pz, ax, az, bx, bz) > eps) keep.push(px, pz);
  }
  keep.push(pts[pts.length - 2], pts[pts.length - 1]);
  return keep;
}

// 7) Extract missing runs, enforce safety filters, snap junctions, and clip to 500m chunks
let addedSurfRuns = 0, addedBrRuns = 0, addedTunRuns = 0, addedChunkPieces = 0;
let skippedBldg = 0, skippedCampus = 0, skippedLandmark = 0;
const addedByCls = {};

for (const cand of candidates) {
  const P = cand.pts;
  // Densify to <= 5m steps so we can extract clean uncovered runs and clip safely around buildings/campus
  const dense = [[P[0], P[1]]];
  for (let i = 0; i + 3 < P.length; i += 2) {
    const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3];
    const L = Math.hypot(bx - ax, bz - az);
    const m = Math.max(1, Math.ceil(L / 5));
    for (let k = 1; k <= m; k++) dense.push([ax + (bx - ax) * k / m, az + (bz - az) * k / m]);
  }
  if (dense.length < 2) continue;

  // Evaluate each elementary segment for coverage
  const segCount = dense.length - 1;
  const uncov = new Uint8Array(segCount);
  for (let i = 0; i < segCount; i++) {
    const [ax, az] = dense[i], [bx, bz] = dense[i + 1];
    const L = Math.hypot(bx - ax, bz - az);
    if (L < 0.05) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L;
    const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
    if (!isCoveredBy(roadGrid, mx, mz, ux, uz, cand.isBr, cand.isTun) &&
        !isCoveredBy(addedGrid, mx, mz, ux, uz, cand.isBr, cand.isTun)) {
      uncov[i] = 1;
    }
  }

  // Group contiguous uncovered runs (bridge tiny 1-segment perpendicular crossings!)
  for (let i = 1; i + 1 < segCount; i++) {
    if (!uncov[i] && uncov[i - 1] && uncov[i + 1]) uncov[i] = 1;
  }

  let s = 0;
  while (s < segCount) {
    if (!uncov[s]) { s++; continue; }
    let e = s;
    while (e < segCount && uncov[e]) e++;
    // Measure raw uncovered length
    let runLen = 0;
    for (let k = s; k < e; k++) runLen += Math.hypot(dense[k + 1][0] - dense[k][0], dense[k + 1][1] - dense[k][1]);
    const minLen = (cand.isTun || cand.isBr || cand.c <= 3) ? 4.0 : 10.0;
    if (runLen >= minLen) {
      // Extend by 1 vertex on each end (if available) to seamlessly connect onto existing road
      const sExt = Math.max(0, s - 1), eExt = Math.min(segCount, e + 1);
      const rawRun = [];
      for (let k = sExt; k <= eExt; k++) rawRun.push([dense[k][0], dense[k][1]]);

      // Snap endpoints to nearest existing road within 4.0m for 0.0m continuity
      const sn0 = snapToRoad(rawRun[0][0], rawRun[0][1], 4.0);
      if (sn0) rawRun[0] = sn0;
      const sn1 = snapToRoad(rawRun[rawRun.length - 1][0], rawRun[rawRun.length - 1][1], 4.0);
      if (sn1) rawRun[rawRun.length - 1] = sn1;

      // Safety clip: split around campus, hero landmarks, and buildings (0.75m fine sampling!)
      const safeRuns = [];
      let cur = [];
      const flushSafe = () => {
        if (cur.length >= 4) {
          let l = 0;
          for (let j = 2; j < cur.length; j += 2) l += Math.hypot(cur[j] - cur[j - 2], cur[j + 1] - cur[j - 1]);
          if (l >= 3.0) safeRuns.push(cur);
        }
        cur = [];
      };
      for (let k = 0; k + 1 < rawRun.length; k++) {
        const [ax, az] = rawRun[k], [bx, bz] = rawRun[k + 1];
        const L = Math.hypot(bx - ax, bz - az);
        const steps = Math.max(1, Math.ceil(L / 0.75));
        let bad = false;
        for (let st = 0; st <= steps; st++) {
          const x = ax + (bx - ax) * st / steps, z = az + (bz - az) * st / steps;
          if (inCampusPad(x, z, 1.5)) { bad = true; skippedCampus++; break; }
          if (inHeroLandmark(x, z)) { bad = true; skippedLandmark++; break; }
          if (!cand.isBr && cand.c <= 4 && hitsBuilding(x, z, 0.45, 0)) { bad = true; skippedBldg++; break; }
          if (cand.isBr && hitsBuilding(x, z, 0.2, 18)) { bad = true; skippedBldg++; break; }
        }
        if (bad) {
          flushSafe();
        } else {
          if (!cur.length) cur.push(ax, az);
          cur.push(bx, bz);
        }
      }
      flushSafe();

      const flags = (cand.isBr ? RFLAG_BRIDGE : 0) | (cand.ow ? RFLAG_ONEWAY : 0);
      for (const sr of safeRuns) {
        const simp = simplifyPts(sr, 0.25);
        // Final double-check on quantized segments before committing
        const pieces = clipPolylineToChunks(simp);
        let keptAny = false;
        for (const pc of pieces) {
          const ck = chunkKey(pc.tx, pc.tz);
          const rec = decodedChunks.get(ck);
          if (!rec) continue;
          // Double check quantized segment against buildings & campus (exact audit-conflicts.mjs guarantee!)
          let clean = true;
          const Pq = pc.pts;
          let pLen = 0;
          for (let j = 0; j + 3 < Pq.length && clean; j += 2) {
            const ax = Pq[j], az = Pq[j + 1], bx = Pq[j + 2], bz = Pq[j + 3];
            const L = Math.hypot(bx - ax, bz - az);
            pLen += L;
            const n = Math.max(1, Math.ceil(L / 1.0));
            for (let st = 0; st <= n; st++) {
              const x = ax + (bx - ax) * st / n, z = az + (bz - az) * st / n;
              if (inCampusPad(x, z, 0.5)) { clean = false; break; }
              if (!cand.isBr && cand.c <= 4 && hitsBuilding(x, z, 0.15, 0)) { clean = false; break; }
            }
          }
          if (!clean || pLen < 1.5) continue;
          rec.addedRoads.push({ c: cand.c, w: cand.w, flags, pts: Float32Array.from(Pq) });
          for (let j = 0; j + 3 < Pq.length; j += 2) {
            indexRoadSeg(addedGrid, Pq[j], Pq[j + 1], Pq[j + 2], Pq[j + 3], cand.c, cand.isBr);
          }
          addedChunkPieces++;
          keptAny = true;
        }
        if (keptAny) {
          if (cand.isTun) addedTunRuns++;
          else if (cand.isBr) addedBrRuns++;
          else addedSurfRuns++;
          addedByCls[cand.c] = (addedByCls[cand.c] || 0) + 1;
        }
      }
    }
    s = e;
  }
}

// 8) Write modified chunks + update manifest.json + sync arch-inst/*.bin & arch-map/index.json SHA-256
const archMap = JSON.parse(fs.readFileSync(ARCH_MAP_INDEX, 'utf8'));
let modifiedChunks = 0, syncedInst = 0, syncedMap = 0, addedBytes = 0;

for (const [ck, rec] of decodedChunks) {
  if (!rec.addedRoads.length && !rec.dirtyWidth) continue;
  modifiedChunks++;
  const nextRoads = [...rec.dec.roads, ...rec.addedRoads];
  const buf = encodeChunk(rec.dec.tx, rec.dec.tz, rec.dec.buildings, nextRoads);
  const raw = Buffer.from(buf);
  addedBytes += raw.byteLength - rec.meta.bytes;

  if (!DRY_RUN) {
    fs.writeFileSync(path.join(CH, rec.meta.file), raw);
    const digest = createHash('sha256').update(raw).digest();
    const hex = digest.toString('hex');
    const instFile = path.join(INST_DIR, `${rec.dec.tx}_${rec.dec.tz}.bin`);
    if (fs.existsSync(instFile)) {
      const ib = fs.readFileSync(instFile);
      digest.copy(ib, 16, 0, 32);
      fs.writeFileSync(instFile, ib);
      syncedInst++;
    }
    if (archMap.chunks[rec.meta.file]) {
      archMap.chunks[rec.meta.file].chunkSha256 = hex;
      syncedMap++;
    }
    manifest.chunks[ck] = {
      ...rec.meta,
      bytes: raw.byteLength,
      r: nextRoads.length,
    };
  }
}

if (!DRY_RUN && modifiedChunks > 0) {
  let sumR = 0, sumBytes = 0;
  for (const meta of Object.values(manifest.chunks)) {
    sumR += meta.r;
    sumBytes += meta.bytes;
  }
  const spawn = (manifest.places || []).find(p => p.name === '서울대입구') || { x: 0, z: 0 };
  const [stx, stz] = chunkCoords(spawn.x, spawn.z);
  let init3x3 = 0;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const m = manifest.chunks[chunkKey(stx + dx, stz + dz)];
      if (m) init3x3 += m.bytes;
    }
  }
  manifest.stats.roads = sumR;
  manifest.stats.totalChunkBytes = sumBytes;
  manifest.stats.initial3x3Bytes = init3x3;
  manifest.stats.initialBootBytes = init3x3 + (manifest.stats.initialTerrainBytes || 0) + (manifest.hlod?.bytes || 0);
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest));
  if (syncedMap > 0) fs.writeFileSync(ARCH_MAP_INDEX, JSON.stringify(archMap));
}

console.log(JSON.stringify({
  dryRun: DRY_RUN,
  mvtTiles: mvtTiles.length,
  origTotalRoads,
  calibratedRamp,
  calibratedOneway,
  acceptedUnderpassComps,
  rejectedMountainComps,
  addedSurfRuns,
  addedBrRuns,
  addedTunRuns,
  addedByCls,
  addedChunkPieces,
  modifiedChunks,
  addedBytesKB: +(addedBytes / 1024).toFixed(1),
  skippedBldg,
  skippedCampus,
  skippedLandmark,
  syncedInst,
  syncedMap,
}, null, 2));
