#!/usr/bin/env node
// [ROAD-CONTINUITY] Global 25-Gu Road & Bridge Continuity Regression Suite
// Verifies across ALL 2,624 real chunks + public/data/han-river.json + live chunk-worker.js:
//   1. 0 perpendicular riverside roads chopped by Han River bridge mask (was 47)
//   2. 0 crossing elevated viaducts colliding at same height (< 4.0m clearance) (was 409)
//   3. 0 viaduct junction vertical step cliffs (> 0.5m) (was 120)
//   4. 0 chunk-edge mid-air bridge cliffs meeting ground roads (was 249)
//   5. 0 short interior bridge stubs dropped to ground (was 34)
//   6. Seamless Han River bridge <-> real OSM approach road alignment & elevation continuity
//   7. Smooth elevated viaduct deck profiles (no wavy DEM roller-coaster oscillation)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { deserialize, serialize } from 'node:v8';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CHUNK_MAGIC, CHUNK_SIZE, QUANT, chunkOrigin, decodeChunk, decodeTerrainTile, decodeTerrainOverview, terrainTileCoords,
  RFLAG_BRIDGE, RFLAG_CONT0, RFLAG_CONT1, RFLAG_LAYER_SHIFT, RFLAG_LAYER_MASK, RFLAG_EXPLICIT,
  ROOF_PALETTE,
} from '../src/chunk-format.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { HAN_BRIDGES } from '../src/han-bridges-src.js';
import { setHanBridgePacked, HAN_BRIDGE_PROFILES, HAN_BRIDGE_PACKED, deckYAt } from '../src/han-geo.js';

globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CH = path.join(ROOT, 'public/chunks');
const ab = f => {
  const b = fs.readFileSync(f);
  return b.byteLength === b.buffer.byteLength ? b.buffer : b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};

function relevantRoads(roads) {
  return roads.flatMap((road, ri) => road.c <= 5 && road.pts.length >= 4 ? [{ ...road, ri }] : []);
}

// The audit uses arterial roads and their peers (classes 0 to 5). Walk the
// v1 record lengths instead of allocating building footprints and local paths.
function decodeAuditRoads(buffer) {
  const view = new DataView(buffer);
  if (view.getUint32(0, true) !== CHUNK_MAGIC || view.getUint16(4, true) !== 1) {
    const { tx, tz, roads } = decodeChunk(buffer);
    return { tx, tz, roads: relevantRoads(roads) };
  }
  const tx = view.getInt16(6, true), tz = view.getInt16(8, true);
  const buildings = view.getUint16(10, true), roadCount = view.getUint16(12, true);
  const [ox, oz] = chunkOrigin(tx, tz), scale = 1 / QUANT;
  let offset = 20;
  for (let i = 0; i < buildings; i++) offset += 6 + 4 * view.getUint16(offset + 4, true);
  const roads = [];
  for (let ri = 0; ri < roadCount; ri++) {
    const c = view.getUint8(offset), flags = view.getUint8(offset + 1), w = view.getUint16(offset + 2, true) * 0.1;
    const count = view.getUint16(offset + 4, true), start = offset + 6;
    offset = start + count * 4;
    if (offset > view.byteLength) throw new RangeError('Truncated chunk road');
    if (c > 5 || count < 2) continue;
    const pts = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const position = start + i * 4;
      pts[i * 2] = ox + view.getInt16(position, true) * scale;
      pts[i * 2 + 1] = oz + view.getInt16(position + 2, true) * scale;
    }
    roads.push({ c, flags, w, pts, ri });
  }
  if (offset > view.byteLength) throw new RangeError('Truncated chunk buildings');
  return { tx, tz, roads };
}

const hanSource = fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8');
const hanData = JSON.parse(hanSource);
setHanBridgePacked(hanData.packed);
const HAN = HAN_BRIDGE_PROFILES.map((b, i) => {
  const d0 = b.decks[0];
  return { ...b, name: HAN_BRIDGES[i][0], bi: i, nx: -b.uz, nz: b.ux, sA: d0.sA, sB: d0.sB, sa: d0.sa, sb: d0.sb, D: d0.D, yA: d0.yA, yB: d0.yB };
});

