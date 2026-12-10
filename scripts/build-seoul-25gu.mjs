#!/usr/bin/env node
// 서울 25개 자치구 전역(605.23㎢) 스트리밍 바이너리 청크, 2-Tier DEM, HLOD, 한글 간판 통합 컴파일러 (T15)
// 입력 캐시: /home/antigravity/seoul-data-cache (AWS Terrarium z14 + Overture 2026-11-18.0 + 소상공인 상가 25구)
// 호환 계약: src/chunk-format.js (CHKS / HLOD / HDEM / HDEO) + public/zones/*.json 4대 캠퍼스 무충돌 제외 + 15대 랜드마크 제외

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { PNG } from 'pngjs';
import * as chunkFmt from '../src/chunk-format.js';
import { SEOUL_ORIGIN, SEOUL_DISTRICTS, SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion, overlapsHeroLandmark } from '../src/districts.js';
import './lib/world-static.mjs'; // [JS-DIET] SEOUL_HERO_LANDMARKS ← public/data/world-static.json
import { HAN_RIVER_SPINE } from '../src/han-bridges-src.js';
import { sliverReason, minAreaRect } from '../src/footprint-metrics.js';

const CACHE_DIR = process.env.SEOUL_CACHE_DIR || '/home/antigravity/seoul-data-cache';
const OUT_DIR = path.resolve(process.env.SEOUL_CHUNKS_OUT || 'public/chunks');
const INCLUDE_BUFFER = process.env.INCLUDE_BUFFER === '1';
const CHUNK_SIZE = chunkFmt.CHUNK_SIZE || 500;
const TERRAIN_TILE_SIZE = chunkFmt.TERRAIN_TILE_SIZE || 1000;

const clampI16 = v => Math.max(-32767, Math.min(32767, Math.round(v)));
const encodeTerrainTileFn = chunkFmt.encodeTerrainTile || (({ tx, tz, cell = 10, n = 105, halo = 2, heights, cover }) => {
  const len = n * n;
  const buf = new ArrayBuffer(16 + len * 3);
  const dv = new DataView(buf);
  dv.setUint32(0, 0x4d454448, true);
  dv.setUint16(4, 1, true);
  dv.setInt16(6, tx, true);
  dv.setInt16(8, tz, true);
  dv.setUint16(10, cell, true);
  dv.setUint16(12, n, true);
  dv.setUint16(14, halo, true);
  let o = 16;
  for (let i = 0; i < len; i++, o += 2) dv.setInt16(o, clampI16(heights[i] * 10), true);
  new Uint8Array(buf, 16 + len * 2, len).set(cover.subarray(0, len));
  return buf;
});

const encodeTerrainOverviewFn = chunkFmt.encodeTerrainOverview || (({ cell, x0, z0, nx, nz, heights, cover }) => {
  const len = nx * nz;
  const buf = new ArrayBuffer(20 + len * 3);
  const dv = new DataView(buf);
  dv.setUint32(0, 0x4f454448, true);
  dv.setUint16(4, 1, true);
  dv.setUint16(6, cell, true);
  dv.setFloat32(8, x0, true);
  dv.setFloat32(12, z0, true);
  dv.setUint16(16, nx, true);
  dv.setUint16(18, nz, true);
  let o = 20;
  for (let i = 0; i < len; i++, o += 2) dv.setInt16(o, clampI16(heights[i] * 10), true);
  new Uint8Array(buf, 20 + len * 2, len).set(cover.subarray(0, len));
  return buf;
});

const { lat: LAT0, lon: LON0, kx: KX, kz: KZ } = SEOUL_ORIGIN;
const toXZ = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];

// 서울 전역 바운딩 박스 (25개 자치구 전체 + 한강,북한산,관악산 외곽 여유)
const BBOX = { minLat: 37.420, maxLat: 37.702, minLon: 126.760, maxLon: 127.186 };

const lon2tileF = (lon, z) => ((lon + 180) / 360) * (1 << z);
const lat2tileF = (lat, z) => {
  const rad = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * (1 << z);
};

function pipFlat(x, z, P) {
  let inside = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-9) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function polyAreaFlat(P) {
  let s = 0;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    s += P[j] * P[i + 1] - P[i] * P[j + 1];
  }
  return Math.abs(s * 0.5);
}

// 1) 4대 대학 캠퍼스 폴리곤 로드 (내부 일반 건물/도로 무충돌 제외용)
function loadCampusPolys() {
  const polys = [];
  const zonesDir = path.resolve('public/zones');
  if (!fs.existsSync(zonesDir)) return polys;
  for (const f of fs.readdirSync(zonesDir)) {
    if (!f.endsWith('.json') || f === 'index.json') continue;
    const doc = JSON.parse(fs.readFileSync(path.join(zonesDir, f), 'utf8'));
    if (!doc.origin || !doc.poly?.length) continue;
    const [lon0, lat0] = doc.origin;
    const lkx = 111320 * Math.cos((lat0 * Math.PI) / 180);
    const lkz = 111327.28;
    const ox = (lon0 - LON0) * KX, oz = -(lat0 - LAT0) * KZ;
    const sx = lkx / KX, sz = lkz / KZ;
    const wPoly = new Float32Array(doc.poly.length);
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < doc.poly.length; i += 2) {
      const wx = ox + doc.poly[i] * sx;
      const wz = oz + doc.poly[i + 1] * sz;
      wPoly[i] = wx; wPoly[i + 1] = wz;
      if (wx < x0) x0 = wx; if (wx > x1) x1 = wx;
      if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
    }
    polys.push({ id: doc.id, name: doc.name, poly: wPoly, x0, z0, x1, z1, doc });
  }
  return polys;
}

// 2) 히어로 랜드마크 배제 반경 로드
function loadLandmarkExclusions() {
  return (SEOUL_HERO_LANDMARKS || [])
    .filter(l => !l.zone)
    // 외곽 다각형 꼭짓점마다 실제 좌표로 투영해야 함 (상수 콜백은 다각형을 중심 한 점으로 붕괴시킴)
    .map(l => heroLandmarkExclusion(l, lon => (lon - LON0) * KX, lat => -(lat - LAT0) * KZ));
}

// 3) AWS Terrarium z14 타일 디코더 & 10m 전역 DEM 래스터라이저
function buildGlobalDem(waterPolys) {
  const z = 14;
  const z14Dir = path.join(CACHE_DIR, 'terrain/z14');
  const tileMap = new Map();
  if (fs.existsSync(z14Dir)) {
    for (const f of fs.readdirSync(z14Dir)) {
      if (!f.endsWith('.png')) continue;
      const m = f.match(/^(\d+)_(\d+)\.png$/);
      if (!m) continue;
      try {
        const png = PNG.sync.read(fs.readFileSync(path.join(z14Dir, f)));
        tileMap.set(`${m[1]}_${m[2]}`, png.data);
      } catch { /* skip corrupt */ }
    }
  }
  console.log(`[25gu-DEM] Loaded ${tileMap.size} Terrarium z14 PNG tiles`);

  const [xMinRaw, zMaxRaw] = toXZ(BBOX.minLat, BBOX.minLon);
  const [xMaxRaw, zMinRaw] = toXZ(BBOX.maxLat, BBOX.maxLon);
  const cell = 10;
  const x0 = Math.floor(xMinRaw / TERRAIN_TILE_SIZE) * TERRAIN_TILE_SIZE;
  const z0 = Math.floor(zMinRaw / TERRAIN_TILE_SIZE) * TERRAIN_TILE_SIZE;
  const x1 = Math.ceil(xMaxRaw / TERRAIN_TILE_SIZE) * TERRAIN_TILE_SIZE;
  const z1 = Math.ceil(zMaxRaw / TERRAIN_TILE_SIZE) * TERRAIN_TILE_SIZE;
  const nx = Math.round((x1 - x0) / cell) + 1;
  const nz = Math.round((z1 - z0) / cell) + 1;

  const H16 = new Int16Array(nx * nz);
  const C8 = new Uint8Array(nx * nz);

  for (let j = 0; j < nz; j++) {
    const wz = z0 + j * cell;
    const lat = LAT0 - wz / KZ;
    const tyF = lat2tileF(lat, z);
    const ty = Math.floor(tyF);
    const py = Math.min(255, Math.max(0, Math.floor((tyF - ty) * 256)));
    for (let i = 0; i < nx; i++) {
      const wx = x0 + i * cell;
      const lon = LON0 + wx / KX;
      const txF = lon2tileF(lon, z);
      const tx = Math.floor(txF);
      const px = Math.min(255, Math.max(0, Math.floor((txF - tx) * 256)));
      const data = tileMap.get(`${tx}_${ty}`);
      let h = 18.0;
      if (data) {
        const off = (py * 256 + px) * 4;
        h = (data[off] * 256 + data[off + 1] + data[off + 2] / 256) - 32768;
        if (!Number.isFinite(h) || h < -15) h = 8.0; // SRTM void pixel clamp
      }
      H16[j * nx + i] = Math.round(h * 10);
      C8[j * nx + i] = h > 65 ? 1 : 2; // 1=산림(고지), 2=저지대 초지(이후 도로,건물 마스킹으로 시가 0 분류)
    }
  }

  // 한강 및 주요 하천(지반 <= 14m) 수면 아래만 지형 굴착 (고지대 연못,분수는 싱크홀 방지를 위해 원지반 유지)
  for (const wp of waterPolys) {
    const i0 = Math.max(0, Math.floor((wp.x0 - x0) / cell));
    const i1 = Math.min(nx - 1, Math.ceil((wp.x1 - x0) / cell));
    const j0 = Math.max(0, Math.floor((wp.z0 - z0) / cell));
    const j1 = Math.min(nz - 1, Math.ceil((wp.z1 - z0) / cell));
    let minSample = Infinity;
    const cells = [];
    for (let j = j0; j <= j1; j++) {
      const wz = z0 + j * cell;
      for (let i = i0; i <= i1; i++) {
        const wx = x0 + i * cell;
        if (pipFlat(wx, wz, wp.poly)) {
          const idx = j * nx + i;
          cells.push(idx);
          if (H16[idx] < minSample) minSample = H16[idx];
        }
      }
    }
    const isLowRiver = minSample <= 140; // 14.0m
    for (const idx of cells) {
      C8[idx] = 3;
      if (isLowRiver && H16[idx] > 32) H16[idx] = 32; // 3.2m
    }
  }

  return { grid: { x0, z0, nx, nz, cell }, H16, C8 };
}

