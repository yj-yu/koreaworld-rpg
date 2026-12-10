#!/usr/bin/env node
// 대한민국 전국 17개 시도 통합 건물 + 위성(Overture ML) 빈틈 보강 + 전국 소상공인 실상호 3D 간판 매크로타일 컴파일러
// 출력: public/korea/m_{gx}_{gz}.bin (16km x 16km = 32x32 500m 청크, deflate-raw 압축 SKRB 바이너리)
//       + public/data/korea-atlas.json 내 mTiles 인덱스 갱신
// 특징:
// 1. 브이월드 GIS건물집합공간정보(AL_D164) + 일반공간정보(AL_D162) 전국 17개 시도 전량(EPSG:5186 → WGS84 → Seoul XZ)
// 2. Overture Maps(Microsoft/Google 위성 ML + OSM) 614만 동 중 브이월드 미등재 신축,외곽 건물 자동 빈틈 보강(Gap-Fill)
// 3. 서울 25구(public/chunks/c_*.bin) SHA-256 무결성을 100% 보존하면서 서울 경계(광명,과천,위례,고양,구리,하남,부천) 및 내부 누락 건물 보강
// 4. 소상공인시장진흥공단 전국 상가정보(2026-09) 1층 실상호 간판 데이터 내장

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import readline from 'node:readline';
import { execFileSync, spawn } from 'node:child_process';
import { DuckDBInstance } from '@duckdb/node-api';
import {
  CHUNK_SIZE, decodeChunk, RFLAG_BRIDGE, rnd,
} from '../src/chunk-format.js';
import { minAreaRect, sliverReason } from '../src/footprint-metrics.js';
import { SEOUL_ORIGIN, SEOUL_HERO_LANDMARKS, overlapsHeroLandmark } from '../src/districts.js';
import { heroConflictExclusions } from './lib/conflict-geometry.mjs';
import './lib/world-static.mjs';

const arg = (k, d) => {
  const f = process.argv.find(a => a.startsWith(`--${k}=`));
  return f ? f.slice(k.length + 3) : d;
};

const VWORLD_DIR = arg('vworld-dir', '/home/antigravity/korea-gis-cache/zips');
const OVERTURE_PARQUET = arg('overture', '/home/antigravity/korea-gis-cache/overture-korea.parquet');
const SHOPS_ZIP = arg('shops-zip', '/home/antigravity/korea-gis-cache/shops_20260930.zip');
const WORK_DIR = arg('work-dir', '/home/antigravity/korea-gis-cache/work');
const OUT_DIR = path.resolve(arg('out-dir', 'public/korea'));
const ATLAS_PATH = path.resolve(arg('atlas', 'public/data/korea-atlas.json'));
const MANIFEST_PATH = path.resolve('public/chunks/manifest.json');

const SKRB_MAGIC = 0x42524b53; // 'SKRB'
const { lat: LAT0, lon: LON0, kx: KX, kz: KZ } = SEOUL_ORIGIN;
const toXZ = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];

// GRS80 Transverse Mercator 역투영 (EPSG:5185/5186/5187 동적 원점 지원, 오차 < 0.1mm)
const GRS_A = 6378137.0, GRS_F = 1 / 298.257222101;
const E2 = 2 * GRS_F - GRS_F * GRS_F;
const E1 = (1 - Math.sqrt(1 - E2)) / (1 + Math.sqrt(1 - E2));
const EP2 = E2 / (1 - E2);
const M_C0 = 1 - E2 / 4 - 3 * E2 * E2 / 64 - 5 * E2 ** 3 / 256;
const M_C2 = 3 * E2 / 8 + 3 * E2 * E2 / 32 + 45 * E2 ** 3 / 1024;
const M_C4 = 15 * E2 * E2 / 256 + 45 * E2 ** 3 / 1024;
const M_C6 = 35 * E2 ** 3 / 3072;
const meridionalArc = phi => GRS_A * (M_C0 * phi - M_C2 * Math.sin(2 * phi) + M_C4 * Math.sin(4 * phi) - M_C6 * Math.sin(6 * phi));

function makeTmToXZ(lon0Deg = 127.0, lat0Deg = 38.0, x0 = 200000.0, y0 = 600000.0) {
  const lon0 = lon0Deg * Math.PI / 180;
  const M0 = meridionalArc(lat0Deg * Math.PI / 180);
  return (x, y) => {
    const M = M0 + (y - y0);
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
    const D = (x - x0) / N1, D2 = D * D;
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

function pip(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi) c = !c;
  }
  return c;
}

function signedArea2(P) {
  let s = 0;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) s += P[j] * P[i + 1] - P[i] * P[j + 1];
  return s;
}

// Douglas-Peucker 폐다각형 단순화 (3..15 정점 보장)
function simplifyRing(pts, tol) {
  const n = pts.length >> 1;
  if (n <= 4) return pts;
  const tol2 = tol * tol;
  // 가장 먼 두 꼭짓점 기준으로 분할하여 폐다각형 단순화
  let iA = 0, iB = n >> 1, maxD2 = -1;
  for (let i = 0; i < n; i++) {
    const j = (i + (n >> 1)) % n;
    const dx = pts[j * 2] - pts[i * 2], dz = pts[j * 2 + 1] - pts[i * 2 + 1];
    const d2 = dx * dx + dz * dz;
    if (d2 > maxD2) { maxD2 = d2; iA = i; iB = j; }
  }
  const keep = new Uint8Array(n);
  keep[iA] = 1; keep[iB] = 1;

  function dp(s, e) {
    const cnt = (e - s + n) % n;
    if (cnt <= 1) return;
    const ax = pts[s * 2], az = pts[s * 2 + 1], bx = pts[e * 2], bz = pts[e * 2 + 1];
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    let bestI = -1, bestD2 = tol2;
    for (let step = 1; step < cnt; step++) {
      const idx = (s + step) % n;
      const px = pts[idx * 2], pz = pts[idx * 2 + 1];
      const t = L2 > 1e-9 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)) : 0;
      const ex = px - (ax + t * dx), ez = pz - (az + t * dz);
      const d2 = ex * ex + ez * ez;
      if (d2 > bestD2) { bestD2 = d2; bestI = idx; }
    }
    if (bestI >= 0) {
      keep[bestI] = 1;
      dp(s, bestI);
      dp(bestI, e);
    }
  }
  dp(iA, iB);
  dp(iB, iA);
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[i * 2], pts[i * 2 + 1]);
  return (out.length >> 1) >= 3 ? out : pts.slice(0, 6);
}

function fitPolygon(rawPts) {
  let pts = rawPts;
  for (const tol of [0.35, 0.75, 1.4, 2.6, 4.5]) {
    pts = simplifyRing(pts, tol);
    if ((pts.length >> 1) <= 15) break;
  }
  if ((pts.length >> 1) > 15) {
    const n = pts.length >> 1, trimmed = [];
    for (let k = 0; k < 15; k++) {
      const idx = Math.floor(k * n / 15);
      trimmed.push(pts[idx * 2], pts[idx * 2 + 1]);
    }
    pts = trimmed;
  }
  return pts;
}

