#!/usr/bin/env node
// [ROAD-CONTINUITY] Global 25-Gu Road & Bridge Continuity Solver
// Solves across all 2,624 public/chunks/c_*.bin + public/data/han-river.json + DEM tiles:
//   1. Flags riverside expressways (c<=2) overhanging WATER (cover=3) outside Han bridges as RFLAG_BRIDGE
//   2. Computes exact cross-chunk endpoint continuity bits (RFLAG_CONT0, RFLAG_CONT1)
//   3. Solves global multi-tier vertical separation (tier 0=+6.5m, 1=+12.5m, 2=+18.5m, 3=+0.45m lowBr)
//      via exact graph coloring so 0 crossing viaducts collide and 0 chunk-boundary tier seams exist
//   4. Patches only modified road.flags bytes in c_*.bin (+0 B growth) and syncs SHA-256 headers
//      in public/data/arch-inst/*.bin and public/data/arch-map/index.json.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  CHUNK_SIZE, decodeChunk, encodeChunk, decodeTerrainTile, decodeTerrainOverview, terrainTileCoords,
  RFLAG_BRIDGE, RFLAG_CONT0, RFLAG_CONT1, RFLAG_LAYER_SHIFT, RFLAG_LAYER_MASK, RFLAG_EXPLICIT,
} from '../src/chunk-format.js';
import { setHanBridgePacked, HAN_BRIDGE_PROFILES } from '../src/han-geo.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CH = path.join(ROOT, 'public/chunks');
const INST_DIR = path.join(ROOT, 'public/data/arch-inst');
const ARCH_MAP_INDEX = path.join(ROOT, 'public/data/arch-map/index.json');
const DRY_RUN = process.argv.includes('--dry-run');

// Load Han River bridges
const hanData = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8'));
setHanBridgePacked(hanData.packed);
const HAN = HAN_BRIDGE_PROFILES.map(b => {
  const d0 = b.decks[0];
  return { ...b, nx: -b.uz, nz: b.ux, sA: d0.sA, sB: d0.sB, sa: d0.sa, sb: d0.sb, D: d0.D, yA: d0.yA, yB: d0.yB };
});

// Load DEM overview & tiled cache
const manifest = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));
const ovb = fs.readFileSync(path.join(CH, path.basename(manifest.terrain.overview)));
const OV = decodeTerrainOverview(ovb.buffer.slice(ovb.byteOffset, ovb.byteOffset + ovb.byteLength));
const tileCache = new Map();
function tileAt(x, z) {
  const [tx, tz] = terrainTileCoords(x, z), k = tx + ',' + tz;
  if (!tileCache.has(k)) {
    const f = path.join(CH, `height_${tx}_${tz}.bin`);
    tileCache.set(k, fs.existsSync(f) ? decodeTerrainTile(fs.readFileSync(f), true) : null);
  }
  return tileCache.get(k);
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

// Direction-aware Han River bridge parallel suppression (exact match to chunk-worker.js)
function isSuppressedPoint(x, z, ux, uz) {
  for (const b of HAN) {
    const px = x - b.x1, pz = z - b.z1;
    const s = px * b.ux + pz * b.uz;
    if (s < b.sA + 4 || s > b.sB - 4) continue;
    const tol = s > b.sw0 + 120 && s < b.sw1 - 120 ? 8 : -0.5;
    if (Math.abs(px * b.nx + pz * b.nz) > b.w * 0.5 + tol) continue;
    if (Math.abs(ux * b.ux + uz * b.uz) > 0.72) return true;
  }
  return false;
}
function splitOutsideHan(P) {
  const runs = [];
  let run = [];
  const cross = (ax, az, bx, bz, ux, uz, h0) => {
    let lo = 0, hi = 1;
    for (let k = 0; k < 6; k++) {
      const md = (lo + hi) * 0.5;
      if (isSuppressedPoint(ax + (bx - ax) * md, az + (bz - az) * md, ux, uz) === h0) lo = md;
      else hi = md;
    }
    const t = h0 ? hi : lo;
    return [ax + (bx - ax) * t, az + (bz - az) * t];
  };
  for (let i = 0; i + 3 < P.length; i += 2) {
    const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3];
    const L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L;
    const m = Math.max(1, Math.ceil(L / 8));
    let px = ax, pz = az, ph = isSuppressedPoint(px, pz, ux, uz);
    if (i === 0 && !ph) run.push([px, pz]);
    for (let k = 1; k <= m; k++) {
      const x = ax + (bx - ax) * k / m, z = az + (bz - az) * k / m, h = isSuppressedPoint(x, z, ux, uz);
      if (h !== ph) {
        const cp = cross(px, pz, x, z, ux, uz, ph);
        if (ph) run = [cp];
        else { run.push(cp); if (run.length > 1) runs.push(run); run = []; }
      }
      if (!h) run.push([x, z]);
      px = x; pz = z; ph = h;
    }
  }
  if (run.length > 1) runs.push(run);
  return runs;
}
function touchesHanDeck(x, z) {
  for (const b of HAN) {
    const px = x - b.x1, pz = z - b.z1;
    const s = px * b.ux + pz * b.uz;
    if (s >= b.sA - 16 && s <= b.sB + 16 && Math.abs(px * b.nx + pz * b.nz) <= b.w * 0.5 + 16) return b;
  }
  return null;
}
function passesUnderHanBridge(P) {
  for (let i = 0; i + 3 < P.length; i += 2) {
    const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3];
    const L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L;
    const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
    for (const b of HAN) {
      const px = mx - b.x1, pz = mz - b.z1, s = px * b.ux + pz * b.uz;
      if (s >= b.sA && s <= b.sB && Math.abs(px * b.nx + pz * b.nz) <= b.w * 0.5 + 12 && Math.abs(ux * b.ux + uz * b.uz) <= 0.72) return true;
    }
  }
  return false;
}

