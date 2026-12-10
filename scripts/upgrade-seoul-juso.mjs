#!/usr/bin/env node
// 서울특별시 도로명주소 전자지도(TL_SPRD_MANAGE 도로구간 + TL_SPBD_BULD 건물) 기반
// 서울 25구 2,624개 청크(public/chunks/c_*.bin) 실측 도로폭 보정 및 공식 층수 높이 보강기
//
// 특징:
// 1. EPSG:5179 (GRS80 UTM-K, lon0=127.5, lat0=38.0, k0=0.9996, x0=1000000, y0=2000000) 정밀 역투영
// 2. TL_SPRD_MANAGE(66,651건)의 공식 ROAD_BT(도로폭)와 ROA_CLS_SE(대로/로/길)를 기존 지상도로에 매칭하여
//    과대 팽창된 골목길(7.2m -> 실측 3.5~5.5m)은 축소하고, 과소 폭 간선도로는 건물 이격 안전 한도 내에서 실폭으로 확장
// 3. 교량/고가도로(RFLAG_BRIDGE 또는 layer > 0)는 고가 램프,교각 정합성을 위해 폭을 변경하지 않음
// 4. TL_SPBD_BULD(590,795건)의 공식 지상층수(GRO_FLO_CO)로 기존 추정 높이 오차가 큰 건물 높이를 보정(인덱스/풋프린트 불변)
//
// 사용: node scripts/upgrade-seoul-juso.mjs [--zip=/home/antigravity/seoul-gis-cache/seoul_juso.zip] [--dry-run]

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  CHUNK_SIZE, decodeChunk, encodeChunk, RFLAG_BRIDGE, RFLAG_ONEWAY, RFLAG_LAYER_SHIFT, RFLAG_LAYER_MASK,
} from '../src/chunk-format.js';
import { sliverReason } from '../src/footprint-metrics.js';
import { SEOUL_ORIGIN } from '../src/districts.js';

const arg = (k, d) => {
  const f = process.argv.find(a => a.startsWith(`--${k}=`));
  return f ? f.slice(k.length + 3) : d;
};
const DRY_RUN = process.argv.includes('--dry-run');
const ZIP_PATH = arg('zip', '/home/antigravity/seoul-gis-cache/seoul_juso.zip');
const WORK_DIR = arg('work-dir', '/home/antigravity/seoul-gis-cache/juso_work');
const CHUNKS_DIR = path.resolve('public/chunks');

const { lat: LAT0, lon: LON0, kx: KX, kz: KZ } = SEOUL_ORIGIN;

// GRS80 Transverse Mercator 역투영 (EPSG:5179 GRS80_UTMK: lon0=127.5, lat0=38.0, k0=0.9996, x0=1e6, y0=2e6)
const GRS_A = 6378137.0, GRS_F = 1 / 298.257222101;
const E2 = 2 * GRS_F - GRS_F * GRS_F;
const E1 = (1 - Math.sqrt(1 - E2)) / (1 + Math.sqrt(1 - E2));
const EP2 = E2 / (1 - E2);
const M_C0 = 1 - E2 / 4 - 3 * E2 * E2 / 64 - 5 * E2 ** 3 / 256;
const M_C2 = 3 * E2 / 8 + 3 * E2 * E2 / 32 + 45 * E2 ** 3 / 1024;
const M_C4 = 15 * E2 * E2 / 256 + 45 * E2 ** 3 / 1024;
const M_C6 = 35 * E2 ** 3 / 3072;
const meridionalArc = phi => GRS_A * (M_C0 * phi - M_C2 * Math.sin(2 * phi) + M_C4 * Math.sin(4 * phi) - M_C6 * Math.sin(6 * phi));