// OBB 중심점 + 축 기반 minAreaRect 보강
function computeOBB(pts) {
  const r = minAreaRect(pts);
  const ux = Math.cos(r.yaw), uz = Math.sin(r.yaw);
  const nx = -uz, nz = ux;
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let i = 0; i < pts.length; i += 2) {
    const u = pts[i] * ux + pts[i + 1] * uz;
    const v = pts[i] * nx + pts[i + 1] * nz;
    if (u < u0) u0 = u; if (u > u1) u1 = u;
    if (v < v0) v0 = v; if (v > v1) v1 = v;
  }
  const um = (u0 + u1) * 0.5, vm = (v0 + v1) * 0.5;
  let yaw = r.yaw % Math.PI;
  if (yaw < 0) yaw += Math.PI;
  return {
    ow: Math.max(0.5, u1 - u0),
    od: Math.max(0.5, v1 - v0),
    yaw,
    ocx: ux * um + nx * vm,
    ocz: uz * um + nz * vm,
  };
}

function mapVworldKind(code2, fl, hRaw, area) {
  if (code2 === '02') return (fl >= 5 || hRaw >= 14.5 || area >= 270) ? 1 : 2;
  if (code2 === '01') return 2;
  if (code2 === '03' || code2 === '04' || code2 === '07' || code2 === '08' || code2 === '14' || code2 === '15' || code2 === '16') return 3;
  if (code2 === '05' || code2 === '06' || code2 === '09' || code2 === '10' || code2 === '11' || code2 === '12' || code2 === '13' || code2 === '23' || code2 === '24') return 4;
  if (code2 === '17' || code2 === '18' || code2 === '19' || code2 === '20' || code2 === '21' || code2 === '22' || code2 === '25' || code2 === '26' || code2 === '27') return 6;
  return area >= 190 ? 3 : 2;
}

function mapOvertureKind(cls, sub, hRaw, fl, area, aspect) {
  const s = `${cls || ''} ${sub || ''}`.toLowerCase();
  if (/industrial|warehouse|factory|manufactur|barn|greenhouse|shed/.test(s)) return 6;
  if (/school|university|college|hospital|civic|government|public|religious|church|temple|cultural/.test(s)) return 4;
  if (/apartments|dormitory/.test(s) || ((fl >= 5 || hRaw >= 16) && aspect >= 1.8 && !/commercial|office|retail|hotel/.test(s))) return 1;
  if (/commercial|retail|office|hotel|supermarket|kiosk|service|train_station/.test(s)) return 3;
  if (/house|residential|detached|terrace|hut/.test(s)) return 2;
  if (hRaw >= 24) return aspect >= 2.0 ? 1 : 3;
  return area >= 200 ? 3 : 2;
}

function resolveHeight(kind, hRaw, fl, area, aspect, cx, cz) {
  const fh = kind === 1 ? 2.95 : kind === 2 ? 3.05 : kind === 6 ? 4.8 : 3.65;
  let h = 0;
  if (fl > 0 && hRaw >= fl * 2.1 && hRaw <= fl * 9 + 12) h = hRaw;
  else if (fl > 0 && fl <= 130) h = fl * fh;
  else if (hRaw >= 2.8 && hRaw <= 465) h = hRaw;
  else {
    const hs = rnd(Math.round(cx * 3), Math.round(cz * 3));
    if (kind === 1) h = area >= 320 && aspect >= 1.8 ? 35 + Math.floor(hs * 13) * 2.9 : 12.5 + Math.floor(hs * 3) * 3.0;
    else if (kind === 3) h = area >= 420 ? 15 + Math.floor(hs * 7) * 3.6 : 8.5 + Math.floor(hs * 4) * 3.5;
    else if (kind === 4) h = 13.5 + Math.floor(hs * 3) * 3.6;
    else if (kind === 6) h = 7.2 + hs * 4.5;
    else h = 4.6 + Math.floor(hs * 3) * 2.9;
  }
  return Math.max(3.5, Math.min(465, h));
}

const ROOF_LOW = [1, 2, 6, 8, 9, 15];
const ROOF_MID = [1, 3, 4, 5, 10, 14];
function pickRoofAndGlass(kind, h, cx, cz, inHanok) {
  const rs = rnd(Math.round(cz * 5), Math.round(cx * 2));
  const roofIdx = (inHanok && h < 10) ? 8
    : kind === 6 ? (rs < 0.6 ? 11 : 9)
    : (kind === 2 ? ROOF_LOW : ROOF_MID)[Math.floor(rs * 6) % 6];
  const glass = (kind === 3 && h >= 26 && rs < 0.55) ? 1 : 0;
  return { roofIdx, glass };
}

function encodeH8(h) {
  if (h <= 90) return Math.max(7, Math.min(180, Math.round(h * 2)));
  return Math.max(181, Math.min(255, 180 + Math.round((h - 90) / 5)));
}
function decodeH8(h8) {
  return h8 <= 180 ? Math.max(3.5, h8 * 0.5) : 90 + (h8 - 180) * 5;
}
function quantCoord(w, base) {
  return Math.max(0, Math.min(65535, Math.round((w - base + 250) * 64)));
}

// 상가 상호 정제 (가운뎃점 U+00B7, 줄표 U+2014, 반줄표 U+2013 배제, 2..11자)
function cleanShopName(nm, br) {
  let s = String(nm || '').replace(/\u00b7/g, ',').replace(/\s*[\u2013\u2014]\s*/g, ' ').replace(/_/g, ' ').split('(')[0].trim();
  if (!s) return '';
  if (br && !/본점$/.test(br) && s.length <= 5) {
    const b = String(br).replace(/\u00b7/g, ',').replace(/\s*[\u2013\u2014]\s*/g, ' ').split('(')[0].trim();
    if (b && b.length <= 4 && !s.includes(b)) s = `${s} ${b}`;
  }
  if (s.charCodeAt(0) > 127) s = s.replace(/\s+[^가-힣\d,&].*/, '');
  const sp = s.length > 11 ? s.lastIndexOf(' ', 11) : -1;
  s = (sp > 3 ? s.slice(0, sp) : s.slice(0, 11)).trim();
  if (s.length < 2 || /\d{3}[-\s]?\d{3,4}/.test(s)) return '';
  return s;
}

function shopCategory(lcls = '', mcls = '', scls = '') {
  const t = `${mcls} ${scls}`;
  if (lcls === 'Q1' || /약국|의원|병원|치과|한의원|동물병원/.test(t)) return 2;
  if (lcls === 'P1' || /학원|교습|서점|독서실|어린이집/.test(t)) return 3;
  if (lcls === 'I2') return 0;
  if (lcls === 'G2') return 1;
  if (lcls === 'S2' || lcls === 'L1' || lcls === 'M1' || lcls === 'N1') return 4;
  return 5;
}

