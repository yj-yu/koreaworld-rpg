// data/world.json + height.bin + cover.bin → public/chunks/manifest.json, c_{tx}_{tz}.bin, hlod.bin, terrain_overview.bin, height_{tx}_{tz}.bin
// 서울 25개 구 전역 확장을 위해 단일 거대 JSON/DEM을 500m 바이너리 청크, 원거리 HLOD, 2-Tier 타일형 DEM으로 컴파일한다.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import {
  CHUNK_SIZE, chunkCoords, chunkKey, encodeChunk, encodeHLOD,
  TERRAIN_TILE_SIZE, terrainTileCoords, terrainTileKey,
  encodeTerrainTile, encodeTerrainOverview,
  BFLAG_FILL, RFLAG_BRIDGE, RFLAG_ONEWAY, RFLAG_BUSLANE,
} from '../src/chunk-format.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion, overlapsHeroLandmark } from '../src/districts.js';
import './lib/world-static.mjs'; // [JS-DIET] SEOUL_HERO_LANDMARKS ← public/data/world-static.json

const DATA_DIR = fs.existsSync('data/world.json') ? 'data' : 'public/data';
const IN_WORLD = path.join(DATA_DIR, 'world.json');
const IN_HEIGHT = path.join(DATA_DIR, 'height.bin');
const IN_COVER = path.join(DATA_DIR, 'cover.bin');
const OUT_DIR = 'public/chunks';

if (!fs.existsSync(IN_WORLD) || !fs.existsSync(IN_HEIGHT) || !fs.existsSync(IN_COVER)) {
  console.error('Missing world/DEM inputs in', DATA_DIR, '- run migrate-origin.mjs or build-data.mjs first.');
  process.exit(1);
}

const t0 = Date.now();
const W = JSON.parse(fs.readFileSync(IN_WORLD, 'utf8'));
const existingManifest = path.join(OUT_DIR, 'manifest.json');
if (fs.existsSync(existingManifest)) {
  const existing = JSON.parse(fs.readFileSync(existingManifest, 'utf8'));
  const prior = existing.grid;
  const grid = W.grid;
  if (existing.stats?.districts === 25 && (
    grid.x0 > prior.x0 || grid.z0 > prior.z0 ||
    grid.x0 + (grid.nx - 1) * grid.cell < prior.x0 + (prior.nx - 1) * prior.cell ||
    grid.z0 + (grid.nz - 1) * grid.cell < prior.z0 + (prior.nz - 1) * prior.cell
  )) {
    console.error(`The grid in ${IN_WORLD} does not cover the existing Seoul dataset. Use scripts/build-seoul-25gu.mjs with the full city sources.`);
    process.exit(1);
  }
}
const hRaw = fs.readFileSync(IN_HEIGHT);
const cRaw = fs.readFileSync(IN_COVER);
const H16 = new Int16Array(hRaw.buffer, hRaw.byteOffset, hRaw.byteLength / 2);
const C8 = new Uint8Array(cRaw.buffer, cRaw.byteOffset, cRaw.byteLength);

// 기존 청크,타일 정리 (구 원점 잔여 파일 제거)
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

// ── 2-Tier 타일형 DEM 생성 (terrain_overview.bin + 1000m height_{tx}_{tz}.bin) ──
const G = W.grid;
const gX0 = G.x0, gZ0 = G.z0, gNx = G.nx, gNz = G.nz, gCell = G.cell || 10;
const gX1 = gX0 + (gNx - 1) * gCell;
const gZ1 = gZ0 + (gNz - 1) * gCell;