function makeTmToXZ(lon0Deg = 127.5, lat0Deg = 38.0, x0 = 1000000.0, y0 = 2000000.0, k0 = 0.9996) {
  const lon0 = lon0Deg * Math.PI / 180;
  const M0 = meridionalArc(lat0Deg * Math.PI / 180);
  return (x, y) => {
    const M = M0 + (y - y0) / k0;
    const mu = M / (GRS_A * M_C0);
    const phi1 = mu
      + (3 * E1 / 2 - 27 * E1 ** 3 / 32) * Math.sin(2 * mu)
      + (21 * E1 * E1 / 16 - 55 * E1 ** 4 / 32) * Math.sin(4 * mu)
      + (151 * E1 ** 3 / 96) * Math.sin(6 * mu)
      + (1097 * E1 ** 4 / 512) * Math.sin(8 * mu);
    const sp = Math.sin(phi1), cp = Math.cos(phi1), tp = Math.tan(phi1);
    const denom = 1 - E2 * sp * sp;
    const N1 = GRS_A / Math.sqrt(denom);
    const T1 = tp * tp, C1 = EP2 * cp * cp;
    const R1 = GRS_A * (1 - E2) / (denom * Math.sqrt(denom));
    const D = (x - x0) / (N1 * k0), D2 = D * D;
    const lat = (phi1 - (N1 * tp / R1) * (
      D2 * 0.5
      - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * EP2) * D2 * D2 / 24
      + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * EP2 - 3 * C1 * C1) * D2 * D2 * D2 / 720
    )) * (180 / Math.PI);
    const lon = (lon0 + (
      D
      - (1 + 2 * T1 + C1) * D * D2 / 6
      + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * EP2 + 24 * T1 * T1) * D * D2 * D2 / 120
    ) / cp) * (180 / Math.PI);
    return [(lon - LON0) * KX, -(lat - LAT0) * KZ];
  };
}

const utmkToXZ = makeTmToXZ(127.5, 38.0, 1000000.0, 2000000.0, 0.9996);

function ensureExtracted() {
  fs.mkdirSync(WORK_DIR, { recursive: true });
  const need = ['11000/TL_SPRD_MANAGE.shp', '11000/TL_SPRD_MANAGE.dbf', '11000/TL_SPBD_BULD.shp', '11000/TL_SPBD_BULD.dbf'];
  if (need.every(f => fs.existsSync(path.join(WORK_DIR, f)))) return;
  console.log('[juso] Extracting TL_SPRD_MANAGE & TL_SPBD_BULD from', ZIP_PATH);
  execFileSync('unzip', ['-qo', ZIP_PATH, ...need, '-d', WORK_DIR]);
}

function readDbfHeader(buf) {
  const nRec = buf.readUInt32LE(4);
  const hdrLen = buf.readUInt16LE(8);
  const recLen = buf.readUInt16LE(10);
  const fields = {};
  let off = 1;
  for (let p = 32; p < hdrLen && buf[p] !== 0x0d; p += 32) {
    let end = p;
    while (end < p + 11 && buf[end] !== 0) end++;
    const name = buf.subarray(p, end).toString('ascii');
    const len = buf[p + 16];
    fields[name] = { off, len };
    off += len;
  }
  return { nRec, hdrLen, recLen, fields };
}

function dbfStr(buf, recStart, f) {
  let s = recStart + f.off, e = s + f.len;
  while (s < e && (buf[s] === 0x20 || buf[s] === 0)) s++;
  while (e > s && (buf[e - 1] === 0x20 || buf[e - 1] === 0)) e--;
  return buf.subarray(s, e).toString('ascii');
}

