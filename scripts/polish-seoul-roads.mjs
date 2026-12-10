#!/usr/bin/env node
// 서울 25구 2,624개 청크 도로 연속성 및 폭 균일화 보정기
// 1. 단절된 동일 직선 지상도로(0.6m~15m 공백, 청크 경계 포함)를 건물,수면 침범 없이 자동 연결
// 2. T자 교차로 직전 0.6m~11m 앞에서 끊긴 지상도로 끝단을 교차 도로 중심선까지 연장 연결
// 3. 도로 등급별 합리적 폭 상한 적용 + 2,624개 청크 전역 직선 연결 도로 폭 평활화(청크 경계 폭 단차 0)
//
// 사용: node scripts/polish-seoul-roads.mjs [--dry-run]

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  CHUNK_SIZE, decodeChunk, encodeChunk, decodeTerrainTile, decodeTerrainOverview, terrainTileCoords,
  RFLAG_BRIDGE, RFLAG_ONEWAY, RFLAG_LAYER_MASK,
} from '../src/chunk-format.js';

const DRY_RUN = process.argv.includes('--dry-run');
const ROOT = path.resolve(import.meta.dirname, '..');
const CH = path.join(ROOT, 'public/chunks');
const manifest = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', manifest.terrain.overview)));
const tiles = new Map();
function coverAt(x, z) {
  const [tx, tz] = terrainTileCoords(x, z), k = `${tx},${tz}`;
  if (!tiles.has(k)) {
    const f = path.join(CH, `height_${tx}_${tz}.bin`);
    tiles.set(k, fs.existsSync(f) ? decodeTerrainTile(ab(f), true) : null);
  }
  const t = tiles.get(k);
  if (t) {
    const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell);
    if (i >= 0 && j >= 0 && i < t.n && j < t.n) return t.cover[j * t.n + i];
  }
  const i = Math.round((x - OV.x0) / OV.cell), j = Math.round((z - OV.z0) / OV.cell);
  return i >= 0 && j >= 0 && i < OV.nx && j < OV.nz ? OV.cover[j * OV.nx + i] : 0;
}

function pip(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi) c = !c;
  }
  return c;
}
function ptSegDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  let t = l2 > 1e-6 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
  if (t < 0) t = 0; else if (t > 1) t = 1;
  const cx = ax + t * dx, cz = az + t * dz;
  return [Math.hypot(px - cx, pz - cz), cx, cz];
}

// 1) Load all 2,624 chunks + spatial index of buildings and ground road segments
const files = fs.readdirSync(CH).filter(f => f.startsWith('c_') && f.endsWith('.bin')).sort();
const chunks = new Map();
const BCELL = 40, bGrid = new Map();
const RCELL = 25, rGrid = new Map();
const groundWays = []; // { id, ck, ch, r, wi, c, ow, pts: number[], safeMaxW }
const allSegs = [];

for (const f of files) {
  const ch = decodeChunk(ab(path.join(CH, f)));
  const ck = `${ch.tx},${ch.tz}`;
  chunks.set(ck, { file: f, ch, dirty: false });
  for (const b of ch.buildings) {
    const p = b.pts;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = 0; i < p.length; i += 2) {
      if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i];
      if (p[i + 1] < z0) z0 = p[i + 1]; if (p[i + 1] > z1) z1 = p[i + 1];
    }
    const rec = { x0, z0, x1, z1, pts: p };
    for (let gx = Math.floor(x0 / BCELL); gx <= Math.floor(x1 / BCELL); gx++) {
      for (let gz = Math.floor(z0 / BCELL); gz <= Math.floor(z1 / BCELL); gz++) {
        const k = gx * 65536 + gz;
        let a = bGrid.get(k); if (!a) bGrid.set(k, a = []);
        a.push(rec);
      }
    }
  }
  for (let wi = 0; wi < ch.roads.length; wi++) {
    const r = ch.roads[wi];
    if (r.c > 5) continue;
    const br = !!((r.flags & RFLAG_BRIDGE) || (r.flags & RFLAG_LAYER_MASK));
    if (br || r.pts.length < 4) continue;
    const id = groundWays.length;
    const pts = Array.from(r.pts);
    const wRec = { id, ck, ch, r, wi, c: r.c, ow: !!(r.flags & RFLAG_ONEWAY), pts, origW: r.w, safeMaxW: null };
    groundWays.push(wRec);
    for (let i = 0; i + 2 < pts.length; i += 2) {
      const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3];
      const sid = allSegs.length;
      allSegs.push({ ax, az, bx, bz, wid: id, c: r.c, w: r.w });
      for (let gx = Math.floor(Math.min(ax, bx) / RCELL); gx <= Math.floor(Math.max(ax, bx) / RCELL); gx++) {
        for (let gz = Math.floor(Math.min(az, bz) / RCELL); gz <= Math.floor(Math.max(az, bz) / RCELL); gz++) {
          const k = gx * 65536 + gz;
          let a = rGrid.get(k); if (!a) rGrid.set(k, a = []);
          a.push(sid);
        }
      }
    }
  }
}