// 임시 버킷 버퍼링 라이터 (파일 디스크립터 고갈 및 메모리 폭주 방지)
function createBucketWriter(dir, prefix) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const bufs = new Map();
  const keys = new Set();
  let bufferedBytes = 0;

  function flushAll() {
    for (const [k, chunks] of bufs) {
      if (!chunks.length) continue;
      fs.appendFileSync(path.join(dir, `${prefix}_${k}.bin`), Buffer.concat(chunks));
    }
    bufs.clear();
    bufferedBytes = 0;
  }

  return {
    keys,
    push(gx, gz, recBuf) {
      const k = `${gx}_${gz}`;
      keys.add(k);
      let arr = bufs.get(k);
      if (!arr) bufs.set(k, arr = []);
      arr.push(recBuf);
      bufferedBytes += recBuf.length;
      if (bufferedBytes >= 40 * 1024 * 1024) flushAll();
    },
    flushAll,
  };
}

// 중간 버킷 건물 레코드 패킹:
// [0:src(u8), 1..2:slot(u16), 3:hdrLo(u8), 4:hdrHi(u8), 5:h8(u8), 6:qYaw(u8), 7:nv(u8),
//  8..15:cx,cz(f32x2), 16..23:ow,od(f32x2), 24..27:area(f32), 28..: (nv===0 ? empty : nv * f32x2)]
function packTempBuilding(src, slot, kind, glass, roofIdx, h8, qYaw, cx, cz, ow, od, area, polyPts) {
  const nv = polyPts ? (polyPts.length >> 1) : 0;
  const hdr = (nv & 15) | ((kind & 7) << 4) | ((glass & 1) << 7) | ((roofIdx & 15) << 8);
  const b = Buffer.allocUnsafe(28 + (nv ? nv * 8 : 0));
  b[0] = src;
  b.writeUInt16LE(slot, 1);
  b.writeUInt16LE(hdr, 3);
  b[5] = h8;
  b[6] = qYaw;
  b[7] = nv;
  b.writeFloatLE(cx, 8);
  b.writeFloatLE(cz, 12);
  b.writeFloatLE(ow, 16);
  b.writeFloatLE(od, 20);
  b.writeFloatLE(area, 24);
  if (nv) {
    let o = 28;
    for (let i = 0; i < nv * 2; i++, o += 4) b.writeFloatLE(polyPts[i], o);
  }
  return b;
}

function unpackTempBuildings(buf) {
  const list = [];
  let o = 0;
  while (o + 28 <= buf.length) {
    const src = buf[o];
    const slot = buf.readUInt16LE(o + 1);
    const hdr = buf.readUInt16LE(o + 3);
    const h8 = buf[o + 5];
    const qYaw = buf[o + 6];
    const nv = buf[o + 7];
    const cx = buf.readFloatLE(o + 8);
    const cz = buf.readFloatLE(o + 12);
    const ow = buf.readFloatLE(o + 16);
    const od = buf.readFloatLE(o + 20);
    const area = buf.readFloatLE(o + 24);
    o += 28;
    let pts = null;
    if (nv > 0) {
      pts = new Float32Array(nv * 2);
      for (let i = 0; i < nv * 2; i++, o += 4) pts[i] = buf.readFloatLE(o);
    } else {
      const ang = qYaw * Math.PI / 256;
      const hw = Math.round((ow * 0.5) * 4) * 0.25;
      const hd = Math.round((od * 0.5) * 4) * 0.25;
      const ux = Math.cos(ang) * hw, uz = Math.sin(ang) * hw;
      const nx = -Math.sin(ang) * hd, nz = Math.cos(ang) * hd;
      pts = new Float32Array([
        cx - ux - nx, cz - uz - nz,
        cx + ux - nx, cz + uz - nz,
        cx + ux + nx, cz + uz + nz,
        cx - ux + nx, cz - uz + nz,
      ]);
    }
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = 0; i < pts.length; i += 2) {
      const px = pts[i], pz = pts[i + 1];
      if (px < x0) x0 = px; if (px > x1) x1 = px;
      if (pz < z0) z0 = pz; if (pz > z1) z1 = pz;
    }
    list.push({ src, slot, hdr, h8, h: decodeH8(h8), qYaw, nv, cx, cz, ow, od, area, pts, x0, z0, x1, z1 });
  }
  return list;
}