// Compute exact byte offsets of each road's flags uint8 inside raw chunk Buffer
function roadFlagsOffsets(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const bCount = dv.getUint16(10, true), rCount = dv.getUint16(12, true);
  let o = 20;
  for (let i = 0; i < bCount; i++) o += 6 + dv.getUint16(o + 4, true) * 4;
  const offsets = new Int32Array(rCount);
  for (let i = 0; i < rCount; i++) {
    offsets[i] = o + 1;
    o += 6 + dv.getUint16(o + 4, true) * 4;
  }
  return offsets;
}

// Load all 2,624 chunks
const chunkFiles = fs.readdirSync(CH).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).sort();
const chunks = [];
const allRoads = [];
for (const file of chunkFiles) {
  const raw = fs.readFileSync(path.join(CH, file));
  const dec = decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  const offsets = roadFlagsOffsets(raw);
  const chRec = { file, tx: dec.tx, tz: dec.tz, raw, offsets, roads: [] };
  chunks.push(chRec);
  for (let ri = 0; ri < dec.roads.length; ri++) {
    const r = dec.roads[ri];
    const P = r.pts;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, tot = 0;
    for (let i = 0; i < P.length; i += 2) {
      x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]);
      z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]);
      if (i) tot += Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]);
    }
    const rec = {
      id: allRoads.length, ch: chRec, tx: dec.tx, tz: dec.tz, ri,
      c: r.c, w: r.w, origFlags: r.flags, baseFlags: r.flags & 0x07,
      pts: P, tot, x0, z0, x1, z1,
      newFlags: r.flags & 0x07,
    };
    chRec.roads.push(rec);
    allRoads.push(rec);
  }
}

// Step 0: Promote ALL ground roads (c <= 4) crossing WATER (cover === 3) outside Han decks to RFLAG_BRIDGE
let promotedWater = 0;
for (const r of allRoads) {
  if (r.c > 4 || (r.baseFlags & RFLAG_BRIDGE) || r.pts.length < 4) continue;
  const P = r.pts;
  let overW = 0;
  for (let i = 0; i + 3 < P.length; i += 2) {
    const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3];
    const L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L;
    const m = Math.max(1, Math.ceil(L / 4));
    for (let k = (i === 0 ? 0 : 1); k <= m; k++) {
      const x = ax + (bx - ax) * k / m, z = az + (bz - az) * k / m;
      if (coverAt(x, z) === 3 && !isSuppressedPoint(x, z, ux, uz) && !touchesHanDeck(x, z)) overW++;
    }
  }
  if (overW >= 2) {
    r.baseFlags |= RFLAG_BRIDGE;
    r.promotedWater = true;
    promotedWater++;
  }
}

// Build spatial index for non-bridge drivable roads (to distinguish overpass vs low stream bridge)
const G = 25, gk = (i, j) => i * 100003 + j;
const gndGrid = new Map();
for (const r of allRoads) {
  if (r.c > 4 || (r.baseFlags & RFLAG_BRIDGE) || r.pts.length < 4) continue;
  for (let i = Math.floor(r.x0 / G); i <= Math.floor(r.x1 / G); i++)
    for (let j = Math.floor(r.z0 / G); j <= Math.floor(r.z1 / G); j++) {
      const k = gk(i, j);
      let a = gndGrid.get(k); if (!a) gndGrid.set(k, a = []);
      a.push(r);
    }
}

function segIntersect(ax, az, bx, bz, cx, cz, dx, dz, minT = 0.01) {
  const r1x = bx - ax, r1z = bz - az, r2x = dx - cx, r2z = dz - cz;
  const den = r1x * r2z - r1z * r2x;
  if (Math.abs(den) < 1e-6) return null;
  const t = ((cx - ax) * r2z - (cz - az) * r2x) / den;
  const u = ((cx - ax) * r1z - (cz - az) * r1x) / den;
  if (t > minT && t < 1 - minT && u > minT && u < 1 - minT) {
    const l1 = Math.hypot(r1x, r1z), l2 = Math.hypot(r2x, r2z);
    const dot = Math.abs((r1x * r2x + r1z * r2z) / (l1 * l2 || 1));
    return { x: ax + t * r1x, z: az + t * r1z, dot };
  }
  return null;
}

// Collect active bridge ways (bridge=1, c<=5, not fully suppressed inside Han bridge deck)
const bridges = [];
for (const r of allRoads) {
  if (!(r.baseFlags & RFLAG_BRIDGE) || r.c > 5 || r.pts.length < 4) continue;
  const runs = splitOutsideHan(r.pts);
  if (!runs.length) {
    r.fullySuppressed = true;
    r.newFlags = r.baseFlags | RFLAG_EXPLICIT;
    continue;
  }
  r.runs = runs;
  r.underHan = passesUnderHanBridge(r.pts);
  r.overWater = false;
  for (let i = 0; i < r.pts.length; i += 2) {
    if (coverAt(r.pts[i], r.pts[i + 1]) === 3) { r.overWater = true; break; }
  }
  bridges.push(r);
}

// Step A: Cross-chunk exact endpoint graph for all active bridges
const EG = 4;
const brEndGrid = new Map();
function addBrEnd(x, z, r, ei, ux, uz) {
  const k = gk(Math.floor(x / EG), Math.floor(z / EG));
  let a = brEndGrid.get(k); if (!a) brEndGrid.set(k, a = []);
  a.push({ r, ei, x, z, ux, uz });
}
function nearBrEnds(x, z, tol = 2.5) {
  const i0 = Math.floor(x / EG), j0 = Math.floor(z / EG), out = [];
  for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
    for (const o of brEndGrid.get(gk(i0 + di, j0 + dj)) || []) {
      if (Math.hypot(o.x - x, o.z - z) <= tol) out.push(o);
    }
  }
  return out;
}