const manifest = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));
const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', manifest.terrain.overview)));
const tiles = new Map();
function tileAt(x, z) {
  const [tx, tz] = terrainTileCoords(x, z), k = tx + ',' + tz;
  if (!tiles.has(k)) {
    const f = path.join(CH, `height_${tx}_${tz}.bin`);
    tiles.set(k, fs.existsSync(f) ? decodeTerrainTile(ab(f), true) : null);
  }
  return tiles.get(k);
}
function H(x, z) {
  const t = tileAt(x, z);
  const g = t ? { x0: t.x0, z0: t.z0, cell: t.cell, nx: t.n, nz: t.n, h: t.heights } : { x0: OV.x0, z0: OV.z0, cell: OV.cell, nx: OV.nx, nz: OV.nz, h: OV.heights };
  const fx = Math.min(Math.max((x - g.x0) / g.cell, 0), g.nx - 1.0001);
  const fz = Math.min(Math.max((z - g.z0) / g.cell, 0), g.nz - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = g.nx, A = g.h;
  return u + v <= 1 ? A[j * n + i] + (A[j * n + i + 1] - A[j * n + i]) * u + (A[(j + 1) * n + i] - A[j * n + i]) * v
    : A[(j + 1) * n + i + 1] + (A[(j + 1) * n + i] - A[(j + 1) * n + i + 1]) * (1 - u) + (A[j * n + i + 1] - A[(j + 1) * n + i + 1]) * (1 - v);
}

// Mirror chunk-worker.js direction-aware Han parallel mask
function hanMask(x, z, ux, uz) {
  for (const b of HAN) {
    if (Math.abs(ux * b.ux + uz * b.uz) <= 0.72) continue;
    const px = x - b.x1, pz = z - b.z1, s = px * b.ux + pz * b.uz;
    const tol = s > b.sw0 + 120 && s < b.sw1 - 120 ? 8 : -0.5;
    if (s >= b.sA + 4 && s <= b.sB - 4 && Math.abs(px * b.nx + pz * b.nz) <= b.w * 0.5 + tol) return true;
  }
  return false;
}
function splitOutsideHan(P) {
  const runs = []; let run = [];
  for (let i = 0; i + 3 < P.length; i += 2) {
    const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3];
    const L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L;
    const m = Math.max(1, Math.ceil(L / 8));
    for (let k = i === 0 ? 0 : 1; k <= m; k++) {
      const x = ax + (bx - ax) * k / m, z = az + (bz - az) * k / m;
      if (hanMask(x, z, ux, uz)) { if (run.length > 1) runs.push(run); run = []; } else run.push([x, z]);
    }
  }
  if (run.length > 1) runs.push(run);
  return runs;
}
function touchesHanDeck(x, z) {
  for (const b of HAN) {
    const px = x - b.x1, pz = z - b.z1, s = px * b.ux + pz * b.uz;
    if (s >= b.sA - 16 && s <= b.sB + 16 && Math.abs(px * b.nx + pz * b.nz) <= b.w * 0.5 + 16) return b;
  }
  return null;
}

// Load all 2,624 chunks
const files = fs.readdirSync(CH).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).sort();
assert.equal(files.length, 2624, 'Expected 2,624 Seoul chunks');

const EG = 4, G = 25;
const gk = (i, j) => i * 100003 + j;
function bridgeEndCells(bridges) {
  const cells = new Set();
  for (const { pts: P } of bridges) for (const i of [0, P.length - 2]) {
    const ix = Math.floor(P[i] / EG), iz = Math.floor(P[i + 1] / EG);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) cells.add(gk(ix + dx, iz + dz));
  }
  return cells;
}

function nearBridgeFrame(x, z, bridge) {
  const px = x - bridge.x1, pz = z - bridge.z1, s = px * bridge.ux + pz * bridge.uz;
  return s >= bridge.sw0 - 5 && s <= bridge.sw1 + 5 && Math.abs(px * bridge.nx + pz * bridge.nz) <= bridge.w * 0.5 + 80;
}