// 1) Load TL_SPRD_MANAGE road segments into a 50m spatial hash grid
function loadJusoRoadGrid() {
  const t0 = Date.now();
  const shp = fs.readFileSync(path.join(WORK_DIR, '11000/TL_SPRD_MANAGE.shp'));
  const dbf = fs.readFileSync(path.join(WORK_DIR, '11000/TL_SPRD_MANAGE.dbf'));
  const dh = readDbfHeader(dbf);
  const fBt = dh.fields.ROAD_BT, fCls = dh.fields.ROA_CLS_SE;

  const CELL = 50;
  const grid = new Map();
  const segs = [];
  let p = 100, recIdx = 0;

  while (p + 8 <= shp.length && recIdx < dh.nRec) {
    const contentWords = shp.readInt32BE(p + 4);
    const recStart = p + 8;
    const nextP = recStart + contentWords * 2;
    const shapeType = shp.readInt32LE(recStart);

    const dbfStart = dh.hdrLen + recIdx * dh.recLen;
    const roadBt = parseFloat(dbfStr(dbf, dbfStart, fBt)) || 0;
    const cls = parseInt(dbfStr(dbf, dbfStart, fCls), 10) || 4;
    recIdx++;
    p = nextP;

    if ((shapeType !== 3 && shapeType !== 13 && shapeType !== 23) || roadBt <= 0.5) continue;
    const nParts = shp.readInt32LE(recStart + 36);
    const nPts = shp.readInt32LE(recStart + 40);
    const partsOff = recStart + 44;
    const ptsOff = partsOff + nParts * 4;

    for (let pi = 0; pi < nParts; pi++) {
      const sIdx = shp.readInt32LE(partsOff + pi * 4);
      const eIdx = pi + 1 < nParts ? shp.readInt32LE(partsOff + (pi + 1) * 4) : nPts;
      if (eIdx - sIdx < 2) continue;
      let prev = null;
      for (let i = sIdx; i < eIdx; i++) {
        const x = shp.readDoubleLE(ptsOff + i * 16);
        const y = shp.readDoubleLE(ptsOff + i * 16 + 8);
        const pt = utmkToXZ(x, y);
        if (prev) {
          const dx = pt[0] - prev[0], dz = pt[1] - prev[1];
          const L = Math.hypot(dx, dz);
          if (L >= 1.5) {
            const id = segs.length;
            const seg = { x0: prev[0], z0: prev[1], x1: pt[0], z1: pt[1], ux: dx / L, uz: dz / L, L, bt: roadBt, cls };
            segs.push(seg);
            const gx0 = Math.floor(Math.min(prev[0], pt[0]) / CELL);
            const gx1 = Math.floor(Math.max(prev[0], pt[0]) / CELL);
            const gz0 = Math.floor(Math.min(prev[1], pt[1]) / CELL);
            const gz1 = Math.floor(Math.max(prev[1], pt[1]) / CELL);
            for (let gx = gx0; gx <= gx1; gx++) {
              for (let gz = gz0; gz <= gz1; gz++) {
                const k = gx * 65536 + gz;
                let arr = grid.get(k);
                if (!arr) grid.set(k, arr = []);
                arr.push(id);
              }
            }
          }
        }
        prev = pt;
      }
    }
  }
  console.log(`[juso] Loaded ${recIdx.toLocaleString()} TL_SPRD_MANAGE roads -> ${segs.length.toLocaleString()} segments in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  return { grid, segs, CELL };
}

// 2) Load TL_SPBD_BULD centroids + official GRO_FLO_CO into a 40m spatial hash grid
function loadJusoBldgGrid() {
  const t0 = Date.now();
  const shp = fs.readFileSync(path.join(WORK_DIR, '11000/TL_SPBD_BULD.shp'));
  const dbf = fs.readFileSync(path.join(WORK_DIR, '11000/TL_SPBD_BULD.dbf'));
  const dh = readDbfHeader(dbf);
  const fFl = dh.fields.GRO_FLO_CO, fTyp = dh.fields.BDTYP_CD;

  const CELL = 40;
  const grid = new Map();
  let p = 100, recIdx = 0, kept = 0;

  while (p + 8 <= shp.length && recIdx < dh.nRec) {
    const contentWords = shp.readInt32BE(p + 4);
    const recStart = p + 8;
    const nextP = recStart + contentWords * 2;
    const shapeType = shp.readInt32LE(recStart);

    const dbfStart = dh.hdrLen + recIdx * dh.recLen;
    const fl = parseInt(dbfStr(dbf, dbfStart, fFl), 10) || 0;
    const typ = dbfStr(dbf, dbfStart, fTyp);
    recIdx++;
    p = nextP;

    if ((shapeType !== 5 && shapeType !== 15 && shapeType !== 25) || fl <= 0 || fl > 130) continue;
    // Fast bbox center from SHP record header [xmin, ymin, xmax, ymax]
    const xmin = shp.readDoubleLE(recStart + 4);
    const ymin = shp.readDoubleLE(recStart + 12);
    const xmax = shp.readDoubleLE(recStart + 20);
    const ymax = shp.readDoubleLE(recStart + 28);
    const [cx, cz] = utmkToXZ((xmin + xmax) * 0.5, (ymin + ymax) * 0.5);
    const bw = Math.max(2, xmax - xmin), bd = Math.max(2, ymax - ymin);
    const gx = Math.floor(cx / CELL), gz = Math.floor(cz / CELL);
    const k = gx * 65536 + gz;
    let arr = grid.get(k);
    if (!arr) grid.set(k, arr = []);
    arr.push(cx, cz, fl, bw * bd, typ.startsWith('02') ? 1 : 0);
    kept++;
  }
  console.log(`[juso] Loaded ${kept.toLocaleString()}/${recIdx.toLocaleString()} TL_SPBD_BULD buildings with GRO_FLO_CO in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  return { grid, CELL };
}

function pointSegDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  let t = l2 > 1e-6 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
  if (t < 0) t = 0; else if (t > 1) t = 1;
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

function matchRoadBt(road, roadIdx) {
  const { grid, segs, CELL } = roadIdx;
  const pts = road.pts;
  const oneway = !!(road.flags & RFLAG_ONEWAY);
  const matches = [];
  for (let i = 0; i + 2 < pts.length; i += 2) {
    const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3];
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    if (L < 1.5) continue;
    const ux = dx / L, uz = dz / L;
    const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
    const gx = Math.floor(mx / CELL), gz = Math.floor(mz / CELL);
    let bestBt = 0, bestScore = 1e9;
    for (let ox = -1; ox <= 1; ox++) {
      for (let oz = -1; oz <= 1; oz++) {
        const bucket = grid.get((gx + ox) * 65536 + (gz + oz));
        if (!bucket) continue;
        for (const id of bucket) {
          const s = segs[id];
          const dot = Math.abs(ux * s.ux + uz * s.uz);
          if (dot < 0.82) continue;
          const d = pointSegDist(mx, mz, s.x0, s.z0, s.x1, s.z1);
          const maxD = oneway ? Math.min(26, Math.max(12, s.bt * 0.65)) : Math.min(14, Math.max(7, s.bt * 0.55));
          if (d <= maxD) {
            const score = d + (1 - dot) * 18;
            if (score < bestScore) { bestScore = score; bestBt = s.bt; }
          }
        }
      }
    }
    if (bestBt > 0) matches.push(bestBt);
  }
  if (!matches.length) return 0;
  matches.sort((a, b) => a - b);
  return matches[matches.length >> 1];
}