function sampleH(x, z) {
  const fx = Math.min(Math.max((x - gX0) / gCell, 0), gNx - 1.0001);
  const fz = Math.min(Math.max((z - gZ0) / gCell, 0), gNz - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const ha = H16[j * gNx + i] / 10;
  const hb = H16[j * gNx + i + 1] / 10;
  const hc = H16[(j + 1) * gNx + i] / 10;
  const hd = H16[(j + 1) * gNx + i + 1] / 10;
  return (ha * (1 - u) + hb * u) * (1 - v) + (hc * (1 - u) + hd * u) * v;
}

function sampleC(x, z) {
  const i = Math.min(gNx - 1, Math.max(0, Math.round((x - gX0) / gCell)));
  const j = Math.min(gNz - 1, Math.max(0, Math.round((z - gZ0) / gCell)));
  return C8[j * gNx + i];
}

// Tier 0: 저해상도 전역 지형 개요 (cell=80m)
const OV_CELL = 80;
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
const overviewBuf = encodeTerrainOverview({
  cell: OV_CELL, x0: gX0, z0: gZ0, nx: ovNx, nz: ovNz, heights: ovH, cover: ovC,
});
fs.writeFileSync(path.join(OUT_DIR, 'terrain_overview.bin'), Buffer.from(overviewBuf));

// Tier 1: 1000m 타일형 DEM (105x105, halo=2 = 20m, 33,091 B/tile)
const DEM_CELL = 10;
const DEM_HALO = 2;
const DEM_N = Math.round(TERRAIN_TILE_SIZE / DEM_CELL) + 1 + DEM_HALO * 2; // 105
const ttxMin = Math.floor(gX0 / TERRAIN_TILE_SIZE);
const ttxMax = Math.floor(gX1 / TERRAIN_TILE_SIZE);
const ttzMin = Math.floor(gZ0 / TERRAIN_TILE_SIZE);
const ttzMax = Math.floor(gZ1 / TERRAIN_TILE_SIZE);
const terrainTiles = [];
let totalTerrainBytes = 0;
const tileH = new Float32Array(DEM_N * DEM_N);
const tileC = new Uint8Array(DEM_N * DEM_N);

for (let tz = ttzMin; tz <= ttzMax; tz++) {
  for (let tx = ttxMin; tx <= ttxMax; tx++) {
    const baseX = tx * TERRAIN_TILE_SIZE - DEM_HALO * DEM_CELL;
    const baseZ = tz * TERRAIN_TILE_SIZE - DEM_HALO * DEM_CELL;
    for (let lj = 0; lj < DEM_N; lj++) {
      const z = baseZ + lj * DEM_CELL;
      for (let li = 0; li < DEM_N; li++) {
        const x = baseX + li * DEM_CELL;
        const idx = lj * DEM_N + li;
        tileH[idx] = sampleH(x, z);
        tileC[idx] = sampleC(x, z);
      }
    }
    const tBuf = encodeTerrainTile({
      tx, tz, cell: DEM_CELL, n: DEM_N, halo: DEM_HALO, heights: tileH, cover: tileC,
    });
    const tFile = `height_${tx}_${tz}.bin`;
    fs.writeFileSync(path.join(OUT_DIR, tFile), Buffer.from(tBuf));
    terrainTiles.push(terrainTileKey(tx, tz));
    totalTerrainBytes += tBuf.byteLength;
  }
}

const chunks = new Map();
const getChunk = (tx, tz) => {
  const k = chunkKey(tx, tz);
  let c = chunks.get(k);
  if (!c) { c = { tx, tz, buildings: [], roads: [], maxH: 0 }; chunks.set(k, c); }
  return c;
};

// 중앙 버스 전용 차로 이름 (향후 서울시 T-GIS OA-15537 데이터로 전역 자동 확장)
const BUS_ROADS = new Set(['관악로', '강남대로', '도산대로', '테헤란로', '동작대로', '시흥대로', '경인로', '양화로', '신촌로', '종로', '세종대로', '통일로', '도봉로', '망우로', '천호대로', '송파대로', '올림픽로', '여의대로', '한강대로']);
const rname = new Map(W.rn || []);
const bname = new Map(W.bn || []);
const namedBuildings = [];
const { lat: LAT0, lon: LON0, kx: KX, kz: KZ } = W.origin;
const lmExclusions = SEOUL_HERO_LANDMARKS.filter(l => !l.zone)
  .map(l => heroLandmarkExclusion(l, lon => (lon - LON0) * KX, lat => -(lat - LAT0) * KZ));

const addBuilding = (arr, isFill, idx) => {
  const h = arr[0], k = arr[1];
  const pts = arr.slice(2);
  const n = pts.length >> 1;
  if (n < 3) return;
  let cx = 0, cz = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i], z = pts[i + 1];
    cx += x; cz += z;
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  cx /= n; cz /= n;
  if (lmExclusions.some(lm => overlapsHeroLandmark(lm, cx, cz, pts, x0, z0, x1, z1))) return;
  const [tx, tz] = chunkCoords(cx, cz);
  const ch = getChunk(tx, tz);
  ch.buildings.push({ h, k, flags: isFill ? BFLAG_FILL : 0, pts, cx, cz, w: x1 - x0, d: z1 - z0 });
  if (h > ch.maxH) ch.maxH = h;
  if (!isFill && idx >= 0) {
    const nm = bname.get(idx);
    if (nm) namedBuildings.push([Math.round(cx), Math.round(cz), Math.round(h), nm]);
  }
};