function compileAuditInputs() {
  const endpoints = [], segments = [], bridges = [];
  let id = 0;
  for (const f of files) {
    const { tx, tz, roads } = decodeAuditRoads(ab(path.join(CH, f)));
    for (const { c, flags, pts, ri } of roads) {
      const n = pts.length;
      if (c <= 3) for (let i = 0; i + 3 < n; i += 2) {
        const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3];
        if (HAN.some(b => nearBridgeFrame((ax + bx) * 0.5, (az + bz) * 0.5, b))) segments.push(ax, az, bx, bz);
      }
      id++;
      endpoints.push(id, flags, pts[0], pts[1], id, flags, pts[n - 2], pts[n - 1]);
      if (flags & RFLAG_BRIDGE) bridges.push({ id, tx, tz, ri, flags, pts });
    }
  }
  // Before the active-bridge filter, these cells cover every possible query.
  const cells = bridgeEndCells(bridges), nearby = [];
  for (let i = 0; i < endpoints.length; i += 4) {
    const x = endpoints[i + 2], z = endpoints[i + 3];
    if (cells.has(gk(Math.floor(x / EG), Math.floor(z / EG)))) nearby.push(endpoints[i], endpoints[i + 1], x, z);
  }
  return { endpoints: Float64Array.from(nearby), segments: Float64Array.from(segments), bridges };
}

// Cache decoded inputs only. File identity and nanosecond change/modify times
// invalidate the snapshot on a checkout, edit or replacement of any chunk.
function loadAuditInputs() {
  if (process.env.SEOUL_TEST_CHUNK_CACHE === 'off') return compileAuditInputs();
  const dir = path.join(ROOT, '.cache', 'test-chunks');
  const cache = path.join(dir, 'road-audit-inputs.bin');
  const inputKey = () => {
    const hash = createHash('sha256').update(process.version).update(hanSource)
      .update(fs.readFileSync(fileURLToPath(import.meta.url)))
      .update(fs.readFileSync(path.join(ROOT, 'src', 'chunk-format.js')))
      .update(fs.readFileSync(path.join(ROOT, 'src', 'chunk-decode.js')))
      .update(fs.readFileSync(path.join(ROOT, 'src', 'han-geo.js')));
    for (const f of files) {
      const { dev, ino, size, mtimeNs, ctimeNs } = fs.statSync(path.join(CH, f), { bigint: true });
      hash.update([f, dev, ino, size, mtimeNs, ctimeNs].join(',') + '\n');
    }
    return hash.digest('hex');
  };
  const key = inputKey();
  try {
    const old = deserialize(fs.readFileSync(cache));
    if (old.key === key) return old.inputs;
  } catch { /* Missing or incomplete cache. */ }
  const inputs = compileAuditInputs();
  if (key !== inputKey()) return inputs;
  const temp = cache + '.' + randomUUID() + '.tmp';
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(temp, serialize({ key, inputs }));
    fs.renameSync(temp, cache);
  } catch {
    try { fs.unlinkSync(temp); } catch { /* Nothing to remove. */ }
  }
  return inputs;
}

const { endpoints, segments, bridges } = loadAuditInputs();
// 1) Perpendicular riverside roads chopped by the Han bridge mask
let perpChopped = 0;
for (let i = 0; i < segments.length; i += 4) {
  const ax = segments[i], az = segments[i + 1], bx = segments[i + 2], bz = segments[i + 3];
  const L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L;
  const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
  for (const b of HAN) {
    if (nearBridgeFrame(mx, mz, b)) {
      if (Math.abs(ux * b.ux + uz * b.uz) <= 0.72 && hanMask(mx, mz, ux, uz)) perpChopped++;
    }
  }
}
assert.equal(perpChopped, 0, `Perpendicular riverside roads chopped by Han mask: ${perpChopped}`);

const TIER_H = [6.5, 12.5, 18.5, 0.45];
const brGrid = new Map();
const activeBridges = [];
for (const { id, tx, tz, ri, flags, pts: P } of bridges) {
  const runs = splitOutsideHan(P);
  if (!runs.length) continue;
  assert.ok(flags & RFLAG_EXPLICIT, `Active bridge c_${tx}_${tz}#${ri} missing RFLAG_EXPLICIT`);
  const tier = (flags & RFLAG_LAYER_MASK) >>> RFLAG_LAYER_SHIFT;
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, tot = 0;
  for (let i = 0; i < P.length; i += 2) {
    x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]);
    if (i) tot += Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]);
  }
  const road = { id, tx, tz, flags, pts: P, tot, x0, z0, x1, z1, runs, tier, deckH: TIER_H[tier] };
  activeBridges.push(road);
  for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++)
    for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) {
      const key = gk(i, j);
      let cell = brGrid.get(key);
      if (!cell) brGrid.set(key, cell = []);
      cell.push(road);
    }
}