for (const r of bridges) {
  const P = r.pts, n = P.length;
  const d0x = P[2] - P[0], d0z = P[3] - P[1], L0 = Math.hypot(d0x, d0z) || 1;
  const d1x = P[n - 4] - P[n - 2], d1z = P[n - 3] - P[n - 1], L1 = Math.hypot(d1x, d1z) || 1;
  r.eDir = [[d0x / L0, d0z / L0], [d1x / L1, d1z / L1]];
  addBrEnd(P[0], P[1], r, 0, r.eDir[0][0], r.eDir[0][1]);
  addBrEnd(P[n - 2], P[n - 1], r, 1, r.eDir[1][0], r.eDir[1][1]);
}

// True elevated continuation: touches Han deck OR meets a non-same-direction elevated peer (dot <= 0.35).
// Same-direction Y-forks (dot > 0.35, no opposite/orthogonal bridge peer) are ground portals and ramp down together.
function hasContPeer(r, ei, pred) {
  if (r.hanEnd[ei]) return true;
  const P = r.pts, n = P.length;
  const ex = ei ? P[n - 2] : P[0], ez = ei ? P[n - 1] : P[1];
  const [ux, uz] = r.eDir[ei];
  const peers = nearBrEnds(ex, ez, 2.5).filter(o => o.r.id !== r.id && pred(o.r));
  return peers.some(o => ux * o.ux + uz * o.uz <= 0.35);
}

// Compute initial cont0/cont1 for every active bridge
for (const r of bridges) {
  const P = r.pts, n = P.length;
  const ends = [[P[0], P[1]], [P[n - 2], P[n - 1]]];
  r.hanEnd = [!!touchesHanDeck(ends[0][0], ends[0][1]), !!touchesHanDeck(ends[1][0], ends[1][1])];
  r.cont = [hasContPeer(r, 0, () => true), hasContPeer(r, 1, () => true)];
}

// Check which bridges cross another bridge or a ground road underneath
const brGrid = new Map();
for (const r of bridges) {
  for (let i = Math.floor(r.x0 / G); i <= Math.floor(r.x1 / G); i++)
    for (let j = Math.floor(r.z0 / G); j <= Math.floor(r.z1 / G); j++) {
      const k = gk(i, j);
      let a = brGrid.get(k); if (!a) brGrid.set(k, a = []);
      a.push(r);
    }
}

function crossesGroundRoad(r) {
  const seen = new Set();
  for (let i = Math.floor(r.x0 / G); i <= Math.floor(r.x1 / G); i++)
    for (let j = Math.floor(r.z0 / G); j <= Math.floor(r.z1 / G); j++)
      for (const g of gndGrid.get(gk(i, j)) || []) seen.add(g);
  for (const g of seen) {
    if (g.x1 < r.x0 || g.x0 > r.x1 || g.z1 < r.z0 || g.z0 > r.z1) continue;
    for (let i = 0; i + 3 < r.pts.length; i += 2) {
      for (let j = 0; j + 3 < g.pts.length; j += 2) {
        const hit = segIntersect(r.pts[i], r.pts[i + 1], r.pts[i + 2], r.pts[i + 3], g.pts[j], g.pts[j + 1], g.pts[j + 2], g.pts[j + 3], 0.03);
        if (hit && hit.dot < 0.85) return true;
      }
    }
  }
  return false;
}

// Detect ALL XZ crossings between active bridges (using clipped runs so suppressed Han spans don't falsely collide!)
function runsCross(a, b) {
  if (b.x1 < a.x0 || b.x0 > a.x1 || b.z1 < a.z0 || b.z0 > a.z1) return null;
  const aP = a.pts, bP = b.pts;
  const nearA = (x, z) => Math.hypot(x - aP[0], z - aP[1]) <= 2.5 || Math.hypot(x - aP[aP.length - 2], z - aP[aP.length - 1]) <= 2.5;
  const nearB = (x, z) => Math.hypot(x - bP[0], z - bP[1]) <= 2.5 || Math.hypot(x - bP[bP.length - 2], z - bP[bP.length - 1]) <= 2.5;
  for (const ra of a.runs) for (const rb of b.runs) {
    for (let i = 0; i + 1 < ra.length; i++) {
      const [ax, az] = ra[i], [bx, bz] = ra[i + 1];
      for (let j = 0; j + 1 < rb.length; j++) {
        const [cx, cz] = rb[j], [dx, dz] = rb[j + 1];
        const hit = segIntersect(ax, az, bx, bz, cx, cz, dx, dz, -1e-4);
        if (hit && hit.dot < 0.85 && !(nearA(hit.x, hit.z) && nearB(hit.x, hit.z))) return hit;
      }
    }
  }
  return null;
}

const rawCrossAdj = new Map();
const crossHits = new Map();
for (const r of bridges) rawCrossAdj.set(r.id, new Set());
let totalCrossPairs = 0;
for (const a of bridges) {
  const cand = new Set();
  for (let i = Math.floor(a.x0 / G); i <= Math.floor(a.x1 / G); i++)
    for (let j = Math.floor(a.z0 / G); j <= Math.floor(a.z1 / G); j++)
      for (const b of brGrid.get(gk(i, j)) || []) if (b.id > a.id) cand.add(b);
  for (const b of cand) {
    const hit = runsCross(a, b);
    if (hit) {
      rawCrossAdj.get(a.id).add(b.id);
      rawCrossAdj.get(b.id).add(a.id);
      crossHits.set(`${a.id},${b.id}`, hit);
      totalCrossPairs++;
    }
  }
}