function readJsonShards(dirPath) {
  const out = [];
  if (!fs.existsSync(dirPath)) return out;
  const stat = fs.statSync(dirPath);
  if (stat.isFile()) {
    const raw = fs.readFileSync(dirPath, 'utf8').trim();
    if (!raw) return out;
    if (dirPath.endsWith('.jsonl')) {
      for (const line of raw.split('\n')) if (line.trim()) out.push(JSON.parse(line));
    } else {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
      if (Array.isArray(parsed.rows)) return parsed.rows;
      if (Array.isArray(parsed.features)) return parsed.features;
    }
    return out;
  }
  for (const f of fs.readdirSync(dirPath).sort()) {
    if (f === 'index.json' || f === 'seoul_boundaries.json') continue;
    if (!INCLUDE_BUFFER && f.startsWith('buffer')) continue;
    const fp = path.join(dirPath, f);
    if (fs.statSync(fp).isDirectory()) continue;
    if (f.endsWith('.jsonl')) {
      const lines = fs.readFileSync(fp, 'utf8').split('\n');
      for (const line of lines) if (line.trim()) out.push(JSON.parse(line));
    } else if (f.endsWith('.json')) {
      const parsed = JSON.parse(fs.readFileSync(fp, 'utf8'));
      const arr = Array.isArray(parsed) ? parsed : (parsed.rows || parsed.items || parsed.features || []);
      for (const item of arr) out.push(item);
    }
  }
  return out;
}

function mapBuildingKind(cls = '', subtype = '') {
  const s = `${cls} ${subtype}`.toLowerCase();
  if (/apart|residential_multi|condo|dorm/.test(s)) return 1;
  if (/house|detached|residential|terrace|villa/.test(s)) return 2;
  if (/commercial|retail|office|hotel|supermarket|kiosk/.test(s)) return 3;
  if (/school|university|college|kindergarten|education/.test(s)) return 4;
  if (/church|temple|cathedral|mosque|religious|shrine/.test(s)) return 5;
  if (/industrial|warehouse|manufactur|factory/.test(s)) return 6;
  if (/civic|government|public|hospital|train_station|transportation/.test(s)) return 7;
  return 3;
}

function mapRoadSpec(cls = '', sub = '') {
  const s = `${cls} ${sub}`.toLowerCase();
  if (/motorway|trunk/.test(s)) return [0, 22];
  if (/primary/.test(s)) return [1, 18];
  if (/secondary/.test(s)) return [2, 14];
  if (/tertiary/.test(s)) return [3, 10];
  if (/residential|living_street|unclassified/.test(s)) return [4, 7.2];
  if (/service/.test(s)) return [5, 5.2];
  if (/pedestrian/.test(s)) return [6, 5.5];
  if (/footway|path|cycleway|steps/.test(s)) return [7, 2.6];
  return [4, 6.8];
}

function extractCoordsRing(item) {
  if (Array.isArray(item.ring)) return item.ring;
  if (Array.isArray(item.pts)) return item.pts;
  if (Array.isArray(item.coords)) return item.coords;
  if (Array.isArray(item.p)) return item.p;
  const geom = typeof item.geom === 'string' ? JSON.parse(item.geom) : (item.geometry || item.geom);
  if (!geom) return null;
  if (geom.type === 'Polygon') return geom.coordinates[0];
  if (geom.type === 'MultiPolygon') return geom.coordinates[0]?.[0];
  if (geom.type === 'LineString') return geom.coordinates;
  return null;
}

