#!/usr/bin/env node
/**
 * fix-dem-roads.mjs
 *
 * 1) 고지대 우물형 수계 싱크홀(Upland `c3` Sinkholes) 보수:
 *    과거 build-seoul-25gu.mjs가 한강 수위(5.5m) 아래인 3.2m로 고지대 연못·분수까지
 *    일괄 굴착하면서 생긴 도심 절벽 싱크홀(시청 서측, 여의도공원 등)을 실제 강/호수
 *    (경계 최저지반 <= 14m)와 분리해 주변 지반 높이로 라플라스 보간 복원한다.
 * 2) 고층 건물 SRTM DSM 레이더 혹 + 주요 간선도로 바닥 평탄화:
 *    - 여의도(최대 115m DSM 혹)·잠실(40~67m)·강남 등 고층 빌딩(h >= 15m) 주변과
 *      주요 도로(c <= 3, !bridge)에서 SRTM 레이더 반사로 솟은 가짜 언덕(+6m 초과 혹)을
 *      형태학적 열기(Morphological Opening, r=160m/90m, 수계·산림 마스크)로 제거한다.
 *    - 주요 도로(c <= 3, !bridge) 코어(<= 6m)에 80m 가우시안 스무딩 + 22m 페이드 적용.
 *
 * Usage:
 *   node scripts/fix-dem-roads.mjs --dry-run
 *   node scripts/fix-dem-roads.mjs
 */

import fs from 'fs';
import path from 'path';
import {
  RFLAG_BRIDGE,
  decodeChunk,
  decodeTerrainTile,
  encodeTerrainTile,
  decodeTerrainOverview,
  encodeTerrainOverview,
} from '../src/chunk-format.js';
import { SEOUL_ORIGIN } from '../src/districts.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const CHUNK_DIR = path.join(ROOT, 'public/chunks');
const DRY_RUN = process.argv.includes('--dry-run');