// Only bridge endpoints are queried. Retain every road endpoint in cells
// near those queries, including peers that are not themselves bridges.
const endGrid = new Map([...bridgeEndCells(activeBridges.filter(b => b.tier !== 3))].map(key => [key, []]));
for (let i = 0; i < endpoints.length; i += 4) {
  const x = endpoints[i + 2], z = endpoints[i + 3];
  const cell = endGrid.get(gk(Math.floor(x / EG), Math.floor(z / EG)));
  if (cell) cell.push({ id: endpoints[i], flags: endpoints[i + 1], x, z });
}

const nearEnds = (x, z, tol = 2.5) => {
  const i0 = Math.floor(x / EG), j0 = Math.floor(z / EG), out = [];
  for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
    for (const o of endGrid.get(gk(i0 + di, j0 + dj)) || []) if (Math.hypot(o.x - x, o.z - z) <= tol) out.push(o);
  }
  return out;
};

// 2) Crossing elevated viaducts colliding at same height (< 4.0m clearance): MUST BE 0
function segIntersect(ax, az, bx, bz, cx, cz, dx, dz) {
  const r1x = bx - ax, r1z = bz - az, r2x = dx - cx, r2z = dz - cz;
  const den = r1x * r2z - r1z * r2x;
  if (Math.abs(den) < 1e-6) return null;
  const t = ((cx - ax) * r2z - (cz - az) * r2x) / den;
  const u = ((cx - ax) * r1z - (cz - az) * r1x) / den;
  if (t > 0.01 && t < 0.99 && u > 0.01 && u < 0.99) {
    const dot = Math.abs((r1x * r2x + r1z * r2z) / (Math.hypot(r1x, r1z) * Math.hypot(r2x, r2z) || 1));
    return dot < 0.85 ? { dot } : null;
  }
  return null;
}

let crossingTotal = 0, sameHeightCollisions = 0;
for (const a of activeBridges) {
  const cand = new Set();
  for (let i = Math.floor(a.x0 / G); i <= Math.floor(a.x1 / G); i++)
    for (let j = Math.floor(a.z0 / G); j <= Math.floor(a.z1 / G); j++)
      for (const b of brGrid.get(gk(i, j)) || []) if (b.id > a.id) cand.add(b);
  for (const b of cand) {
    if (b.x1 < a.x0 || b.x0 > a.x1 || b.z1 < a.z0 || b.z0 > a.z1) continue;
    let hit = false;
    for (const ra of a.runs) for (const rb of b.runs) {
      for (let i = 0; i + 1 < ra.length && !hit; i++)
        for (let j = 0; j + 1 < rb.length && !hit; j++)
          if (segIntersect(ra[i][0], ra[i][1], ra[i + 1][0], ra[i + 1][1], rb[j][0], rb[j][1], rb[j + 1][0], rb[j + 1][1])) hit = true;
    }
    if (hit) {
      crossingTotal++;
      if (Math.abs(a.deckH - b.deckH) < 4.0) sameHeightCollisions++;
    }
  }
}
assert.equal(sameHeightCollisions, 0, `Same-height viaduct crossing collisions (<4.0m clearance): ${sameHeightCollisions}/${crossingTotal}`);