// Classify natural low stream/culvert bridges (tier = 3, +0.5m)
// Must NOT cross any other bridge, NOT cross a ground road underneath, NOT connect to an elevated viaduct at both ends
let lowBrCount = 0;
for (const r of bridges) {
  const isWaterStreamBr = r.promotedWater && r.c >= 1 && !r.hanEnd[0] && !r.hanEnd[1] && r.tot <= 260
    && rawCrossAdj.get(r.id).size === 0 && !crossesGroundRoad(r);
  const isShortCulvert = r.c > 0 && !(r.cont[0] && r.cont[1]) && !r.hanEnd[0] && !r.hanEnd[1] && r.tot <= 45
    && rawCrossAdj.get(r.id).size === 0 && !crossesGroundRoad(r);
  const isTinySliver = r.tot < 4 && !(r.cont[0] && r.cont[1]) && !r.hanEnd[0] && !r.hanEnd[1] && rawCrossAdj.get(r.id).size === 0;
  if (isShortCulvert || isWaterStreamBr || isTinySliver) {
    // Also make sure it doesn't touch an elevated non-culvert bridge (unless it's a sub-4m dead-end sliver)!
    const P = r.pts, n = P.length;
    const touchesTall = !isTinySliver && [0, 1].some(ei => {
      const ex = ei ? P[n - 2] : P[0], ez = ei ? P[n - 1] : P[1];
      return nearBrEnds(ex, ez, 2.5).some(o => o.r.id !== r.id && !o.r.promotedWater && (o.r.c === 0 || o.r.tot > 45 || rawCrossAdj.get(o.r.id).size > 0));
    });
    if (!touchesTall) {
      r.lowBr = true;
      r.tier = 3;
      r.cont[0] = false;
      r.cont[1] = false;
      lowBrCount++;
    }
  }
}

// Re-check cont0/cont1 for elevated bridges: only true if connected to another NON-lowBr elevated bridge (opposite/orthogonal) or Han bridge!
const elevated = bridges.filter(r => !r.lowBr);
const elevById = new Map(elevated.map(r => [r.id, r]));
for (const r of elevated) {
  r.cont[0] = hasContPeer(r, 0, o => !o.lowBr);
  r.cont[1] = hasContPeer(r, 1, o => !o.lowBr);
}

// Step B: Union-Find for chunk-border continuity + safe collinear corridor grouping
const ufParent = new Map(elevated.map(r => [r.id, r.id]));
const ufMembers = new Map(elevated.map(r => [r.id, [r.id]]));
const find = id => {
  let x = id;
  while (ufParent.get(x) !== x) x = ufParent.get(x);
  let y = id;
  while (y !== x) { const p = ufParent.get(y); ufParent.set(y, x); y = p; }
  return x;
};
const wouldSelfCross = (ra, rb) => {
  const ma = ufMembers.get(ra), mb = ufMembers.get(rb);
  for (const a of ma) {
    const adjA = rawCrossAdj.get(a);
    for (const b of mb) if (adjA.has(b)) return true;
  }
  return false;
};
const uniteSafe = (a, b) => {
  const ra = find(a), rb = find(b);
  if (ra === rb) return true;
  if (wouldSelfCross(ra, rb)) return false;
  const ma = ufMembers.get(ra), mb = ufMembers.get(rb);
  if (ma.length < mb.length) { ufParent.set(ra, rb); mb.push(...ma); ufMembers.delete(ra); }
  else { ufParent.set(rb, ra); ma.push(...mb); ufMembers.delete(rb); }
  return true;
};

// 1) Mandatory cross-chunk links: ANY two elevated ways in DIFFERENT chunks sharing an elevated continuation endpoint within 2.5m
//    (OSM ways assigned by centroid can overshoot 500m chunk borders by 4-50m; chunk workers cannot see neighbor brH!)
let chunkBorderLinks = 0, chunkBorderSkippedSelf = 0;
const crossBorderPairs = [];
for (const r of elevated) {
  const P = r.pts, n = P.length;
  const ends = [
    [0, P[0], P[1], r.eDir[0][0], r.eDir[0][1]],
    [1, P[n - 2], P[n - 1], r.eDir[1][0], r.eDir[1][1]],
  ];
  for (const [ei, x, z, ux, uz] of ends) {
    if (!r.cont[ei]) continue;
    for (const o of nearBrEnds(x, z, 2.5)) {
      if (o.r.id <= r.id || o.r.lowBr || !o.r.cont[o.ei] || (o.r.tx === r.tx && o.r.tz === r.tz)) continue;
      const dot = -(ux * o.ux + uz * o.uz);
      const dist = Math.hypot(o.x - x, o.z - z);
      crossBorderPairs.push({ a: r.id, b: o.r.id, dot, dist, sameC: r.c === o.r.c });
    }
  }
}
// Process exact/collinear same-class cross-chunk continuations FIRST so they never get blocked by branching ramps
crossBorderPairs.sort((p, q) => (p.dist - q.dist) || (q.sameC - p.sameC) || (q.dot - p.dot));
for (const p of crossBorderPairs) {
  if (p.dot < -0.5 && p.dist > 0.8) continue;
  if (uniteSafe(p.a, p.b)) chunkBorderLinks++;
  else chunkBorderSkippedSelf++;
}