async function main() {
  const tStart = Date.now();
  const atlas = JSON.parse(fs.readFileSync(ATLAS_PATH, 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const hanokXZ = (atlas.cfg?.hanok || []).map(([la, lo, r]) => {
    const [x, z] = toXZ(la, lo);
    return [x, z, r * r];
  });
  const isHanokAt = (x, z) => hanokXZ.some(([hx, hz, r2]) => (x - hx) ** 2 + (z - hz) ** 2 <= r2);

  const bBucketsDir = path.join(WORK_DIR, 'b_buckets');
  const sBucketsDir = path.join(WORK_DIR, 's_buckets');
  const tmpUnzipDir = path.join(WORK_DIR, 'tmp_unzip');
  const bWriter = createBucketWriter(bBucketsDir, 'b');
  const sWriter = createBucketWriter(sBucketsDir, 's');

  function emitPolygon(src, rawPts, kindFn, hRaw, fl, minArea) {
    const nv0 = rawPts.length >> 1;
    if (nv0 < 3) return 0;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = 0; i < rawPts.length; i += 2) {
      const px = rawPts[i], pz = rawPts[i + 1];
      if (px < x0) x0 = px; if (px > x1) x1 = px;
      if (pz < z0) z0 = pz; if (pz > z1) z1 = pz;
    }
    if (x1 - x0 > 480 || z1 - z0 > 480 || x0 < -220000 || x1 > 440000 || z0 < -124000 || z1 > 504000) return 0;
    const area = Math.abs(signedArea2(rawPts)) * 0.5;
    if (area < minArea) return 0;

    const simp = fitPolygon(rawPts);
    const obb = computeOBB(simp);
    const minD = Math.min(obb.ow, obb.od), maxD = Math.max(obb.ow, obb.od);
    const aspect = maxD / minD;
    if (minD < 2.35 || aspect > 16) return 0;

    let cx = 0, cz = 0;
    const sn = simp.length >> 1;
    for (let i = 0; i < simp.length; i += 2) { cx += simp[i]; cz += simp[i + 1]; }
    cx /= sn; cz /= sn;

    const useOBB = (area / (obb.ow * obb.od) >= 0.80) && obb.ow <= 127.0 && obb.od <= 127.0;
    if (useOBB) { cx = obb.ocx; cz = obb.ocz; }

    const kind = kindFn(area, aspect);
    const h = resolveHeight(kind, hRaw, fl, area, aspect, cx, cz);
    if (!useOBB && sliverReason(simp, h)) return 0;

    const tx = Math.floor(cx / CHUNK_SIZE), tz = Math.floor(cz / CHUNK_SIZE);
    const gx = tx >> 5, gz = tz >> 5;
    const slot = ((tz & 31) << 5) | (tx & 31);
    const { roofIdx, glass } = pickRoofAndGlass(kind, h, cx, cz, isHanokAt(cx, cz));
    const h8 = encodeH8(h);
    const qYaw = Math.max(0, Math.min(255, Math.round((obb.yaw / Math.PI) * 256) & 255));

    bWriter.push(gx, gz, packTempBuilding(
      src, slot, kind, glass, roofIdx, h8, qYaw,
      cx, cz, obb.ow, obb.od, area, useOBB ? null : simp
    ));
    return 1;
  }

  // 1) 브이월드 전국 17개 시도 ZIP 스트리밍 파싱 (D164 집합건물 → D162 일반건물 순서)
  const zipFiles = fs.readdirSync(VWORLD_DIR)
    .filter(f => /^AL_D16[24]_\d+_\d{8}\.zip$/i.test(f))
    .sort((a, b) => {
      // D164(집합) 우선, 같은 코드면 최신 날짜만 선택
      const pa = a.match(/^AL_(D16[24])_(\d+)_(\d{8})\.zip$/i);
      const pb = b.match(/^AL_(D16[24])_(\d+)_(\d{8})\.zip$/i);
      if (pa[1] !== pb[1]) return pa[1] === 'D164' ? -1 : 1;
      if (pa[2] !== pb[2]) return Number(pa[2]) - Number(pb[2]);
      return Number(pb[3]) - Number(pa[3]);
    });

  // 중복 시도코드(예: 20260115 vs 20260715) 중 최신본만 선택, 단 29/46은 12(전남광주 통합)가 있으면 건너뜀
  const selectedZips = [];
  const seenTypeCode = new Set();
  const hasCode12 = zipFiles.some(f => /^AL_D162_12_/.test(f));
  for (const f of zipFiles) {
    const [, tp, code] = f.match(/^AL_(D16[24])_(\d+)_(\d{8})\.zip$/i);
    if (hasCode12 && (code === '29' || code === '46')) continue;
    const key = `${tp}_${code}`;
    if (seenTypeCode.has(key)) continue;
    seenTypeCode.add(key);
    selectedZips.push(f);
  }

  let vworldKept = 0, vworldTotalRecs = 0;
  for (const zf of selectedZips) {
    const src = zf.includes('D164') ? 0 : 1;
    fs.rmSync(tmpUnzipDir, { recursive: true, force: true });
    fs.mkdirSync(tmpUnzipDir, { recursive: true });
    execFileSync('unzip', ['-oq', path.join(VWORLD_DIR, zf), '-d', tmpUnzipDir]);
    const files = fs.readdirSync(tmpUnzipDir);
    const shpName = files.find(f => f.toLowerCase().endsWith('.shp'));
    const dbfName = files.find(f => f.toLowerCase().endsWith('.dbf'));
    const prjName = files.find(f => f.toLowerCase().endsWith('.prj'));
    if (!shpName || !dbfName) continue;

    let lon0 = 127.0, lat0 = 38.0, x0 = 200000.0, y0 = 600000.0;
    if (prjName) {
      const prj = fs.readFileSync(path.join(tmpUnzipDir, prjName), 'utf8');
      const mLon = prj.match(/central_meridian["']?\s*,\s*([\d.]+)/i);
      const mLat = prj.match(/latitude_of_origin["']?\s*,\s*([\d.]+)/i);
      const mX0 = prj.match(/false_easting["']?\s*,\s*([\d.]+)/i);
      const mY0 = prj.match(/false_northing["']?\s*,\s*([\d.]+)/i);
      if (mLon) lon0 = Number(mLon[1]);
      if (mLat) lat0 = Number(mLat[1]);
      if (mX0) x0 = Number(mX0[1]);
      if (mY0) y0 = Number(mY0[1]);
    }
    const tmToXZ = makeTmToXZ(lon0, lat0, x0, y0);

    // DBF 헤더 파싱 및 슬라이딩 청크 리더
    const dbfFd = fs.openSync(path.join(tmpUnzipDir, dbfName), 'r');
    const dbfHead = Buffer.alloc(4096);
    fs.readSync(dbfFd, dbfHead, 0, 4096, 0);
    const nRec = dbfHead.readUInt32LE(4);
    const hdrLen = dbfHead.readUInt16LE(8);
    const recLen = dbfHead.readUInt16LE(10);
    const fullHdr = hdrLen > 4096 ? Buffer.alloc(hdrLen) : dbfHead;
    if (hdrLen > 4096) fs.readSync(dbfFd, fullHdr, 0, hdrLen, 0);

    let fOff = 1, offA29 = -1, lenA29 = 5, offA31 = -1, lenA31 = 18, offA32 = -1, lenA32 = 9;
    for (let p = 32; p + 32 <= hdrLen && fullHdr[p] !== 0x0d; p += 32) {
      const nm = fullHdr.toString('ascii', p, p + 11).replace(/\0.*$/, '').trim();
      const ln = fullHdr[p + 16];
      if (nm === 'A29') { offA29 = fOff; lenA29 = ln; }
      else if (nm === 'A31') { offA31 = fOff; lenA31 = ln; }
      else if (nm === 'A32') { offA32 = fOff; lenA32 = ln; }
      fOff += ln;
    }

    const shpBuf = fs.readFileSync(path.join(tmpUnzipDir, shpName));
    const BATCH = 2048;
    const dbfBatch = Buffer.allocUnsafe(recLen * BATCH);
    let bStart = -1, bCount = 0;
    const getDbfAttrs = recIdx => {
      if (recIdx < bStart || recIdx >= bStart + bCount) {
        bStart = recIdx;
        bCount = Math.min(BATCH, nRec - bStart);
        if (bCount > 0) fs.readSync(dbfFd, dbfBatch, 0, bCount * recLen, hdrLen + bStart * recLen);
      }
      const base = (recIdx - bStart) * recLen;
      if (dbfBatch[base] === 0x2a) return null; // deleted
      const code2 = offA29 >= 0 ? dbfBatch.toString('ascii', base + offA29, base + offA29 + 2) : '';
      const hRaw = offA31 >= 0 ? (parseFloat(dbfBatch.toString('ascii', base + offA31, base + offA31 + lenA31)) || 0) : 0;
      const fl = offA32 >= 0 ? (parseInt(dbfBatch.toString('ascii', base + offA32, base + offA32 + lenA32), 10) || 0) : 0;
      return { code2, hRaw, fl };
    };

    let p = 100, recIdx = 0, zipKept = 0;
    while (p + 8 <= shpBuf.length && recIdx < nRec) {
      const contentWords = shpBuf.readInt32BE(p + 4);
      const rStart = p + 8;
      const rEnd = rStart + contentWords * 2;
      p = rEnd;
      const idx = recIdx++;
      vworldTotalRecs++;
      if (rStart + 4 > shpBuf.length) break;
      const st = shpBuf.readInt32LE(rStart);
      if (st !== 5 && st !== 15 && st !== 25) continue;
      const attrs = getDbfAttrs(idx);
      if (!attrs) continue;

      const numParts = shpBuf.readInt32LE(rStart + 36);
      const numPoints = shpBuf.readInt32LE(rStart + 40);
      if (numParts <= 0 || numPoints < 4) continue;
      const partsOff = rStart + 44;
      const ptsOff = partsOff + numParts * 4;
      if (ptsOff + numPoints * 16 > shpBuf.length) continue;

      let primarySign = 0;
      for (let pr = 0; pr < numParts; pr++) {
        const i0 = shpBuf.readInt32LE(partsOff + pr * 4);
        const i1 = pr + 1 < numParts ? shpBuf.readInt32LE(partsOff + (pr + 1) * 4) : numPoints;
        const cnt = i1 - i0;
        if (cnt < 4) continue;
        // 홀(내부 중정) 판별: 첫 외곽 링과 동일한 회전 방향(ESRI CW)만 외곽 건물로 채택
        let saEN = 0;
        for (let i = i0; i < i1 - 1; i++) {
          const xA = shpBuf.readDoubleLE(ptsOff + i * 16), yA = shpBuf.readDoubleLE(ptsOff + i * 16 + 8);
          const xB = shpBuf.readDoubleLE(ptsOff + (i + 1) * 16), yB = shpBuf.readDoubleLE(ptsOff + (i + 1) * 16 + 8);
          saEN += xA * yB - xB * yA;
        }
        if (Math.abs(saEN) < 28) continue; // < 14m^2 제외
        const sgn = saEN < 0 ? -1 : 1;
        if (pr === 0) primarySign = sgn;
        else if (sgn !== primarySign) continue;

        const nClean = cnt - 1; // 닫힌 마지막 중복 점 제외
        const pts = new Array(nClean * 2);
        for (let i = 0; i < nClean; i++) {
          const ex = shpBuf.readDoubleLE(ptsOff + (i0 + i) * 16);
          const ey = shpBuf.readDoubleLE(ptsOff + (i0 + i) * 16 + 8);
          const [wx, wz] = tmToXZ(ex, ey);
          pts[i * 2] = wx;
          pts[i * 2 + 1] = wz;
        }
        zipKept += emitPolygon(
          src, pts,
          area => mapVworldKind(attrs.code2, attrs.fl, attrs.hRaw, area),
          attrs.hRaw, attrs.fl, 14
        );
      }
    }
    fs.closeSync(dbfFd);
    vworldKept += zipKept;
    console.log(`[V-World] ${zf}: ${zipKept.toLocaleString()} polygons kept`);
  }
  fs.rmSync(tmpUnzipDir, { recursive: true, force: true });
  bWriter.flushAll();
  console.log(`[V-World Total] ${vworldKept.toLocaleString()} / ${vworldTotalRecs.toLocaleString()} buildings extracted`);

  // 2) Overture Maps(위성 AI + OSM) 전국 614만 동 스트리밍 추출 (src = 2)
  let overtureKept = 0;
  if (fs.existsSync(OVERTURE_PARQUET)) {
    const db = await DuckDBInstance.create(':memory:');
    const conn = await db.connect();
    const cntRes = await conn.runAndReadAll(`SELECT count(*) AS c FROM '${OVERTURE_PARQUET.replace(/'/g, "''")}'`);
    const totalOv = Number(cntRes.getRowObjectsJson()[0].c);
    const STEP = 350000;
    for (let off = 0; off < totalOv; off += STEP) {
      const res = await conn.runAndReadAll(
        `SELECT height, num_floors, class, subtype, wkb FROM '${OVERTURE_PARQUET.replace(/'/g, "''")}' LIMIT ${STEP} OFFSET ${off}`
      );
      const rows = res.getRowObjects();
      for (const row of rows) {
        const wkb = row.wkb?.bytes;
        if (!wkb || wkb.length < 21) continue;
        const hRaw = Number(row.height) || 0;
        const fl = Number(row.num_floors) || 0;
        const cls = row.class, sub = row.subtype;

        const parsePolyAt = pos => {
          if (pos + 9 > wkb.length) return { next: wkb.length };
          const le = wkb[pos] === 1;
          const tp = le ? wkb.readUInt32LE(pos + 1) : wkb.readUInt32BE(pos + 1);
          let cur = pos + 5;
          if ((tp & 0xff) === 3) {
            const nRings = le ? wkb.readUInt32LE(cur) : wkb.readUInt32BE(cur);
            cur += 4;
            for (let r = 0; r < nRings; r++) {
              if (cur + 4 > wkb.length) break;
              const nPts = le ? wkb.readUInt32LE(cur) : wkb.readUInt32BE(cur);
              cur += 4;
              if (cur + nPts * 16 > wkb.length) { cur = wkb.length; break; }
              if (r === 0 && nPts >= 4) {
                const nClean = nPts - 1;
                const pts = new Array(nClean * 2);
                for (let i = 0; i < nClean; i++) {
                  const lo = le ? wkb.readDoubleLE(cur + i * 16) : wkb.readDoubleBE(cur + i * 16);
                  const la = le ? wkb.readDoubleLE(cur + i * 16 + 8) : wkb.readDoubleBE(cur + i * 16 + 8);
                  pts[i * 2] = (lo - LON0) * KX;
                  pts[i * 2 + 1] = -(la - LAT0) * KZ;
                }
                overtureKept += emitPolygon(
                  2, pts,
                  (area, aspect) => mapOvertureKind(cls, sub, hRaw, fl, area, aspect),
                  hRaw, fl, 18
                );
              }
              cur += nPts * 16;
            }
          } else if ((tp & 0xff) === 6) {
            const nPolys = le ? wkb.readUInt32LE(cur) : wkb.readUInt32BE(cur);
            cur += 4;
            for (let k = 0; k < nPolys && cur < wkb.length; k++) {
              cur = parsePolyAt(cur).next;
            }
          }
          return { next: cur };
        };
        parsePolyAt(0);
      }
      bWriter.flushAll();
      console.log(`[Overture] Processed ${Math.min(totalOv, off + STEP).toLocaleString()} / ${totalOv.toLocaleString()} (kept ${overtureKept.toLocaleString()})`);
    }
  }
  bWriter.flushAll();

  // 3) 소상공인시장진흥공단 전국 상가정보(20260930) 스트리밍 추출 (서울 제외 전 시도)
  let shopsKept = 0;
  if (fs.existsSync(SHOPS_ZIP)) {
    const listOut = execFileSync('unzip', ['-Z1', SHOPS_ZIP], { encoding: 'utf8' });
    const csvNames = listOut.split(/\r?\n/).filter(n => n.endsWith('.csv') && !n.includes('_서울_'));
    for (const csvName of csvNames) {
      let csvKept = 0;
      await new Promise((resolve, reject) => {
        const proc = spawn('unzip', ['-p', SHOPS_ZIP, csvName], { stdio: ['ignore', 'pipe', 'ignore'] });
        const rl = readline.createInterface({ input: proc.stdout, crlfDelay: Infinity });
        let first = true;
        rl.on('line', line => {
          if (first) { first = false; return; }
          if (!line) return;
          // RFC-4180 간이 CSV 파서 (쌍따옴표 지원)
          const cols = [];
          let cur = '', inQ = false;
          for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
              if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
              else inQ = !inQ;
            } else if (ch === ',' && !inQ) {
              cols.push(cur); cur = '';
            } else cur += ch;
          }
          cols.push(cur);
          if (cols.length < 39) return;

          const flStr = (cols[35] || '').trim();
          // 지하 제외, 1~2층 또는 층 미기재(노변 단독상가) 우선 표시
          if (/^(B|-|지하)/i.test(flStr)) return;
          const flNum = parseInt(flStr, 10);
          const pri = (!flStr || flNum === 1) ? 0 : (flNum === 2 ? 1 : 2);
          if (pri === 2 && flNum > 3) return;

          const lon = parseFloat(cols[37]), lat = parseFloat(cols[38]);
          if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < 33.0 || lat > 38.7 || lon < 124.4 || lon > 132.0) return;
          const nm = cleanShopName(cols[1], cols[2]);
          if (!nm) return;
          const cat = shopCategory(cols[3], cols[6], cols[8]);
          const [wx, wz] = toXZ(lat, lon);
          const tx = Math.floor(wx / CHUNK_SIZE), tz = Math.floor(wz / CHUNK_SIZE);
          if (manifest.chunks?.[`${tx},${tz}`]) return; // 서울 청크는 기존 s_*.json 사용
          const gx = tx >> 5, gz = tz >> 5;
          const slot = ((tz & 31) << 5) | (tx & 31);
          const nb = Buffer.from(nm, 'utf8');
          if (nb.length > 36) return;
          const rec = Buffer.allocUnsafe(12 + nb.length);
          rec.writeUInt16LE(slot, 0);
          rec[2] = cat;
          rec[3] = pri;
          rec.writeFloatLE(wx, 4);
          rec.writeFloatLE(wz, 8);
          nb.copy(rec, 12);
          rec[3] = (pri << 6) | nb.length;
          sWriter.push(gx, gz, rec);
          csvKept++;
        });
        rl.on('close', resolve);
        proc.on('error', reject);
      });
      sWriter.flushAll();
      shopsKept += csvKept;
      console.log(`[Shops] ${csvName}: ${csvKept.toLocaleString()} signs buffered`);
    }
  }
  sWriter.flushAll();
  console.log(`[Shops Total] ${shopsKept.toLocaleString()} street signs extracted`);

  // 4) 서울 캠퍼스 및 히어로 랜드마크 배제 영역 로드 (서울 25구 Gap-Fill 무충돌 보장)
  const campusZones = [];
  for (const z of manifest.zones || []) {
    let poly = z.poly;
    const zPath = path.resolve('public/zones', `${z.id}.json`);
    if ((!poly || poly.length < 6) && fs.existsSync(zPath)) {
      const doc = JSON.parse(fs.readFileSync(zPath, 'utf8'));
      if (doc.origin && doc.poly?.length >= 6) {
        const [lon0, lat0] = doc.origin;
        const lkx = 111320 * Math.cos((lat0 * Math.PI) / 180), lkz = 111327.28;
        const ox = (lon0 - LON0) * KX, oz = -(lat0 - LAT0) * KZ;
        const sx = lkx / KX, sz = lkz / KZ;
        poly = [];
        for (let i = 0; i < doc.poly.length; i += 2) poly.push(ox + doc.poly[i] * sx, oz + doc.poly[i + 1] * sz);
      }
    }
    if (!poly || poly.length < 6) continue;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = 0; i < poly.length; i += 2) {
      if (poly[i] < x0) x0 = poly[i]; if (poly[i] > x1) x1 = poly[i];
      if (poly[i + 1] < z0) z0 = poly[i + 1]; if (poly[i + 1] > z1) z1 = poly[i + 1];
    }
    campusZones.push({ poly, x0, z0, x1, z1 });
  }
  const lmExclusions = heroConflictExclusions(SEOUL_ORIGIN, SEOUL_HERO_LANDMARKS);
  const hitsSeoulExclusion = b => {
    for (const cz of campusZones) {
      if (b.cx >= cz.x0 && b.cx <= cz.x1 && b.cz >= cz.z0 && b.cz <= cz.z1 && pip(b.cx, b.cz, cz.poly)) return true;
    }
    for (const lm of lmExclusions) {
      if (overlapsHeroLandmark(lm, b.pts, b.cx, b.cz)) return true;
    }
    return false;
  };

  // 5) Pass 2: 매크로타일(16km x 16km)별 중복 제거, Gap-Fill 판별 및 SKRB deflate-raw 생성
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const allTileKeys = new Set([...bWriter.keys, ...sWriter.keys]);
  const sortedTileKeys = [...allTileKeys].sort((a, b) => {
    const [ax, az] = a.split('_').map(Number), [bx, bz] = b.split('_').map(Number);
    return az - bz || ax - bx;
  });

  let finalRegionalBlds = 0, finalOvertureGapBlds = 0, finalSeoulGapBlds = 0, finalSigns = 0;
  let totalCompressedBytes = 0, writtenTiles = 0;
  const mTilesFlat = [];

  for (const tk of sortedTileKeys) {
    const [gx, gz] = tk.split('_').map(Number);
    const bPath = path.join(bBucketsDir, `b_${tk}.bin`);
    const sPath = path.join(sBucketsDir, `s_${tk}.bin`);

    const bySlotB = Array.from({ length: 1024 }, () => []);
    const bySlotS = Array.from({ length: 1024 }, () => []);

    if (fs.existsSync(bPath)) {
      for (const b of unpackTempBuildings(fs.readFileSync(bPath))) {
        bySlotB[b.slot].push(b);
      }
    }
    if (fs.existsSync(sPath)) {
      const sb = fs.readFileSync(sPath);
      let o = 0;
      while (o + 12 <= sb.length) {
        const slot = sb.readUInt16LE(o);
        const cat = sb[o + 2];
        const pri = sb[o + 3] >>> 6;
        const len = sb[o + 3] & 63;
        const wx = sb.readFloatLE(o + 4);
        const wz = sb.readFloatLE(o + 8);
        o += 12;
        if (o + len > sb.length) break;
        const nmBytes = sb.subarray(o, o + len);
        o += len;
        bySlotS[slot].push({ wx, wz, cat, pri, nmBytes });
      }
    }

    const slotBuffers = new Array(1024);
    let hasAnyInTile = false;

    for (let slot = 0; slot < 1024; slot++) {
      const cands = bySlotB[slot];
      const sCands = bySlotS[slot];
      if (!cands.length && !sCands.length) {
        slotBuffers[slot] = null;
        continue;
      }
      const tx = (gx << 5) | (slot & 31);
      const tz = (gz << 5) | (slot >>> 5);
      const cx0 = tx * CHUNK_SIZE, cz0 = tz * CHUNK_SIZE;
      const seoulMeta = manifest.chunks?.[`${tx},${tz}`];

      // 우선순위 정렬: D164(0) → D162(1) → Overture(2), 동일 소스면 체적/면적 순
      cands.sort((a, b) => (a.src - b.src) || (b.h * 3 + Math.min(800, b.area)) - (a.h * 3 + Math.min(800, a.area)));

      const kept = [];
      const CELL = 12;
      const gMap = new Map();
      const gKey = (ix, iz) => ix * 100003 + iz;
      const addGrid = rec => {
        for (let ix = Math.floor(rec.x0 / CELL), ix1 = Math.floor(rec.x1 / CELL); ix <= ix1; ix++) {
          for (let iz = Math.floor(rec.z0 / CELL), iz1 = Math.floor(rec.z1 / CELL); iz <= iz1; iz++) {
            const k = gKey(ix, iz);
            let arr = gMap.get(k);
            if (!arr) gMap.set(k, arr = []);
            arr.push(rec);
          }
        }
      };

      if (seoulMeta) {
        // 서울 25구 청크: 기존 c_*.bin 건물 및 차도와 100% 무충돌인 누락/경계외곽 건물만 추출
        const rawBuf = fs.readFileSync(path.resolve('public/chunks', seoulMeta.file));
        const dec = decodeChunk(rawBuf.buffer.slice(rawBuf.byteOffset, rawBuf.byteOffset + rawBuf.byteLength));
        if (dec.buildings.length >= 610) { slotBuffers[slot] = null; continue; }

        for (const eb of dec.buildings) {
          const P = eb.pts;
          let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, ecx = 0, ecz = 0;
          for (let i = 0; i < P.length; i += 2) {
            const px = P[i], pz = P[i + 1];
            if (px < x0) x0 = px; if (px > x1) x1 = px;
            if (pz < z0) z0 = pz; if (pz > z1) z1 = pz;
            ecx += px; ecz += pz;
          }
          const n = P.length >> 1;
          addGrid({ cx: ecx / n, cz: ecz / n, ow: x1 - x0, od: z1 - z0, area: (x1 - x0) * (z1 - z0), h: eb.h, src: -1, pts: P, x0, z0, x1, z1 });
        }

        const rGrid = new Map();
        for (const r of dec.roads) {
          if (r.c > 4 || (r.flags & RFLAG_BRIDGE)) continue;
          const P = r.pts;
          for (let i = 0; i + 3 < P.length; i += 2) {
            const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3];
            for (let ix = Math.floor(Math.min(ax, bx) / CELL), ix1 = Math.floor(Math.max(ax, bx) / CELL); ix <= ix1; ix++) {
              for (let iz = Math.floor(Math.min(az, bz) / CELL), iz1 = Math.floor(Math.max(az, bz) / CELL); iz <= iz1; iz++) {
                const k = gKey(ix, iz);
                let arr = rGrid.get(k);
                if (!arr) rGrid.set(k, arr = []);
                arr.push([ax, az, bx, bz]);
              }
            }
          }
        }

        const maxGap = Math.min(260, 620 - dec.buildings.length);
        for (const b of cands) {
          if (kept.length >= maxGap) break;
          if (hitsSeoulExclusion(b)) continue;

          // 차도 충돌 검사
          let hitsR = false;
          for (let ix = Math.floor(b.x0 / CELL), ix1 = Math.floor(b.x1 / CELL); ix <= ix1 && !hitsR; ix++) {
            for (let iz = Math.floor(b.z0 / CELL), iz1 = Math.floor(b.z1 / CELL); iz <= iz1 && !hitsR; iz++) {
              for (const [ax, az, bx, bz] of rGrid.get(gKey(ix, iz)) || []) {
                if (Math.max(ax, bx) < b.x0 || Math.min(ax, bx) > b.x1 || Math.max(az, bz) < b.z0 || Math.min(az, bz) > b.z1) continue;
                const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5));
                for (let s = 0; s <= steps; s++) {
                  const qx = ax + (bx - ax) * (s / steps), qz = az + (bz - az) * (s / steps);
                  if (qx >= b.x0 && qx <= b.x1 && qz >= b.z0 && qz <= b.z1 && pip(qx, qz, b.pts)) { hitsR = true; break; }
                }
                if (hitsR) break;
              }
            }
          }
          if (hitsR) continue;

          // 기존 서울 건물 및 이미 추가된 건물과 중복/겹침 검사
          let dup = false;
          for (let ix = Math.floor((b.x0 - 3) / CELL), ix1 = Math.floor((b.x1 + 3) / CELL); ix <= ix1 && !dup; ix++) {
            for (let iz = Math.floor((b.z0 - 3) / CELL), iz1 = Math.floor((b.z1 + 3) / CELL); iz <= iz1 && !dup; iz++) {
              for (const o of gMap.get(gKey(ix, iz)) || []) {
                if (o.x1 < b.x0 - 2 || o.x0 > b.x1 + 2 || o.z1 < b.z0 - 2 || o.z0 > b.z1 + 2) continue;
                const dist = Math.hypot(b.cx - o.cx, b.cz - o.cz);
                const minSep = b.src === 2 ? 4.8 : 2.8;
                if (dist < minSep || pip(b.cx, b.cz, o.pts) || pip(o.cx, o.cz, b.pts)) { dup = true; break; }
                if (b.src === 2) {
                  for (let vi = 0; vi < b.pts.length; vi += 2) {
                    if (pip(b.pts[vi], b.pts[vi + 1], o.pts)) { dup = true; break; }
                  }
                }
              }
            }
          }
          if (dup) continue;
          kept.push(b);
          addGrid(b);
          finalSeoulGapBlds++;
        }
      } else {
        // 전국 16개 시도 청크: V-World(D164+D162) 주력 + Overture 위성 ML 빈틈 보강
        for (const b of cands) {
          let dup = false;
          const pad = b.src === 2 ? 4.0 : 1.0;
          for (let ix = Math.floor((b.x0 - pad) / CELL), ix1 = Math.floor((b.x1 + pad) / CELL); ix <= ix1 && !dup; ix++) {
            for (let iz = Math.floor((b.z0 - pad) / CELL), iz1 = Math.floor((b.z1 + pad) / CELL); iz <= iz1 && !dup; iz++) {
              for (const o of gMap.get(gKey(ix, iz)) || []) {
                if (o.x1 < b.x0 - pad || o.x0 > b.x1 + pad || o.z1 < b.z0 - pad || o.z0 > b.z1 + pad) continue;
                // 브이월드 내 포디움(저층 상가) + 고층 타워 복합건물은 둘 다 보존
                if (b.src <= 1 && o.src <= 1) {
                  const bigA = Math.max(b.area, o.area), smA = Math.min(b.area, o.area);
                  if (bigA > smA * 2.3 && Math.abs(b.h - o.h) >= 9.5) continue;
                }
                const minR = (Math.min(b.ow, b.od) + Math.min(o.ow, o.od)) * (b.src === 2 ? 0.44 : 0.30);
                const dist = Math.hypot(b.cx - o.cx, b.cz - o.cz);
                if (dist < Math.max(b.src === 2 ? 4.2 : 2.2, minR) || pip(b.cx, b.cz, o.pts) || pip(o.cx, o.cz, b.pts)) {
                  dup = true; break;
                }
                if (b.src === 2) {
                  for (let vi = 0; vi < b.pts.length; vi += 2) {
                    if (pip(b.pts[vi], b.pts[vi + 1], o.pts)) { dup = true; break; }
                  }
                }
              }
            }
          }
          if (dup) continue;
          kept.push(b);
          addGrid(b);
        }
        if (kept.length > 440) {
          kept.sort((a, b) => (b.h * 3.5 + Math.min(700, b.area) - a.src * 18) - (a.h * 3.5 + Math.min(700, a.area) - b.src * 18));
          kept.length = 440;
        }
        for (const b of kept) {
          finalRegionalBlds++;
          if (b.src === 2) finalOvertureGapBlds++;
        }
      }

      // 1층 실상호 간판 선별 (서울 외 청크, 5m 격자 중복 제거, 최대 30개/청크)
      const keptSigns = [];
      if (!seoulMeta && sCands.length) {
        sCands.sort((a, b) => a.pri - b.pri);
        const seenCell = new Set();
        for (const s of sCands) {
          if (keptSigns.length >= 30) break;
          const ck = `${Math.round(s.wx / 5.5)},${Math.round(s.wz / 5.5)}`;
          if (seenCell.has(ck)) continue;
          seenCell.add(ck);
          keptSigns.push(s);
          finalSigns++;
        }
      }

      if (!kept.length && !keptSigns.length) {
        slotBuffers[slot] = null;
        continue;
      }
      hasAnyInTile = true;

      // 공간 압축률 극대화를 위해 청크 내 (cx, cz) 모턴/행순 정렬
      kept.sort((a, b) => (Math.round(a.cz / 25) - Math.round(b.cz / 25)) || (a.cx - b.cx));

      let byteLen = 2 + 1; // nBld(u16) + nSigns(u8)
      for (const b of kept) byteLen += b.nv === 0 ? 10 : (4 + b.nv * 4);
      for (const s of keptSigns) byteLen += 6 + s.nmBytes.length;
      if (byteLen & 1) byteLen++; // 2-byte 정렬 패딩

      const cb = Buffer.alloc(byteLen);
      let o = 0;
      cb.writeUInt16LE(kept.length, o); o += 2;
      for (const b of kept) {
        cb.writeUInt16LE(b.hdr, o); o += 2;
        cb[o++] = b.h8;
        cb[o++] = b.nv === 0 ? b.qYaw : 0;
        if (b.nv === 0) {
          cb.writeUInt16LE(quantCoord(b.cx, cx0), o);
          cb.writeUInt16LE(quantCoord(b.cz, cz0), o + 2);
          o += 4;
          cb[o++] = Math.max(1, Math.min(255, Math.round(b.ow * 0.5 * 4)));
          cb[o++] = Math.max(1, Math.min(255, Math.round(b.od * 0.5 * 4)));
        } else {
          for (let i = 0; i < b.nv * 2; i += 2, o += 4) {
            cb.writeUInt16LE(quantCoord(b.pts[i], cx0), o);
            cb.writeUInt16LE(quantCoord(b.pts[i + 1], cx0 === cx0 ? cz0 : 0), o + 2);
          }
        }
      }
      cb[o++] = keptSigns.length;
      for (const s of keptSigns) {
        cb.writeUInt16LE(quantCoord(s.wx, cx0), o);
        cb.writeUInt16LE(quantCoord(s.wz, cz0), o + 2);
        o += 4;
        cb[o++] = s.cat;
        cb[o++] = s.nmBytes.length;
        s.nmBytes.copy(cb, o);
        o += s.nmBytes.length;
      }
      slotBuffers[slot] = cb;
    }

    if (!hasAnyInTile) continue;

    // SKRB 헤더(4 + 1025*4 = 4104B) + 슬롯 페이로드 조립 후 deflate-raw 압축
    let payloadBytes = 0;
    for (let i = 0; i < 1024; i++) if (slotBuffers[i]) payloadBytes += slotBuffers[i].length;
    const rawTile = Buffer.allocUnsafe(4104 + payloadBytes);
    rawTile.writeUInt32LE(SKRB_MAGIC, 0);
    let curOff = 4104;
    for (let i = 0; i < 1024; i++) {
      rawTile.writeUInt32LE(curOff, 4 + i * 4);
      const sb = slotBuffers[i];
      if (sb) {
        sb.copy(rawTile, curOff);
        curOff += sb.length;
      }
    }
    rawTile.writeUInt32LE(curOff, 4 + 1024 * 4);

    const compressed = zlib.deflateRawSync(rawTile, { level: 9 });
    fs.writeFileSync(path.join(OUT_DIR, `m_${gx}_${gz}.bin`), compressed);
    totalCompressedBytes += compressed.length;
    writtenTiles++;
    mTilesFlat.push(gx, gz);
  }

  // 임시 버킷 정리
  fs.rmSync(bBucketsDir, { recursive: true, force: true });
  fs.rmSync(sBucketsDir, { recursive: true, force: true });

  // korea-atlas.json에 mTiles(16km 매크로타일 존재 목록) 저장
  atlas.mTiles = mTilesFlat;
  fs.writeFileSync(ATLAS_PATH, JSON.stringify(atlas));

  const elapsed = ((Date.now() - tStart) / 1000).toFixed(1);
  console.log('=== NATIONWIDE KOREA BUILDING & SHOP BUILD COMPLETE ===');
  console.log(`Macro-tiles written (16x16 km): ${writtenTiles}`);
  console.log(`Regional buildings (16 provinces): ${finalRegionalBlds.toLocaleString()} (incl. ${finalOvertureGapBlds.toLocaleString()} Overture satellite gap-fill)`);
  console.log(`Seoul 25-gu + border gap-fill buildings: ${finalSeoulGapBlds.toLocaleString()}`);
  console.log(`Nationwide 1F real Korean shop signs: ${finalSigns.toLocaleString()}`);
  console.log(`Total public/korea/ disk size: ${(totalCompressedBytes / (1024 * 1024)).toFixed(2)} MB (${elapsed}s)`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