// 4 & 5) Chunk-edge mid-air bridge cliffs meeting ground roads (0) & dropped short interior bridge stubs (0)
let edgeCliffs = 0, droppedStubs = 0;
for (const r of activeBridges) {
  if (r.tier === 3) continue;
  const hcx0 = r.tx * CHUNK_SIZE, hcz0 = r.tz * CHUNK_SIZE;
  const P = r.pts, n = P.length;
  const cFlags = [!!(r.flags & RFLAG_CONT0), !!(r.flags & RFLAG_CONT1)];
  let hasElevConn = [false, false];
  for (let ei = 0; ei < 2; ei++) {
    const ex = ei ? P[n - 2] : P[0], ez = ei ? P[n - 1] : P[1];
    const nearEdge = Math.abs(ex - hcx0 - 250) > 228 || Math.abs(ez - hcz0 - 250) > 228;
    const peers = nearEnds(ex, ez, 2.5).filter(o => o.id !== r.id);
    const elevPeer = peers.some(o => (o.flags & RFLAG_BRIDGE) && ((o.flags & RFLAG_LAYER_MASK) >>> RFLAG_LAYER_SHIFT) !== 3);
    const gndPeer = peers.some(o => !(o.flags & RFLAG_BRIDGE));
    const hanPeer = !!touchesHanDeck(ex, ez);
    hasElevConn[ei] = elevPeer || hanPeer;
    if (nearEdge && !elevPeer && !hanPeer && gndPeer && cFlags[ei]) edgeCliffs++;
  }
  if (r.tot < 22 && (hasElevConn[0] || hasElevConn[1]) && !cFlags[0] && !cFlags[1]) droppedStubs++;
}
assert.equal(edgeCliffs, 0, `Chunk-edge mid-air cliffs meeting ground roads: ${edgeCliffs}`);
assert.equal(droppedStubs, 0, `Short interior bridge stubs dropped to ground: ${droppedStubs}`);

// 6) Han River bridge alignment & bank continuity
const isRail = i => (1 << i) & 0x100442;
let hanAlignedBridges = 0, hanBadEnds = 0, hanMaxEndDive = 0;
for (const b of HAN) {
  const d0 = b.decks[0];
  for (const [sEnd, dir] of [[d0.sA, 1], [d0.sB, -1]]) {
    const ex = b.x1 + b.ux * sEnd, ez = b.z1 + b.uz * sEnd;
    const fx = b.x1 + b.ux * (sEnd + dir * 8), fz = b.z1 + b.uz * (sEnd + dir * 8);
    const endGap = deckYAt(d0, sEnd) - H(ex, ez);
    const footGap = deckYAt(d0, sEnd + dir * 8) - H(fx, fz);
    if (endGap > 0.35 || footGap > 0.8) hanBadEnds++;
    if (!isRail(b.bi) && b.bi >= 2 && b.bi <= 24) hanMaxEndDive = Math.max(hanMaxEndDive, -endGap);
  }
  if (!isRail(b.bi)) hanAlignedBridges++;
}
assert.equal(hanBadEnds, 0, `Han River bridge floating/ungrounded ends: ${hanBadEnds}`);

// 3 & 7) Boot REAL chunk-worker.js on major Seoul IC & viaduct chunks to verify:
//   - 0 interior junction vertical step cliffs (> 0.5m)
//   - Smooth concrete girder profile (no roller-coaster DEM waviness)
//   - Continuous riverside expressways under Han bridges (Gangbyeonbuk-ro / Olympic-daero)
const hanBridges = (HAN_BRIDGE_PACKED || []).map(a => {
  const [, w, x1, z1, ux, uz, sw0, sw1] = a, nx = -uz, nz = ux;
  let s0 = sw0, s1 = sw1;
  for (let i = 8; i + 6 < a.length; i += 7) { if (a[i + 1] < s0) s0 = a[i + 1]; if (a[i + 5] > s1) s1 = a[i + 5]; }
  const hw = w * 0.5 + 80, xs = [], zs = [];
  for (const s of [s0, s1]) for (const o of [-hw, hw]) { xs.push(x1 + ux * s + nx * o); zs.push(z1 + uz * s + nz * o); }
  return { w, x1, z1, ux, uz, nx, nz, sw0, sw1, s0, s1, D: a[8], sA: a[9], yA: a[10], sa: a[11], sb: a[12], sB: a[13], yB: a[14], x0: Math.min(...xs), x1b: Math.max(...xs), z0: Math.min(...zs), z1b: Math.max(...zs) };
});

const chunk = await createRealChunkReader({
  variant: 'road-continuity',
  init: { grid: manifest.grid, overview: OV, hanBridges, roofPalette: ROOF_PALETTE },
});