function segHitsBldgOrWater(ax, az, bx, bz, halfW) {
  const L = Math.hypot(bx - ax, bz - az);
  const steps = Math.max(2, Math.ceil(L / 1.5));
  const pad = halfW + 0.5;
  const x0 = Math.min(ax, bx) - pad, x1 = Math.max(ax, bx) + pad;
  const z0 = Math.min(az, bz) - pad, z1 = Math.max(az, bz) + pad;
  // Check water along segment
  for (let s = 0; s <= steps; s++) {
    const x = ax + (bx - ax) * s / steps, z = az + (bz - az) * s / steps;
    if (coverAt(x, z) === 3) return true;
  }
  // Check buildings
  const seen = new Set();
  for (let gx = Math.floor(x0 / BCELL); gx <= Math.floor(x1 / BCELL); gx++) {
    for (let gz = Math.floor(z0 / BCELL); gz <= Math.floor(z1 / BCELL); gz++) {
      const arr = bGrid.get(gx * 65536 + gz);
      if (!arr) continue;
      for (const b of arr) {
        if (seen.has(b) || b.x1 < x0 || b.x0 > x1 || b.z1 < z0 || b.z0 > z1) continue;
        seen.add(b);
        for (let s = 0; s <= steps; s++) {
          const x = ax + (bx - ax) * s / steps, z = az + (bz - az) * s / steps;
          if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pip(x, z, b.pts)) return true;
        }
        const bp = b.pts;
        for (let j = 0; j < bp.length; j += 2) {
          if (ptSegDist(bp[j], bp[j + 1], ax, az, bx, bz)[0] < halfW + 0.35) return true;
        }
      }
    }
  }
  return false;
}

function minBldgDistWay(wRec) {
  const pts = wRec.pts;
  let rx0 = 1e9, rz0 = 1e9, rx1 = -1e9, rz1 = -1e9;
  for (let i = 0; i < pts.length; i += 2) {
    if (pts[i] < rx0) rx0 = pts[i]; if (pts[i] > rx1) rx1 = pts[i];
    if (pts[i + 1] < rz0) rz0 = pts[i + 1]; if (pts[i + 1] > rz1) rz1 = pts[i + 1];
  }
  let minD = 30;
  const seen = new Set();
  for (let gx = Math.floor((rx0 - 20) / BCELL); gx <= Math.floor((rx1 + 20) / BCELL); gx++) {
    for (let gz = Math.floor((rz0 - 20) / BCELL); gz <= Math.floor((rz1 + 20) / BCELL); gz++) {
      const arr = bGrid.get(gx * 65536 + gz);
      if (!arr) continue;
      for (const b of arr) {
        if (seen.has(b) || b.x1 < rx0 - 20 || b.x0 > rx1 + 20 || b.z1 < rz0 - 20 || b.z0 > rz1 + 20) continue;
        seen.add(b);
        const bp = b.pts;
        for (let i = 0; i + 2 < pts.length; i += 2) {
          const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3];
          for (let j = 0; j < bp.length; j += 2) {
            const d = ptSegDist(bp[j], bp[j + 1], ax, az, bx, bz)[0];
            if (d < minD) minD = d;
            const k = (j + 2) % bp.length;
            const dm = ptSegDist((bp[j] + bp[k]) * 0.5, (bp[j + 1] + bp[k + 1]) * 0.5, ax, az, bx, bz)[0];
            if (dm < minD) minD = dm;
          }
        }
      }
    }
  }
  return minD;
}