// Compute minimum distance from a road polyline to all building vertices/edges in a chunk's building list
function minBldgDistToRoad(road, bBoxes) {
  const pts = road.pts;
  let rx0 = 1e9, rz0 = 1e9, rx1 = -1e9, rz1 = -1e9;
  for (let i = 0; i < pts.length; i += 2) {
    if (pts[i] < rx0) rx0 = pts[i]; if (pts[i] > rx1) rx1 = pts[i];
    if (pts[i + 1] < rz0) rz0 = pts[i + 1]; if (pts[i + 1] > rz1) rz1 = pts[i + 1];
  }
  let minD = 99;
  for (const b of bBoxes) {
    if (b.x1 < rx0 - 24 || b.x0 > rx1 + 24 || b.z1 < rz0 - 24 || b.z0 > rz1 + 24) continue;
    const bp = b.pts;
    for (let i = 0; i + 2 < pts.length; i += 2) {
      const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3];
      for (let j = 0; j < bp.length; j += 2) {
        const d = pointSegDist(bp[j], bp[j + 1], ax, az, bx, bz);
        if (d < minD) minD = d;
      }
      // Also check building edge midpoints
      for (let j = 0; j < bp.length; j += 2) {
        const k = (j + 2) % bp.length;
        const d = pointSegDist((bp[j] + bp[k]) * 0.5, (bp[j + 1] + bp[k + 1]) * 0.5, ax, az, bx, bz);
        if (d < minD) minD = d;
      }
    }
  }
  return minD;
}