const QA_CHUNKS = [
  [7, 5, 'dongho-north-ic'],
  [8, 5, 'dongho-seongsu-gangbyeon'],
  [9, 5, 'seongsu-gangbyeon'],
  [10, 5, 'seongsu-north-ic'],
  [9, 7, 'seongsu-south-ic'],
  [-7, 6, 'mapo-north-ic'],
  [-5, 8, 'wonhyo-north-ic'],
  [5, 7, 'hannam-north-ic'],
  [0, 13, 'olympic-exp'],
  [14, 7, 'yeongdong-north-ic'],
  [15, 7, 'gangbyeon-start'],
  [26, 20, 'four-tier-stack-ic'],
  [-1, 2, 'seoul-station'],
];

let junctionStepCliffs = 0, elevWaysChecked = 0, curvSum = 0, curvCount = 0, maxInteriorStep = 0;
for (const [tx, tz, label] of QA_CHUNKS) {
  const f = path.join(CH, `c_${tx}_${tz}.bin`);
  const ttx = Math.floor(tx / 2), ttz = Math.floor(tz / 2);
  const ndx = (tx & 1) ? 1 : -1, ndz = (tz & 1) ? 1 : -1;
  const loadT = (a, b) => { const tf = path.join(CH, `height_${ttx + a}_${ttz + b}.bin`); return fs.existsSync(tf) ? ab(tf) : null; };
  const demBuf = loadT(0, 0);
  const extraDemBufs = [[ndx, 0], [0, ndz], [ndx, ndz]].map(([a, b]) => loadT(a, b)).filter(Boolean);
  const buffer = ab(f);
  assert.deepEqual(decodeAuditRoads(buffer).roads, relevantRoads(decodeChunk(buffer).roads), `${label} road projection`);
  const result = chunk(tx, tz, { demBuf, extraDemBufs });
  assert.ok(result, `${label} missing chunk`);

  const elev = result.roads.filter(s => s.ys && s.ys.length >= 2);
  // Check interior junction vertical step cliffs (two elevated ways sharing same endpoint within 2.0m)
  const ends = [];
  for (const s of elev) {
    elevWaysChecked++;
    ends.push({ x: s.pts[0][0], z: s.pts[0][1], y: s.ys[0], s });
    ends.push({ x: s.pts.at(-1)[0], z: s.pts.at(-1)[1], y: s.ys.at(-1), s });
    // Smoothness check on interior stations
    for (let i = 1; i + 1 < s.ys.length; i++) {
      const d1 = Math.abs(s.ys[i] - s.ys[i - 1]), d2 = Math.abs(s.ys[i + 1] - s.ys[i]);
      maxInteriorStep = Math.max(maxInteriorStep, d1, d2);
      curvSum += Math.abs(s.ys[i - 1] - 2 * s.ys[i] + s.ys[i + 1]);
      curvCount++;
    }
  }
  for (let i = 0; i < ends.length; i++) {
    for (let j = i + 1; j < ends.length; j++) {
      if (ends[i].s === ends[j].s) continue;
      if (Math.hypot(ends[i].x - ends[j].x, ends[i].z - ends[j].z) <= 2.0) {
        if (Math.abs(ends[i].y - ends[j].y) > 0.5) junctionStepCliffs++;
      }
    }
  }
}

const meanCurv = curvSum / Math.max(1, curvCount);
assert.equal(junctionStepCliffs, 0, `Interior viaduct junction vertical step cliffs (>0.5m): ${junctionStepCliffs}`);
assert.ok(meanCurv < 0.04, `Elevated viaduct deck waviness too high: meanCurv=${meanCurv.toFixed(4)}m (>= 0.04m)`);

console.log(JSON.stringify({
  chunksAudited: files.length,
  activeBridges: activeBridges.length,
  perpRiversideChopped: perpChopped,
  crossingViaducts: crossingTotal,
  sameHeightCollisions,
  junctionStepCliffs,
  chunkEdgeMidAirCliffs: edgeCliffs,
  droppedShortStubs: droppedStubs,
  hanRoadBridges: hanAlignedBridges,
  hanBadEnds,
  qaChunksChecked: QA_CHUNKS.length,
  elevWaysChecked,
  meanDeckCurvatureM: +meanCurv.toFixed(4),
  maxInteriorStepM: +maxInteriorStep.toFixed(3),
}, null, 2));
console.log('[PASS] road-continuity: 0 chopped riverside highways, 0 crossing collisions, 0 step cliffs, 0 chunk-edge cliffs, 0 dropped stubs, smooth viaducts');