// 2) Detect dangling endpoints (not touching any other ground road within 0.6m)
const dangling = [];
const dGrid = new Map();
for (const w of groundWays) {
  const p = w.pts;
  for (const endIdx of [0, 1]) {
    const idx = endIdx === 0 ? 0 : p.length - 2;
    const nxt = endIdx === 0 ? 2 : p.length - 4;
    const x = p[idx], z = p[idx + 1], nx = p[nxt], nz = p[nxt + 1];
    const L = Math.hypot(nx - x, nz - z);
    if (L < 0.2) continue;
    const gx = Math.floor(x / RCELL), gz = Math.floor(z / RCELL);
    let touched = false;
    for (let ox = -1; ox <= 1 && !touched; ox++) {
      for (let oz = -1; oz <= 1 && !touched; oz++) {
        const arr = rGrid.get((gx + ox) * 65536 + (gz + oz));
        if (!arr) continue;
        for (const sid of arr) {
          const s = allSegs[sid];
          if (s.wid === w.id) continue;
          if (ptSegDist(x, z, s.ax, s.az, s.bx, s.bz)[0] <= 0.6) { touched = true; break; }
        }
      }
    }
    if (!touched) {
      const did = dangling.length;
      const rec = { did, w, endIdx, x, z, ox: (x - nx) / L, oz: (z - nz) / L, fixed: false };
      dangling.push(rec);
      const k = gx * 65536 + gz;
      let a = dGrid.get(k); if (!a) dGrid.set(k, a = []);
      a.push(did);
    }
  }
}

const extendEnd = (wRec, endIdx, tx, tz) => {
  const qx = Math.round(tx * 10) / 10, qz = Math.round(tz * 10) / 10;
  if (endIdx === 0) wRec.pts.unshift(qx, qz);
  else wRec.pts.push(qx, qz);
  chunks.get(wRec.ck).dirty = true;
};

// Clip point on segment A->B onto the shared boundary between chunk A and chunk B if different chunks
function splitPointForChunks(a, b) {
  const mx = (a.x + b.x) * 0.5, mz = (a.z + b.z) * 0.5;
  if (a.w.ck === b.w.ck) return [mx, mz];
  // Intersect A->B with chunk boundary between a.w.ch and b.w.ch
  const dx = b.x - a.x, dz = b.z - a.z;
  let bestT = 0.5, bestErr = 1e9;
  if (a.w.ch.tx !== b.w.ch.tx && Math.abs(dx) > 1e-4) {
    const bx = Math.max(a.w.ch.tx, b.w.ch.tx) * CHUNK_SIZE;
    const t = (bx - a.x) / dx;
    if (t >= 0 && t <= 1) { bestT = t; bestErr = 0; }
  }
  if (bestErr > 0 && a.w.ch.tz !== b.w.ch.tz && Math.abs(dz) > 1e-4) {
    const bz = Math.max(a.w.ch.tz, b.w.ch.tz) * CHUNK_SIZE;
    const t = (bz - a.z) / dz;
    if (t >= 0 && t <= 1) bestT = t;
  }
  return [a.x + dx * bestT, a.z + dz * bestT];
}

// 2A) Heal facing collinear endpoint-to-endpoint gaps (0.6m .. 15m)
let collinearSealed = 0, tJunctionSealed = 0;
for (const a of dangling) {
  if (a.fixed) continue;
  const gx = Math.floor(a.x / RCELL), gz = Math.floor(a.z / RCELL);
  let bestB = null, bestScore = 1e9;
  for (let ox = -1; ox <= 1; ox++) {
    for (let oz = -1; oz <= 1; oz++) {
      const arr = dGrid.get((gx + ox) * 65536 + (gz + oz));
      if (!arr) continue;
      for (const did of arr) {
        if (did <= a.did) continue;
        const b = dangling[did];
        if (b.fixed || b.w.id === a.w.id) continue;
        if (Math.abs(a.w.c - b.w.c) > 1 || a.w.ow !== b.w.ow) continue;
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
        if (d < 0.6 || d > 15.0) continue;
        const ux = dx / d, uz = dz / d;
        const dotA = a.ox * ux + a.oz * uz;
        const dotB = b.ox * (-ux) + b.oz * (-uz);
        if (dotA < 0.80 || dotB < 0.80) continue;
        const score = d + (2 - dotA - dotB) * 10;
        if (score < bestScore) { bestScore = score; bestB = b; }
      }
    }
  }
  if (!bestB) continue;
  const halfW = Math.min(a.w.r.w, bestB.w.r.w) * 0.5;
  if (segHitsBldgOrWater(a.x, a.z, bestB.x, bestB.z, halfW)) continue;
  const [jx, jz] = splitPointForChunks(a, bestB);
  extendEnd(a.w, a.endIdx, jx, jz);
  extendEnd(bestB.w, bestB.endIdx, jx, jz);
  a.fixed = bestB.fixed = true;
  collinearSealed++;
}