W.b.forEach((a, i) => addBuilding(a, false, i));
(W.f || []).forEach(a => addBuilding(a, true, -1));

// 길 분할: 500m 청크 경계를 넘는 긴 도로는 세그먼트 구간별로 분할해 경계 팝인 방지
const mapRoads = [];
W.r.forEach((a, wi) => {
  const c = a[0], w = a[1], rawFlags = a[2];
  const nm = rname.get(wi);
  const flags =
    ((rawFlags & 1) ? RFLAG_BRIDGE : 0) |
    ((rawFlags & 2) ? RFLAG_ONEWAY : 0) |
    (BUS_ROADS.has(nm) ? RFLAG_BUSLANE : 0);
  const pts = a.slice(3);
  if (pts.length < 4) return;

  // 미니맵/큰지도용 간선~동네길(c <= 4) 및 하천(c === 8) 경량 개요 저장
  if (c <= 4 || c === 8) {
    const simp = [pts[0], pts[1]];
    let lx = pts[0], lz = pts[1];
    for (let i = 2; i < pts.length - 2; i += 2) {
      if (Math.hypot(pts[i] - lx, pts[i + 1] - lz) >= 18) {
        simp.push(pts[i], pts[i + 1]);
        lx = pts[i]; lz = pts[i + 1];
      }
    }
    simp.push(pts[pts.length - 2], pts[pts.length - 1]);
    mapRoads.push([c, Math.round(w * 10) / 10, ...simp.map(v => Math.round(v))]);
  }

  let run = [pts[0], pts[1]];
  let [curTx, curTz] = chunkCoords((pts[0] + pts[2]) * 0.5, (pts[1] + pts[3]) * 0.5);
  for (let i = 2; i < pts.length; i += 2) {
    const ax = pts[i - 2], az = pts[i - 1], bx = pts[i], bz = pts[i + 1];
    const [tx, tz] = chunkCoords((ax + bx) * 0.5, (az + bz) * 0.5);
    if (tx !== curTx || tz !== curTz) {
      if (run.length >= 4) getChunk(curTx, curTz).roads.push({ c, w, flags, pts: run });
      run = [ax, az, bx, bz];
      curTx = tx; curTz = tz;
    } else {
      run.push(bx, bz);
    }
  }
  if (run.length >= 4) getChunk(curTx, curTz).roads.push({ c, w, flags, pts: run });
});

// 원거리 HLOD (2.5km~15km 스카이라인): 청크별 대표 대형/고층 건물 최대 18개 추출
const KIND_HLOD_RGB = [
  [196, 192, 184], // 0 기타
  [222, 220, 212], // 1 아파트
  [184, 158, 140], // 2 주택,빌라
  [165, 186, 204], // 3 상업,업무
  [186, 174, 162], // 4 학교,대학
  [190, 178, 170], // 5 종교
  [164, 170, 178], // 6 공장,창고
  [196, 198, 204], // 7 공공
];

const hlodBlocks = [];
const chunkIndex = {};
let totalBytes = 0, totalB = 0, totalR = 0;

for (const [key, ch] of chunks) {
  const buf = encodeChunk(ch.tx, ch.tz, ch.buildings, ch.roads);
  const file = `c_${ch.tx}_${ch.tz}.bin`;
  fs.writeFileSync(path.join(OUT_DIR, file), Buffer.from(buf));
  chunkIndex[key] = {
    tx: ch.tx, tz: ch.tz, file,
    bytes: buf.byteLength,
    b: ch.buildings.length,
    r: ch.roads.length,
    maxH: Math.round(ch.maxH),
  };
  totalBytes += buf.byteLength;
  totalB += ch.buildings.length;
  totalR += ch.roads.length;

  // 스카이라인 중요도 순(부피 * 높이 가중치) 상위 18동 추출
  const ranked = ch.buildings
    .filter(b => b.h >= 11 && b.w * b.d >= 90)
    .sort((a, b) => (b.h * b.h * Math.sqrt(b.w * b.d)) - (a.h * a.h * Math.sqrt(a.w * a.d)))
    .slice(0, 18);
  for (const b of ranked) {
    const rgb = KIND_HLOD_RGB[b.k] || KIND_HLOD_RGB[0];
    hlodBlocks.push({
      cx: b.cx, cz: b.cz,
      w: Math.max(4, Math.min(120, b.w)),
      d: Math.max(4, Math.min(120, b.d)),
      h: b.h,
      r: rgb[0], g: rgb[1], b: rgb[2], kind: b.k,
    });
  }
}

const hlodBuf = encodeHLOD(hlodBlocks);
fs.writeFileSync(path.join(OUT_DIR, 'hlod.bin'), Buffer.from(hlodBuf));