ensureExtracted();
const roadIdx = loadJusoRoadGrid();
const bldgIdx = loadJusoBldgGrid();

const files = fs.readdirSync(CHUNKS_DIR).filter(f => f.startsWith('c_') && f.endsWith('.bin')).sort();
console.log(`[juso] Processing ${files.length} Seoul chunks (${DRY_RUN ? 'DRY-RUN' : 'WRITE'})...`);

let roadsMatched = 0, roadsWidened = 0, roadsNarrowed = 0, bldgsHeightFixed = 0, chunksModified = 0;
const classStats = Array.from({ length: 6 }, () => ({ n: 0, oldSum: 0, newSum: 0, mod: 0 }));

// Pre-cache building bboxes per chunk for safe cross-chunk clearance checks
const chunkCache = new Map();
for (const f of files) {
  const buf = fs.readFileSync(path.join(CHUNKS_DIR, f));
  const c = decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const bBoxes = c.buildings.map(b => {
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    const p = b.pts;
    for (let i = 0; i < p.length; i += 2) {
      if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i];
      if (p[i + 1] < z0) z0 = p[i + 1]; if (p[i + 1] > z1) z1 = p[i + 1];
    }
    return { x0, z0, x1, z1, pts: p };
  });
  chunkCache.set(`${c.tx},${c.tz}`, { file: f, chunk: c, bBoxes });
}