// 2B) Heal remaining dangling endpoints stopping 0.6m..11m short of a crossing road (T-junction)
for (const a of dangling) {
  if (a.fixed) continue;
  const gx = Math.floor(a.x / RCELL), gz = Math.floor(a.z / RCELL);
  let bestPt = null, bestD = 11.0;
  for (let ox = -1; ox <= 1; ox++) {
    for (let oz = -1; oz <= 1; oz++) {
      const arr = rGrid.get((gx + ox) * 65536 + (gz + oz));
      if (!arr) continue;
      for (const sid of arr) {
        const s = allSegs[sid];
        if (s.wid === a.w.id) continue;
        const [d, cx, cz] = ptSegDist(a.x, a.z, s.ax, s.az, s.bx, s.bz);
        if (d <= 0.6 || d >= bestD) continue;
        const dx = cx - a.x, dz = cz - a.z;
        const dot = (dx * a.ox + dz * a.oz) / d;
        if (dot < 0.82) continue;
        bestD = d; bestPt = [cx, cz];
      }
    }
  }
  if (!bestPt) continue;
  // Keep endpoint within chunk bounds + 20m margin so Int16 encoding stays exact
  const chOx = a.w.ch.tx * CHUNK_SIZE + 250, chOz = a.w.ch.tz * CHUNK_SIZE + 250;
  if (Math.abs(bestPt[0] - chOx) > 270 || Math.abs(bestPt[1] - chOz) > 270) continue;
  if (segHitsBldgOrWater(a.x, a.z, bestPt[0], bestPt[1], a.w.r.w * 0.5)) continue;
  extendEnd(a.w, a.endIdx, bestPt[0], bestPt[1]);
  a.fixed = true;
  tJunctionSealed++;
}

// 3) Class-based realistic width caps + global collinear width smoothing across ALL 2,624 chunks
const W_MIN = [8.0, 7.5, 6.8, 6.0, 3.4, 3.2];
const W_MAX = [24.0, 22.0, 18.0, 14.5, 9.0, 6.5];
let cappedAlleys = 0;
for (const w of groundWays) {
  const clamped = Math.round(Math.max(W_MIN[w.c], Math.min(W_MAX[w.c], w.r.w)) * 10) / 10;
  if (clamped !== w.r.w) {
    w.r.w = clamped;
    chunks.get(w.ck).dirty = true;
    cappedAlleys++;
  }
}

// Build collinear continuation graph on updated endpoints (0.5m bucket)
const endBuckets = new Map();
const q = v => Math.round(v * 2);
for (const w of groundWays) {
  const p = w.pts;
  const reg = (idx, nxt) => {
    const x = p[idx], z = p[idx + 1], nx = p[nxt], nz = p[nxt + 1];
    const L = Math.hypot(nx - x, nz - z) || 1;
    const k = `${q(x)},${q(z)}`;
    let a = endBuckets.get(k); if (!a) endBuckets.set(k, a = []);
    a.push({ w, ux: (nx - x) / L, uz: (nz - z) / L });
  };
  reg(0, 2);
  reg(p.length - 2, p.length - 4);
}

const neighbors = new Map(); // wid -> Set<wid>
const addLink = (a, b) => {
  let sa = neighbors.get(a); if (!sa) neighbors.set(a, sa = new Set());
  sa.add(b);
  let sb = neighbors.get(b); if (!sb) neighbors.set(b, sb = new Set());
  sb.add(a);
};
for (const arr of endBuckets.values()) {
  if (arr.length < 2) continue;
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      const a = arr[i], b = arr[j];
      if (a.w.id === b.w.id || a.w.ow !== b.w.ow) continue;
      if (Math.abs(a.w.c - b.w.c) > 1) continue;
      const dot = a.ux * b.ux + a.uz * b.uz;
      if (dot < -0.82) addLink(a.w.id, b.w.id);
    }
  }
}