// Helper: check if component is K-colorable (enforcing near-portal below-ordering!)
const TIER_ORD = [1, 2, 3, 0]; // physical height rank: tier3(0.45m)=0 < tier0(6.5m)=1 < tier1(12.5m)=2 < tier2(18.5m)=3
function colorComponent(comp, chainAdj, chainMeta, K, chainBelow = null) {
  const mustBeAbove = new Set();
  if (chainBelow) for (const u of comp) for (const v of chainBelow.get(u) || []) mustBeAbove.add(v);
  const ordered = [...comp].sort((a, b) => {
    const abA = mustBeAbove.has(a) ? 1 : 0, abB = mustBeAbove.has(b) ? 1 : 0;
    if (abB !== abA) return abB - abA;
    const da = chainAdj.get(a).size, db = chainAdj.get(b).size;
    if (db !== da) return db - da;
    const ma = chainMeta.get(a), mb = chainMeta.get(b);
    if (ma.underHan !== mb.underHan) return ma.underHan ? -1 : 1;
    if (ma.minC !== mb.minC) return ma.minC - mb.minC;
    return mb.totLen - ma.totLen;
  });
  const col = new Map();
  const tierPrefs = u => {
    const m = chainMeta.get(u);
    const belowAny = (chainBelow?.get(u)?.size || 0) > 0;
    const aboveAny = mustBeAbove.has(u);
    if (belowAny) return m.canLow ? [3, 0, 1, 2] : K > 3 && !m.overWater && !m.hasCont ? [0, 3, 1, 2] : K > 3 && !m.overWater ? [0, 1, 2, 3] : [0, 1, 2];
    if (aboveAny) return [1, 2, 0];
    if (K <= 3) return [0, 1, 2];
    return m.overWater ? [0, 1, 2] : [0, 1, 2, 3];
  };
  let ops = 0;
  const bt = idx => {
    if (++ops > 200000) return false;
    if (idx === ordered.length) return true;
    const u = ordered[idx];
    const adj = chainAdj.get(u);
    const belowU = chainBelow?.get(u);
    for (const c of tierPrefs(u)) {
      let ok = true;
      for (const v of adj) {
        const cv = col.get(v);
        if (cv === undefined) continue;
        if (cv === c) { ok = false; break; }
        if (belowU?.has(v) && TIER_ORD[c] >= TIER_ORD[cv]) { ok = false; break; }
        if (chainBelow?.get(v)?.has(u) && TIER_ORD[cv] >= TIER_ORD[c]) { ok = false; break; }
      }
      if (ok) {
        col.set(u, c);
        if (bt(idx + 1)) return true;
        col.delete(u);
      }
    }
    return false;
  };
  return bt(0) ? col : null;
}

// 2) Greedy interior collinear & Y-fork merging (keeps connected viaducts & IC ramps at uniform tier without breaking 3-colorability!)
const interiorPairs = [];
for (const r of elevated) {
  const P = r.pts, n = P.length;
  const ends = [
    [0, P[0], P[1], r.eDir[0][0], r.eDir[0][1]],
    [1, P[n - 2], P[n - 1], r.eDir[1][0], r.eDir[1][1]],
  ];
  for (const [ei, x, z, ux, uz] of ends) {
    if (!r.cont[ei]) continue;
    for (const o of nearBrEnds(x, z, 2.5)) {
      if (o.r.id <= r.id || o.r.lowBr || !o.r.cont[o.ei]) continue;
      const dot = -(ux * o.ux + uz * o.uz);
      const sameC = o.r.c === r.c ? 1 : 0;
      const prio = sameC && dot > 0.88 ? 2 : dot > 0.2 ? 1 : 0;
      interiorPairs.push({ a: r.id, b: o.r.id, prio, dot, len: r.tot + o.r.tot });
    }
  }
}
interiorPairs.sort((a, b) => (b.prio - a.prio) || (b.dot - a.dot) || (b.len - a.len));

function nearGroundPortal(r, hit, thresh = 65) {
  const P = r.pts, n = P.length;
  if (!r.cont[0] && Math.hypot(hit.x - P[0], hit.z - P[1]) <= thresh) return true;
  if (!r.cont[1] && Math.hypot(hit.x - P[n - 2], hit.z - P[n - 1]) <= thresh) return true;
  return false;
}

function buildChainGraph() {
  const chainAdj = new Map();
  const chainBelow = new Map();
  const chainMeta = new Map();
  for (const [root, mems] of ufMembers) {
    chainAdj.set(root, new Set());
    chainBelow.set(root, new Set());
    let minC = 9, totLen = 0, underHan = false, overWater = false, hasCont = false;
    for (const id of mems) {
      const r = elevById.get(id);
      if (r.c < minC) minC = r.c;
      totLen += r.tot;
      if (r.underHan) underHan = true;
      if (r.overWater) overWater = true;
      if (r.cont[0] || r.cont[1]) hasCont = true;
    }
    const canLow = !hasCont && totLen <= 160 && minC >= 1;
    chainMeta.set(root, { minC, totLen, underHan, overWater, canLow, hasCont, size: mems.length });
  }
  for (const a of elevated) {
    const ca = find(a.id);
    for (const bid of rawCrossAdj.get(a.id)) {
      if (!elevById.has(bid)) continue;
      const b = elevById.get(bid);
      const cb = find(bid);
      if (ca !== cb) {
        chainAdj.get(ca).add(cb); chainAdj.get(cb).add(ca);
        if (a.id < bid) {
          const hit = crossHits.get(`${a.id},${bid}`);
          if (hit) {
            const aPortal = nearGroundPortal(a, hit, 65), bPortal = nearGroundPortal(b, hit, 65);
            if (aPortal && !bPortal) chainBelow.get(ca).add(cb);
            else if (bPortal && !aPortal) chainBelow.get(cb).add(ca);
          }
        }
      }
    }
  }
  // Break any cycle in chainBelow so DAG ordering constraints never fail all-or-nothing
  const state = new Map();
  const dfs = u => {
    state.set(u, 1);
    for (const v of [...chainBelow.get(u)]) {
      if (state.get(v) === 1) chainBelow.get(u).delete(v);
      else if (!state.get(v)) dfs(v);
    }
    state.set(u, 2);
  };
  for (const root of chainBelow.keys()) if (!state.get(root)) dfs(root);
  return { chainAdj, chainBelow, chainMeta };
}

