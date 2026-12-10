#!/usr/bin/env node
// 대한민국 전국 17개 시도 도로명주소 전자지도(TL_SPRD_MANAGE) + 연속수치지형도 교량(N3A_A0070000)
// 전국 도로 매크로타일(SKRR) 컴파일러
// 출력: public/korea/r_{gx}_{gz}.bin (16km x 16km = 32x32 500m 청크, deflate-raw 압축)
//       + public/data/korea-atlas.json 내 rTiles 인덱스 갱신
//
// 사용: node scripts/build-korea-roads.mjs [--juso-dir=/home/antigravity/seoul-gis-cache/juso] [--bridges=/home/antigravity/seoul-gis-cache/N3A_A0070000.zip]

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { CHUNK_SIZE, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { SEOUL_ORIGIN } from '../src/districts.js';

const arg = (k, d) => {
  const f = process.argv.find(a => a.startsWith(`--${k}=`));
  return f ? f.slice(k.length + 3) : d;
};

const JUSO_DIR = arg('juso-dir', '/home/antigravity/seoul-gis-cache/juso');
const BRIDGES_ZIP = arg('bridges', '/home/antigravity/seoul-gis-cache/N3A_A0070000.zip');
const WORK_DIR = arg('work-dir', '/home/antigravity/seoul-gis-cache/roads_work');
const OUT_DIR = path.resolve(arg('out-dir', 'public/korea'));
const ATLAS_PATH = path.resolve(arg('atlas', 'public/data/korea-atlas.json'));
const MANIFEST_PATH = path.resolve('public/chunks/manifest.json');

const SKRR_MAGIC = 0x52524b53; // 'SKRR'
const KOREA_BOUNDS = { x0: -220000, x1: 440000, z0: -124000, z1: 504000 };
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

// Douglas-Peucker polyline simplification
function simplifyLine(pts, tol = 0.65) {
  const n = pts.length >> 1;
  if (n <= 2) return pts;
  const tol2 = tol * tol;
  const keep = new Uint8Array(n);
  keep[0] = 1; keep[n - 1] = 1;
  const stack = [[0, n - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    if (e - s <= 1) continue;
    const ax = pts[s * 2], az = pts[s * 2 + 1], bx = pts[e * 2], bz = pts[e * 2 + 1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    let best = -1, bestD2 = tol2;
    for (let i = s + 1; i < e; i++) {
      const px = pts[i * 2], pz = pts[i * 2 + 1];
      let t = l2 > 1e-6 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      const d2 = (px - (ax + t * dx)) ** 2 + (pz - (az + t * dz)) ** 2;
      if (d2 > bestD2) { bestD2 = d2; best = i; }
    }
    if (best >= 0) { keep[best] = 1; stack.push([s, best], [best, e]); }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[i * 2], pts[i * 2 + 1]);
  return out;
}

// 1) Load official nationwide bridges (N3A_A0070000.zip) into a 100m bbox spatial grid
function loadBridgeGrid() {
  const grid = new Map();
  if (!fs.existsSync(BRIDGES_ZIP)) return { grid, CELL: 100, count: 0 };
  const t0 = Date.now();
  fs.mkdirSync(WORK_DIR, { recursive: true });
  const shpPath = path.join(WORK_DIR, 'N3A_A0070000.shp');
  if (!fs.existsSync(shpPath)) execFileSync('unzip', ['-qo', BRIDGES_ZIP, 'N3A_A0070000.shp', '-d', WORK_DIR]);
  const shp = fs.readFileSync(shpPath);
  const CELL = 100;
  let p = 100, count = 0;
  while (p + 8 <= shp.length) {
    const contentWords = shp.readInt32BE(p + 4);
    const recStart = p + 8;
    p = recStart + contentWords * 2;
    const st = shp.readInt32LE(recStart);
    if (st !== 5 && st !== 15 && st !== 25 && st !== 3 && st !== 13) continue;
    const xMin = shp.readDoubleLE(recStart + 4);
    const yMin = shp.readDoubleLE(recStart + 12);
    const xMax = shp.readDoubleLE(recStart + 20);
    const yMax = shp.readDoubleLE(recStart + 28);
    const [ax, az] = utmkToXZ(xMin, yMax);
    const [bx, bz] = utmkToXZ(xMax, yMin);
    const x0 = Math.min(ax, bx) - 3, x1 = Math.max(ax, bx) + 3;
    const z0 = Math.min(az, bz) - 3, z1 = Math.max(az, bz) + 3;
    if (x1 - x0 > 3000 || z1 - z0 > 3000) continue;
    const gx0 = Math.floor(x0 / CELL), gx1 = Math.floor(x1 / CELL);
    const gz0 = Math.floor(z0 / CELL), gz1 = Math.floor(z1 / CELL);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const k = gx * 65536 + gz;
        let arr = grid.get(k);
        if (!arr) grid.set(k, arr = []);
        arr.push(x0, z0, x1, z1);
      }
    }
    count++;
  }
  console.log(`[kr-roads] Loaded ${count.toLocaleString()} official bridges (N3A_A0070000) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  return { grid, CELL, count };
}

function isBridgePoint(x, z, br) {
  const arr = br.grid.get(Math.floor(x / br.CELL) * 65536 + Math.floor(z / br.CELL));
  if (!arr) return false;
  for (let i = 0; i < arr.length; i += 4) {
    if (x >= arr[i] && x <= arr[i + 2] && z >= arr[i + 1] && z <= arr[i + 3]) return true;
  }
  return false;
}

const seoulMan = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
const seoulChunks = new Set(Object.keys(seoulMan.chunks || {}));
const bridges = loadBridgeGrid();

// Map: macroKey `${gx}_${gz}` -> Map(slotIdx -> Array<{ c, fl, w10, pts }>)
const macros = new Map();
let totalZips = 0, totalRawRoads = 0, totalChunkRoads = 0, totalBridged = 0;

function addChunkRoad(tx, tz, c, fl, w10, pts) {
  if (seoulChunks.has(`${tx},${tz}`)) return;
  const cx0 = tx * CHUNK_SIZE, cz0 = tz * CHUNK_SIZE;
  if (cx0 < KOREA_BOUNDS.x0 || cx0 >= KOREA_BOUNDS.x1 || cz0 < KOREA_BOUNDS.z0 || cz0 >= KOREA_BOUNDS.z1) return;
  const gx = tx >> 5, gz = tz >> 5;
  const mk = `${gx}_${gz}`;
  let m = macros.get(mk);
  if (!m) macros.set(mk, m = new Map());
  const sl = ((tz & 31) << 5) | (tx & 31);
  let arr = m.get(sl);
  if (!arr) m.set(sl, arr = []);
  arr.push({ c, fl, w10, pts });
  totalChunkRoads++;
}

function processProvinceZip(zipPath) {
  const t0 = Date.now();
  const base = path.basename(zipPath);
  const list = execFileSync('unzip', ['-Z1', zipPath], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const shpEntry = list.find(n => /TL_SPRD_MANAGE\.shp$/i.test(n));
  const dbfEntry = list.find(n => /TL_SPRD_MANAGE\.dbf$/i.test(n));
  if (!shpEntry || !dbfEntry) {
    console.warn(`[kr-roads] SKIP ${base}: missing TL_SPRD_MANAGE`);
    return;
  }
  const tmpSub = path.join(WORK_DIR, base.replace(/\.zip$/i, ''));
  fs.mkdirSync(tmpSub, { recursive: true });
  execFileSync('unzip', ['-qo', zipPath, shpEntry, dbfEntry, '-d', tmpSub]);
  const shp = fs.readFileSync(path.join(tmpSub, shpEntry));
  const dbf = fs.readFileSync(path.join(tmpSub, dbfEntry));
  fs.rmSync(tmpSub, { recursive: true, force: true });

  const dh = readDbfHeader(dbf);
  const fBt = dh.fields.ROAD_BT, fCls = dh.fields.ROA_CLS_SE;
  let p = 100, recIdx = 0, added = 0;

  while (p + 8 <= shp.length && recIdx < dh.nRec) {
    const contentWords = shp.readInt32BE(p + 4);
    const recStart = p + 8;
    p = recStart + contentWords * 2;
    const shapeType = shp.readInt32LE(recStart);
    const dbfStart = dh.hdrLen + recIdx * dh.recLen;
    const roadBt = parseFloat(dbfStr(dbf, dbfStart, fBt)) || 6.0;
    const rCls = parseInt(dbfStr(dbf, dbfStart, fCls), 10) || 4;
    recIdx++;

    if (shapeType !== 3 && shapeType !== 13 && shapeType !== 23) continue;
    const nParts = shp.readInt32LE(recStart + 36);
    const nPts = shp.readInt32LE(recStart + 40);
    const partsOff = recStart + 44;
    const ptsOff = partsOff + nParts * 4;

    // Map official Korean road class & surveyed width to game road class & carriageway width
    let c, w;
    if (rCls === 1) { c = 0; w = Math.max(9.0, Math.min(24.0, roadBt * 0.58)); }
    else if (rCls === 2) { c = 1; w = Math.max(8.0, Math.min(26.0, roadBt * 0.68)); }
    else if (rCls === 3) { c = roadBt >= 20 ? 2 : 3; w = Math.max(5.5, Math.min(22.0, roadBt * 0.72)); }
    else { c = roadBt >= 8 ? 3 : 4; w = roadBt <= 6.5 ? Math.max(3.4, Math.min(5.8, roadBt * 0.86)) : Math.max(5.5, Math.min(14.0, roadBt * 0.72)); }
    const w10 = Math.max(30, Math.min(280, Math.round(w * 10)));

    for (let pi = 0; pi < nParts; pi++) {
      const sIdx = shp.readInt32LE(partsOff + pi * 4);
      const eIdx = pi + 1 < nParts ? shp.readInt32LE(partsOff + (pi + 1) * 4) : nPts;
      if (eIdx - sIdx < 2) continue;
      const raw = new Array((eIdx - sIdx) * 2);
      for (let i = sIdx, k = 0; i < eIdx; i++, k += 2) {
        const [wx, wz] = utmkToXZ(shp.readDoubleLE(ptsOff + i * 16), shp.readDoubleLE(ptsOff + i * 16 + 8));
        raw[k] = wx; raw[k + 1] = wz;
      }
      const simp = simplifyLine(raw, 0.75);
      // Split into consecutive runs per 500m chunk & bridge flag
      let curTx = 1e9, curTz = 1e9, curFl = 0, run = null;
      const flush = () => {
        if (run && run.length >= 4) {
          addChunkRoad(curTx, curTz, c, curFl, w10, run);
          if (curFl & RFLAG_BRIDGE) totalBridged++;
          added++;
        }
        run = null;
      };
      for (let i = 0; i + 2 < simp.length; i += 2) {
        const ax = simp[i], az = simp[i + 1], bx = simp[i + 2], bz = simp[i + 3];
        const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
        const tx = Math.floor(mx / CHUNK_SIZE), tz = Math.floor(mz / CHUNK_SIZE);
        const fl = isBridgePoint(mx, mz, bridges) ? RFLAG_BRIDGE : 0;
        if (tx !== curTx || tz !== curTz || fl !== curFl || (run && run.length >= 240)) {
          flush();
          curTx = tx; curTz = tz; curFl = fl;
          run = [ax, az, bx, bz];
        } else {
          run.push(bx, bz);
        }
      }
      flush();
    }
    totalRawRoads++;
  }
  totalZips++;
  console.log(`[kr-roads] ${base.padEnd(26)} ${recIdx.toLocaleString().padStart(8)} roads -> ${added.toLocaleString().padStart(8)} chunk runs (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const zips = fs.readdirSync(JUSO_DIR).filter(f => f.endsWith('.zip')).sort();
for (const z of zips) processProvinceZip(path.join(JUSO_DIR, z));

// Write SKRR macro-tiles (deflate-raw) & update korea-atlas.json rTiles
const clampI16 = v => Math.max(-32767, Math.min(32767, Math.round(v)));
const rTiles = [];
let totalBytes = 0;

// Clean old r_*.bin before writing
for (const f of fs.readdirSync(OUT_DIR)) if (/^r_-?\d+_-?\d+\.bin$/.test(f)) fs.unlinkSync(path.join(OUT_DIR, f));

for (const [mk, slots] of [...macros.entries()].sort()) {
  const [gx, gz] = mk.split('_').map(Number);
  const slotBufs = new Array(1024);
  let bodyLen = 0;
  for (let sl = 0; sl < 1024; sl++) {
    const arr = slots.get(sl);
    if (!arr || !arr.length) { slotBufs[sl] = null; continue; }
    const tx = (gx << 5) | (sl & 31), tz = (gz << 5) | (sl >> 5);
    const ox = tx * CHUNK_SIZE + 250, oz = tz * CHUNK_SIZE + 250;
    // Cap at 1200 roads per 500m chunk
    const roads = arr.length > 1200 ? arr.slice(0, 1200) : arr;
    let sz = 2;
    for (const r of roads) sz += 6 + r.pts.length * 2;
    const b = Buffer.allocUnsafe(sz);
    let o = 0;
    b.writeUInt16LE(roads.length, o); o += 2;
    for (const r of roads) {
      const np = r.pts.length >> 1;
      b[o++] = r.c;
      b[o++] = r.fl;
      b.writeUInt16LE(r.w10, o); o += 2;
      b.writeUInt16LE(np, o); o += 2;
      for (let i = 0; i < r.pts.length; i += 2) {
        b.writeInt16LE(clampI16((r.pts[i] - ox) * 10), o); o += 2;
        b.writeInt16LE(clampI16((r.pts[i + 1] - oz) * 10), o); o += 2;
      }
    }
    slotBufs[sl] = b;
    bodyLen += sz;
  }
  if (!bodyLen) continue;
  const hdrLen = 4 + 1025 * 4;
  const raw = Buffer.allocUnsafe(hdrLen + bodyLen);
  raw.writeUInt32LE(SKRR_MAGIC, 0);
  let cur = hdrLen;
  for (let sl = 0; sl < 1024; sl++) {
    raw.writeUInt32LE(cur, 4 + sl * 4);
    const b = slotBufs[sl];
    if (b) { b.copy(raw, cur); cur += b.length; }
  }
  raw.writeUInt32LE(cur, 4 + 1024 * 4);
  const comp = zlib.deflateRawSync(raw, { level: 9 });
  fs.writeFileSync(path.join(OUT_DIR, `r_${mk}.bin`), comp);
  rTiles.push(gx, gz);
  totalBytes += comp.length;
}

const atlas = JSON.parse(fs.readFileSync(ATLAS_PATH, 'utf8'));
atlas.rTiles = rTiles;
fs.writeFileSync(ATLAS_PATH, JSON.stringify(atlas));

console.log(JSON.stringify({
  provinces: totalZips,
  rawRoads: totalRawRoads,
  chunkRoadRuns: totalChunkRoads,
  bridgedRuns: totalBridged,
  rMacroTiles: rTiles.length / 2,
  totalMB: +(totalBytes / (1024 * 1024)).toFixed(2),
}, null, 2));