async function main() {
  const t0 = Date.now();
  if (!fs.existsSync(CACHE_DIR)) {
    console.error(`Missing cache dir ${CACHE_DIR}`);
    process.exit(1);
  }

  const campusPolys = loadCampusPolys();
  const lmExclusions = loadLandmarkExclusions();
  console.log(`[25gu] Loaded ${campusPolys.length} campus zones & ${lmExclusions.length} hero landmark exclusions`);

  // 수계 폴리곤 로드
  const waterPolys = [];
  for (const w of readJsonShards(path.join(CACHE_DIR, 'overture/base/water.json'))) {
    const ring = extractCoordsRing(w);
    if (!ring || ring.length < 3 || w.gtype === 'LineString') continue;
    const flat = new Float32Array(ring.length * 2);
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < ring.length; i++) {
      const [wx, wz] = toXZ(ring[i][1], ring[i][0]);
      flat[i * 2] = wx; flat[i * 2 + 1] = wz;
      if (wx < x0) x0 = wx; if (wx > x1) x1 = wx;
      if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
    }
    waterPolys.push({ poly: flat, x0, z0, x1, z1 });
  }

  const { grid: G, H16, C8 } = buildGlobalDem(waterPolys);

  const inAnyCampus = (x, z) => {
    for (const cp of campusPolys) {
      if (x < cp.x0 || x > cp.x1 || z < cp.z0 || z > cp.z1) continue;
      if (pipFlat(x, z, cp.poly)) return true;
    }
    return false;
  };
  const inAnyHeroLandmark = (x, z, pts, x0, z0, x1, z1) => {
    for (const lm of lmExclusions) {
      if (overlapsHeroLandmark(lm, x, z, pts, x0, z0, x1, z1)) return true;
    }
    return false;
  };

  // 도로 로드 & 공간 그리드 인덱싱 (건물-차도 충돌 방지용)
  const rawRoads = readJsonShards(path.join(CACHE_DIR, 'overture/roads'));
  // 중앙버스전용차로(RFLAG_BUSLANE)는 도로명 추정 대신 공식 선형으로 빌드 끝에 매긴다(scripts/build-seoul-bus-lanes.mjs, OA-22396)
  const roadSegGrid = new Map();
  const rgKey = (ix, iz) => ix * 100003 + iz;

  const chunks = new Map();
  const getChunk = (tx, tz) => {
    const k = chunkFmt.chunkKey(tx, tz);
    let c = chunks.get(k);
    if (!c) { c = { tx, tz, buildings: [], roads: [], maxH: 0 }; chunks.set(k, c); }
    return c;
  };

  const mapRoads = [];
  let totalR = 0;

  for (const r of rawRoads) {
    if (r.tu || r.is_tunnel || r.tunnel || r.uc || r.sub === 'rail') continue;
    const coords = extractCoordsRing(r);
    if (!coords || coords.length < 2) continue;
    const [cls, width] = mapRoadSpec(r.cls ?? r.class, r.scls ?? r.subclass);
    const nm = r.nm || r.name || r.primary_name || '';
    const isBridge = !!(r.br || r.is_bridge || r.bridge);
    const flags =
      (isBridge ? chunkFmt.RFLAG_BRIDGE : 0) |
      ((r.ow === 1 || r.ow === -1) ? chunkFmt.RFLAG_ONEWAY : 0);

    // 캠퍼스 내부 도로 구간 절단
    let pts = [];
    const flushRun = () => {
      if (pts.length < 4) { pts = []; return; }
      if (cls <= 2) {
        const simp = [Math.round(pts[0]), Math.round(pts[1])];
        let lx = pts[0], lz = pts[1];
        for (let i = 2; i < pts.length - 2; i += 2) {
          if (Math.hypot(pts[i] - lx, pts[i + 1] - lz) >= 40) {
            simp.push(Math.round(pts[i]), Math.round(pts[i + 1]));
            lx = pts[i]; lz = pts[i + 1];
          }
        }
        simp.push(Math.round(pts[pts.length - 2]), Math.round(pts[pts.length - 1]));
        mapRoads.push([cls, width, ...simp]);
      }

      if (!isBridge && cls <= 4) {
        for (let i = 0; i + 3 < pts.length; i += 2) {
          const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3];
          const gx0 = Math.floor(Math.min(ax, bx) / 30), gx1 = Math.floor(Math.max(ax, bx) / 30);
          const gz0 = Math.floor(Math.min(az, bz) / 30), gz1 = Math.floor(Math.max(az, bz) / 30);
          const seg = [ax, az, bx, bz, width * 0.42];
          for (let gx = gx0; gx <= gx1; gx++) {
            for (let gz = gz0; gz <= gz1; gz++) {
              const k = rgKey(gx, gz);
              let arr = roadSegGrid.get(k);
              if (!arr) roadSegGrid.set(k, arr = []);
              arr.push(seg);
            }
          }
        }
      }

      // 500m 청크 분할
      let run = [pts[0], pts[1]];
      let [curTx, curTz] = chunkFmt.chunkCoords((pts[0] + pts[2]) * 0.5, (pts[1] + pts[3]) * 0.5);
      for (let i = 2; i < pts.length; i += 2) {
        const ax = pts[i - 2], az = pts[i - 1], bx = pts[i], bz = pts[i + 1];
        const [tx, tz] = chunkFmt.chunkCoords((ax + bx) * 0.5, (az + bz) * 0.5);
        if (tx !== curTx || tz !== curTz) {
          if (run.length >= 4) { getChunk(curTx, curTz).roads.push({ c: cls, w: width, flags, pts: run }); totalR++; }
          run = [ax, az, bx, bz];
          curTx = tx; curTz = tz;
        } else {
          run.push(bx, bz);
        }
      }
      if (run.length >= 4) { getChunk(curTx, curTz).roads.push({ c: cls, w: width, flags, pts: run }); totalR++; }
      pts = [];
    };

    for (let i = 0; i < coords.length; i++) {
      const [wx, wz] = toXZ(coords[i][1], coords[i][0]);
      const rx = Math.round(wx * 10) / 10, rz = Math.round(wz * 10) / 10;
      if (inAnyCampus(wx, wz) || inAnyCampus(rx, rz)) flushRun();
      else pts.push(rx, rz);
    }
    flushRun();
  }

  // 건물 로드 + 무충돌 공간 해시 중복 제거
  const rawBuildings = readJsonShards(path.join(CACHE_DIR, 'overture/buildings'));
  const bGrid = new Map();
  const namedBuildings = [];
  let keptB = 0, droppedConflict = 0, droppedSliver = 0;

  for (const b of rawBuildings) {
    if (b.ug) continue;
    const ring = extractCoordsRing(b);
    if (!ring || ring.length < 4) continue;
    const n = ring.length - (ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? 1 : 0);
    if (n < 3) continue;
    const pts = new Array(n * 2);
    let cx = 0, cz = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      const [wx, wz] = toXZ(ring[i][1], ring[i][0]);
      const rx = Math.round(wx * 10) / 10, rz = Math.round(wz * 10) / 10;
      pts[i * 2] = rx; pts[i * 2 + 1] = rz;
      cx += rx; cz += rz;
      if (rx < x0) x0 = rx; if (rx > x1) x1 = rx;
      if (rz < z0) z0 = rz; if (rz > z1) z1 = rz;
    }
    cx /= n; cz /= n;
    if (x1 - x0 > 320 || z1 - z0 > 320) continue;
    // [SENTINEL-11] 퇴화 슬리버(최소 폭<2.5m,면적<12㎡,두께<1.25m,고세장비)는 겹침 판정 등록 전에 제외 → 실건물을 밀어내지 않음
    {
      const kind0 = mapBuildingKind(b.cls ?? b.class, b.sub ?? b.subtype);
      const fl0 = Number(b.fl ?? b.num_floors ?? b.floors) || 0;
      const h0 = Math.max(3.5, Math.min(560, Number(b.h ?? b.height) || (fl0 > 0 ? fl0 * 3.5 : (kind0 === 1 ? 42 : kind0 === 2 ? 9.5 : 14))));
      if (sliverReason(pts, h0)) { droppedSliver++; continue; }
    }
    if (inAnyCampus(cx, cz) || inAnyHeroLandmark(cx, cz, pts, x0, z0, x1, z1)) { droppedConflict++; continue; }

    // 차도 중심선 침범 검사 (세그먼트 1.5m 구간 샘플링)
    let hitsRoad = false;
    const gx0 = Math.floor(x0 / 30), gx1 = Math.floor(x1 / 30);
    const gz0 = Math.floor(z0 / 30), gz1 = Math.floor(z1 / 30);
    for (let gx = gx0; gx <= gx1 && !hitsRoad; gx++) {
      for (let gz = gz0; gz <= gz1 && !hitsRoad; gz++) {
        const segs = roadSegGrid.get(rgKey(gx, gz));
        if (!segs) continue;
        for (const [ax, az, bx, bz] of segs) {
          if (Math.max(ax, bx) < x0 || Math.min(ax, bx) > x1 || Math.max(az, bz) < z0 || Math.min(az, bz) > z1) continue;
          const L = Math.hypot(bx - ax, bz - az);
          const steps = Math.max(1, Math.ceil(L / 1.5));
          for (let s = 0; s <= steps; s++) {
            const x = ax + (bx - ax) * (s / steps);
            const z = az + (bz - az) * (s / steps);
            if (x >= x0 && x <= x1 && z >= z0 && z <= z1 && pipFlat(x, z, pts)) {
              hitsRoad = true; break;
            }
          }
          if (hitsRoad) break;
        }
      }
    }
    if (hitsRoad) { droppedConflict++; continue; }

    // 건물 간 중심 겹침 검사
    let overlaps = false;
    for (let gx = gx0; gx <= gx1 && !overlaps; gx++) {
      for (let gz = gz0; gz <= gz1 && !overlaps; gz++) {
        const others = bGrid.get(rgKey(gx, gz));
        if (!others) continue;
        for (const o of others) {
          if (o.x1 < x0 || o.x0 > x1 || o.z1 < z0 || o.z0 > z1) continue;
          if (pipFlat(cx, cz, o.pts) || pipFlat(o.cx, o.cz, pts)) { overlaps = true; break; }
        }
      }
    }
    if (overlaps) { droppedConflict++; continue; }

    const rec = { x0, z0, x1, z1, cx, cz, pts };
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const k = rgKey(gx, gz);
        let arr = bGrid.get(k);
        if (!arr) bGrid.set(k, arr = []);
        arr.push(rec);
      }
    }

    const kind = mapBuildingKind(b.cls ?? b.class, b.sub ?? b.subtype);
    const floors = Number(b.fl ?? b.num_floors ?? b.floors) || 0;
    let h = Number(b.h ?? b.height) || (floors > 0 ? floors * 3.5 : (kind === 1 ? 42 : kind === 2 ? 9.5 : 14));
    h = Math.max(3.5, Math.min(560, Math.round(h * 10) / 10));

    const [tx, tz] = chunkFmt.chunkCoords(cx, cz);
    const ch = getChunk(tx, tz);
    const orect = minAreaRect(pts);
    ch.buildings.push({ h, k: kind, flags: 0, pts, cx, cz, w: x1 - x0, d: z1 - z0, ow: orect.w, od: orect.d, yaw: orect.yaw });
    if (h > ch.maxH) ch.maxH = h;
    keptB++;

    const nm = b.nm || b.name || b.primary_name || '';
    if (nm && (h >= 24 || kind >= 3) && namedBuildings.length < 12000) {
      namedBuildings.push([Math.round(cx), Math.round(cz), Math.round(h), nm]);
    }
  }

  console.log(`[25gu] Kept ${keptB.toLocaleString()} clean buildings (dropped ${droppedConflict.toLocaleString()} conflicts/exclusions, ${droppedSliver.toLocaleString()} slivers), ${totalR.toLocaleString()} road runs across ${chunks.size} chunks`);

  // 출력 디렉토리 재구축
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // 2-Tier DEM 타일 기록 (도시 피복 분류 + SRTM 건물 DSM 혹 제거 + 주요 간선도로 평탄화)
  const gX0 = G.x0, gZ0 = G.z0, gNx = G.nx, gNz = G.nz, gCell = G.cell;
  {
    const H = new Float32Array(H16.length);
    for (let q = 0; q < H16.length; q++) H[q] = H16[q] / 10;
    {
      const HanMainMask = new Uint8Array(H.length);
      for (let s = 0; s + 1 < HAN_RIVER_SPINE.length; s++) {
        const [la0, lo0, w0] = HAN_RIVER_SPINE[s], [la1, lo1, w1] = HAN_RIVER_SPINE[s + 1];
        const ax = (lo0 - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx, az = -(la0 - SEOUL_ORIGIN.lat) * SEOUL_ORIGIN.kz;
        const bx = (lo1 - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx, bz = -(la1 - SEOUL_ORIGIN.lat) * SEOUL_ORIGIN.kz;
        const pad = Math.max(w0, w1) * 0.5 + 80;
        const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - pad - gX0) / gCell)), i1 = Math.min(gNx - 1, Math.ceil((Math.max(ax, bx) + pad - gX0) / gCell));
        const j0 = Math.max(0, Math.floor((Math.min(az, bz) - pad - gZ0) / gCell)), j1 = Math.min(gNz - 1, Math.ceil((Math.max(az, bz) + pad - gZ0) / gCell));
        const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const x = gX0 + i * gCell, z = gZ0 + j * gCell;
          let t = ((x - ax) * dx + (z - az) * dz) / L;
          if (t < 0) t = 0; else if (t > 1) t = 1;
          if (Math.hypot(x - ax - t * dx, z - az - t * dz) <= (w0 + (w1 - w0) * t) * 0.5 + 160) HanMainMask[j * gNx + i] = 1;
        }
      }
      for (let q = 0; q < H.length; q++) if (C8[q] === 3 && H[q] < 3.2) H[q] = 3.2;
      {
        const negMask = new Uint8Array(H.length), negList = [];
        for (let q = 0; q < H.length; q++) if (C8[q] !== 3 && H[q] < 3.2) { negMask[q] = 1; negList.push(q); }
        if (negList.length) {
          const fx = new Float32Array(H);
          for (const q of negList) {
            const gi = q % gNx, gj = (q / gNx) | 0;
            let s = 0, c = 0;
            for (let rad = 2; rad <= 20 && c === 0; rad += 2) for (let dj = -rad; dj <= rad; dj += 2) for (let di = -rad; di <= rad; di += 2) {
              const ii = gi + di, jj = gj + dj;
              if (ii >= 0 && ii < gNx && jj >= 0 && jj < gNz) {
                const nq = jj * gNx + ii;
                if (!negMask[nq] && C8[nq] !== 3 && H[nq] >= 3.5) { s += H[nq]; c++; }
              }
            }
            fx[q] = c > 0 ? Math.max(4.0, s / c) : 8.0;
          }
          const sc = new Float32Array(negList.length);
          for (let it = 0; it < 16; it++) {
            for (let idx = 0; idx < negList.length; idx++) {
              const q = negList[idx], gi = q % gNx, gj = (q / gNx) | 0;
              let s = 0, c = 0;
              if (gi > 0 && C8[q - 1] !== 3) { s += fx[q - 1]; c++; }
              if (gi + 1 < gNx && C8[q + 1] !== 3) { s += fx[q + 1]; c++; }
              if (gj > 0 && C8[q - gNx] !== 3) { s += fx[q - gNx]; c++; }
              if (gj + 1 < gNz && C8[q + gNx] !== 3) { s += fx[q + gNx]; c++; }
              sc[idx] = c > 0 ? Math.max(4.0, s / c) : fx[q];
            }
            for (let idx = 0; idx < negList.length; idx++) fx[negList[idx]] = sc[idx];
          }
          for (const q of negList) H[q] = fx[q];
        }
      }
      const tribH = new Float32Array(H), tribList = [], tribBankMax = new Float32Array(H.length), dryBuf = [];
      for (let q = 0; q < H.length; q++) {
        if (C8[q] !== 3 || H[q] > 6.5 || HanMainMask[q]) continue;
        const gi = q % gNx, gj = (q / gNx) | 0;
        dryBuf.length = 0;
        for (let dj = -11; dj <= 11; dj++) {
          const jj = gj + dj;
          if (jj < 0 || jj >= gNz) continue;
          for (let di = -11; di <= 11; di++) {
            const ii = gi + di;
            if (ii < 0 || ii >= gNx) continue;
            const nq = jj * gNx + ii;
            if (C8[nq] !== 3) dryBuf.push(H[nq]);
          }
        }
        if (dryBuf.length) {
          dryBuf.sort((a, b) => a - b);
          const p10 = dryBuf[Math.floor(dryBuf.length * 0.10)];
          const p25 = dryBuf[Math.floor(dryBuf.length * 0.25)];
          if (p25 > 12.0 || (p25 > 9.0 && p10 > 8.0)) {
            tribList.push(q);
            tribBankMax[q] = Math.max(4.5, p25 - 1.5);
            tribH[q] = Math.max(4.5, p25 - 2.6);
          }
        }
      }
      if (tribList.length) {
        const scratch = new Float32Array(tribList.length);
        for (let iter = 0; iter < 24; iter++) {
          for (let idx = 0; idx < tribList.length; idx++) {
            const q = tribList[idx], gi = q % gNx, gj = (q / gNx) | 0;
            let s = 0, c = 0;
            for (const nq of [gi > 0 ? q - 1 : -1, gi + 1 < gNx ? q + 1 : -1, gj > 0 ? q - gNx : -1, gj + 1 < gNz ? q + gNx : -1]) {
              if (nq >= 0 && C8[nq] === 3) { s += tribH[nq]; c++; }
            }
            scratch[idx] = c > 0 ? Math.min(tribBankMax[q], Math.max(4.0, tribH[q] * 0.35 + (s / c) * 0.65)) : tribH[q];
          }
          for (let idx = 0; idx < tribList.length; idx++) tribH[tribList[idx]] = scratch[idx];
        }
        for (const q of tribList) H[q] = tribH[q];
      }
      {
        const pVis = new Uint8Array(H.length), pQ = new Int32Array(H.length);
        for (let st = 0; st < H.length; st++) {
          if (pVis[st] || C8[st] !== 3 || H[st] < 15.0) continue;
          let qh = 0, qt = 0, minH = Infinity, maxH = -Infinity, minB = Infinity;
          pQ[qt++] = st; pVis[st] = 1;
          const comp = [];
          while (qh < qt) {
            const q = pQ[qh++]; comp.push(q);
            if (H[q] < minH) minH = H[q]; if (H[q] > maxH) maxH = H[q];
            const gi = q % gNx, gj = (q / gNx) | 0;
            for (const nq of [gi > 0 ? q - 1 : -1, gi + 1 < gNx ? q + 1 : -1, gj > 0 ? q - gNx : -1, gj + 1 < gNz ? q + gNx : -1]) {
              if (nq < 0) continue;
              if (C8[nq] === 3 && H[nq] >= 12.0) { if (!pVis[nq]) { pVis[nq] = 1; pQ[qt++] = nq; } }
              else if (C8[nq] !== 3 && H[nq] < minB) minB = H[nq];
            }
          }
          if (comp.length >= 12 && comp.length <= 450 && maxH - minH > 1.8 && minH >= 15.0) {
            const tH = Number.isFinite(minB) ? Math.min(minH + 0.5, Math.max(15.0, minB - 0.6)) : minH;
            for (const q of comp) H[q] = tH;
          }
        }
      }
    }
    const R = new Float32Array(gNx * gNz).fill(Infinity);
    const RUrban = new Float32Array(gNx * gNz).fill(Infinity);
    const UrbanMask = new Uint8Array(gNx * gNz);
    const DirectBldgMask = new Uint8Array(gNx * gNz);
    const PlazaMask = new Uint8Array(gNx * gNz);
    const PedMask = new Uint8Array(gNx * gNz);
    const ParkPreserveMask = new Uint8Array(gNx * gNz);
    const TallMask = new Uint8Array(gNx * gNz);
    for (const ch of chunks.values()) {
      for (const b of ch.buildings) {
        const hw = (b.w || 20) * 0.5, hd = (b.d || 20) * 0.5;
        const bw = b.w || 20, bd = b.d || 20;
        const di0 = Math.max(0, Math.floor((b.cx - hw - 1 - gX0) / gCell)), di1 = Math.min(gNx - 1, Math.ceil((b.cx + hw + 1 - gX0) / gCell));
        const dj0 = Math.max(0, Math.floor((b.cz - hd - 1 - gZ0) / gCell)), dj1 = Math.min(gNz - 1, Math.ceil((b.cz + hd + 1 - gZ0) / gCell));
        for (let j = dj0; j <= dj1; j++) for (let i = di0; i <= di1; i++) DirectBldgMask[j * gNx + i] = 1;
        const bPad = (bw * bd < 250 && (b.h || 10) < 12) ? 4 : ((b.h || 10) >= 15 || bw * bd >= 500) ? 16 : 9;
        const ui0 = Math.max(0, Math.floor((b.cx - hw - bPad - gX0) / gCell));
        const ui1 = Math.min(gNx - 1, Math.ceil((b.cx + hw + bPad - gX0) / gCell));
        const uj0 = Math.max(0, Math.floor((b.cz - hd - bPad - gZ0) / gCell));
        const uj1 = Math.min(gNz - 1, Math.ceil((b.cz + hd + bPad - gZ0) / gCell));
        for (let j = uj0; j <= uj1; j++) for (let i = ui0; i <= ui1; i++) UrbanMask[j * gNx + i] = 1;
        if (b.h >= 15) {
          const rad = Math.max(bw, bd) * 0.5 + 85;
          const ti0 = Math.max(0, Math.floor((b.cx - rad - gX0) / gCell));
          const ti1 = Math.min(gNx - 1, Math.ceil((b.cx + rad - gX0) / gCell));
          const tj0 = Math.max(0, Math.floor((b.cz - rad - gZ0) / gCell));
          const tj1 = Math.min(gNz - 1, Math.ceil((b.cz + rad - gZ0) / gCell));
          for (let j = tj0; j <= tj1; j++) for (let i = ti0; i <= ti1; i++) TallMask[j * gNx + i] = 1;
        }
      }
      for (const r of ch.roads) {
        if (r.flags & chunkFmt.RFLAG_BRIDGE) continue;
        if (r.c === 6) {
          const P = r.pts, pad = Math.max(r.w * 0.5, 3) + 6;
          for (let k = 0; k + 3 < P.length; k += 2) {
            const ax = P[k], az = P[k + 1], bx = P[k + 2], bz = P[k + 3];
            const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - pad - gX0) / gCell));
            const i1 = Math.min(gNx - 1, Math.ceil((Math.max(ax, bx) + pad - gX0) / gCell));
            const j0 = Math.max(0, Math.floor((Math.min(az, bz) - pad - gZ0) / gCell));
            const j1 = Math.min(gNz - 1, Math.ceil((Math.max(az, bz) + pad - gZ0) / gCell));
            const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
            for (let j = j0; j <= j1; j++) {
              const wz = gZ0 + j * gCell;
              for (let i = i0; i <= i1; i++) {
                const wx = gX0 + i * gCell;
                let t = ((wx - ax) * dx + (wz - az) * dz) / L;
                if (t < 0) t = 0; else if (t > 1) t = 1;
                if (Math.hypot(wx - ax - t * dx, wz - az - t * dz) <= pad) PedMask[j * gNx + i] = 1;
              }
            }
          }
          continue;
        }
        if (r.c > 4) continue;
        const isMajor = r.c <= 3;
        const P = r.pts, pad = r.w * 0.5 + 32;
        for (let k = 0; k + 3 < P.length; k += 2) {
          const ax = P[k], az = P[k + 1], bx = P[k + 2], bz = P[k + 3];
          const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - pad - gX0) / gCell));
          const i1 = Math.min(gNx - 1, Math.ceil((Math.max(ax, bx) + pad - gX0) / gCell));
          const j0 = Math.max(0, Math.floor((Math.min(az, bz) - pad - gZ0) / gCell));
          const j1 = Math.min(gNz - 1, Math.ceil((Math.max(az, bz) + pad - gZ0) / gCell));
          const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
          for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
            const wx = gX0 + i * gCell, wz = gZ0 + j * gCell;
            let t = ((wx - ax) * dx + (wz - az) * dz) / L;
            if (t < 0) t = 0; else if (t > 1) t = 1;
            const d = Math.hypot(wx - ax - t * dx, wz - az - t * dz) - r.w * 0.5;
            const q = j * gNx + i;
            if (d < RUrban[q]) RUrban[q] = d;
            if (isMajor && d < R[q]) R[q] = d;
          }
        }
      }
    }
    const morph1D = (src, n, stride, off, r, out, isMax) => {
      const dqI = new Int32Array(n), dqV = new Float32Array(n);
      let h = 0, t = 0;
      for (let k = 0; k < n + r; k++) {
        if (k < n) { const v = src[off + k * stride]; while (t > h && (isMax ? dqV[t - 1] <= v : dqV[t - 1] >= v)) t--; dqI[t] = k; dqV[t] = v; t++; }
        const oi = k - r;
        if (oi >= 0) { if (dqI[h] < oi - r) h++; out[off + oi * stride] = dqV[h]; }
      }
    };
    const morph2D = (grid, r, closeFirst) => {
      const a = new Float32Array(grid.length), b = new Float32Array(grid.length);
      for (let j = 0; j < gNz; j++) morph1D(grid, gNx, 1, j * gNx, r, a, closeFirst);
      for (let i = 0; i < gNx; i++) morph1D(a, gNz, gNx, i, r, b, closeFirst);
      for (let j = 0; j < gNz; j++) morph1D(b, gNx, 1, j * gNx, r, a, !closeFirst);
      for (let i = 0; i < gNx; i++) morph1D(a, gNz, gNx, i, r, b, !closeFirst);
      return b;
    };
    {
      const umF = new Float32Array(H.length);
      for (let q = 0; q < H.length; q++) umF[q] = (UrbanMask[q] || RUrban[q] <= 8) ? 1 : 0;
      const umC = morph2D(umF, 2, true);
      for (let q = 0; q < H.length; q++) if (umC[q] > 0.5) UrbanMask[q] = 1;
    }
    {
      const stampPlaza = (lat, lon, rad) => {
        const px = (lon - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx;
        const pz = -(lat - SEOUL_ORIGIN.lat) * SEOUL_ORIGIN.kz;
        const i0 = Math.max(0, Math.floor((px - rad - gX0) / gCell)), i1 = Math.min(gNx - 1, Math.ceil((px + rad - gX0) / gCell));
        const j0 = Math.max(0, Math.floor((pz - rad - gZ0) / gCell)), j1 = Math.min(gNz - 1, Math.ceil((pz + rad - gZ0) / gCell));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          if (Math.hypot(gX0 + i * gCell - px, gZ0 + j * gCell - pz) <= rad) { const q = j * gNx + i; UrbanMask[q] = 1; PlazaMask[q] = 1; }
        }
      };
      const plazaRadii = { 'namsan-tower': 46, 'gwanghwamun': 62, 'city-hall': 55, 'sac': 55, 'ddp': 72, 'seoul-station': 70, 'coex': 122, 'ifc-parc1': 110, 'parc1': 90, 'lotte-tower': 88, 'cheongwadae': 62, 'assembly': 76, '63-building': 55, 'jamsil-stadium': 108, 'worldcup': 102 };
      for (const lm of SEOUL_HERO_LANDMARKS || []) if (plazaRadii[lm.id]) stampPlaza(lm.lat, lm.lon, plazaRadii[lm.id]);
      stampPlaza(37.5724, 126.9769, 55); stampPlaza(37.5712, 126.9768, 50);
      const stampStrip = (la0, lo0, la1, lo1, halfW) => {
        const ax = (lo0 - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx, az = -(la0 - SEOUL_ORIGIN.lat) * SEOUL_ORIGIN.kz;
        const bx = (lo1 - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx, bz = -(la1 - SEOUL_ORIGIN.lat) * SEOUL_ORIGIN.kz;
        const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
        const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - halfW - gX0) / gCell)), i1 = Math.min(gNx - 1, Math.ceil((Math.max(ax, bx) + halfW - gX0) / gCell));
        const j0 = Math.max(0, Math.floor((Math.min(az, bz) - halfW - gZ0) / gCell)), j1 = Math.min(gNz - 1, Math.ceil((Math.max(az, bz) + halfW - gZ0) / gCell));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const x = gX0 + i * gCell, z = gZ0 + j * gCell;
          let t = ((x - ax) * dx + (z - az) * dz) / L; if (t < 0) t = 0; else if (t > 1) t = 1;
          if (Math.hypot(x - ax - t * dx, z - az - t * dz) <= halfW) { const q = j * gNx + i; UrbanMask[q] = 1; PlazaMask[q] = 1; }
        }
      };
      stampPlaza(37.5620, 126.8012, 210); stampPlaza(37.5585, 126.7948, 220);
      stampStrip(37.5482, 126.8035, 37.5680, 126.7845, 95); stampStrip(37.5495, 126.7985, 37.5715, 126.7805, 85);
    }
    {
      const baseUrban = Uint8Array.from(UrbanMask);
      for (let j = 0; j < gNz; j++) for (let i = 0; i < gNx; i++) {
        const q = j * gNx + i;
        if (!PedMask[q] || UrbanMask[q]) continue;
        if (PlazaMask[q] || RUrban[q] <= 20) { UrbanMask[q] = 1; continue; }
        let near = false;
        for (let dj = -2; dj <= 2 && !near; dj++) for (let di = -2; di <= 2; di++) {
          const nj = j + dj, ni = i + di;
          if (nj >= 0 && nj < gNz && ni >= 0 && ni < gNx && baseUrban[nj * gNx + ni]) { near = true; break; }
        }
        if (near) UrbanMask[q] = 1;
      }
    }
    {
      const PARK_BOXES = [
        [37.5446, 127.0762, 37.5542, 127.0872],
        [37.5718, 126.9535, 37.5768, 126.9588],
        [37.5710, 127.0872, 37.5762, 127.0925],
        [37.6065, 127.0705, 37.6175, 127.0742],
        [37.5425, 126.9570, 37.5468, 126.9625],
        [37.5678, 126.8332, 37.5732, 126.8378],
        [37.5502, 126.8410, 37.5560, 126.8475],
        [37.4806, 126.8226, 37.4840, 126.8254],
        [37.4988, 126.8868, 37.5012, 126.8886],
        [37.5262, 126.8288, 37.5295, 126.8322],
        [37.5338, 126.8758, 37.5360, 126.8780],
        [37.5150, 126.8634, 37.5176, 126.8662],
        [37.5118, 126.8478, 37.5158, 126.8535],
        [37.6190, 127.0375, 37.6242, 127.0438],
        [37.6510, 127.0115, 37.6536, 127.0148],
        [37.6612, 127.0366, 37.6626, 127.0384],
        [37.5600, 127.1305, 37.5665, 127.1370],
        [37.5392, 127.1525, 37.5432, 127.1568],
        [37.5290, 127.1540, 37.5385, 127.1605],
      ];
      for (const [lat0, lon0, lat1, lon1] of PARK_BOXES) {
        const px0 = (lon0 - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx, pz1 = -(lat0 - SEOUL_ORIGIN.lat) * SEOUL_ORIGIN.kz;
        const px1 = (lon1 - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx, pz0 = -(lat1 - SEOUL_ORIGIN.lat) * SEOUL_ORIGIN.kz;
        const i0 = Math.max(0, Math.floor((Math.min(px0, px1) - gX0) / gCell)), i1 = Math.min(gNx - 1, Math.ceil((Math.max(px0, px1) - gX0) / gCell));
        const j0 = Math.max(0, Math.floor((Math.min(pz0, pz1) - gZ0) / gCell)), j1 = Math.min(gNz - 1, Math.ceil((Math.max(pz0, pz1) - gZ0) / gCell));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const q = j * gNx + i;
          ParkPreserveMask[q] = 1;
          if (!DirectBldgMask[q] && RUrban[q] > 5.0 && !PlazaMask[q]) { UrbanMask[q] = 0; PedMask[q] = 0; }
        }
      }
    }
    for (let j = 0; j < gNz; j++) {
      const jU = Math.max(0, j - 1), jD = Math.min(gNz - 1, j + 1);
      for (let i = 0; i < gNx; i++) {
        const q = j * gNx + i;
        if (C8[q] === 3 || C8[q] >= 4) continue;
        const iL = Math.max(0, i - 1), iR = Math.min(gNx - 1, i + 1);
        const slope = Math.hypot((H[j * gNx + iR] - H[j * gNx + iL]) / (2 * gCell), (H[jD * gNx + i] - H[jU * gNx + i]) / (2 * gCell));
        const isPeak = H[q] > 105 && RUrban[q] > 8 && !PlazaMask[q];
        const isParkUrban = ParkPreserveMask[q] ? (DirectBldgMask[q] || RUrban[q] <= 5.0) : (UrbanMask[q] || RUrban[q] <= 8 || R[q] <= 12);
        C8[q] = (PlazaMask[q] || (!isPeak && isParkUrban)) ? 0 : ((H[q] > 90 || (H[q] > 55 && slope > 0.16) || slope > 0.22) ? 1 : 2);
      }
    }
    {
      const clSrc = new Float32Array(H.length);
      for (let q = 0; q < H.length; q++) clSrc[q] = (C8[q] === 3 || C8[q] === 1) ? -1e6 : H[q];
      const cl2 = morph2D(clSrc, 2, true);
      for (let q = 0; q < H.length; q++) if (C8[q] === 0 && cl2[q] > -1000 && cl2[q] - H[q] > 4.0) H[q] = cl2[q] - 1.0;
    }
    const eSrc = new Float32Array(H.length);
    for (let q = 0; q < H.length; q++) eSrc[q] = (C8[q] === 3 || C8[q] === 1) ? 1e6 : H[q];
    const o9 = morph2D(eSrc, 9, false), o16 = morph2D(eSrc, 16, false), o24 = morph2D(eSrc, 24, false);
    for (let q = 0; q < H.length; q++) {
      if (C8[q] === 3 || C8[q] === 1) continue;
      const inRoad = R[q] <= 30, inUrb = TallMask[q] === 1 || C8[q] === 0 || RUrban[q] <= 24;
      if (inRoad || inUrb) {
        let tb = o9[q];
        if (Number.isFinite(o16[q]) && o16[q] < 75 && H[q] - o16[q] > 4.5) tb = o16[q];
        if (C8[q] === 0 && Number.isFinite(o24[q]) && o24[q] < 28 && H[q] - o24[q] > 5.5) tb = Math.min(tb, o24[q]);
        if (Number.isFinite(tb) && tb < 120) {
          const ex = H[q] - tb, th = inRoad ? 2.5 : 3.2;
          if (ex > th) { const w = inRoad ? (R[q] <= 8 ? 1 : Math.max(0.85, 1 - (R[q] - 8) / 22 * 0.15)) : 0.94; H[q] -= (ex - (inRoad ? 1.5 : 1.8)) * w; }
        }
      } else if (Number.isFinite(o16[q]) && o16[q] < 75 && H[q] - o16[q] > 9.0) {
        H[q] -= (H[q] - o16[q] - 4.0) * 0.9;
      }
    }
    const S = new Float32Array(gNx * gNz), N = new Float32Array(gNx * gNz);
    for (let q = 0; q < H.length; q++) if (R[q] <= 6 && C8[q] !== 3 && C8[q] !== 7) { S[q] = H[q]; N[q] = 1; }
    const blur = (A, rad) => {
      const T = new Float32Array(A.length), U = new Float32Array(A.length);
      for (let j = 0; j < gNz; j++) { let s = 0; for (let i = -rad; i < gNx + rad; i++) { if (i + rad >= 0 && i + rad < gNx) s += A[j * gNx + i + rad]; if (i - rad - 1 >= 0 && i - rad - 1 < gNx) s -= A[j * gNx + i - rad - 1]; if (i >= 0 && i < gNx) T[j * gNx + i] = s; } }
      for (let i = 0; i < gNx; i++) { let s = 0; for (let j = -rad; j < gNz + rad; j++) { if (j + rad >= 0 && j + rad < gNz) s += T[(j + rad) * gNx + i]; if (j - rad - 1 >= 0 && j - rad - 1 < gNz) s -= T[(j - rad - 1) * gNx + i]; if (j >= 0 && j < gNz) U[j * gNx + i] = s; } }
      return U;
    };
    const s1 = blur(blur(S, 4), 4), n1 = blur(blur(N, 4), 4);
    for (let q = 0; q < H.length; q++) {
      if (R[q] <= 28 && C8[q] !== 3 && C8[q] !== 7 && n1[q] >= 1) {
        const w = R[q] <= 6 ? 1 : 1 - (R[q] - 6) / 22;
        H[q] += ((s1[q] / n1[q]) - H[q]) * w;
      }
      H16[q] = Math.round(H[q] * 10);
    }
  }
  const gX1 = gX0 + (gNx - 1) * gCell, gZ1 = gZ0 + (gNz - 1) * gCell;
  const sampleH = (x, z) => {
    const fx = Math.min(Math.max((x - gX0) / gCell, 0), gNx - 1.0001);
    const fz = Math.min(Math.max((z - gZ0) / gCell, 0), gNz - 1.0001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const ha = H16[j * gNx + i] / 10, hb = H16[j * gNx + i + 1] / 10;
    const hc = H16[(j + 1) * gNx + i] / 10, hd = H16[(j + 1) * gNx + i + 1] / 10;
    return (ha * (1 - u) + hb * u) * (1 - v) + (hc * (1 - u) + hd * u) * v;
  };
  const sampleC = (x, z) => {
    const i = Math.min(gNx - 1, Math.max(0, Math.round((x - gX0) / gCell)));
    const j = Math.min(gNz - 1, Math.max(0, Math.round((z - gZ0) / gCell)));
    return C8[j * gNx + i];
  };

  const OV_CELL = 100;
  const ovNx = Math.ceil((gX1 - gX0) / OV_CELL) + 1;
  const ovNz = Math.ceil((gZ1 - gZ0) / OV_CELL) + 1;
  const ovH = new Float32Array(ovNx * ovNz);
  const ovC = new Uint8Array(ovNx * ovNz);
  for (let j = 0; j < ovNz; j++) {
    const z = gZ0 + j * OV_CELL;
    for (let i = 0; i < ovNx; i++) {
      const x = gX0 + i * OV_CELL;
      ovH[j * ovNx + i] = sampleH(x, z);
      ovC[j * ovNx + i] = sampleC(x, z);
    }
  }
  const overviewBuf = encodeTerrainOverviewFn({
    cell: OV_CELL, x0: gX0, z0: gZ0, nx: ovNx, nz: ovNz, heights: ovH, cover: ovC,
  });
  fs.writeFileSync(path.join(OUT_DIR, 'terrain_overview.bin'), Buffer.from(overviewBuf));

  const DEM_CELL = 10, DEM_HALO = 2;
  const DEM_N = Math.round(TERRAIN_TILE_SIZE / DEM_CELL) + 1 + DEM_HALO * 2;
  const neededDemTiles = new Set();
  for (const ch of chunks.values()) {
    const dtx = Math.floor((ch.tx * CHUNK_SIZE) / TERRAIN_TILE_SIZE);
    const dtz = Math.floor((ch.tz * CHUNK_SIZE) / TERRAIN_TILE_SIZE);
    for (let oz = -1; oz <= 1; oz++) for (let ox = -1; ox <= 1; ox++) {
      neededDemTiles.add(`${dtx + ox},${dtz + oz}`);
    }
  }

  const terrainTiles = [];
  let totalTerrainBytes = 0;
  const tileH = new Float32Array(DEM_N * DEM_N);
  const tileC = new Uint8Array(DEM_N * DEM_N);
  for (const tk of Array.from(neededDemTiles).sort()) {
    const [tx, tz] = tk.split(',').map(Number);
    const baseX = tx * TERRAIN_TILE_SIZE - DEM_HALO * DEM_CELL;
    const baseZ = tz * TERRAIN_TILE_SIZE - DEM_HALO * DEM_CELL;
    if (baseX < gX0 || baseZ < gZ0 || baseX + DEM_N * DEM_CELL > gX1 + 200 || baseZ + DEM_N * DEM_CELL > gZ1 + 200) continue;
    for (let lj = 0; lj < DEM_N; lj++) {
      const z = baseZ + lj * DEM_CELL;
      for (let li = 0; li < DEM_N; li++) {
        const x = baseX + li * DEM_CELL;
        const idx = lj * DEM_N + li;
        tileH[idx] = sampleH(x, z);
        tileC[idx] = sampleC(x, z);
      }
    }
    const tBuf = encodeTerrainTileFn({ tx, tz, cell: DEM_CELL, n: DEM_N, halo: DEM_HALO, heights: tileH, cover: tileC });
    fs.writeFileSync(path.join(OUT_DIR, `height_${tx}_${tz}.bin`), Buffer.from(tBuf));
    terrainTiles.push(tk);
    totalTerrainBytes += tBuf.byteLength;
  }

  // 청크 바이너리 + 전역 스카이라인 HLOD 기록
  const KIND_HLOD_RGB = [
    [196, 192, 184], [222, 220, 212], [184, 158, 140], [165, 186, 204],
    [186, 174, 162], [190, 178, 170], [164, 170, 178], [196, 198, 204],
  ];
  const hlodBlocks = [];
  const chunkIndex = {};
  let totalChunkBytes = 0;

  for (const [key, ch] of chunks) {
    const buf = chunkFmt.encodeChunk(ch.tx, ch.tz, ch.buildings, ch.roads);
    const file = `c_${ch.tx}_${ch.tz}.bin`;
    fs.writeFileSync(path.join(OUT_DIR, file), Buffer.from(buf));
    chunkIndex[key] = {
      tx: ch.tx, tz: ch.tz, file, bytes: buf.byteLength,
      b: ch.buildings.length, r: ch.roads.length, maxH: Math.round(ch.maxH),
    };
    totalChunkBytes += buf.byteLength;

    const maxPerChunk = chunks.size > 900 ? 8 : 16;
    const ranked = ch.buildings
      .filter(b => b.h >= 16 && b.w * b.d >= 110)
      .sort((a, b) => (b.h * b.h * Math.sqrt(b.w * b.d)) - (a.h * a.h * Math.sqrt(a.w * a.d)))
      .slice(0, maxPerChunk);
    for (const b of ranked) {
      const rgb = KIND_HLOD_RGB[b.k] || KIND_HLOD_RGB[0];
      hlodBlocks.push({
        cx: b.cx, cz: b.cz, w: Math.max(4, Math.min(120, b.ow ?? b.w)), d: Math.max(4, Math.min(120, b.od ?? b.d)),
        yaw: b.yaw ?? 0, h: b.h, r: rgb[0], g: rgb[1], b: rgb[2], kind: b.k,
      });
    }
  }

  const hlodBuf = chunkFmt.encodeHLOD(hlodBlocks);
  fs.writeFileSync(path.join(OUT_DIR, 'hlod.bin'), Buffer.from(hlodBuf));
  // [BLDG-C21b] HLOD 블록 색을 워커 외벽 규칙(해시,팔레트,절차적 유리)으로 다시 굽는다(5차 재리뷰 nit 1). recolor는 색만 바꿈(블록 수,크기 불변)
  //, [BLDG-A5ac] 단 C30b의 hlod-add-tall이 그 앞에서 블록을 더하므로 manifest hlod 값은 hlodBuf가 아니라 최종 파일 크기(hlodFinalBytes)로 씀
  //   워커 팔레트,유리 판정을 바꾸면 이 컴파일러 없이 node scripts/recolor-hlod.mjs 만 다시 돌리면 됨
  // [BLDG-C30b] 그 전에 h≥40m 건물을 블록으로 덧붙인다(청크당 상위 8동만이면 고층 단지가 Mid→HLOD 전환에서 듬성해짐, C30 측정).
  //   순서 고정: hlod-add-tall.mjs(블록 추가, 크기 바뀜) → recolor-hlod.mjs(색만). manifest의 hlod 크기는 아래에서 최종 파일로 잰다.
  execFileSync(process.execPath, [path.join(path.dirname(new URL(import.meta.url).pathname), 'hlod-add-tall.mjs'), '--dir', OUT_DIR], { stdio: 'inherit' });
  execFileSync(process.execPath, [path.join(path.dirname(new URL(import.meta.url).pathname), 'recolor-hlod.mjs'), '--dir', OUT_DIR], { stdio: 'inherit' });
  const hlodFinalBytes = fs.statSync(path.join(OUT_DIR, 'hlod.bin')).size, hlodFinalBlocks = (hlodFinalBytes - 12) / 24; // [BLDG-C30b] 헤더 12B + 블록 24B

  // 25개 자치구 실제 상가 한글 간판 컴파일
  const SHOP_CAT = { food: 0, retail: 1, medical: 2, edu: 3, service: 4, etc: 5 };
  const byChunkSigns = new Map();
  const allShopRecords = [
    ...readJsonShards(path.join(CACHE_DIR, 'shops')),
    ...readJsonShards(path.join(CACHE_DIR, 'overture/places_commerce')),
  ];
  for (const s of allShopRecords) {
    const lon = Number(s.lon ?? s[3]), lat = Number(s.lat ?? s[4]);
    const name = s.name ?? s.bizesNm ?? s[0];
    const flr = String(s.floor ?? s.flrNo ?? s[6] ?? '');
    if (!name || !Number.isFinite(lon) || !Number.isFinite(lat)) continue;
    if (flr && !/^(1|1층|B1|지상1)?$/.test(flr)) continue;
    const [wx, wz] = toXZ(lat, lon);
    const [tx, tz] = chunkFmt.chunkCoords(wx, wz);
    const key = chunkFmt.chunkKey(tx, tz);
    if (!chunkIndex[key]) continue;
    const rawCat = String(s.cat ?? s.indsMclsNm ?? s[1] ?? '');
    const cat = SHOP_CAT[rawCat] ?? (/음식|카페|커피|식당|치킨|분식|베이커리/.test(rawCat) ? 0 : /소매|편의점|마트|약국/.test(rawCat) ? 1 : /의원|병원|치과|한의원/.test(rawCat) ? 2 : /학원|교육|교습/.test(rawCat) ? 3 : 4);
    let arr = byChunkSigns.get(key);
    if (!arr) byChunkSigns.set(key, arr = []);
    arr.push({ x: wx, z: wz, cat, name });
  }

  const lmSignExcl = (SEOUL_HERO_LANDMARKS || []).filter(l => !l.zone).map(l => heroLandmarkExclusion(l, lon => (lon - LON0) * KX, lat => -(lat - LAT0) * KZ));
  let totalSigns = 0, signChunks = 0;
  for (const [key, list] of byChunkSigns) {
    const ch = chunks.get(key);
    const picked = [];
    for (const s of list) {
      if (picked.length >= 28) break;
      let tooClose = false;
      for (const p of picked) if (Math.hypot(p[0] - s.x, p[1] - s.z) < 7.5) { tooClose = true; break; }
      if (tooClose) continue;
      let excl = false;
      for (const cp of campusPolys) { if (s.x >= cp.x0 && s.x <= cp.x1 && s.z >= cp.z0 && s.z <= cp.z1 && pipFlat(s.x, s.z, cp.poly)) { excl = true; break; } }
      if (!excl) for (const lm of lmSignExcl) if (inHeroLandmarkExclusion(lm, s.x, s.z)) { excl = true; break; }
      if (excl) continue;
      let nearBldg = false;
      for (let dx = -1; dx <= 1 && !nearBldg; dx++) for (let dz = -1; dz <= 1 && !nearBldg; dz++) {
        const nb = chunks.get(chunkFmt.chunkKey(ch.tx + dx, ch.tz + dz));
        if (!nb) continue;
        for (const b of nb.buildings) {
          const hw = (b.w || 16) * 0.5, hd = (b.d || 16) * 0.5;
          if (Math.hypot(Math.max(0, Math.abs(s.x - b.cx) - hw), Math.max(0, Math.abs(s.z - b.cz) - hd)) <= 16) { nearBldg = true; break; }
        }
      }
      if (!nearBldg) continue;
      let bestD = 32, rx = s.x, rz = s.z + 1;
      for (const r of ch.roads) {
        if (r.c > 5) continue;
        const P = r.pts;
        for (let i = 0; i + 3 < P.length; i += 2) {
          const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3];
          const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
          const t = Math.max(0, Math.min(1, L ? ((s.x - ax) * dx + (s.z - az) * dz) / L : 0));
          const px = ax + t * dx, pz = az + t * dz;
          const d = Math.hypot(px - s.x, pz - s.z);
          if (d < bestD) { bestD = d; rx = px; rz = pz; }
        }
      }
      if (bestD >= 32) continue;
      const yaw = Math.atan2(rx - s.x, rz - s.z);
      const pull = Math.min(2.5, Math.max(0, bestD - 4.5));
      picked.push([Math.round((s.x + Math.sin(yaw) * pull) * 10) / 10, Math.round((s.z + Math.cos(yaw) * pull) * 10) / 10, Math.round(yaw * 100), s.cat, s.name]);
    }
    if (picked.length) {
      const sFile = `s_${ch.tx}_${ch.tz}.json`;
      fs.writeFileSync(path.join(OUT_DIR, sFile), JSON.stringify(picked));
      chunkIndex[key].sFile = sFile;
      chunkIndex[key].s = picked.length;
      totalSigns += picked.length;
      signChunks++;
    }
  }

  // 대표 장소 목록 (25개 자치구 중심 + Overture 주요 역/명소)
  const places = SEOUL_DISTRICTS.map(d => {
    const [x, z] = toXZ(d.lat, d.lon);
    return { name: d.name, kind: 'gu', x: Math.round(x), z: Math.round(z), lat: d.lat, lon: d.lon };
  });
  const [snuStnX, snuStnZ] = toXZ(37.4812, 126.9527);
  places.unshift({ name: '서울대입구', kind: 'station', x: Math.round(snuStnX), z: Math.round(snuStnZ), lat: 37.4812, lon: 126.9527 });

  const zones = campusPolys.map(cp => ({
    id: cp.id,
    name: cp.name,
    dataFile: `zones/${cp.id}.json`,
    origin: cp.doc.origin,
    loadRadius: cp.doc.loadRadius || 2500,
    files: [],
    poly: Array.from(cp.poly, v => Math.round(v * 10) / 10),
  }));

  const [stx, stz] = chunkFmt.chunkCoords(snuStnX, snuStnZ);
  let initial3x3Bytes = 0;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const meta = chunkIndex[chunkFmt.chunkKey(stx + dx, stz + dz)];
    if (meta) initial3x3Bytes += meta.bytes;
  }
  const tileBytesEach = 16 + DEM_N * DEM_N * 3;
  const initialTerrainBytes = overviewBuf.byteLength + 4 * tileBytesEach;
  const initialBootBytes = initial3x3Bytes + initialTerrainBytes + hlodFinalBytes;

  const manifest = {
    version: 1,
    worldId: 'seoul-world',
    title: '서울 오픈월드 RPG (25개 자치구 전역)',
    generated: new Date().toISOString(),
    chunkSize: CHUNK_SIZE,
    grid: G,
    origin: SEOUL_ORIGIN,
    boundary: [],
    terrain: {
      tiled: true,
      tileSize: TERRAIN_TILE_SIZE,
      cell: DEM_CELL,
      halo: DEM_HALO,
      overview: 'chunks/terrain_overview.bin',
      template: 'chunks/height_{tx}_{tz}.bin',
      tiles: terrainTiles,
    },
    hlod: { file: 'chunks/hlod.bin', blocks: hlodFinalBlocks, bytes: hlodFinalBytes },
    places,
    namedBuildings,
    mapRoads,
    zones,
    chunks: chunkIndex,
    stats: {
      districts: 25,
      chunkCount: chunks.size,
      buildings: keptB,
      roads: totalR,
      signs: totalSigns,
      signChunks,
      totalChunkBytes,
      hlodBytes: hlodFinalBytes,
      terrainTiles: terrainTiles.length,
      terrainOverviewBytes: overviewBuf.byteLength,
      totalTerrainBytes,
      initial3x3Bytes,
      initialTerrainBytes,
      initialBootBytes,
    },
  };

  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest));
  // [B71e] 리뷰 Q24 P1: 새 manifest 객체에는 playgrounds,playgroundsMeta가 없음 → 이 빌드가 쓴 청크,지형(피복 4 포함)으로 운동장 표를 바로 다시 구움
  //   (fix-dem-roads가 학교 마사토를 보강하면 거기서 한 번 더 구움). 실패하면 빌드 실패, 운동장 없는 manifest를 조용히 배포하지 않음
  execFileSync(process.execPath, [path.join(import.meta.dirname, 'build-playgrounds.mjs'), '--dir', OUT_DIR], { stdio: 'inherit' });
  execFileSync(process.execPath, [path.join(import.meta.dirname, 'build-seoul-bus-lanes.mjs'), '--dir', OUT_DIR], { stdio: 'inherit' });
  console.log(
    `[25gu DONE] ${chunks.size} chunks | ${keptB.toLocaleString()} buildings | ${totalR.toLocaleString()} road runs | ${totalSigns.toLocaleString()} signs | boot ${(initialBootBytes / 1024).toFixed(1)} KB | ${((Date.now() - t0) / 1000).toFixed(1)}s`
  );
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