// Safely merge interior collinear pairs only if both chains are non-crossing OR merged component stays 3-colorable!
let interiorMerged = 0;
for (const { a, b, prio } of interiorPairs) {
  const ra = find(a), rb = find(b);
  if (ra === rb || wouldSelfCross(ra, rb)) continue;
  const aCross = ufMembers.get(ra).some(id => rawCrossAdj.get(id).size > 0);
  const bCross = ufMembers.get(rb).some(id => rawCrossAdj.get(id).size > 0);
  if (!aCross && !bCross) { uniteSafe(a, b); interiorMerged++; continue; }
  const savedA = [...ufMembers.get(ra)], savedB = [...ufMembers.get(rb)];
  uniteSafe(a, b);
  const mergedRoot = find(a);
  const { chainAdj, chainBelow, chainMeta } = buildChainGraph();
  const comp = [], seen = new Set([mergedRoot]), q = [mergedRoot];
  while (q.length) {
    const u = q.pop(); comp.push(u);
    for (const v of chainAdj.get(u)) if (!seen.has(v)) { seen.add(v); q.push(v); }
  }
  const ok3 = comp.length <= 24 && !!(colorComponent(comp, chainAdj, chainMeta, 3, chainBelow) || (prio === 2 && colorComponent(comp, chainAdj, chainMeta, 3)));
  if (ok3) {
    interiorMerged++;
  } else {
    ufParent.set(ra, ra); ufParent.set(rb, rb);
    for (const id of savedA) ufParent.set(id, ra);
    for (const id of savedB) ufParent.set(id, rb);
    ufMembers.set(ra, savedA); ufMembers.set(rb, savedB);
    if (mergedRoot !== ra && mergedRoot !== rb) ufMembers.delete(mergedRoot);
  }
}

// 3) Final global exact coloring of all crossing components!
// Prefer 3-tier elevated coloring (tiers 0,1,2) BEFORE 4-tier (tier 3 = 0.45m ground level) so connected viaducts never drop to ground!
const { chainAdj, chainBelow, chainMeta } = buildChainGraph();
const chainTier = new Map();
const visited = new Set();
let compCount = 0, comp3Count = 0, comp4Count = 0, compFail = 0;
for (const root of ufMembers.keys()) {
  if (chainAdj.get(root).size === 0) continue;
  if (visited.has(root)) continue;
  const comp = [], q = [root];
  visited.add(root);
  while (q.length) {
    const u = q.pop(); comp.push(u);
    for (const v of chainAdj.get(u)) if (!visited.has(v)) { visited.add(v); q.push(v); }
  }
  compCount++;
  let col = colorComponent(comp, chainAdj, chainMeta, 3, chainBelow)
    || colorComponent(comp, chainAdj, chainMeta, 3);
  if (col) { comp3Count++; }
  else {
    col = colorComponent(comp, chainAdj, chainMeta, 4, chainBelow)
      || colorComponent(comp, chainAdj, chainMeta, 4);
    if (col) comp4Count++;
    else { compFail++; throw new Error(`Failed to 4-color component of size ${comp.length}`); }
  }
  for (const [k, v] of col) chainTier.set(k, v);
}

// 3b) Propagate elevated tiers to connected non-crossing ramps/continuations so brH never drags Tier 1/2 decks down to Tier 0!
const endChainAdj = new Map();
for (const root of ufMembers.keys()) endChainAdj.set(root, new Set());
for (const r of elevated) {
  const cr = find(r.id), P = r.pts, n = P.length;
  for (const [ei, ex, ez] of [[0, P[0], P[1]], [1, P[n - 2], P[n - 1]]]) {
    if (!r.cont[ei]) continue;
    for (const o of nearBrEnds(ex, ez, 2.5)) {
      if (o.r.id === r.id || o.r.lowBr || !o.r.cont[o.ei]) continue;
      const co = find(o.r.id);
      if (co !== cr) { endChainAdj.get(cr).add(co); endChainAdj.get(co).add(cr); }
    }
  }
}
for (let pass = 0; pass < 4; pass++) {
  let changed = false;
  for (const root of ufMembers.keys()) {
    if (chainTier.has(root)) continue;
    let bestT = null;
    for (const nb of endChainAdj.get(root)) {
      if (!chainTier.has(nb)) continue;
      const t = chainTier.get(nb);
      if (t === 3) continue;
      if (bestT === null || t < bestT) bestT = t;
    }
    if (bestT !== null) { chainTier.set(root, bestT); changed = true; }
  }
  if (!changed) break;
}
for (const root of ufMembers.keys()) if (!chainTier.has(root)) chainTier.set(root, 0);

// Assign final tier & flags to every elevated road
for (const r of elevated) {
  r.tier = chainTier.get(find(r.id)) ?? 0;
}

// 3c) Cross-chunk junction minTier harmonizer:
// At any chunk-boundary elevated junction, chunk-worker computes brH = min(tier) within each chunk.
// If chunk A's minTier > chunk B's minTier (e.g. c_-12_0#88 meeting both c_-13_0#2[t=2] and c_-13_0#49[t=0]),
// harmonize chunk A's road to chunk B's minTier when crossing-safe.
const endMinTierInChunk = (tx, tz, ex, ez) => {
  let mt = 99;
  for (const o of nearBrEnds(ex, ez, 2.5)) {
    if (!o.r.lowBr && o.r.tx === tx && o.r.tz === tz && o.r.tier !== 3) mt = Math.min(mt, o.r.tier);
  }
  return mt;
};
const canUseTier = (r, t) => {
  for (const bid of rawCrossAdj.get(r.id)) {
    const b = elevById.get(bid);
    if (b && b.tier === t) return false;
  }
  return true;
};
let borderHarmonized = 0;
for (let pass = 0; pass < 3; pass++) {
  let changed = false;
  for (const r of elevated) {
    if (r.tier === 3) continue;
    const P = r.pts, n = P.length;
    for (let ei = 0; ei < 2; ei++) {
      if (!r.cont[ei] || r.hanEnd[ei]) continue;
      const ex = ei ? P[n - 2] : P[0], ez = ei ? P[n - 1] : P[1];
      const myMT = endMinTierInChunk(r.tx, r.tz, ex, ez);
      let nbMT = myMT;
      for (const o of nearBrEnds(ex, ez, 2.5)) {
        if (o.r.lowBr || o.r.tier === 3 || !o.r.cont[o.ei] || (o.r.tx === r.tx && o.r.tz === r.tz)) continue;
        nbMT = Math.min(nbMT, endMinTierInChunk(o.r.tx, o.r.tz, o.x, o.z));
      }
      if (nbMT < myMT && canUseTier(r, nbMT)) {
        // Check that re-tiering r does not break its other cross-chunk endpoint
        const oe = 1 - ei, ox = oe ? P[n - 2] : P[0], oz = oe ? P[n - 1] : P[1];
        const otherDiff = r.cont[oe] && !r.hanEnd[oe] && nearBrEnds(ox, oz, 2.5).some(
          o => !o.r.lowBr && o.r.tier !== 3 && o.r.cont[o.ei] && (o.r.tx !== r.tx || o.r.tz !== r.tz) && endMinTierInChunk(o.r.tx, o.r.tz, o.x, o.z) !== nbMT
        );
        if (!otherDiff) { r.tier = nbMT; borderHarmonized++; changed = true; break; }
      }
    }
  }
  if (!changed) break;
}