// ── 실제 상가 간판 (raw/shops/shops.json → 청크별 s_{tx}_{tz}.json, 최대 32개/청크) ──
const SHOP_CAT = { food: 0, retail: 1, medical: 2, edu: 3, service: 4, etc: 5 };
const SHOPS_FILE = 'raw/shops/shops.json';
let totalSigns = 0, signChunks = 0;
if (fs.existsSync(SHOPS_FILE)) {
  const S = JSON.parse(fs.readFileSync(SHOPS_FILE, 'utf8'));
  const byChunk = new Map();
  for (const s of S.rows || []) {
    // 1층 또는 층수 미표기 상가 우선 (고층 오피스 제외)
    if (s.floor && !/^(1|1층|B1|지상1)?$/.test(s.floor)) continue;
    const x = (s.lon - LON0) * KX;
    const z = -(s.lat - LAT0) * KZ;
    const [tx, tz] = chunkCoords(x, z);
    const key = chunkKey(tx, tz);
    if (!chunkIndex[key]) continue;
    let arr = byChunk.get(key);
    if (!arr) byChunk.set(key, arr = []);
    arr.push({ x, z, cat: SHOP_CAT[s.cat] ?? 5, name: s.name });
  }

  for (const [key, list] of byChunk) {
    const ch = chunks.get(key);
    const picked = [];
    for (const s of list) {
      if (picked.length >= 32) break;
      // 간판 겹침 방지 (최소 7m 간격)
      let tooClose = false;
      for (const p of picked) if (Math.hypot(p[0] - s.x, p[1] - s.z) < 7) { tooClose = true; break; }
      if (tooClose) continue;
      let excl = false;
      for (const lm of lmExclusions) if (inHeroLandmarkExclusion(lm, s.x, s.z)) { excl = true; break; }
      if (excl) continue;
      let nearBldg = false;
      for (let dx = -1; dx <= 1 && !nearBldg; dx++) for (let dz = -1; dz <= 1 && !nearBldg; dz++) {
        const nb = chunks.get(chunkKey(ch.tx + dx, ch.tz + dz));
        if (!nb) continue;
        for (const b of nb.buildings) {
          const hw = (b.w || 16) * 0.5, hd = (b.d || 16) * 0.5;
          if (Math.hypot(Math.max(0, Math.abs(s.x - b.cx) - hw), Math.max(0, Math.abs(s.z - b.cz) - hd)) <= 16) { nearBldg = true; break; }
        }
      }
      if (!nearBldg) continue;

      // 가장 가까운 차도 방향을 바라보도록 yaw 계산
      let bestD = 32, rx = s.x, rz = s.z + 1;
      for (const r of ch.roads) {
        if (r.c > 5) continue;
        const P = r.pts;
        for (let i = 0; i + 3 < P.length; i += 2) {
          const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3];
          const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
          let t = L ? ((s.x - ax) * dx + (s.z - az) * dz) / L : 0;
          t = Math.max(0, Math.min(1, t));
          const px = ax + t * dx, pz = az + t * dz;
          const d = Math.hypot(px - s.x, pz - s.z);
          if (d < bestD) { bestD = d; rx = px; rz = pz; }
        }
      }
      if (bestD >= 32) continue; // 도로가 전혀 없는 곳은 간판 생략
      const yaw = Math.atan2(rx - s.x, rz - s.z);
      // 도로 쪽으로 약간 당겨 건물 외벽/보도 경계에 맞춤
      const pull = Math.min(2.5, Math.max(0, bestD - 4.5));
      const sx = s.x + Math.sin(yaw) * pull;
      const sz = s.z + Math.cos(yaw) * pull;
      picked.push([Math.round(sx * 10) / 10, Math.round(sz * 10) / 10, Math.round(yaw * 100), s.cat, s.name]);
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
  console.log(`  korean signs: ${totalSigns.toLocaleString()} real storefront signs across ${signChunks} chunks`);
}

// 특화 구역 GLB 목록 (기존 SNU 자동 등록, 향후 seoultech-rpg / UOS-rpg / knsu-rpg / 랜드마크 추가)
const zones = [];
if (W.snu) {
  const snuDir = 'public/snu';
  const localFiles = fs.existsSync(snuDir) ? fs.readdirSync(snuDir).filter(f => f.endsWith('.glb')).sort() : [];
  zones.push({
    id: 'snu',
    name: '서울대학교 관악캠퍼스',
    dir: 'snu',
    loadRadius: 2500,
    ...W.snu,
    files: process.env.REMOTE_ZONES ? (W.snu.files || []) : localFiles,
  });
}

// 초기 스폰(서울대입구) 3×3 청크 + 초기 DEM 타일 전송량 계산
const spawn = W.places.find(p => p.name === '서울대입구') || { x: 0, z: 0 };
const [stx, stz] = chunkCoords(spawn.x, spawn.z);
let initial3x3Bytes = 0;
const terrainTileSet = new Set(terrainTiles);
const initDemKeys = new Set();
for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
  const cx = stx + dx, cz = stz + dz;
  const meta = chunkIndex[chunkKey(cx, cz)];
  if (meta) initial3x3Bytes += meta.bytes;
  const tk = terrainTileKey(Math.floor(cx / 2), Math.floor(cz / 2));
  if (terrainTileSet.has(tk)) initDemKeys.add(tk);
}
const tileBytesEach = 16 + DEM_N * DEM_N * 3;
const initialTerrainBytes = overviewBuf.byteLength + initDemKeys.size * tileBytesEach;
const initialBootBytes = initial3x3Bytes + initialTerrainBytes + hlodBuf.byteLength;