for (const [ck, entry] of chunkCache) {
  const { file, chunk, bBoxes } = entry;
  let dirty = false;

  // Gather buildings from this chunk + immediate neighbors for boundary safety
  const nearBBoxes = [...bBoxes];
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      if (!dx && !dz) continue;
      const nb = chunkCache.get(`${chunk.tx + dx},${chunk.tz + dz}`);
      if (nb) {
        for (const b of nb.bBoxes) {
          if (b.x1 >= chunk.tx * CHUNK_SIZE - 30 && b.x0 <= (chunk.tx + 1) * CHUNK_SIZE + 30 &&
              b.z1 >= chunk.tz * CHUNK_SIZE - 30 && b.z0 <= (chunk.tz + 1) * CHUNK_SIZE + 30) {
            nearBBoxes.push(b);
          }
        }
      }
    }
  }

  // 1) Calibrate ground road widths (c <= 5, non-bridge, layer 0)
  for (const r of chunk.roads) {
    if (r.c > 5) continue;
    const layer = (r.flags & RFLAG_LAYER_MASK) >> RFLAG_LAYER_SHIFT;
    if ((r.flags & RFLAG_BRIDGE) || layer > 0) continue;

    const cs = classStats[r.c];
    cs.n++; cs.oldSum += r.w;

    const bt = matchRoadBt(r, roadIdx);
    if (bt <= 0) { cs.newSum += r.w; continue; }
    roadsMatched++;

    const oneway = !!(r.flags & RFLAG_ONEWAY);
    let targetW;
    if (oneway && bt >= 16) {
      // Divided arterial carriageway (one direction)
      targetW = Math.max(5.5, Math.min(22.0, bt * 0.44));
    } else if (oneway) {
      targetW = Math.max(3.6, Math.min(10.5, bt * 0.68));
    } else if (bt <= 6.5) {
      // Korean residential alley (길) — tighten inflated 7.2m alleys to realistic 3.4..5.8m
      targetW = Math.max(3.4, Math.min(5.8, bt * 0.86));
    } else {
      // Two-way collector / main street (carriageway excluding sidewalks)
      targetW = Math.max(5.2, Math.min(24.0, bt * 0.70));
    }
    // Keep arterial minimum sensible
    if (r.c <= 2) targetW = Math.max(6.8, targetW);
    else if (r.c === 3) targetW = Math.max(6.0, targetW);

    let newW = Math.round(targetW * 10) / 10;
    if (newW > r.w) {
      // Strict building clearance guard: NEVER widen into any building footprint!
      const minD = minBldgDistToRoad(r, nearBBoxes);
      const safeMax = Math.max(r.w, Math.floor((minD - 0.9) * 2 * 10) / 10);
      newW = Math.min(newW, safeMax);
    }
    if (Math.abs(newW - r.w) >= 0.5) {
      if (newW > r.w) roadsWidened++; else roadsNarrowed++;
      r.w = newW;
      cs.mod++;
      dirty = true;
    }
    cs.newSum += r.w;
  }

  // 2) Calibrate inaccurate estimated building heights using official TL_SPBD_BULD GRO_FLO_CO
  for (let bi = 0; bi < chunk.buildings.length; bi++) {
    const b = chunk.buildings[bi];
    const bb = bBoxes[bi];
    const cx = (bb.x0 + bb.x1) * 0.5, cz = (bb.z0 + bb.z1) * 0.5;
    const area = (bb.x1 - bb.x0) * (bb.z1 - bb.z0);
    // Only adjust placeholder/rough heights (skip very tall landmarks >= 60m or tiny sheds)
    if (b.h >= 60 || area < 20) continue;
    const gx = Math.floor(cx / bldgIdx.CELL), gz = Math.floor(cz / bldgIdx.CELL);
    let bestFl = 0, bestD = 7.0, bestIsApt = 0;
    for (let ox = -1; ox <= 1; ox++) {
      for (let oz = -1; oz <= 1; oz++) {
        const arr = bldgIdx.grid.get((gx + ox) * 65536 + (gz + oz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i += 5) {
          const d = Math.hypot(cx - arr[i], cz - arr[i + 1]);
          if (d < bestD) {
            bestD = d; bestFl = arr[i + 2]; bestIsApt = arr[i + 4];
          }
        }
      }
    }
    if (bestFl <= 0) continue;
    const flH = bestIsApt ? 2.85 : (b.k === 3 || b.k === 7 ? 3.5 : 3.0);
    const officialH = Math.round(Math.max(3.5, Math.min(220, bestFl * flH + 0.8)) * 10) / 10;
    // Correct only when existing height looks like a rough default (integer multiple of 3m or off by >= 40% and >= 5m)
    const isRoughDefault = Math.abs(b.h - 9) < 0.2 || Math.abs(b.h - 12) < 0.2 || Math.abs(b.h - 6) < 0.2 || Math.abs(b.h - 15) < 0.2;
    const diff = Math.abs(officialH - b.h);
    if (((isRoughDefault && diff >= 3.0) || (diff >= 6.0 && diff / Math.max(b.h, 3) >= 0.45)) && !sliverReason(b.pts, officialH)) {
      b.h = officialH;
      bldgsHeightFixed++;
      dirty = true;
    }
  }

  if (dirty) {
    chunksModified++;
    if (!DRY_RUN) {
      const out = encodeChunk(chunk.tx, chunk.tz, chunk.buildings, chunk.roads);
      fs.writeFileSync(path.join(CHUNKS_DIR, file), Buffer.from(out));
    }
  }
}

console.log(JSON.stringify({
  dryRun: DRY_RUN,
  chunksModified,
  roadsMatched,
  roadsWidened,
  roadsNarrowed,
  bldgsHeightFixed,
  classStats: classStats.map((s, i) => ({
    cls: i, n: s.n, mod: s.mod,
    oldAvg: +(s.oldSum / Math.max(1, s.n)).toFixed(2),
    newAvg: +(s.newSum / Math.max(1, s.n)).toFixed(2),
  })),
}, null, 2));