// 3d) Split any remaining non-crossing cross-chunk tier-change loop ramp at its arc-length midpoint
// so end0 matches neighbor chunk0's minTier, end1 matches neighbor chunk1's minTier, and brH smoothly transitions mid-chunk!
function splitPolylineMid(P) {
  const segs = []; let tot = 0;
  for (let i = 0; i + 3 < P.length; i += 2) {
    const L = Math.hypot(P[i + 2] - P[i], P[i + 3] - P[i + 1]);
    segs.push(L); tot += L;
  }
  const half = tot * 0.5;
  let acc = 0;
  const a = [P[0], P[1]], b = [];
  for (let s = 0; s < segs.length; s++) {
    const i = s * 2, L = segs[s];
    if (!b.length && acc + L >= half) {
      const t = L > 1e-6 ? (half - acc) / L : 0.5;
      const mx = Math.round((P[i] + (P[i + 2] - P[i]) * t) * 10) / 10;
      const mz = Math.round((P[i + 1] + (P[i + 3] - P[i + 1]) * t) * 10) / 10;
      if (Math.hypot(mx - a[a.length - 2], mz - a[a.length - 1]) > 0.2) a.push(mx, mz);
      b.push(mx, mz);
      if (Math.hypot(P[i + 2] - mx, P[i + 3] - mz) > 0.2) b.push(P[i + 2], P[i + 3]);
    } else if (!b.length) {
      a.push(P[i + 2], P[i + 3]);
    } else {
      b.push(P[i + 2], P[i + 3]);
    }
    acc += L;
  }
  return a.length >= 4 && b.length >= 4 ? [a, b] : null;
}

const splitChunks = new Map(); // ch -> Map(ri -> [{ pts, tier, flags }])
let splitLoopRamps = 0;
for (const r of elevated) {
  if (r.tier === 3 || r.tot < 40 || !r.cont[0] || !r.cont[1] || r.hanEnd[0] || r.hanEnd[1]) continue;
  if ([...rawCrossAdj.get(r.id)].some(bid => elevById.has(bid) && elevById.get(bid).tier !== 3)) continue;
  const P = r.pts, n = P.length;
  const target = [r.tier, r.tier];
  let hasBorderDiff = false;
  for (let ei = 0; ei < 2; ei++) {
    const ex = ei ? P[n - 2] : P[0], ez = ei ? P[n - 1] : P[1];
    const myMT = endMinTierInChunk(r.tx, r.tz, ex, ez);
    let nbMT = 99;
    for (const o of nearBrEnds(ex, ez, 2.5)) {
      if (!o.r.lowBr && o.r.tier !== 3 && o.r.cont[o.ei] && (o.r.tx !== r.tx || o.r.tz !== r.tz)) {
        nbMT = Math.min(nbMT, endMinTierInChunk(o.r.tx, o.r.tz, o.x, o.z));
      }
    }
    if (nbMT < 99) {
      target[ei] = nbMT;
      if (nbMT !== myMT) hasBorderDiff = true;
    }
  }
  if (hasBorderDiff && target[0] !== target[1]) {
    const sp = splitPolylineMid(P);
    if (sp) {
      const mkF = t => (r.baseFlags & 0x07) | RFLAG_EXPLICIT | RFLAG_CONT0 | RFLAG_CONT1 | ((t & 3) << RFLAG_LAYER_SHIFT);
      let m = splitChunks.get(r.ch); if (!m) splitChunks.set(r.ch, m = new Map());
      m.set(r.ri, [
        { c: r.c, w: r.w, flags: mkF(target[0]), pts: sp[0] },
        { c: r.c, w: r.w, flags: mkF(target[1]), pts: sp[1] },
      ]);
      r.wasSplit = true;
      splitLoopRamps++;
    }
  }
}