// Propagate smooth widths along collinear chains without EVER widening into a building
const curW = Float64Array.from(groundWays, w => w.r.w);
const nextW = new Float64Array(curW.length);
const safeMaxOf = w => {
  if (w.safeMaxW == null) {
    const d = minBldgDistWay(w);
    w.safeMaxW = Math.max(w.origW, Math.min(W_MAX[w.c], Math.floor((d - 0.9) * 2 * 10) / 10));
  }
  return w.safeMaxW;
};

for (let pass = 0; pass < 8; pass++) {
  nextW.set(curW);
  for (const [wid, nbs] of neighbors) {
    const w = groundWays[wid];
    let sum = curW[wid], cnt = 1;
    for (const nbId of nbs) {
      // Strongly equalize across chunk boundaries (weight 2), smoothly inside chunks (weight 1)
      const wt = groundWays[nbId].ck !== w.ck ? 2.0 : 1.0;
      sum += curW[nbId] * wt;
      cnt += wt;
    }
    let avg = sum / cnt;
    avg = Math.max(W_MIN[w.c], Math.min(W_MAX[w.c], avg));
    if (avg > w.origW) avg = Math.min(avg, safeMaxOf(w));
    nextW[wid] = avg;
  }
  curW.set(nextW);
}

// Final strict equalization across chunk borders (pick min of the two sides so neither encroaches any building!)
for (const arr of endBuckets.values()) {
  if (arr.length < 2) continue;
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      const a = arr[i], b = arr[j];
      if (a.w.ck === b.w.ck || a.w.ow !== b.w.ow || Math.abs(a.w.c - b.w.c) > 1) continue;
      if (a.ux * b.ux + a.uz * b.uz >= -0.82) continue;
      const eq = Math.min(curW[a.w.id], curW[b.w.id]);
      if (Math.abs(curW[a.w.id] - curW[b.w.id]) >= 0.4) {
        curW[a.w.id] = Math.max(W_MIN[a.w.c], eq);
        curW[b.w.id] = Math.max(W_MIN[b.w.c], eq);
      }
    }
  }
}

let widthSmoothed = 0;
for (const w of groundWays) {
  const nw = Math.round(curW[w.id] * 10) / 10;
  if (Math.abs(nw - w.r.w) >= 0.2) {
    w.r.w = nw;
    chunks.get(w.ck).dirty = true;
    widthSmoothed++;
  }
}

// Write modified chunks and sync arch-map/arch-inst SHA-256 headers
let chunksWritten = 0;
if (!DRY_RUN) {
  const idxPath = path.join(ROOT, 'public/data/arch-map/index.json');
  const archive = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
  let archSynced = 0;
  for (const { file, ch, dirty } of chunks.values()) {
    if (!dirty) continue;
    // Apply updated pts arrays back to Float32Array
    for (const w of groundWays) if (w.ch === ch) w.r.pts = new Float32Array(w.pts);
    const out = Buffer.from(encodeChunk(ch.tx, ch.tz, ch.buildings, ch.roads));
    fs.writeFileSync(path.join(CH, file), out);
    chunksWritten++;
    const ref = archive.chunks[file];
    if (ref) {
      const sha = crypto.createHash('sha256').update(out).digest();
      const hex = sha.toString('hex');
      if (ref.chunkSha256 !== hex) {
        ref.chunkSha256 = hex;
        const instPath = path.join(ROOT, 'public/data/arch-inst', file.slice(2));
        const inst = fs.readFileSync(instPath);
        sha.copy(inst, 16);
        fs.writeFileSync(instPath, inst);
        archSynced++;
      }
    }
  }
  fs.writeFileSync(idxPath, JSON.stringify(archive, null, 2) + '\n');
  console.log(`[polish] Synced ${archSynced} arch-map/arch-inst SHA-256 headers`);
}

console.log(JSON.stringify({
  dryRun: DRY_RUN,
  danglingScanned: dangling.length,
  collinearSealed,
  tJunctionSealed,
  cappedAlleys,
  widthSmoothed,
  chunksWritten,
}, null, 2));