function toAB(buf) {
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

// 1D sliding window min/max (monotonic deque, O(N))
function erode1D(src, n, stride, offset, r, out) {
  const dqIdx = new Int32Array(n);
  const dqVal = new Float32Array(n);
  let head = 0, tail = 0;
  for (let k = 0; k < n + r; k++) {
    if (k < n) {
      const v = src[offset + k * stride];
      while (tail > head && dqVal[tail - 1] >= v) tail--;
      dqIdx[tail] = k;
      dqVal[tail] = v;
      tail++;
    }
    const outIdx = k - r;
    if (outIdx >= 0) {
      if (dqIdx[head] < outIdx - r) head++;
      out[offset + outIdx * stride] = dqVal[head];
    }
  }
}

function dilate1D(src, n, stride, offset, r, out) {
  const dqIdx = new Int32Array(n);
  const dqVal = new Float32Array(n);
  let head = 0, tail = 0;
  for (let k = 0; k < n + r; k++) {
    if (k < n) {
      const v = src[offset + k * stride];
      while (tail > head && dqVal[tail - 1] <= v) tail--;
      dqIdx[tail] = k;
      dqVal[tail] = v;
      tail++;
    }
    const outIdx = k - r;
    if (outIdx >= 0) {
      if (dqIdx[head] < outIdx - r) head++;
      out[offset + outIdx * stride] = dqVal[head];
    }
  }
}

function morphOpening2D(grid, nx, nz, r) {
  const tmp1 = new Float32Array(grid.length);
  const tmp2 = new Float32Array(grid.length);
  for (let j = 0; j < nz; j++) erode1D(grid, nx, 1, j * nx, r, tmp1);
  for (let i = 0; i < nx; i++) erode1D(tmp1, nz, nx, i, r, tmp2);
  for (let j = 0; j < nz; j++) dilate1D(tmp2, nx, 1, j * nx, r, tmp1);
  for (let i = 0; i < nx; i++) dilate1D(tmp1, nz, nx, i, r, tmp2);
  return tmp2;
}

function boxBlur2D(src, nx, nz, rad) {
  const T = new Float32Array(src.length);
  for (let j = 0; j < nz; j++) {
    const row = j * nx;
    let s = 0;
    for (let i = -rad; i < nx + rad; i++) {
      if (i + rad >= 0 && i + rad < nx) s += src[row + i + rad];
      if (i - rad - 1 >= 0 && i - rad - 1 < nx) s -= src[row + i - rad - 1];
      if (i >= 0 && i < nx) T[row + i] = s;
    }
  }
  const U = new Float32Array(src.length);
  for (let i = 0; i < nx; i++) {
    let s = 0;
    for (let j = -rad; j < nz + rad; j++) {
      if (j + rad >= 0 && j + rad < nz) s += T[(j + rad) * nx + i];
      if (j - rad - 1 >= 0 && j - rad - 1 < nz) s -= T[(j - rad - 1) * nx + i];
      if (j >= 0 && j < nz) U[j * nx + i] = s;
    }
  }
  return U;
}

function main() {
  const t0 = Date.now();
  const tileFiles = fs.readdirSync(CHUNK_DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f)).sort();
  const tiles = [];
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  const CELL = 10;

  for (const f of tileFiles) {
    const raw = fs.readFileSync(path.join(CHUNK_DIR, f));
    const t = decodeTerrainTile(raw);
    tiles.push({ file: f, raw, t });
    minX = Math.min(minX, t.x0);
    minZ = Math.min(minZ, t.z0);
    maxX = Math.max(maxX, t.x0 + (t.n - 1) * t.cell);
    maxZ = Math.max(maxZ, t.z0 + (t.n - 1) * t.cell);
  }

  const nx = Math.round((maxX - minX) / CELL) + 1;
  const nz = Math.round((maxZ - minZ) / CELL) + 1;
  const totalCells = nx * nz;
  const H = new Float32Array(totalCells).fill(NaN);
  const C = new Uint8Array(totalCells);
  const Valid = new Uint8Array(totalCells);

  for (const { t } of tiles) {
    const ox = Math.round((t.x0 - minX) / CELL);
    const oz = Math.round((t.z0 - minZ) / CELL);
    for (let lj = 0; lj < t.n; lj++) {
      const gj = oz + lj;
      for (let li = 0; li < t.n; li++) {
        const gi = ox + li;
        const gq = gj * nx + gi;
        const lq = lj * t.n + li;
        const inCore = li >= t.halo && li < t.n - t.halo && lj >= t.halo && lj < t.n - t.halo;
        if (!Valid[gq] || inCore) {
          H[gq] = t.heights[lq];
          C[gq] = t.cover[lq];
          Valid[gq] = 1;
        }
      }
    }
  }
  for (let q = 0; q < totalCells; q++) if (!Valid[q]) H[q] = 18.0;

  console.log(`[dem-fix] Global grid ${nx}x${nz} (${tiles.length} tiles, ${(Date.now() - t0)}ms)`);

  // ── 1) 고지대 우물형 수계 싱크홀 복구 (c === 3 && H <= 4.5m && 인접 비수계 최저 > 14m) ──
  const visited = new Uint8Array(totalCells);
  const sinkMask = new Uint8Array(totalCells);
  const queue = new Int32Array(totalCells);
  let sinkComps = 0, sinkCells = 0, riverComps = 0, riverCells = 0;

  for (let start = 0; start < totalCells; start++) {
    if (!Valid[start] || visited[start] || C[start] !== 3 || H[start] > 4.5) continue;
    let qh = 0, qt = 0;
    queue[qt++] = start;
    visited[start] = 1;
    const comp = [];
    let minBoundaryH = Infinity;
    let boundaryCount = 0;

    while (qh < qt) {
      const q = queue[qh++];
      comp.push(q);
      const gi = q % nx, gj = (q / nx) | 0;
      const nbrs = [
        gi > 0 ? q - 1 : -1,
        gi + 1 < nx ? q + 1 : -1,
        gj > 0 ? q - nx : -1,
        gj + 1 < nz ? q + nx : -1,
      ];
      for (const nq of nbrs) {
        if (nq < 0 || !Valid[nq]) continue;
        if (C[nq] === 3 && H[nq] <= 4.5) {
          if (!visited[nq]) {
            visited[nq] = 1;
            queue[qt++] = nq;
          }
        } else if (C[nq] !== 3) {
          boundaryCount++;
          if (H[nq] < minBoundaryH) minBoundaryH = H[nq];
        }
      }
    }

    if (boundaryCount > 0 && minBoundaryH > 14.0) {
      sinkComps++;
      sinkCells += comp.length;
      for (const q of comp) sinkMask[q] = 1;
    } else {
      riverComps++;
      riverCells += comp.length;
    }
  }

  if (sinkCells > 0) {
    const fixed = new Float32Array(H);
    const sinkList = [];
    for (let q = 0; q < totalCells; q++) if (sinkMask[q]) sinkList.push(q);
    for (const q of sinkList) {
      const gi = q % nx, gj = (q / nx) | 0;
      let s = 0, c = 0;
      for (let rad = 1; rad <= 12 && c === 0; rad++) {
        for (let dj = -rad; dj <= rad; dj++) for (let di = -rad; di <= rad; di++) {
          const ii = gi + di, jj = gj + dj;
          if (ii < 0 || ii >= nx || jj < 0 || jj >= nz) continue;
          const nq = jj * nx + ii;
          if (Valid[nq] && !sinkMask[nq] && C[nq] !== 3) { s += H[nq]; c++; }
        }
      }
      fixed[q] = c > 0 ? s / c : 20.0;
    }
    const scratch = new Float32Array(sinkList.length);
    for (let iter = 0; iter < 24; iter++) {
      for (let idx = 0; idx < sinkList.length; idx++) {
        const q = sinkList[idx];
        const gi = q % nx, gj = (q / nx) | 0;
        let s = 0, c = 0;
        if (gi > 0 && Valid[q - 1]) { s += fixed[q - 1]; c++; }
        if (gi + 1 < nx && Valid[q + 1]) { s += fixed[q + 1]; c++; }
        if (gj > 0 && Valid[q - nx]) { s += fixed[q - nx]; c++; }
        if (gj + 1 < nz && Valid[q + nx]) { s += fixed[q + nx]; c++; }
        scratch[idx] = c > 0 ? s / c : fixed[q];
      }
      for (let idx = 0; idx < sinkList.length; idx++) fixed[sinkList[idx]] = scratch[idx];
    }
    for (const q of sinkList) H[q] = fixed[q];
  }
  console.log(`[dem-fix] Water components: kept low rivers=${riverComps} (${riverCells} cells), repaired upland sinkholes=${sinkComps} (${sinkCells} cells)`);

  // ── 2) 모든 청크 도로(c<=3 주요 도로 + c<=4 보조 도로) + 고층 빌딩(h>=15m) 주변 SRTM 마스크 ──
  const R = new Float32Array(totalCells).fill(Infinity);
  const RUrban = new Float32Array(totalCells).fill(Infinity);
  const TallMask = new Uint8Array(totalCells);
  const chunkFiles = fs.readdirSync(CHUNK_DIR).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f));
  let roadCount = 0, tallCount = 0;

  for (const f of chunkFiles) {
    const ch = decodeChunk(toAB(fs.readFileSync(path.join(CHUNK_DIR, f))));
    for (const b of ch.buildings) {
      if (b.h < 15) continue;
      tallCount++;
      const rad = Math.max(b.w, b.d) * 0.5 + 70;
      const i0 = Math.max(0, Math.floor((b.cx - rad - minX) / CELL));
      const i1 = Math.min(nx - 1, Math.ceil((b.cx + rad - minX) / CELL));
      const j0 = Math.max(0, Math.floor((b.cz - rad - minZ) / CELL));
      const j1 = Math.min(nz - 1, Math.ceil((b.cz + rad - minZ) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        TallMask[j * nx + i] = 1;
      }
    }
    for (const r of ch.roads) {
      if (r.c > 4 || (r.flags & RFLAG_BRIDGE)) continue;
      const isMajor = r.c <= 3;
      if (isMajor) roadCount++;
      const P = r.pts;
      const pad = r.w * 0.5 + 32;
      for (let k = 0; k + 3 < P.length; k += 2) {
        const ax = P[k], az = P[k + 1], bx = P[k + 2], bz = P[k + 3];
        const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - pad - minX) / CELL));
        const i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + pad - minX) / CELL));
        const j0 = Math.max(0, Math.floor((Math.min(az, bz) - pad - minZ) / CELL));
        const j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + pad - minZ) / CELL));
        const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
        for (let j = j0; j <= j1; j++) {
          const z = minZ + j * CELL;
          for (let i = i0; i <= i1; i++) {
            const x = minX + i * CELL;
            let t = ((x - ax) * dx + (z - az) * dz) / L;
            if (t < 0) t = 0; else if (t > 1) t = 1;
            const d = Math.hypot(x - ax - t * dx, z - az - t * dz) - r.w * 0.5;
            const q = j * nx + i;
            if (d < RUrban[q]) RUrban[q] = d;
            if (isMajor && d < R[q]) R[q] = d;
          }
        }
      }
    }
  }
  console.log(`[dem-fix] Mapped ${roadCount} major roads + ${tallCount} tall buildings (${(Date.now() - t0)}ms)`);

  // 2a) Morphological Opening (r=90m 도로용 + r=160m 고층 슈퍼블록용)
  //     수계(C===3), 산림(C===2)은 침식 기준에서 제외해 강물·자연산 지형이 깎이지 않게 함
  const maskedForErode = new Float32Array(totalCells);
  for (let q = 0; q < totalCells; q++) {
    maskedForErode[q] = (!Valid[q] || C[q] === 3 || C[q] === 2) ? 1e6 : H[q];
  }
  const open90 = morphOpening2D(maskedForErode, nx, nz, 9);
  const open160 = morphOpening2D(maskedForErode, nx, nz, 16);

  // 고층 빌딩 밀집지·도로 위 양(+)의 SRTM 건물 반사 혹 제거 (구획 경계 단차 없이 전역 비산림/비수계 도시 지형 적용)
  let spikeCells = 0, maxSpikeDrop = 0;
  for (let q = 0; q < totalCells; q++) {
    if (!Valid[q] || C[q] === 3 || C[q] === 2) continue;
    const inRoad = R[q] <= 30;
    const inUrban = TallMask[q] === 1 || RUrban[q] <= 24;

    let nextH = H[q];
    if (inRoad || inUrban) {
      let targetBase = open90[q];
      if (Number.isFinite(open160[q]) && open160[q] < 5000 && H[q] - open160[q] > 6.0) {
        targetBase = open160[q];
      }
      if (Number.isFinite(targetBase) && targetBase < 5000) {
        const excess = nextH - targetBase;
        const thresh = inRoad ? 2.5 : 5.5;
        if (excess > thresh) {
          const w = inRoad ? (R[q] <= 8 ? 1.0 : Math.max(0, 1 - (R[q] - 8) / 22)) : 0.92;
          nextH -= (excess - (inRoad ? 1.5 : 2.5)) * w;
        }
      }
    } else if (Number.isFinite(open160[q]) && open160[q] < 5000) {
      // 도로·건물 마스킹 바깥 광장/단지 공터에 남은 +9m 이상 대형 DSM 돌출 혹도 경계 단차 없이 복원
      const excess160 = nextH - open160[q];
      if (excess160 > 9.0) {
        nextH -= (excess160 - 4.0) * 0.9;
      }
    }

    const drop = H[q] - nextH;
    if (drop > 0.5) spikeCells++;
    if (drop > maxSpikeDrop) maxSpikeDrop = drop;
    H[q] = nextH;
  }
  console.log(`[dem-fix] DSM opening despike: ${spikeCells} urban/road cells >0.5m (max drop ${maxSpikeDrop.toFixed(1)}m)`);

  // 2b) 주요 도로(R <= 6m, C !== 3 && C !== 7) 가우시안 2회 분리 평균(≈ 80m 반경) + 22m 주변 블렌드
  const S = new Float32Array(totalCells);
  const N = new Float32Array(totalCells);
  for (let q = 0; q < totalCells; q++) {
    if (Valid[q] && R[q] <= 6 && C[q] !== 3 && C[q] !== 7) {
      S[q] = H[q];
      N[q] = 1;
    }
  }
  const s1 = boxBlur2D(boxBlur2D(S, nx, nz, 4), nx, nz, 4);
  const n1 = boxBlur2D(boxBlur2D(N, nx, nz, 4), nx, nz, 4);
  let roadSmoothed = 0, maxRoadDelta = 0;
  for (let q = 0; q < totalCells; q++) {
    if (!Valid[q] || R[q] > 28 || C[q] === 3 || C[q] === 7 || n1[q] < 1) continue;
    const target = s1[q] / n1[q];
    const w = R[q] <= 6 ? 1.0 : 1.0 - (R[q] - 6) / 22;
    const d = (target - H[q]) * w;
    H[q] += d;
    if (Math.abs(d) > 0.5) roadSmoothed++;
    if (Math.abs(d) > maxRoadDelta) maxRoadDelta = Math.abs(d);
  }
  console.log(`[dem-fix] Road grade smooth: ${roadSmoothed} cells >0.5m (max ${maxRoadDelta.toFixed(1)}m)`);

  // 샘플 진단 출력
  const KX = 111320 * Math.cos(SEOUL_ORIGIN.lat * Math.PI / 180), KZ = 110540;
  const toXZ = (lat, lon) => [(lon - SEOUL_ORIGIN.lon) * KX, (SEOUL_ORIGIN.lat - lat) * KZ];
  const sampleGrid = (x, z) => {
    const i = Math.max(0, Math.min(nx - 1, Math.round((x - minX) / CELL)));
    const j = Math.max(0, Math.min(nz - 1, Math.round((z - minZ) / CELL)));
    return +H[j * nx + i].toFixed(1);
  };
  for (const [label, lat, lon] of [
    ['Jamsil_Stn', 37.5133, 127.1001],
    ['Yeouido_Park_Ave', 37.5240, 126.9235],
    ['IFC_Parc1', 37.5256, 126.9255],
    ['Yeouido_East', 37.5236, 126.9269],
    ['CityHall_Pond_W', 37.5659, 126.9756],
    ['Namsan_Summit', 37.5512, 126.9882],
    ['Gwanak_SNU_Gate', 37.4660, 126.9482],
  ]) {
    const [cx, cz] = toXZ(lat, lon);
    const ew = [];
    for (let d = -80; d <= 80; d += 20) ew.push(sampleGrid(cx + d, cz));
    console.log(`  [${label}] center=${sampleGrid(cx, cz)}m | EW(-80..+80): ${ew.join(', ')}`);
  }

  if (DRY_RUN) {
    console.log('[dem-fix] --dry-run complete (no files modified).');
    return;
  }

  // ── 3) 모든 869개 DEM 타일 재슬라이싱 (변경분만 저장) ──
  let updatedTiles = 0;
  for (const { file, raw, t } of tiles) {
    const ox = Math.round((t.x0 - minX) / CELL);
    const oz = Math.round((t.z0 - minZ) / CELL);
    const newH = new Float32Array(t.n * t.n);
    for (let lj = 0; lj < t.n; lj++) {
      const gj = oz + lj;
      for (let li = 0; li < t.n; li++) {
        const gi = ox + li;
        newH[lj * t.n + li] = H[gj * nx + gi];
      }
    }
    const buf = Buffer.from(encodeTerrainTile({
      tx: t.tx, tz: t.tz, cell: t.cell, n: t.n, halo: t.halo, heights: newH, cover: t.cover,
    }));
    if (!buf.equals(raw)) {
      fs.writeFileSync(path.join(CHUNK_DIR, file), buf);
      updatedTiles++;
    }
  }

  // ── 4) terrain_overview.bin 동기화 ──
  const ovPath = path.join(CHUNK_DIR, 'terrain_overview.bin');
  const ovRaw = fs.readFileSync(ovPath);
  const ov = decodeTerrainOverview(toAB(ovRaw));
  const newOvH = new Float32Array(ov.nx * ov.nz);
  for (let j = 0; j < ov.nz; j++) {
    const z = ov.z0 + j * ov.cell;
    const fz = Math.min(Math.max((z - minZ) / CELL, 0), nz - 1.0001);
    const gj = Math.floor(fz), v = fz - gj;
    for (let i = 0; i < ov.nx; i++) {
      const x = ov.x0 + i * ov.cell;
      const fx = Math.min(Math.max((x - minX) / CELL, 0), nx - 1.0001);
      const gi = Math.floor(fx), u = fx - gi;
      const ha = H[gj * nx + gi], hb = H[gj * nx + gi + 1];
      const hc = H[(gj + 1) * nx + gi], hd = H[(gj + 1) * nx + gi + 1];
      newOvH[j * ov.nx + i] = (ha * (1 - u) + hb * u) * (1 - v) + (hc * (1 - u) + hd * u) * v;
    }
  }
  const ovOut = Buffer.from(encodeTerrainOverview({
    cell: ov.cell, x0: ov.x0, z0: ov.z0, nx: ov.nx, nz: ov.nz, heights: newOvH, cover: ov.cover,
  }));
  fs.writeFileSync(ovPath, ovOut);

  console.log(`[dem-fix DONE] Updated ${updatedTiles}/${tiles.length} DEM tiles + terrain_overview.bin in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

main();