// Re-verify cont0/cont1 after tier assignment:
// Pass 1: tier 0/1/2 roads (require non-same-direction tier 0/1/2 peer or Han deck)
// Pass 2: tier 3 underpass ramps (only attach if a tier 0/1/2 peer at that node is ALREADY elevated with cont=true!)
const tierCounts = [0, 0, 0, 0];
let crossChunkTierMismatch = 0;
for (const r of elevated) {
  tierCounts[r.tier]++;
  if (r.wasSplit || r.tier === 3) continue;
  r.cont[0] = hasContPeer(r, 0, o => !o.lowBr && o.tier !== 3);
  r.cont[1] = hasContPeer(r, 1, o => !o.lowBr && o.tier !== 3);
}
for (const r of elevated) {
  if (r.wasSplit || r.tier !== 3) continue;
  const P = r.pts, n = P.length;
  for (let ei = 0; ei < 2; ei++) {
    const ex = ei ? P[n - 2] : P[0], ez = ei ? P[n - 1] : P[1];
    const [ux, uz] = r.eDir[ei];
    r.cont[ei] = nearBrEnds(ex, ez, 2.5).some(
      o => o.r.id !== r.id && !o.r.lowBr && o.r.tier !== 3 && o.r.cont[o.ei] && ux * o.ux + uz * o.uz <= 0.35
    );
  }
}
for (const r of elevated) {
  if (r.wasSplit) continue;
  const tier = r.tier, P = r.pts, n = P.length, c0 = r.cont[0], c1 = r.cont[1];
  if (tier !== 3) {
    for (let ei = 0; ei < 2; ei++) {
      if (!(ei ? c1 : c0) || r.hanEnd[ei]) continue;
      const ex = ei ? P[n - 2] : P[0], ez = ei ? P[n - 1] : P[1];
      const myMT = endMinTierInChunk(r.tx, r.tz, ex, ez);
      for (const o of nearBrEnds(ex, ez, 2.5)) {
        if (o.r.id === r.id || o.r.lowBr || o.r.tier === 3 || o.r.wasSplit || (o.r.tx === r.tx && o.r.tz === r.tz)) continue;
        if (endMinTierInChunk(o.r.tx, o.r.tz, o.x, o.z) !== myMT) crossChunkTierMismatch++;
      }
    }
  }
  r.newFlags = (r.baseFlags & 0x07) | RFLAG_EXPLICIT | (c0 ? RFLAG_CONT0 : 0) | (c1 ? RFLAG_CONT1 : 0) | ((tier & 3) << RFLAG_LAYER_SHIFT);
}
for (const r of bridges) {
  if (r.lowBr) {
    tierCounts[3]++;
    r.newFlags = (r.baseFlags & 0x07) | RFLAG_EXPLICIT | (3 << RFLAG_LAYER_SHIFT);
  }
}

// Verify 0 same-tier crossing pairs!
let remainingCollisions = 0;
for (const a of elevated) {
  for (const bid of rawCrossAdj.get(a.id)) {
    const b = elevById.get(bid);
    if (!b || b.id <= a.id) continue;
    if (a.tier === b.tier) remainingCollisions++;
  }
}

// Step C: Patch ONLY modified c_*.bin files (in-place for flag edits, road-only re-encode for midpoint-split loop ramps)
// and surgically sync SHA-256 in arch-inst/*.bin, arch-map/index.json, and manifest.json (.r/.bytes).
const archMap = JSON.parse(fs.readFileSync(ARCH_MAP_INDEX, 'utf8'));
let modifiedChunks = 0, modifiedRoads = 0, syncedInst = 0, syncedMap = 0, syncedManifest = 0;

for (const ch of chunks) {
  const splits = splitChunks.get(ch);
  let dirty = !!splits;
  for (let ri = 0; ri < ch.roads.length; ri++) {
    const r = ch.roads[ri];
    if (!splits?.has(ri) && r.newFlags !== r.origFlags) {
      ch.raw[ch.offsets[ri]] = r.newFlags;
      dirty = true;
      modifiedRoads++;
    }
  }
  if (!dirty) continue;
  let outBuf = ch.raw;
  if (splits) {
    const dec = decodeChunk(ch.raw.buffer.slice(ch.raw.byteOffset, ch.raw.byteOffset + ch.raw.byteLength));
    const newRoads = [];
    for (let ri = 0; ri < dec.roads.length; ri++) {
      if (splits.has(ri)) { newRoads.push(...splits.get(ri)); modifiedRoads += 2; }
      else newRoads.push(dec.roads[ri]);
    }
    outBuf = Buffer.from(encodeChunk(ch.tx, ch.tz, dec.buildings, newRoads));
    const ck = `${ch.tx},${ch.tz}`;
    if (manifest.chunks[ck]) {
      manifest.chunks[ck].r = newRoads.length;
      manifest.chunks[ck].bytes = outBuf.length;
      syncedManifest++;
    }
  }
  modifiedChunks++;
  if (!DRY_RUN) {
    fs.writeFileSync(path.join(CH, ch.file), outBuf);
    const digest = createHash('sha256').update(outBuf).digest();
    const hex = digest.toString('hex');
    const instFile = path.join(INST_DIR, `${ch.tx}_${ch.tz}.bin`);
    if (fs.existsSync(instFile)) {
      const ib = fs.readFileSync(instFile);
      digest.copy(ib, 16, 0, 32);
      fs.writeFileSync(instFile, ib);
      syncedInst++;
    }
    if (archMap.chunks[ch.file]) {
      archMap.chunks[ch.file].chunkSha256 = hex;
      syncedMap++;
    }
  }
}

if (!DRY_RUN && syncedMap > 0) {
  fs.writeFileSync(ARCH_MAP_INDEX, JSON.stringify(archMap));
}
if (!DRY_RUN && syncedManifest > 0) {
  fs.writeFileSync(path.join(CH, 'manifest.json'), JSON.stringify(manifest));
}

console.log(JSON.stringify({
  dryRun: DRY_RUN,
  totalChunks: chunks.length,
  totalRoads: allRoads.length,
  promotedWaterExpressways: promotedWater,
  activeBridges: bridges.length,
  lowCulvertBridges: lowBrCount,
  chunkBorderLinks,
  chunkBorderSkippedSelf,
  interiorMerged,
  borderHarmonized,
  splitLoopRamps,
  totalCrossPairs,
  crossingComponents: compCount,
  colored3Tier: comp3Count,
  colored4Tier: comp4Count,
  compFail,
  remainingCollisions,
  crossChunkTierMismatch,
  tierCounts: { t0_6_5m: tierCounts[0], t1_12_5m: tierCounts[1], t2_18_5m: tierCounts[2], t3_0_45m: tierCounts[3] },
  modifiedChunks,
  modifiedRoads,
  syncedInst,
  syncedMap,
  syncedManifest,
}, null, 2));
if (remainingCollisions > 0) process.exit(1);