if (initialBootBytes >= 8 * 1e6) {
  console.error(`Initial boot transfer ${(initialBootBytes / 1e6).toFixed(2)} MB exceeds 8 MB budget!`);
  process.exit(1);
}

const manifest = {
  version: 1,
  worldId: 'seoul-world',
  title: '서울 오픈월드 RPG',
  generated: new Date().toISOString(),
  chunkSize: CHUNK_SIZE,
  grid: W.grid,
  origin: W.origin,
  boundary: W.boundary,
  terrain: {
    tiled: true,
    tileSize: TERRAIN_TILE_SIZE,
    cell: DEM_CELL,
    halo: DEM_HALO,
    overview: 'chunks/terrain_overview.bin',
    template: 'chunks/height_{tx}_{tz}.bin',
    tiles: terrainTiles,
  },
  hlod: { file: 'chunks/hlod.bin', blocks: hlodBlocks.length, bytes: hlodBuf.byteLength },
  places: W.places,
  namedBuildings,
  mapRoads,
  zones,
  chunks: chunkIndex,
  stats: {
    chunkCount: chunks.size,
    buildings: totalB,
    roads: totalR,
    totalChunkBytes: totalBytes,
    hlodBytes: hlodBuf.byteLength,
    terrainTiles: terrainTiles.length,
    terrainOverviewBytes: overviewBuf.byteLength,
    totalTerrainBytes,
    initial3x3Bytes,
    initialTerrainBytes,
    initialBootBytes,
  },
};

const manifestJson = JSON.stringify(manifest);
fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), manifestJson);
// [B71e] 리뷰 Q24 P1: 새 manifest 객체에는 playgrounds,playgroundsMeta가 없음 → 이 빌드가 쓴 청크,지형(피복 4 포함)으로 운동장 표를 바로 다시 구움
// (fix-dem-roads가 학교 마사토를 보강하면 거기서 한 번 더 구움). 실패하면 빌드 실패 — 운동장 없는 manifest를 조용히 배포하지 않음
execFileSync(process.execPath, [path.join(import.meta.dirname, 'build-playgrounds.mjs'), '--dir', path.resolve(OUT_DIR)], { stdio: 'inherit' });

console.log(
  `Built ${chunks.size} chunks (${totalB.toLocaleString()} buildings, ${totalR.toLocaleString()} road runs) in ${Date.now() - t0}ms\n` +
  `  chunks total: ${(totalBytes / 1e6).toFixed(2)} MB (avg ${(totalBytes / chunks.size / 1024).toFixed(1)} KB/chunk)\n` +
  `  terrain DEM:  ${terrainTiles.length} tiles (${(totalTerrainBytes / 1e6).toFixed(2)} MB, ${(tileBytesEach / 1024).toFixed(1)} KB/tile) + overview ${(overviewBuf.byteLength / 1024).toFixed(1)} KB\n` +
  `  initial 3x3:  ${(initial3x3Bytes / 1024).toFixed(1)} KB chunks + ${(initialTerrainBytes / 1024).toFixed(1)} KB DEM (${initDemKeys.size} tiles + overview) = ${(initialBootBytes / 1024).toFixed(1)} KB boot\n` +
  `  hlod.bin:     ${(hlodBuf.byteLength / 1024).toFixed(1)} KB (${hlodBlocks.length} skyline blocks)\n` +
  `  manifest:     ${(manifestJson.length / 1024).toFixed(1)} KB`
);
