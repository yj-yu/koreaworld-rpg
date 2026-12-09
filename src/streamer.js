import { WINDOW_LIGHT_RATES } from './night-windows.js';
// 3-Tier LOD 바이너리 청크 + 2-Tier 타일형 DEM 스트리머 + Web Worker 풀 + 프레임 예산 GPU 커밋 큐 + AbortController 선점
import * as THREE from './three-ns.js';
import {
  CHUNK_SIZE, chunkCoords, chunkKey, decodeHLOD,
  TERRAIN_TILE_SIZE, terrainTileCoords, terrainTileKey,
  decodeTerrainTile, decodeTerrainOverview, COVER_COL, groundMottle, ROOF_PALETTE, rnd,
} from './chunk-format.js';
import { buildSignChunkMesh, createSignChunkTask } from './signs.js';
import { SEOUL_HERO_LANDMARKS, SEOUL_ORIGIN } from './districts.js';
import { disposeObject3D } from './zero-hitch.js';
import { HAN_BRIDGE_PACKED, bridgeSurfaceAt, bridgeCeilAt, pushBridgeWalls } from './han-geo.js'; // [JS-DIET-2] 부팅 시 han-river.json에서 주입된 live binding
import { loadGlbGeometries } from './glb-lite.js';
const { hypot: Mhypot, min: Mmin, floor: Mfloor, round: Mround, max: Mmax, PI: MPI, sin: Msin, cos: Mcos, abs: Mabs } = Math; // [BLDG-A36b] Math 별칭(같은 내장 함수·상수 — 출력 동일, gzip 절감) · [BLDG-A37] max·PI 추가(조합 실측)

const ASSET_BASE = (import.meta.env?.VITE_ASSET_BASE_URL || '').replace(/\/+$/, '');
export const assetUrl = p => {
  if (!p || /^https?:\/\//i.test(p)) return p;
  const clean = String(p).replace(/^\/+/, '');
  return ASSET_BASE ? ASSET_BASE + '/' + clean : clean;
};

let G = null;
let OV = null;
const terrainDataCache = new Map(); // key -> decoded HDEM tile (LRU)
const terrainDataByNum = new Map(); // signed integer key for Seoul tile coordinates
const terrainNumberKey = (tx, tz) => tx * 65536 + tz;
const MAX_TERRAIN_DATA_CACHE = 48;
let lastTerrainTx = 1e9, lastTerrainTz = 1e9, lastTerrainTile = null;

function clearTerrainCaches() {
  terrainDataCache.clear();
  terrainDataByNum.clear();
  lastTerrainTx = 1e9;
  lastTerrainTz = 1e9;
  lastTerrainTile = null;
}

function getCachedTerrainTile(x, z) {
  const tx = Mfloor(x / TERRAIN_TILE_SIZE);
  const tz = Mfloor(z / TERRAIN_TILE_SIZE);
  if (tx === lastTerrainTx && tz === lastTerrainTz) return lastTerrainTile;
  const tile = terrainDataByNum.get(terrainNumberKey(tx, tz));
  if (tile) {
    lastTerrainTx = tx;
    lastTerrainTz = tz;
    lastTerrainTile = tile;
  }
  return tile;
}

export function initTerrainOverview(grid, overviewBuf) {
  G = grid;
  OV = decodeTerrainOverview(overviewBuf);
  clearTerrainCaches();
}

export const getTerrainOverview = () => OV;

function sampleTriHeight(H, nx, nz, x0, z0, cell, x, z) {
  let fx = (x - x0) / cell, fz = (z - z0) / cell;
  fx = Mmin(Mmax(fx, 0), nx - 1.0001);
  fz = Mmin(Mmax(fz, 0), nz - 1.0001);
  const i = Mfloor(fx), j = Mfloor(fz), u = fx - i, v = fz - j;
  const ha = H[j * nx + i], hb = H[j * nx + i + 1], hc = H[(j + 1) * nx + i], hd = H[(j + 1) * nx + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
}

export function heightAt(x, z) {
  return readTerrainHeight(x, z);
}

function readTerrainHeight(x, z, output, index) {
  const tile = getCachedTerrainTile(x, z);
  let height = 0;
  if (tile && x >= tile.x0 && z >= tile.z0 && x <= tile.x0 + (tile.n - 1.0001) * tile.cell && z <= tile.z0 + (tile.n - 1.0001) * tile.cell) {
    height = sampleTriHeight(tile.heights, tile.n, tile.n, tile.x0, tile.z0, tile.cell, x, z);
  } else if (OV) {
    height = sampleTriHeight(OV.heights, OV.nx, OV.nz, OV.x0, OV.z0, OV.cell, x, z);
  }
  if (output) { output[index] = height; return; }
  return height;
}

// In-place sampling. The first two slots become the heights of the two input XZ pairs.
export function sampleTerrainPair(pair) {
  readTerrainHeight(pair[0], pair[1], pair, 0);
  readTerrainHeight(pair[2], pair[3], pair, 1);
}

export function coverAt(x, z) {
  const tile = getCachedTerrainTile(x, z);
  if (tile) {
    const i = Mround((x - tile.x0) / tile.cell), j = Mround((z - tile.z0) / tile.cell);
    if (i >= 0 && j >= 0 && i < tile.n && j < tile.n) return tile.cover[j * tile.n + i];
  }
  if (OV) {
    const i = Mround((x - OV.x0) / OV.cell), j = Mround((z - OV.z0) / OV.cell);
    return i < 0 || j < 0 || i >= OV.nx || j >= OV.nz ? 0 : OV.cover[j * OV.nx + i];
  }
  return 0;
}

export const bounds = () => ({ x0: G.x0, z0: G.z0, x1: G.x0 + (G.nx - 1) * G.cell, z1: G.z0 + (G.nz - 1) * G.cell });

// [BLDG-A35b] 묶인 파라펫 띠(in, pts에 사각형 4점씩)를 예전 띠 항목들로 펼침 — 처음 쓸 때 한 번 펼쳐 그 객체에 캐시(q, 메인 스레드에서만: 워커→메인 복제는 묶인 채), 그 밖은 재사용 1칸 배열(할당 없음).
//   펼친 항목은 예전 띠 객체와 필드·순서가 같아 push·roofAt 판정 본문과 다각형 소비자(지하철 역 여유·소품 건물 목록 — Q22 P2)가 예전 입력을 그대로 봄. 쓰는 쪽은 결과 배열을 곧바로 순회만(1칸 배열 재사용)
const _one = [null];
export const quadsOf = B => B.in ? B.q ||= Array.from({ length: B.pts.length / 8 }, (_, i) => ({ ...B, pts: B.pts.slice(i * 8, i * 8 + 8) })) : (_one[0] = B, _one);
export function pointInPoly(x, z, flat) {
  let c = false; const n = flat.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = flat[i * 2], zi = flat[i * 2 + 1], xj = flat[j * 2], zj = flat[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// [BLDG-A46] rnd = chunk-format rnd(s 기본 0 → s·83492791 = 0, XOR 0은 그대로 — 본문 동일). 이 파일 안 사용처(지터)는 import 바인딩으로 씀(export {x} from 함정 회피)
export { rnd };

// ── 원거리 개요 지형 스커트 (단일 1 Draw Call, 로드된 10m 고해상도 타일 영역은 인덱스 마스킹으로 관통 원천 차단) ──
let _overviewRef = null;

function setOverviewTileMasked(tx, tz, masked) {
  const ov = _overviewRef;
  if (!ov) return;
  const k = terrainNumberKey(tx, tz);
  if (masked ? ov.masked.has(k) : !ov.masked.has(k)) return;
  masked ? ov.masked.add(k) : ov.masked.delete(k);
  const { idx, baseIdx, nx, nz, x0, z0, cell, idxAttr } = ov;
  const i0 = Mmax(0, Mround((tx * TERRAIN_TILE_SIZE - x0) / cell));
  const i1 = Mmin(nx - 1, Mround(((tx + 1) * TERRAIN_TILE_SIZE - x0) / cell));
  const j0 = Mmax(0, Mround((tz * TERRAIN_TILE_SIZE - z0) / cell));
  const j1 = Mmin(nz - 1, Mround(((tz + 1) * TERRAIN_TILE_SIZE - z0) / cell));
  for (let j = j0; j < j1; j++) {
    const row = (j * (nx - 1) + i0) * 6, len = (i1 - i0) * 6;
    if (masked) idx.fill(0, row, row + len);
    else idx.set(baseIdx.subarray(row, row + len), row);
  }
  idxAttr.needsUpdate = true;
}

export function buildTerrainOverview(scene) {
  if (!OV) return null;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.02, envMapIntensity: 0.22 });
  installTerrainDetail(mat);
  const { nx, nz, x0, z0, cell, heights: H, cover: CV } = OV;
  const pos = new Float32Array(nx * nz * 3);
  const col = new Float32Array(nx * nz * 3);
  const DEPRESS = 1.5;
  const gc = [0, 0, 0];

  const wh = q => CV[q] === 3 && H[q] < 5.8 ? Mmin(H[q], 3.2) : H[q];
  let k = 0;
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++, k++) {
      const q = j * nx + i;
      const y = wh(q);
      pos[k * 3] = x0 + i * cell;
      pos[k * 3 + 1] = y - DEPRESS;
      pos[k * 3 + 2] = z0 + j * cell;
      const cv = CV[q];
      const c = COVER_COL[cv] || COVER_COL[0];
      const sx = wh(j * nx + Mmin(i + 1, nx - 1)) - wh(j * nx + Mmax(i - 1, 0));
      const sz = wh(Mmin(j + 1, nz - 1) * nx + i) - wh(Mmax(j - 1, 0) * nx + i);
      const slope = Mhypot(sx, sz) / (2 * cell);
      const rock = cv === 1 ? Mmax(0, Mmin(1, (slope - 0.55) * 2.2 + (y - 450) / 300)) : 0;
      const jit = cv === 3 ? 1 : 0.94 + rnd(i, j) * 0.12;
      gc[0] = c[0]; gc[1] = c[1]; gc[2] = c[2];
      groundMottle(cv, x0 + i * cell, z0 + j * cell, gc);
      for (let m = 0; m < 3; m++) col[k * 3 + m] = (gc[m] * (1 - rock) + 0.58 * rock) * jit;
    }
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let p = 0;
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      idx[p++] = a; idx[p++] = c; idx[p++] = b;
      idx[p++] = b; idx[p++] = c; idx[p++] = d;
    }
  }
  const baseIdx = idx.slice();
  const idxAttr = new THREE.BufferAttribute(idx, 1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idxAttr);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'terrain-overview-skirt';
  mesh.receiveShadow = false;
  mesh.castShadow = false;
  scene.add(mesh);
  _overviewRef = { idx, baseIdx, idxAttr, nx, nz, x0, z0, cell, masked: new Set() };
  return { mesh, mat };
}

// ── 공유 프로시저럴 텍스처 & 야간 발광 맵 ───────────────────
function mkCanvasTex(sz, fn) {
  const c = document.createElement('canvas'); c.width = c.height = sz;
  fn(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const fillRects = (g, list) => { for (const [f, ...r] of list) { g.fillStyle = f; for (let i = 0; i < r.length; i += 4) g.fillRect(r[i], r[i + 1], r[i + 2], r[i + 3]); } };
const gradRect = (g, a, b, c, d, stops, rects) => {
  const gr = g.createLinearGradient(a, b, c, d);
  for (const [k, v] of stops) gr.addColorStop(k, v);
  g.fillStyle = gr;
  for (const r of rects) g.fillRect(...r);
};

function windowTexture(nightGlow = false) {
  return mkCanvasTex(256, g => {
    if (nightGlow) {
      g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
      for (const [x, y, w, h] of [[49, 62, 74, 30], [133, 62, 74, 30], [49, 101, 74, 84], [133, 101, 74, 84]])
        gradRect(g, 0, y, 0, y + h, [[0, '#fff2d2'], [1, '#e8c488']], [[x, y, w, h]]);
    } else {
      fillRects(g, [
        ['#f3f2ef', 0, 0, 256, 256], ['#e5e3de', 0, 0, 256, 12, 0, 244, 256, 12],
        ['rgba(28,32,38,.20)', 0, 12, 256, 5], ['rgba(255,255,255,.35)', 0, 242, 256, 3],
        ['rgba(30,34,40,.14)', 0, 0, 3, 256, 253, 0, 3, 256], ['rgba(20,24,30,.28)', 39, 51, 178, 143],
        ['#404850', 42, 54, 172, 138],
      ]);
      gradRect(g, 0, 60, 0, 186, [[0, '#5a738b'], [.45, '#3b4e62'], [1, '#263340']], [[48, 60, 160, 126]]);
      fillRects(g, [
        ['rgba(220,238,255,.16)', 48, 60, 160, 22], ['#2d343c', 125, 58, 6, 130, 46, 94, 164, 5],
        ['rgba(255,255,255,.12)', 126, 58, 2, 130], ['#e7e5e0', 34, 192, 188, 11],
        ['#bab7b0', 34, 201, 188, 3], ['rgba(20,24,30,.22)', 38, 204, 180, 9],
      ]);
    }
  });
}

function glassTexture(nightGlow = false) {
  return mkCanvasTex(128, g => {
    if (nightGlow) fillRects(g, [['#000', 0, 0, 128, 128], ['#9ecbff', 8, 12, 112, 86]]);
    else {
      gradRect(g, 0, 0, 128, 128, [[0, '#c9dbe8'], [.5, '#8fa9bf'], [1, '#b4c8d8']], [[0, 0, 128, 128]]);
      fillRects(g, [['rgba(255,255,255,.25)', 0, 0, 128, 10], ['#e8edf0', 0, 0, 3, 128, 125, 0, 3, 128], ['#6d7f8e', 0, 108, 128, 20], ['#dfe5ea', 0, 106, 128, 3]]);
    }
  });
}

function shopTexture(nightGlow = false) {
  return mkCanvasTex(256, g => {
    if (nightGlow) {
      fillRects(g, [['#000', 0, 0, 256, 256], ['#d8d2c6', 26, 22, 146, 20]]);
      // [BLDG-A61] 밤 상점 유리 발광: 예전 주황 → 갈색 세로 그라데이션 + 굵은 어두운 띠 2줄이 '밤 유리에 노을 하늘·수평선'처럼 보임(night_report 20컷)
      //   → 위 천장 조명(따뜻한 흰색)에서 아래로 조금만 어두워지고, 진열대 선반 가는 선 3줄·아래 계산대 띠(옅게)·세로 진열대 기둥. 색(전구색/백색)은 셰이더가 가게마다
      gradRect(g, 0, 84, 0, 230, [[0, '#fff6e4'], [.5, '#f4e2c2'], [1, '#cfb48e']], [[10, 84, 150, 146], [172, 84, 74, 146]]);
      fillRects(g, [['rgba(40,32,24,.24)', 10, 132, 150, 3, 10, 160, 150, 3, 10, 188, 150, 3, 172, 146, 74, 3, 172, 178, 74, 3], ['rgba(40,32,24,.3)', 10, 206, 150, 24, 172, 206, 74, 24], ['rgba(40,32,24,.18)', 58, 120, 4, 86, 112, 120, 4, 86, 208, 120, 4, 86]]);
    } else {
      fillRects(g, [
        ['#2b3036', 0, 0, 256, 256], ['#e8e6e2', 0, 4, 256, 60], ['#262b30', 0, 0, 256, 5, 0, 62, 256, 8],
        ['rgba(0,0,0,.08)', 12, 12, 232, 42], ['rgba(255,255,255,.55)', 26, 24, 96, 7, 26, 36, 62, 4],
        ['rgba(0,0,0,.22)', 198, 22, 32, 20], ['rgba(10,12,16,.48)', 0, 70, 256, 12],
      ]);
      gradRect(g, 0, 82, 0, 234, [[0, '#32404e'], [.48, '#1e2833'], [1, '#2b3640']], [[8, 82, 240, 152]]);
      gradRect(g, 0, 82, 0, 150, [[0, 'rgba(255,224,174,.44)'], [1, 'rgba(255,224,174,0)']], [[8, 82, 240, 68]]);
      fillRects(g, [
        ['rgba(255,232,196,.18)', 22, 148, 124, 4, 22, 178, 124, 3],
        ['rgba(205,228,248,.14)', 28, 82, 22, 150, 96, 82, 14, 150, 192, 82, 20, 150],
        ['#22262b', 0, 70, 8, 166, 248, 70, 8, 166, 162, 70, 8, 166, 8, 198, 154, 4],
        ['#b4bcc4', 176, 148, 4, 42], ['#4e4c49', 0, 234, 256, 22], ['rgba(0,0,0,.25)', 0, 234, 256, 3],
      ]);
    }
  });
}

function mkFoliageTex(seed, [br, bg, bb], fn) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);
  g.lineCap = 'round';
  const prng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  fn(g, prng);
  const img = g.getImageData(0, 0, S, S), d = img.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 16) { d[i] = br; d[i + 1] = bg; d[i + 2] = bb; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// 512x512 procedural RGBA botanical broadleaf leaf-spray card (Zelkova / Ginkgo) with sky-peek gaps
function foliageBroadleafTexture() {
  return mkFoliageTex(40217, [185, 202, 154], (g, prng) => {
    const stems = [
      [256, 488, 256, 130, 6.5],
      [256, 405, 138, 255, 4.4], [256, 395, 378, 250, 4.4],
      [256, 310, 118, 170, 3.6], [256, 305, 394, 165, 3.6],
      [256, 225, 162, 102, 3.0], [256, 220, 352, 98, 3.0],
      [188, 322, 102, 315, 2.8], [326, 316, 412, 308, 2.8],
    ];
    g.strokeStyle = 'rgba(92,76,58,0.95)';
    for (const [x0, y0, x1, y1, w] of stems) {
      g.lineWidth = w;
      g.beginPath(); g.moveTo(x0, y0);
      g.quadraticCurveTo((x0 + x1) * 0.5 + (prng() - 0.5) * 26, (y0 + y1) * 0.5 + (prng() - 0.5) * 18, x1, y1);
      g.stroke();
    }
    const drawLeaf = (cx, cy, ang, len, wid, tone) => {
      g.save(); g.translate(cx, cy); g.rotate(ang);
      const l0 = Mround(168 + tone * 76), l1 = Mround(186 + tone * 64), l2 = Mround(140 + tone * 58);
      const grd = g.createLinearGradient(0, 0, len, 0);
      grd.addColorStop(0, `rgb(${l0 - 28},${l1 - 24},${l2 - 22})`);
      grd.addColorStop(0.6, `rgb(${l0},${l1},${l2})`);
      grd.addColorStop(1, `rgb(${Mmin(255, l0 + 18)},${Mmin(255, l1 + 14)},${Mmin(255, l2 + 8)})`);
      g.fillStyle = grd;
      g.beginPath(); g.moveTo(0, 0);
      for (const s of [-1, 1]) {
        for (let k = 1; k <= 4; k++) {
          const i = s < 0 ? k : 5 - k, t = i / 4.5, env = Msin(t * MPI) * wid * s;
          if (s < 0) { g.lineTo(len * (t - 0.05), env * 0.86); g.lineTo(len * t, env * 1.05); }
          else { g.lineTo(len * t, env * 1.05); g.lineTo(len * (t - 0.05), env * 0.86); }
        }
        if (s < 0) g.lineTo(len, 0);
      }
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(235,245,215,0.28)'; g.lineWidth = 1.3;
      g.beginPath(); g.moveTo(2, 0); g.lineTo(len * 0.86, 0); g.stroke();
      g.restore();
    };
    for (let pass = 0; pass < 2; pass++) {
      for (const [x0, y0, x1, y1] of stems) {
        const dx = x1 - x0, dy = y1 - y0, baseAng = Math.atan2(dy, dx), count = pass ? 4 : 5;
        for (let i = 0; i < count; i++) {
          const t = 0.22 + (i / (count - 1)) * 0.78 + (prng() - 0.5) * 0.08;
          const len = (pass ? 38 : 46) + prng() * 28;
          drawLeaf(x0 + dx * t + (prng() - 0.5) * 28, y0 + dy * t + (prng() - 0.5) * 24, baseAng + (i & 1 ? -1 : 1) * (0.42 + prng() * 0.65), len, len * (0.34 + prng() * 0.14), pass ? 0.50 + prng() * 0.48 : 0.12 + prng() * 0.38);
        }
        if (pass) drawLeaf(x1, y1, baseAng + (prng() - 0.5) * 0.35, 40 + prng() * 20, 16 + prng() * 6, 0.72 + prng() * 0.26);
      }
    }
  });
}

// 512x512 procedural RGBA Korean Red Pine needle-tuft rosette card with airy spiky silhouettes
function foliagePineTexture() {
  return mkFoliageTex(40239, [166, 192, 152], (g, prng) => {
    const hubs = [
      [256, 260], [170, 210], [344, 214], [148, 304], [362, 300],
      [212, 146], [302, 148], [254, 344], [116, 248], [396, 248],
      [256, 186], [194, 272], [320, 270], [182, 356], [332, 354], [256, 114],
    ];
    g.strokeStyle = 'rgba(116,74,50,0.95)'; g.lineWidth = 4.2;
    for (let i = 1; i < hubs.length; i++) {
      g.beginPath(); g.moveTo(256, 268);
      g.quadraticCurveTo(256 + (hubs[i][0] - 256) * 0.45, 268 + (hubs[i][1] - 268) * 0.55, hubs[i][0], hubs[i][1]);
      g.stroke();
    }
    for (let pass = 0; pass < 2; pass++) {
      for (const [hx, hy] of hubs) {
        const nNeedles = pass ? 16 : 18;
        for (let i = 0; i < nNeedles; i++) {
          const ang = (i / nNeedles) * MPI * 2 + prng() * 0.32, len = (pass ? 36 : 44) + prng() * 44;
          const tone = pass ? 0.50 + prng() * 0.48 : 0.14 + prng() * 0.35;
          g.strokeStyle = `rgb(${Mround(145 + tone * 82)},${Mround(174 + tone * 74)},${Mround(138 + tone * 64)})`;
          g.lineWidth = (pass ? 2.1 : 3.0) + prng() * (pass ? 1.1 : 1.4);
          const ma = ang + (prng() - 0.5) * 0.16;
          g.beginPath(); g.moveTo(hx, hy);
          g.quadraticCurveTo(hx + Mcos(ma) * len * 0.52, hy + Msin(ma) * len * 0.52, hx + Mcos(ang) * len, hy + Msin(ang) * len);
          g.stroke();
        }
      }
    }
  });
}

// ── Poly Haven CC0 PBR 텍스처 비동기 로더 (실패 시 무에러 프로시저럴 폴백) ──
function loadPbrTexture(relPath, { srgb = false, repeatX = 1, repeatY = 1, anisotropy = 8 } = {}) {
  return new Promise(resolve => {
    if (typeof Image === 'undefined') return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let done = 0;
    const fin = tex => { if (!done) { done = 1; clearTimeout(t); resolve(tex); } };
    const t = setTimeout(() => fin(null), 4000);
    img.onload = () => {
      if (done) return;
      const tex = new THREE.Texture(img);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.anisotropy = anisotropy;
      if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      fin(tex);
    };
    img.onerror = () => fin(null);
    img.src = assetUrl(relPath);
  });
}

// ── Parallax Interior Mapping Shader (onBeforeCompile, GLSL ES 3.00 spec-safe, 0 Extra Draw Calls) ──
const _pxShared = { uTime: { value: 0 }, uNight: { value: 0.0 }, uFacadeFill: { value: 0 }, uSkyTint: { value: new THREE.Color(0x7bb2e2) }, uWindowRates: { value: WINDOW_LIGHT_RATES.noon }, uWet: { value: 0 }, uSnow: { value: 0 } };
const clamp01 = v => (v > 0 ? (v < 1 ? v : 1) : 0);
export const setParallaxNight = v => { _pxShared.uNight.value = clamp01(v); };
export const setWeatherPbr = (w, s) => { _pxShared.uWet.value = clamp01(w); _pxShared.uSnow.value = clamp01(s); };

let SH = null;
export function setStreamerShaders(d) { SH = d; }

const patchFrag = (s, pairs) => {
  for (const [k, v] of pairs) s = s.replace(`#include <${k}>`, `#include <${k}>\n${v}`);
  return s;
};
// [BLDG-A57] 창 점등 태그 블록(워커 lightV = (1 + seed·2 + office)·512 + 16, v 최대 약 32,784)을 정점 단계에서 uv에서 빼고 vT45로 따로 넘김:
//   v가 크면 float32 간격(32,768에서 0.0039)이 가까운 화소 하나의 v 변화보다 커서 dFdx·dFdy가 0과 0.0039 사이를 오감 → 밉맵 단계가 2×2 화소마다 무작위
//   → 유리·창·상가 띠에 검은·흰 점 얼룩(survey2 '유리창 검은 점 노이즈', 밤엔 켜진 창 위 검은 점 — seed 큰 건물만). 512의 배수를 빼므로 fract(v)·텍스처 반복은 그대로,
//   t45Cell·tagged 판정에만 vT45를 다시 더함(셰이더 안 v 사용은 전부 배율 1 fract·fwidth·t45Cell — 같은 값, 정밀도만 좋아짐). 세 재질(유리·벽·상가 띠) 모두 emissiveMap이 있어 그 uv는 늘 뺌, roughnessMap은 PBR 받은 뒤에만
const t45Uv = sh => {
  sh.vertexShader = patchFrag(sh.vertexShader, [['common', 'varying float vT45;'], ['uv_vertex', '#ifdef USE_MAP\nvT45=floor(uv.y/512.)*512.;vMapUv.y-=vT45;vEmissiveMapUv.y-=vT45;\n#ifdef USE_ROUGHNESSMAP\nvRoughnessMapUv.y-=vT45;\n#endif\n#endif']]);
  sh.fragmentShader = patchFrag(sh.fragmentShader, [['common', 'varying float vT45;']]).replaceAll('t45Cell(vMapUv)', 't45Cell(vMapUv+vec2(0.,vT45))').replace('vMapUv.y>=512.', 'vT45>=256.'); // [BLDG-A60] 블록 ≥ 1 판정은 256 기준: varying 보간이 512를 511.999로 내면 ≥ 512는 seed 0·비사무 건물 유리를 '태그 없음'(늘 켜짐)으로 오판
};
const wvVert = (s, p, h = 'project_vertex') => patchFrag(s, [['common', `varying vec3 v${p}W,v${p}N;`], [h, `v${p}W=(modelMatrix*vec4(transformed,1.)).xyz;v${p}N=normalize(mat3(modelMatrix)*objectNormal);`]]);
const GLSL_H2 = 'float trH(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}';
const GLSL_N2 = GLSL_H2 + 'float trN(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(trH(i),trH(i+vec2(1.,0.)),f.x),mix(trH(i+vec2(0.,1.)),trH(i+vec2(1.)),f.x),f.y);}';

function applyParallaxInterior(material) {
  const uRS = { value: new THREE.Vector2(0.5, 1) }, uRD = { value: 0.72 };
  material.customProgramCacheKey = () => 'seoul-parallax-glass-v2-t45';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, _pxShared, { uRS, uRD });
    shader.vertexShader = wvVert(shader.vertexShader, 'Px', 'begin_vertex');
    if (SH?.px) shader.fragmentShader = patchFrag(shader.fragmentShader, SH.px);
    t45Uv(shader); // [BLDG-A57]
  };
  material.needsUpdate = true;
  return material;
}

// ── R01 Poly Haven CC0 실사 디테일 팩 (한옥 먹기와 · 화강석 기단 · 보도 화강판석) ──
// 기존 공유 재질(mats.wall / mats.road)에 onBeforeCompile 1회 주입 → 추가 Mesh · Draw Call 0.
const R01_VERT_DECL = 'attribute float surfaceDetail;varying vec3 vR01W,vR01N;varying float vR01D;';
const R01_VERT_BODY = '{vec4 r01p=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nr01p=instanceMatrix*r01p;\n#endif\nr01p=modelMatrix*r01p;vR01W=r01p.xyz;vR01N=normalize(mat3(modelMatrix)*objectNormal);vR01D=surfaceDetail;}';

const r01InjectVertex = shader => { shader.vertexShader = patchFrag(shader.vertexShader, [['common', R01_VERT_DECL], ['project_vertex', R01_VERT_BODY]]); };

function installFoliageDetail(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = _pxShared.uNight;
    shader.fragmentShader = patchFrag(shader.fragmentShader, [
      ['common', 'uniform float uNight;'],
      ['normal_fragment_begin', '#ifndef FLAT_SHADED\nnormal=normalize(vNormal);\n#endif'],
      ['lights_fragment_end', 'reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.09,.13,.06)*(1.-uNight*.85);'],
    ]);
  };
  mat.customProgramCacheKey = () => 'seoul-foliage-cards-v1';
}

const GLSL_WU = 'uniform float uNight,uWet,uSnow;uniform vec3 uSkyTint;\n#define WSN (mix(vec3(.93),uSkyTint,.22)*mix(1.,.42,uNight))';
const TERRAIN_FRAG_COMMON = `#define S smoothstep\nuniform float uTime;\n${GLSL_WU}\n${GLSL_N2}float trF(vec2 p){return .55*trN(p)+.3*trN(p*2.13+7.1)+.15*trN(p*4.47+19.3);}float trH2(vec2 p){return trN(p*.55)*.55+trN(p*1.75)*.45;}float trWv(vec2 p,float t){mat2 R=mat2(.8,-.6,.6,.8);p*=.085;float w=.52*trN(p+vec2(t*.38,t*.24));p=R*p*2.1+17.3;w+=.27*trN(p+vec2(-t*.34,t*.24));p=R*p*2.1+17.3;return w+.14*trN(p+vec2(t*.38,-t*.28));}`;
const TERRAIN_COLOR_BODY = 'vec3 tN=normalize(vTrN);float wB=vColor.b-max(vColor.r,vColor.g),w0=S(.004,.078,wB),tW=w0*mix(S(.94,.99,tN.y),1.,S(.068,.085,wB)),tG=clamp((vColor.g-max(vColor.r,vColor.b))*9.,0.,1.),tFd=clamp((vColor.r-vColor.b-.12)*7.,0.,1.)*(1.-tG)*(1.-w0),tU=(1.-tG)*(1.-w0)*(1.-tFd),tMc=trF(vTrW.xz*.032),tMs=trF(vTrW.xz*.18+31.7),tMi=trN(vTrW.xz*1.45)*.62+trN(vTrW.xz*4.2+13.1)*.38,tLw=S(.37,.54,vColor.g);vec3 nG=mix(vec3(.048,.056,.028),vec3(.072,.13,.04),clamp(tMc*.82+tMs*.48,0.,1.));nG=mix(nG,vec3(.138,.2,.062),S(.36,.76,tMc*.64+tMs*.36+tLw*.34));nG=mix(nG,vec3(.118,.088,.046),S(.6,.86,tMs)*(1.-tLw*.7)*.52)*(.78+.42*tMi);vec3 tB=mix(mix(diffuseColor.rgb,nG,tG),diffuseColor.rgb*(.85+.15*tMc)*(.9+.2*tMi),tU);tB=mix(tB,diffuseColor.rgb*(.92+.14*tMc)*(.94+.12*tMi),tFd);float tRk=max(max((1.-S(.72,.9,tN.y+(tMc-.5)*.07))*(1.-tU),(1.-S(.58,.74,tN.y+(tMc-.5)*.05))*tU)*(1.-w0)*(1.-tFd),(1.-S(.86,.945,tN.y))*S(.58,.78,tMc)*tG*.65),tSt=.5+.5*sin(vTrW.y*1.15+trF(vTrW.xz*.09)*5.2),tCk=S(.04,.18,abs(trN(vTrW.xz*.28+vec2(vTrW.y*.14,-vTrW.y*.11))-.5)),trSn=uSnow*(1.-w0)*S(.45,.88,tN.y+(tMc-.5)*.14)*(1.-tRk*.85)*(.75+.25*tMs);vec3 tL=mix(tB,mix(vec3(.14,.135,.128),vec3(.3,.29,.27),tSt*.64+tMi*.36)*(.66+.34*tCk),tRk);tL=mix(tL,mix(vec3(.038,.048,.034),vec3(.062,.072,.052),tMc)*(.82+.34*tMi),S(0.,.65,w0));tL=mix(tL*mix(1.,.78,uWet*(1.-w0)*(1.-.35*uNight)),WSN*(.94+.12*tMi),trSn);float wX=0.,wZ=0.,wD=0.,wM=S(.06,.72,tW);if(wM>.001){wD=exp(-length(cameraPosition-vTrW)*.0017);float h0=trWv(vTrW.xz,uTime),wh=h0*2.-.93;wX=(h0-trWv(vTrW.xz+vec2(.45,0.),uTime))*3.2*wD;wZ=(h0-trWv(vTrW.xz+vec2(0.,.45),uTime))*3.2*wD;float wF=.04+.96*pow(1.-clamp(dot(normalize(vec3(wX,1.,wZ)),normalize(cameraPosition-vTrW)),0.,1.),3.4);vec3 wC=mix(vec3(.008,.025,.046),mix(vec3(.0035,.015,.036),vec3(.009,.031,.068),clamp(.5+.45*wh,0.,1.)),S(.25,.92,tW));tL=mix(tL,mix(wC,uSkyTint*mix(.2,.06,uNight),min(wF*.72,.78)),wM);}diffuseColor.rgb=tL;';
const TERRAIN_ROUGH_BODY = 'roughnessFactor=mix(mix(mix(clamp(mix(.94-.09*tMi,.79+.15*(1.-tCk),tRk),.76,.98),.28,uWet),.55,trSn),.15,wM);';
const TERRAIN_NORM_BODY = '{vec3 d=vTrW-cameraPosition;float d2=dot(d,d);if(wM>.001){float sp=(trN(vTrW.xz*.55+vec2(uTime*.9,-uTime*.65))-.5)*.15*wD;normal=normalize(mix(normal,normalize((viewMatrix*vec4(normalize(vec3(wX+sp,1.,wZ-sp)),0.)).xyz),wM));}else if(d2<102400.){float f=1.-S(25600.,102400.,d2),h0=trH2(vTrW.xz),ba=mix(mix(.18,.32,tG),.68,tRk)*f;normal=normalize(mix(normal,normalize((viewMatrix*vec4(normalize(tN+vec3((h0-trH2(vTrW.xz+vec2(.35,0.)))*ba,0.,(h0-trH2(vTrW.xz+vec2(0.,.35)))*ba)),0.)).xyz),f*.75));}}';

const patchTerrain = (shader, c = '', col = '', rgh = '', nrm = '') => {
  Object.assign(shader.uniforms ||= {}, _pxShared);
  shader.vertexShader = wvVert(shader.vertexShader, 'Tr');
  shader.fragmentShader = patchFrag(shader.fragmentShader, [
    ['common', `varying vec3 vTrW,vTrN;\n${TERRAIN_FRAG_COMMON}${c}`],
    ['color_fragment', TERRAIN_COLOR_BODY + col],
    ['roughnessmap_fragment', TERRAIN_ROUGH_BODY + rgh],
    ['normal_fragment_maps', TERRAIN_NORM_BODY + nrm],
    ['emissivemap_fragment', 'totalEmissiveRadiance*=1.-wM*.94;'],
  ]);
};

export function installTerrainDetail(mat) {
  mat.onBeforeCompile = s => patchTerrain(s);
  mat.customProgramCacheKey = () => 'seoul-natural-terrain-v2';
}

// [BLDG-A59] 켜진 창 발광(data/streamer-shaders.json wall emissivemap_fragment) 실내감: survey2 야간 '창 불빛이 단색 주황 판'(10컷) → 창 칸 안 좌표 wFu·창별 해시 w1·w2로만
//   천장 조명 그라데이션(.72 + .5·높이, 평균 ≈ 1) · 아래 약 25% 가구·창턱 그늘(0.72배) · 창 반쯤 블라인드(해시 깊이 0~55%만 위에서, 0.4~0.6배). `estimated` 연출
function installWallDetail(mat, u) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u, _pxShared);
    r01InjectVertex(shader);
    if (SH?.wall) shader.fragmentShader = patchFrag(shader.fragmentShader, SH.wall);
    t45Uv(shader); // [BLDG-A57]
  };
  mat.customProgramCacheKey = () => 'r01-wall-detail-v4-t45';
}

function installShopDetail(mat) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, _pxShared);
    shader.vertexShader = wvVert(shader.vertexShader, 'Sh');
    if (SH?.shop) shader.fragmentShader = patchFrag(shader.fragmentShader, SH.shop);
    t45Uv(shader); // [BLDG-A57]
  };
  mat.customProgramCacheKey = () => 'seoul-shop-detail-v2-t62'; // [T62②] 간판대(shF) 야간 발광 = 간판 정점색(밝기 정규화, 75%) — 흰 판 대신 제 색. 무채색 간판은 종전과 거의 같음
}

export function installGroundDetail(mat) {
  const prevHook = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevHook) prevHook.call(mat, shader, renderer);
    shader.vertexShader = patchFrag(shader.vertexShader, [['common', 'varying vec2 vGdW;'], ['project_vertex', 'vGdW=(modelMatrix*vec4(transformed,1.)).xz;']]);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vGdW;${GLSL_N2.replaceAll('tr', 'gd')}float gdFade(float fw,float s){return 1.-smoothstep(s*.12,s*.45,fw);}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 gdC=diffuseColor.rgb;float gdMx=max(gdC.r,max(gdC.g,gdC.b)),gdU=1.-smoothstep(.145,.165,(gdMx-min(gdC.r,min(gdC.g,gdC.b)))/max(gdMx,1e-3)),gdP=0.;if(gdU>.01){vec2 p=vGdW;float fw=length(fwidth(p)),k=mix(1.,.86+.24*gdN(p/6.),gdFade(fw,6.));gdP=smoothstep(.66,.72,gdN(p/1.4+17.))*gdFade(fw,1.4);float cr=abs(gdN(p/2.6+5.3+(gdN(p*1.3)-.5)*.35)-.5),crW=.03/max(fw,1e-4);k*=(1.-.13*gdP)*(1.-.28*(1.-smoothstep(crW*.5,crW*.5+1.,cr/max(length(vec2(dFdx(cr),dFdy(cr))),1e-5)))*min(crW,1.)*step(.6,gdN(p/15.+2.)))*mix(1.,.95+.1*gdH(floor(p*5.)),gdFade(fw,.2));diffuseColor.rgb*=mix(1.,k,gdU);}')
      .replace('#include <normal_fragment_begin>', 'roughnessFactor=mix(roughnessFactor,.78,gdP*gdU);\n#include <normal_fragment_begin>'); // [QA-1] R07 지형 거칠기 뒤에 적용
  };
  mat.customProgramCacheKey = () => (prevKey ? prevKey.call(mat) + '+' : '') + 'sentinel14c-ground-detail-v1';
}

function installRoadDetail(mat, u, plazaOrigin = null) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u, _pxShared);
    if (plazaOrigin) {
      shader.uniforms.uPlazaOrigin = { value: plazaOrigin };
      patchTerrain(shader, ...(SH?.plaza || []));
      return;
    }
    r01InjectVertex(shader);
    shader.vertexShader = patchFrag(shader.vertexShader, [['common', 'varying vec2 vRdUv;'], ['project_vertex', 'vRdUv=uv;']]);
    if (SH?.road) shader.fragmentShader = patchFrag(shader.fragmentShader, SH.road);
  };
  mat.customProgramCacheKey = () => plazaOrigin ? 'seoul-station-plaza' : 'push10-road-detail-v2';
}

// clone()(zero-hitch Cutaway 예열 등)에도 동일 셰이더 훅이 따라가도록 인스턴스 clone 보강
function r01KeepHookOnClone(mat) {
  mat.clone = function () {
    const c = Object.getPrototypeOf(this).clone.call(this);
    c.onBeforeCompile = this.onBeforeCompile;
    c.customProgramCacheKey = this.customProgramCacheKey;
    return c;
  };
}

function makeGeo(pack) {
  const g = new THREE.BufferGeometry();
  if (pack.pos) g.setAttribute('position', new THREE.BufferAttribute(pack.pos, 3));
  if (pack.detail) g.setAttribute('surfaceDetail', new THREE.BufferAttribute(pack.detail, 1));
  if (pack.norm) g.setAttribute('normal', new THREE.BufferAttribute(pack.norm, 3));
  if (pack.col) g.setAttribute('color', new THREE.BufferAttribute(pack.col, 3));
  if (pack.uv) g.setAttribute('uv', new THREE.BufferAttribute(pack.uv, 2));
  g.setIndex(new THREE.BufferAttribute(pack.idx, 1));
  if (pack.bs) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(pack.bs[0], pack.bs[1], pack.bs[2]), pack.bs[3]);
  else g.computeBoundingSphere();
  return g;
}
const makeTerrainGeo = makeGeo, disposeGroup = disposeObject3D;

// [SENTINEL-08b] 커밋 → 다음 렌더에서 GPU로 올라갈 버퍼 바이트 (지오메트리 업로드 프레임당 상한 계산용)
const PACK_KEYS = ['wall', 'det', 'glass', 'shop', 'road']; // [BLDG-A37] 워커가 늘 null로 보내던 line·water 경로 제거(재질·메시 추가·예열 포함 — 생산자 0)
const ATTR_KEYS = ['pos', 'norm', 'col', 'uv', 'idx', 'detail'];
function packBytes(pack) {
  if (!pack) return 0;
  let n = 0;
  for (const k of ATTR_KEYS) n += pack[k]?.byteLength || 0;
  return n;
}
function uploadBytesOf(built) {
  if (!built || built.empty) return 0;
  if (built.pos) return packBytes(built); // 지형 타일
  let n = 0;
  for (const k of PACK_KEYS) n += packBytes(built[k]);
  n += (built.trees0Mats?.byteLength || 0) + (built.trees1Mats?.byteLength || 0); // [BLDG-A37] 생산자 없던 trunkMats 항 제거(늘 0)
  return n;
}
// disposeObject3D와 동일한 소유 규칙으로 GPU 자원을 낱개로 분해 → 프레임 예산 안에서 1개씩 해제
function collectDisposables(root, out) {
  root.traverse(o => {
    if (!o.isMesh && !o.isSprite) return;
    if (!o.userData?.sharedGeo && o.geometry) out.push(o.geometry);
    if (o.isInstancedMesh && typeof o.dispose === 'function') out.push(o);
    if (o.userData?.ownMat && o.material) {
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m) continue;
        for (const t of [m.map, m.emissiveMap, m.normalMap, m.roughnessMap, m.metalnessMap, m.alphaMap]) if (t) out.push(t);
        out.push(m);
      }
    }
  });
}

// ── 동적 청크 충돌기 (Near 청크 + 특화 구역) ──────────────
// 매 프레임 push() 경로 Zero-GC: 문자열 키·배열 할당 없이 숫자 키로 3×3 이웃 청크 조회
// 서울 청크 좌표 범위에서 충돌하지 않는 작은 정수 키.
const collNumKey = (tx, tz) => tx * 65536 + tz;
// [T49] 모임·박공지붕 충돌체: top=용마루 높이, ridge=[r1x,r1z,r2x,r2z,rise,halfW] → 용마루 선분 거리로 경사면 높이(처마=top-rise)
function slopeTop(b, x, z) {
  const r = b.ridge;
  if (!r) return b.top;
  const dx = r[2] - r[0], dz = r[3] - r[1], L = Mhypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const qx = x - r[0], qz = z - r[1], a = qx * ux + qz * uz; // [T52] 용마루 축 좌표
  const perp = Math.abs(qx * uz - qz * ux) / r[5], end = r[6] ? Mmax(0, -a, a - L) / r[6] : 0;
  const e = Mmin(1, Mmax(perp, end)), h = L / 2, u = Math.abs(a - h), U = h + r[6];
  if (!b.gw) return b.top - r[4] * e;
  // [BLDG-C87] 한옥(gw) 용마루 양성 띠(C86 워커: 폭 0.3m·윗면 용마루 + 0.2m, 위 어두운 마루 폭 0.22m·윗면 + 0.32m, 길이 용마루 + 0.3~0.4m) 위 착지 높이 +0.3m — 띠 속에 발이 잠기던 것
  // [BLDG-C91] 한옥 경사면 = 워커 C26b·C86 실제 삼각형: 처마선 Q 높이 top − 0.18(→ 기울기 rise + 0.18) + 귀솟음 0.3m 보간. 끝면(end > perp) 삼각형 2개는 0.3·perp,
  //   긴 면은 쪽마다 대각선 방향이 달라(quad a,m,c,p → 삼각형 a-m-c·a-c-p / m,e,o,c → m-e-o·m-o-c) 용마루 축 기준 부호(σ·(a − L/2), rect4 첫 변 a→b = 용마루 r1→r2 오른쪽 σ > 0)로 고름
  return b.top - (r[4] + .18) * e + .3 * (end > perp ? perp : (qx * uz - qz * ux) * (a - h) < 0 ? Mmin(u / U, perp) : Mmax(0, u - h * (1 - perp)) / U) + (perp * r[5] < .15 && a > -.15 && a < L + .15 ? .3 : 0);
}

const RCELL = 20, rCellKey = (ix, iz) => ix * 131072 + iz;
function triHitY(P, a, b, c, x, z) {
  const ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[c], cz = P[c + 2];
  const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
  if (Mabs(d) < 1e-8) return NaN;
  const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
  if (u < -1e-3 || u > 1.001) return NaN;
  const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
  return v < -1e-3 || u + v > 1.001 ? NaN : u * P[a + 1] + v * P[b + 1] + (1 - u - v) * P[c + 1];
}

export class ChunkCollider {
  constructor() {
    this.quads = quadsOf; // [BLDG-A35b] 소품 번들이 import 없이 쓰게(streetProps의 coll = 이 충돌체)
    this.byChunk = new Map();
    this._byNum = new Map();
    this._gNum = new Map(); // [BLDG-A5f] 지상 판정용: 옥상 부속(bx 보유 — 파라펫 띠·물탱크·옥탑방) 뺀 목록
    this._rPack = new Map();
    this._rGrid = new Map();
    this._rCells = [];
    this._rHit = {};
    this._lists = [];
    this._hit = { nx: 0, nz: 0, b: null }; // 재사용 결과 객체 (호출 직후 소비 전제)
    this.extra = [];
    this.propObstacles = null;
    this.lastRoof = null;
  }
  setChunk(key, list) {
    const c = key.indexOf(',');
    const nk = collNumKey(+key.slice(0, c), +key.slice(c + 1));
    if (list && list.length) { this.byChunk.set(key, list); this._byNum.set(nk, list); this._gNum.delete(nk); }
    else { this.byChunk.delete(key); this._byNum.delete(nk); this._gNum.delete(nk); }
  }
  setRoad(key, pack) {
    const c = key.indexOf(','), nk = collNumKey(+key.slice(0, c), +key.slice(c + 1));
    this._rGrid.delete(nk);
    if (pack?.idx?.length) this._rPack.set(nk, pack); else this._rPack.delete(nk);
  }
  _roadGrid(nk) {
    let g = this._rGrid.get(nk);
    if (g !== undefined) return g;
    const pk = this._rPack.get(nk);
    if (!pk) return null;
    g = new Map();
    const P = pk.pos, N = pk.norm, I = pk.idx, D = pk.detail;
    const h2 = (u, v) => (P[u] - P[v]) ** 2 + (P[u + 2] - P[v + 2]) ** 2;
    const vE = (u, v) => h2(u, v) < .04 && Mabs(P[u + 1] - P[v + 1]) > .44;
    for (let i = 0; i < I.length; i += 3) {
      const i0 = I[i], a = i0 * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, det = D ? D[i0] : 0;
      const ny = (N[a + 1] + N[b + 1] + N[c + 1]) / 3, y0 = Mmin(P[a + 1], P[b + 1], P[c + 1]), y1 = Mmax(P[a + 1], P[b + 1], P[c + 1]);
      const d0 = h2(a, b), d1 = h2(b, c), d2 = h2(c, a);
      const surf = ny > .45 && (det >= 0 || Mmin(d0, d1, d2) > .15 && y1 < heightAt((P[a] + P[b] + P[c]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3) + .95);
      const wall = !surf && det < 0 && Mabs(ny) <= .45 && (vE(a, b) || vE(b, c) || vE(c, a));
      if (!surf && !wall) continue;
      let nh, e;
      if (wall) {
        nh = Mhypot(N[a], N[a + 2]);
        if (nh < .5) continue;
        e = d0 >= d1 && d0 >= d2 ? [a, b] : d1 >= d2 ? [b, c] : [c, a];
      }
      const pad = wall ? 2.8 : .05;
      for (let ix = Mfloor((Mmin(P[a], P[b], P[c]) - pad) / RCELL), x1 = Mfloor((Mmax(P[a], P[b], P[c]) + pad) / RCELL); ix <= x1; ix++)
        for (let iz = Mfloor((Mmin(P[a + 2], P[b + 2], P[c + 2]) - pad) / RCELL), z1 = Mfloor((Mmax(P[a + 2], P[b + 2], P[c + 2]) + pad) / RCELL); iz <= z1; iz++) {
          const ck = rCellKey(ix, iz);
          let cl = g.get(ck);
          if (!cl) g.set(ck, cl = { p: P, d: D, s: [], w: [] });
          if (surf) cl.s.push(a, b, c); else cl.w.push(P[e[0]], P[e[0] + 2], P[e[1]], P[e[1] + 2], y0, y1, N[a] / nh, N[a + 2] / nh);
        }
    }
    this._rGrid.set(nk, g);
    return g;
  }
  hasRoad(tx, tz) { return this._rPack.get(collNumKey(tx, tz)) || null; }
  _roadCells(x, z) {
    const out = this._rCells, tx = Mfloor(x / CHUNK_SIZE), tz = Mfloor(z / CHUNK_SIZE), lx = x - tx * CHUNK_SIZE, lz = z - tz * CHUNK_SIZE, ck = rCellKey(Mfloor(x / RCELL), Mfloor(z / RCELL));
    out.length = 0;
    for (let dx = lx < 28 ? -1 : 0, x1 = lx > CHUNK_SIZE - 28 ? 1 : 0; dx <= x1; dx++)
      for (let dz = lz < 28 ? -1 : 0, z1 = lz > CHUNK_SIZE - 28 ? 1 : 0; dz <= z1; dz++) {
        const cl = this._roadGrid(collNumKey(tx + dx, tz + dz))?.get(ck);
        if (cl) out.push(cl);
      }
    return out;
  }
  roadAt(x, z, maxY = Infinity) {
    let best = bridgeSurfaceAt(x, z, 1.5, maxY) ?? -Infinity;
    for (const cl of this._roadCells(x, z))
      for (let i = 0, P = cl.p, S = cl.s; i < S.length; i += 3) {
        const y = triHitY(P, S[i], S[i + 1], S[i + 2], x, z);
        if (y <= maxY && y > best) best = y;
      }
    return best;
  }
  sidewalkAt(x, z, maxDet = 1) {
    let best = -Infinity;
    for (const cl of this._roadCells(x, z)) if (cl.d)
      for (let i = 0, P = cl.p, D = cl.d, S = cl.s; i < S.length; i += 3) {
        const dt = D[S[i] / 3];
        if (dt >= 1 && dt <= maxDet) { const y = triHitY(P, S[i], S[i + 1], S[i + 2], x, z); if (y > best) best = y; }
      }
    return best;
  }
  surfaceAt(x, z, refY = Infinity, step = 1.6) {
    const h = heightAt(x, z), r = this.roadAt(x, z, refY + step);
    return r > h ? r : h;
  }
  roadCeilAt(x, z, y0, y1) {
    let best = bridgeCeilAt(x, z, y0, y1), gh = NaN;
    for (const cl of this._roadCells(x, z))
      for (let i = 0, P = cl.p, S = cl.s; i < S.length; i += 3) {
        const y = triHitY(P, S[i], S[i + 1], S[i + 2], x, z), bot = y - 1.38;
        if (y0 < y - .35 && y1 > bot && bot < best) {
          if (gh !== gh) gh = heightAt(x, z);
          if (y > gh + 1.8) best = bot;
        }
      }
    return best;
  }
  addExtra(list) { this.extra.push(...list); }
  // [BLDG-A5f] y 생략(지상 배치·스폰·텔레포트·소품 isBlocked 프로브)은 옥상 부속(bx)을 건너뛴 목록으로 판정 — 옥상 부속은 소속 건물 풋프린트 안 지붕 위라
  //   지상 결과는 건물 자체가 막는 것과 같고 탐색량만 줄어든다. y를 넘기는 보행·비행·차량 판정은 전체 목록(옥상 난간 막힘 유지)
  push(p, r, y = -Infinity) {
    let hit = null;
    const tx = Mfloor(p.x / CHUNK_SIZE), tz = Mfloor(p.z / CHUNK_SIZE);
    const lists = this._lists, gOnly = y === -Infinity;
    lists.push(this.extra);
    if (this.propObstacles) lists.push(this.propObstacles);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const nk = collNumKey(tx + dx, tz + dz);
      let list = gOnly ? this._gNum.get(nk) : this._byNum.get(nk);
      if (gOnly && !list) {
        const raw = this._byNum.get(nk);
        if (raw) { list = raw.filter(b => b.bx === undefined); this._gNum.set(nk, list); }
      }
      if (list) lists.push(list);
    }
    for (let it = 0; it < 3; it++) {
      let moved = false;
      for (let li = 0; li < lists.length; li++) {
        const list = lists[li];
        for (let bi = 0; bi < list.length; bi++) {
          const b0 = list[bi];
          if (p.x < b0.x0 - r || p.x > b0.x1 + r || p.z < b0.z0 - r || p.z > b0.z1 + r || y > b0.top || b0.ledge || b0.bx !== undefined && y < (b0.rt ?? b0.top - 3) || y > slopeTop(b0, p.x, p.z)) continue; // [BLDG-A23] ridge 없으면 slopeTop = b0.top(위 y > b0.top에서 이미 거름) → b0.ridge && 가드 뺌 // [BLDG-A12] 옥상 부속(bx: 파라펫 띠·물탱크·옥탑방, 전 청크 실측 높이 ≤ 2.4m)은 top−3 아래 높이 호출(= 소유 옥상 아래: 지상·낮은 y)에선 건너뜀 → y 생략(지상 목록, A5f)과 같은 결과. 옥상 위 보행(y = 발+0.5)은 그대로 막힘 (재리뷰 c_3_5: 오목 모서리 이웃 변 띠가 한 번 더 밀어 1.3cm 차이) · [BLDG-A14] 소유 옥상 높이 rt가 있는 부속(첨탑 7m+)은 top−3 대신 rt 아래에서만 건너뜀(옥상 보행 y = 옥상+0.5에서 탑 하부 막힘) // [BLDG-A35b] 사전 검사 필드(bbox·top·ledge·bx·rt·slopeTop)는 같은 건물 띠끼리 같아 묶음째 거르고, 통과한 것만 펼침
          for (const b of quadsOf(b0)) {
          const P = b.pts, n = P.length / 2;
          let inside = pointInPoly(p.x, p.z, P), best = Infinity, qx = 0, qz = 0; // [BLDG-A23] 같은 교차 판정식 재사용
          for (let i = 0, j = n - 1; i < n; j = i++) {
            const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
            const dx = xj - xi, dz = zj - zi, L = dx * dx + dz * dz;
            let t = L ? ((p.x - xi) * dx + (p.z - zi) * dz) / L : 0;
            t = Mmax(0, Mmin(1, t));
            const cx = xi + t * dx, cz = zi + t * dz, d = (p.x - cx) ** 2 + (p.z - cz) ** 2;
            if (d < best) { best = d; qx = cx; qz = cz; }
          }
          best = Math.sqrt(best);
          if (inside || best < r) {
            let nx = p.x - qx, nz = p.z - qz;
            const L = Mhypot(nx, nz) || 1; nx /= L; nz /= L;
            if (inside) { nx = -nx; nz = -nz; }
            // [BLDG-A10] 파라펫 띠(b.in, pts 0~3 외벽 변·4~7 안쪽 변): 외벽 선 안쪽(옥상 쪽)에 있는 점은 가까운 변과 무관하게 안쪽 변 너머 r+0.01로 —
            //   달리기 0.45m/프레임(9m/s·dt≤50ms)으로 0.15m 띠에 들어가 외벽 변이 더 가까워져도, 안쪽 변 위에 정확히 놓여 법선이 0이어도 옥상 밖으로 나가지 않게.
            //   외벽 선 바깥(지상·옆 건물 쪽) 점은 기존 처리. 모서리에서 두 띠가 겹쳐도 둘 다 안쪽으로 민다
            if (b.in) {
              const ix = P[4] + P[6] - P[0] - P[2], iz = P[5] + P[7] - P[1] - P[3], M = Mhypot(ix, iz) || 1, ux = ix / M, uz = iz / M;
              if ((p.x - P[0]) * ux + (p.z - P[1]) * uz >= 0) {
                const s = (p.x - P[4]) * ux + (p.z - P[5]) * uz;
                nx = ux; nz = uz; qx = p.x - s * ux; qz = p.z - s * uz;
              }
            }
            p.x = qx + nx * (r + 0.01); p.z = qz + nz * (r + 0.01);
            hit = this._hit; hit.nx = nx; hit.nz = nz; hit.b = b; moved = true;
          }
          }
        }
      }
      if (!gOnly) {
        const bh = pushBridgeWalls(p, r, y, this._hit);
        if (bh) { hit = bh; moved = true; }
        for (const cl of this._roadCells(p.x, p.z)) {
          const W = cl.w;
          for (let wi = 0; wi < W.length; wi += 8) {
            if (y < W[wi + 4] - .15 || y > W[wi + 5] + .25) continue;
            const ax = W[wi], az = W[wi + 1], ex = W[wi + 2] - ax, ez = W[wi + 3] - az, L = ex * ex + ez * ez;
            const t = L ? Mmax(0, Mmin(1, ((p.x - ax) * ex + (p.z - az) * ez) / L)) : 0;
            const qx = ax + t * ex, qz = az + t * ez, rx = p.x - qx, rz = p.z - qz, d = Mhypot(rx, rz);
            const nx = W[wi + 6], nz = W[wi + 7], s = rx * nx + rz * nz;
            if (d < r && (t > 0 && t < 1 ? s >= -.17 : s > 0)) {
              if (t > 0 && t < 1) { const k = r + .01 - s; p.x += nx * k; p.z += nz * k; }
              else { const k = (r + .01 - d) / (d || 1); p.x += rx * k; p.z += rz * k; }
              hit = this._hit; hit.nx = nx; hit.nz = nz; hit.b = this._rHit; moved = true;
            }
          }
        }
      }
      if (!moved) break;
    }
    lists.length = 0;
    this._hit.b = hit ? hit.b : null;
    return hit;
  }
  // [FUN-01] 옥상 착지: (x,z)를 포함하는 Near 청크 기본 건물 중 지붕(top)이 y+step 이하인 가장 높은 지붕 높이.
  // 특화 구역·랜드마크(extra)는 실제 지붕 형상과 footprint top이 달라 제외. 없으면 -Infinity. Zero-GC.
  roofAt(x, z, y, step = 0.6) {
    const tx = Mfloor(x / CHUNK_SIZE), tz = Mfloor(z / CHUNK_SIZE);
    let best = -Infinity;
    this.lastRoof = null; // [FUN-07] 마지막으로 찾은 옥상 항목(물탱크 tank 플래그 확인용)
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const list = this._byNum.get(collNumKey(tx + dx, tz + dz));
      if (!list) continue;
      for (let bi = 0; bi < list.length; bi++) {
        const b = list[bi];
        if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue;
        // [FUN-10] 발코니 디딤판: y+step 이하 가장 높은 층 난간 윗면 (카메라·차폐용 y=Infinity 질의는 제외)
        if (b.ledge && (y === Infinity || y + step < b.lb)) continue;
        const top = b.ledge ? Mmin(b.top, b.lb + Mfloor((y + step - b.lb) / b.ledge) * b.ledge) : slopeTop(b, x, z);
        if (top > y + step || top <= best || b.in && y < Infinity) continue; // [BLDG-A12] 파라펫 띠(in)는 보행 차단 전용 — 착지 후보에서 빼 옥상 본체에 착지(낙하로 띠 윗면 +1m에 서지 않음, A11 콤보 부풀림·도장 +1m 해소). 시야 가림 검사(y=∞)는 그대로
        for (const q of quadsOf(b)) if (pointInPoly(x, z, q.pts)) { best = top; this.lastRoof = q; break; } // [BLDG-A35b] 묶인 띠는 사각형마다(첫 일치 = 예전 첫 띠 항목, 같은 top이라 뒤 항목은 top <= best로 빠지던 것과 같음) // [BLDG-A23] 같은 교차 판정식(위 pointInPoly) 재사용
      }
    }
    return best;
  }
}

// ── 원거리 HLOD 스카이라인 (2.5km~15km 단일 InstancedMesh + 활성 Near/Mid 청크 마스킹) ──
// [SENTINEL-11] ① 블록은 회전 최소 외접 사각형(yaw)으로 배치(축정렬 AABB 대비 체적 ~2.1배 과대 → 실건물 감싸는 회색 프리즘 제거)
//               ② 블록이 걸치는 모든 청크에 등록, 그중 하나라도 로드되면 숨김(참조 카운트) → 미로드 이웃 청크 블록이
//                  로드된 청크 경계로 삐져나와 실건물을 덮던 잔류(창문 미표시 회색 박스 + 모서리 1열 창문) 제거
function buildHLODMesh(scene, blocks) {
  if (!blocks.length) return null;
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0.04, envMapIntensity: 0.22 });
  const im = new THREE.InstancedMesh(geo, mat, blocks.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);
  const c = new THREE.Color();
  const byChunk = new Map();
  const blockChunks = new Array(blocks.length);
  const loadRefs = new Uint8Array(blocks.length);
  const masked = new Uint8Array(blocks.length);
  const chunkMasked = new Set();
  const ckOf = (tx, tz) => (tx + 32768) * 65536 + (tz + 32768);

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const yaw = b.yaw || 0;
    const y = heightAt(b.cx, b.cz) - 1.5;
    p.set(b.cx, y, b.cz); s.set(b.w, b.h + 1.5, b.d);
    q.setFromAxisAngle(Y, -yaw);
    m4.compose(p, q, s);
    im.setMatrixAt(i, m4);
    c.setRGB(b.r / 255, b.g / 255, b.b / 255, THREE.SRGBColorSpace);
    im.setColorAt(i, c);

    // 회전 사각형의 월드 AABB (0.5m 여유 축소: 경계 접촉만으로 이웃 청크에 등록되지 않게)
    const cs = Math.abs(Math.cos(yaw)), sn = Math.abs(Math.sin(yaw));
    const ex = Mmax(0, cs * b.w * 0.5 + sn * b.d * 0.5 - 0.5), ez = Mmax(0, sn * b.w * 0.5 + cs * b.d * 0.5 - 0.5);
    const list = [];
    for (let tx = Mfloor((b.cx - ex) / CHUNK_SIZE); tx <= Mfloor((b.cx + ex) / CHUNK_SIZE); tx++) {
      for (let tz = Mfloor((b.cz - ez) / CHUNK_SIZE); tz <= Mfloor((b.cz + ez) / CHUNK_SIZE); tz++) {
        const ck = ckOf(tx, tz);
        list.push(ck);
        let arr = byChunk.get(ck);
        if (!arr) byChunk.set(ck, arr = []);
        arr.push(i);
      }
    }
    blockChunks[i] = list;
  }
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  const baseMatrices = im.instanceMatrix.array.slice();
  // [BLDG-C31] 부분 업로드: 바뀐 블록마다 16 float 범위(three가 이웃 범위 병합). 한 프레임에 범위가 64개를 넘거나 이미 전체 업로드가
  //   예약됐으면 전체로 — fullPending은 실제 업로드(onUpload)에서만 내림. T36 누락 원인 = 옛 코드가 큰 구간에서 범위도 안 넣고 비우지도 않아
  //   같은 프레임 앞 호출의 범위만 올라가던 것(전체 예약 뒤 범위 추가도 같은 결과) → 이 플래그로 두 경우 모두 막음.
  let fullPending = false;
  //   전제(A5ad): 렌더러 1개·three r187이 업로드마다 onUpload 호출. 두 번째 렌더러가 같은 장면을 그리면 T36 재발 가능 — 그때는 전체 업로드로 되돌릴 것.
  im.instanceMatrix.onUpload(() => { fullPending = false; });
  im.frustumCulled = false;
  im.receiveShadow = false;
  im.castShadow = false;
  scene.add(im);

  function setChunkMasked(tx, tz, hide) {
    const ck = ckOf(tx, tz);
    const wantHide = !!hide;
    if (wantHide === chunkMasked.has(ck)) return false;
    if (wantHide) chunkMasked.add(ck);
    else chunkMasked.delete(ck);
    const list = byChunk.get(ck);
    if (!list) return false;

    const arr = im.instanceMatrix.array;
    let ch = false; // [BLDG-A23] 바뀐 블록 유무(전 minIdx·maxIdx는 이 판정에만 쓰였음 — idx는 늘 0..blocks.length−1이라 maxIdx ≥ minIdx ⇔ 하나라도 바뀜)

    for (let j = 0; j < list.length; j++) {
      const idx = list[j];
      const before = loadRefs[idx];
      loadRefs[idx] = wantHide ? before + 1 : Mmax(0, before - 1);
      const flag = loadRefs[idx] > 0 ? 1 : 0;
      if (masked[idx] === flag) continue;
      masked[idx] = flag;
      const o = idx * 16;
      for (let e = 0; e < 12; e++) if (!flag || e % 4 !== 3) arr[o + e] = flag ? 0 : baseMatrices[o + e];
      ch = true;
      if (!fullPending) im.instanceMatrix.addUpdateRange(o, 16);
    }

    if (ch) {
      const a = im.instanceMatrix;
      if (!fullPending && a.updateRanges.length > 64) { a.clearUpdateRanges(); fullPending = true; } // [BLDG-C31] 범위가 많으면 전체 1회
      a.needsUpdate = true;
    }
    return ch;
  }

  return {
    mesh: im,
    blocks,
    blockChunks,
    mat,
    setChunkMasked, // [BLDG-A37] 저장소 어디서도 안 읽던 masked·isChunkMasked 노출 제거(perf 게이트는 mesh·blocks·blockChunks만 읽음)
  };
}

// ── 메인 스트리머 ─────────────────────────────────────────
export function createChunkStreamer(scene, manifest, overviewBuf, hlodBuf, zeroHitch = null) {
  const root = new THREE.Group();
  root.name = 'chunk-streamer';
  scene.add(root);

  const terrainGroup = new THREE.Group();
  terrainGroup.name = 'terrain-tiles';
  scene.add(terrainGroup);
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.02, envMapIntensity: 0.22 });
  const station = SEOUL_HERO_LANDMARKS.find(lm => lm.id === 'seoul-station');
  const stationOrigin = new THREE.Vector2(
    (station.lon - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx,
    (SEOUL_ORIGIN.lat - station.lat) * SEOUL_ORIGIN.kz,
  );
  const plazaTerrainMat = terrainMat.clone();
  installTerrainDetail(terrainMat);
  installGroundDetail(terrainMat); // [SENTINEL-14c] 근거리 지표 얼룩·균열 — R07 자연 지형 훅 뒤에 체이닝 (서울역 광장 클론은 영향 없음)
  r01KeepHookOnClone(terrainMat);

  const pineFoliageTex = foliagePineTexture();
  const leafFoliageTex = foliageBroadleafTexture();

  // 공유 재질 (Poly Haven CC0 PBR 노멀/거칠기 + 프로시저럴 야간창문 · S-Map 투명화 일괄 제어, 0 추가 Draw Calls)
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), v2 = n => new THREE.Vector2(n, n);
  const mats = {
    wall: std({ map: windowTexture(false), emissiveMap: windowTexture(true), emissive: new THREE.Color(0xffd28c), emissiveIntensity: 0, roughness: 0.90, metalness: 0.03, normalScale: v2(0.55), envMapIntensity: 0.78 }),
    glass: applyParallaxInterior(std({ map: glassTexture(false), emissiveMap: glassTexture(true), emissive: new THREE.Color(0x6da8e6), emissiveIntensity: 0.06, roughness: 0.18, metalness: 0.28, normalScale: v2(0.28), envMapIntensity: 1.25 })),
    shop: std({ map: shopTexture(false), emissiveMap: shopTexture(true), emissive: new THREE.Color(0xffdfa8), emissiveIntensity: 0.05, roughness: 0.65, metalness: 0.12, normalScale: v2(0.55), envMapIntensity: 1.05 }),
    road: std({ roughness: 0.94, metalness: 0.02, normalScale: v2(0.6), envMapIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
    tree0: std({ color: 0xffffff, map: pineFoliageTex, alphaTest: 0.42, side: THREE.DoubleSide, transparent: false, roughness: 0.80, metalness: 0.0, envMapIntensity: 0.35 }),
    tree1: std({ color: 0xffffff, map: leafFoliageTex, alphaTest: 0.42, side: THREE.DoubleSide, transparent: false, roughness: 0.78, metalness: 0.0, envMapIntensity: 0.35 }),
    trunk: std({ color: 0xffffff, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.24 }),
  };

  // Three.js binds its shared empty texture for null sampler uniforms.
  const r01Wall = {
    uR01Giwa: { value: 0 }, uR01Granite: { value: 0 },
    tR01GiwaA: { value: null }, tR01GiwaN: { value: null },
    tR01GranA: { value: null }, tR01GranN: { value: null },
  };
  const r01Road = {
    uR01Walk: { value: 0 },
    tR01WalkA: { value: null }, tR01WalkN: { value: null },
  };
  installWallDetail(mats.wall, r01Wall);
  installShopDetail(mats.shop);
  installFoliageDetail(mats.tree0);
  installFoliageDetail(mats.tree1);
  installRoadDetail(mats.road, r01Road);
  installRoadDetail(plazaTerrainMat, r01Road, stationOrigin);
  [mats.wall, mats.shop, mats.road, mats.glass, mats.tree0, mats.tree1, plazaTerrainMat].forEach(r01KeepHookOnClone);

  // Poly Haven CC0 PBR 아틀라스 백그라운드 로드 (실패 시 무에러 프로시저럴 폴백 유지)
  const pbrTextures = [pineFoliageTex, leafFoliageTex];
  pbrTextures.forEach(t => zeroHitch?.initTexture?.(t)); // [BLDG-A41] 두 줄 → 같은 두 텍스처(pbrTextures 첫 두 항목, 이 시점 길이 2) 순서대로
  const pbrReadyPromise = Promise.all([
    'wall_rough', 'glass_rough', 'shop_rough', 'road_albedo', 'road_rough',
    'hanok_giwa_albedo', 'hanok_giwa_normal', 'granite_wall_albedo', 'granite_wall_normal',
    'sidewalk_granite_albedo', 'sidewalk_granite_normal', 'bark_albedo', 'bark_normal',
  ].map(n => loadPbrTexture(`textures/${n}.webp`, { srgb: n.endsWith('o'), repeatY: n[0] === 'b' ? 2.5 : 1 }))).then((loaded) => {
    const disp = (...a) => a.forEach(x => x?.dispose());
    const [wr, gr, sr, ra, rr, giA, giN, grA, grN, wkA, wkN, bkA, bkN] = loaded;
    const bindPair = (u, flag, aKey, nKey, a, n) => {
      if (!a || !n) return disp(a, n);
      u[aKey].value = a; u[nKey].value = n; u[flag].value = 1;
      pbrTextures.push(a, n);
    };
    bindPair(r01Wall, 'uR01Giwa', 'tR01GiwaA', 'tR01GiwaN', giA, giN);
    bindPair(r01Wall, 'uR01Granite', 'tR01GranA', 'tR01GranN', grA, grN);
    bindPair(r01Road, 'uR01Walk', 'tR01WalkA', 'tR01WalkN', wkA, wkN);
    const bind = (mat, slot, tex) => {
      if (!tex) return;
      mat[slot] = tex; mat.needsUpdate = true;
      pbrTextures.push(tex);
    };
    for (const [m, s, t] of [[mats.wall, 'roughnessMap', wr], [mats.glass, 'roughnessMap', gr], [mats.shop, 'roughnessMap', sr], [mats.road, 'map', ra], [mats.road, 'roughnessMap', rr]]) bind(m, s, t);
    if (bkA && bkN) {
      mats.trunk.color.setRGB(1.55, 1.50, 1.44);
      mats.trunk.normalScale.set(0.9, 0.9);
      bind(mats.trunk, 'map', bkA);
      bind(mats.trunk, 'normalMap', bkN);
    } else disp(bkA, bkN);
    for (const tex of pbrTextures) zeroHitch?.initTexture?.(tex);
    return pbrTextures;
  }).catch(() => pbrTextures);

  // Blender 4.0.2 자연 가로수·공원수 공용 지오메트리 (청크 언로드 시 dispose 방지용 sharedGeo)
  const withVcol = (g, r, gv, b) => {
    const n = g.attributes.position.count;
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { c[i * 3] = r; c[i * 3 + 1] = gv; c[i * 3 + 2] = b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  };
  const treeGeos = {
    pineC: withVcol(new THREE.ConeGeometry(0.28, 0.62, 7, 1).translate(0, 0.69, 0), 0.14, 0.28, 0.12),
    pineT: withVcol(new THREE.CylinderGeometry(0.03, 0.055, 0.55, 5).translate(0, 0.22, 0), 0.28, 0.18, 0.13),
    zelkC: withVcol(new THREE.IcosahedronGeometry(0.38, 1).translate(0, 0.72, 0), 0.18, 0.34, 0.13),
    zelkT: withVcol(new THREE.CylinderGeometry(0.03, 0.06, 0.55, 5).translate(0, 0.22, 0), 0.26, 0.22, 0.18),
  };
  treeGeos.ginkC = treeGeos.zelkC;
  treeGeos.ginkT = treeGeos.zelkT;
  const treeSwapList = []; // { im, slot } for hot-swap if chunk committed before GLB ready
  let treeGlbDone = false;

  const treeGlbReady = Promise.all(['pine', 'zelkova', 'ginkgo'].map(n => loadGlbGeometries(assetUrl(`models/tree-${n}.glb`)).catch(() => null))).then((glbs) => {
    const oldSet = new Set();
    const swapSlot = (slot, geo) => { if (geo) { if (treeGeos[slot]) oldSet.add(treeGeos[slot]); treeGeos[slot] = geo; } };
    glbs.forEach((glb, i) => {
      const k = ['pine', 'zelk', 'gink'][i];
      if (glb?.Canopy && glb?.Trunk) { swapSlot(k + 'C', glb.Canopy); swapSlot(k + 'T', glb.Trunk); }
    });
    treeGlbDone = true;
    for (const { im, slot } of treeSwapList) if (im && treeGeos[slot]) im.geometry = treeGeos[slot];
    treeSwapList.length = 0;
    const live = new Set(Object.values(treeGeos));
    for (const og of oldSet) if (!live.has(og)) og.dispose();
  }).catch(() => { treeGlbDone = true; treeSwapList.length = 0; });

  const ensurePbrTextures = () => Promise.all([pbrReadyPromise, treeGlbReady]).then(() => pbrTextures);
  const getPbrTextures = () => pbrTextures;

  // [BLDG-A41] 저장소 어디서도 부르지 않던 disposePbrTextures(API 노출)와 그것만 쓰던 상태(pbrDisposed·pbrBindings·r01UniformBindings·trunkBaseColor)·분기 제거 — 해제를 부르는 곳이 없어 pbrDisposed는 늘 false였음(동작 동일)

  // 원거리 HLOD 스카이라인 (활성 청크가 없는 2.5km+ 원경 담당)
  const hlod = hlodBuf ? buildHLODMesh(scene, decodeHLOD(hlodBuf)) : null;

  // Web Worker 풀 (CPU 코어에 맞춰 2~4개)
  const poolSize = Mmax(2, Mmin(4, (navigator.hardwareConcurrency || 2)));
  const workers = [];
  const pendingJobs = new Map();
  let nextJobId = 1;

  // 실측 건물 외벽색·마감 스타일·부착 디테일 & 수목 제외 원 (메인에서 1회 병렬 로드 후 워커 init으로 전달 — 중복 fetch·워커 번들 제거)
  const initDataP = Promise.all([
    fetch(assetUrl('data/building-colors.json')).then(r => (r.ok ? r.json() : null)).catch(() => null),
    fetch(assetUrl('data/landmark-tree-clear.json')).then(r => (r.ok ? r.json() : null)).catch(() => null),
    fetch(assetUrl('data/worker-tables.json')).then(r => (r.ok ? r.json() : null)).catch(() => null),
  ]).then(([bc, tc, tables]) => {
    const hex = s => (typeof s === 'string' && s.length === 7 ? [1, 3, 5].map(o => Math.pow(parseInt(s.slice(o, o + 2), 16) / 255, 2.2)) : null);
    const sm = { panel: 1, stone: 2, brick: 3, glass: 4 };
    const dm = { crown: 1, band: 2, fins: 4, sign: 8 };
    const bldgColors = (Array.isArray(bc?.buildings) ? bc.buildings : []).map(b => {
      const wc = hex(b.wall) || [0.7, 0.7, 0.68];
      const rc = hex(b.roof) || [-1, 0, 0];
      const ac = hex(b.accent) || wc.map(v => v * 0.42);
      let m = 0;
      for (const t of (b.detail || [])) m |= dm[t] || 0;
      const rad = b.r || 18;
      return [
        (b.lon - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx,
        (SEOUL_ORIGIN.lat - b.lat) * SEOUL_ORIGIN.kz,
        rad * rad,
        wc[0], wc[1], wc[2],
        rc[0], rc[1], rc[2],
        ac[0], ac[1], ac[2],
        sm[b.style] || 1,
        m,
      ];
    });
    const treeClear = (Array.isArray(tc?.circles) ? tc.circles : []).map(([lat, lon, r]) => [
      (lon - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx,
      (SEOUL_ORIGIN.lat - lat) * SEOUL_ORIGIN.kz,
      r * r,
    ]);
    return { bldgColors, treeClear, tables: Array.isArray(tables) ? tables : null };
  });

  const readyPromises = [];
  for (let i = 0; i < poolSize; i++) {
    const w = new Worker(new URL('./chunk-worker.js', import.meta.url), { type: 'module' });
    const slot = { w, busy: 0 };
    readyPromises.push(new Promise(resolve => {
      const onInit = e => {
        if (e.data?.type === 'ready') { w.removeEventListener('message', onInit); resolve(); }
      };
      w.addEventListener('message', onInit);
    }));
    w.addEventListener('message', e => {
      const msg = e.data;
      if (msg.type === 'built' || msg.type === 'builtTerrain' || msg.type === 'error') {
        slot.busy = Mmax(0, slot.busy - 1);
        const job = pendingJobs.get(msg.id);
        if (job) {
          pendingJobs.delete(msg.id);
          if (msg.type === 'error') job.reject(new Error(msg.message));
          else job.resolve(msg);
        }
        pumpQueues();
      }
    });
    workers.push(slot);
  }
  // 각 워커에 경량 지형 개요·한강교량 bbox·실측 건물색·수목 제외 원 1회 전달 — [JS-DIET-W] 메인이 디코드·변환한 데이터를 구조화 복제로 넘겨 워커 크기 절감
  const hanBridges = (HAN_BRIDGE_PACKED || []).map(a => {
    const [, w, x1, z1, ux, uz, sw0, sw1] = a, nx = -uz, nz = ux;
    let s0 = sw0, s1 = sw1;
    for (let i = 8; i + 6 < a.length; i += 7) { if (a[i + 1] < s0) s0 = a[i + 1]; if (a[i + 5] > s1) s1 = a[i + 5]; }
    const hw = w * 0.5 + 80, xs = [], zs = [];
    for (const s of [s0, s1]) for (const o of [-hw, hw]) { xs.push(x1 + ux * s + nx * o); zs.push(z1 + uz * s + nz * o); }
    return { w, x1, z1, ux, uz, nx, nz, sw0, sw1, s0, s1, x0: Mmin(...xs), x1b: Mmax(...xs), z0: Mmin(...zs), z1b: Mmax(...zs) };
  });
  initDataP.then(({ bldgColors, treeClear, tables }) => {
    for (const slot of workers) {
      slot.w.postMessage({ type: 'init', grid: manifest.grid, overview: overviewBuf ? OV : null, hanBridges, roofPalette: ROOF_PALETTE, bldgColors, treeClear, tables });
    }
  });
  const workersReady = Promise.all(readyPromises);

  // 청크 & 타일형 DEM 상태 & 캐시
  const loaded = new Map();            // key -> { tx, tz, lod, group, roadSegs } · [BLDG-A36b] 읽는 곳 없던 lastUsed 기록 제거(X30 8위)
  const rawCache = new Map();          // key -> ArrayBuffer (LRU)
  const inFlight = new Map();          // key -> { lod, token }
  const chunkQueue = [];               // [{ key, meta, lod, score, dist }]

  const terrainTileSet = new Set(manifest.terrain?.tiles || []);
  const terrainKeys = new Map();
  for (const key of terrainTileSet) {
    const comma = key.indexOf(',');
    terrainKeys.set(terrainNumberKey(+key.slice(0, comma), +key.slice(comma + 1)), key);
  }
  const chunkKeys = new Map();
  for (const key in manifest.chunks) {
    const { tx, tz } = manifest.chunks[key];
    chunkKeys.set(collNumKey(tx, tz), key);
  }
  const terrainTemplate = manifest.terrain?.template || 'chunks/height_{tx}_{tz}.bin';
  const terrainRawCache = new Map();   // key -> ArrayBuffer (LRU)
  const terrainFetching = new Map();   // key -> Promise<ArrayBuffer|null>
  const terrainLoaded = new Map();     // key -> { tx, tz, mesh }
  const terrainInFlight = new Map();   // key -> token
  const terrainQueue = [];             // [{ key, tx, tz, score, dist }]
  let nextFlightToken = 1;

  // AbortController 추적 (원거리 텔레포트 시 구 fetch 선점 취소)
  const activeControllers = new Map(); // id -> { ctrl, cx, cz }
  let nextCtrlId = 1;
  let abortedFetches = 0;

  // 프레임 예산 GPU 커밋 큐 (<= 1.8 ms/frame) + 분할 상가 간판 큐
  const FAST_SIGN_SPEED_MS = 28; // ~100 km/h 초과 고속 비행 시 간판 래스터화 스킵
  const FAST_SIGN_ALT_M = 90;    // 고고도 비행 시 지상 간판 래스터화 스킵
  const SIGN_MAX_DIST = 520;
  const commitQueue = [];              // [{ kind: 'chunk'|'terrain', score, ... }]
  const signQueue = new Map();         // key -> { key, tx, tz, task }
  let spikeLabel = null; // perf 계측 전용: 예산 초과 커밋을 performance.measure로 표시 (호출 경로 무관)
  let lastCommitMs = 0, maxCommitMs = 0, overBudgetFrames = 0, lastCommitted = 0, totalCommitted = 0;
  // [SENTINEL-08b] 프레임당 신규 GPU 업로드 바이트 상한 (단일 항목이 상한보다 크면 그 프레임엔 그 1개만 커밋)
  const MAX_UPLOAD_BYTES_PER_FRAME = 1.5 * 1024 * 1024;
  let maxUploadBytes = 0, commitFrames = 0, deferredByBytes = 0, disposedItems = 0, overCapMultiFrames = 0;
  const commitMsRing = new Float32Array(1024); // 커밋 프레임 소요 시간 (p95 산출용, 할당 0)
  let commitMsCount = 0;
  let skippedFastSigns = 0;
  let lastPosX = 0, lastPosZ = 0, hasPos = false;
  let lastSpeed = 0, lastAltAbove = 0;
  let lastCamera = null;
  const _camDirScratch = new THREE.Vector3();

  const collider = new ChunkCollider();
  // [ARCH-3] ?arch=1: arch-inst 후보는 워커가 렌더 메시만 생략 → 지연 청크(arch-instancing.js)의 아키타입별 InstancedMesh 풀(아키타입당 DC 1)
  const ARCH_ON = /[?&]arch=1/.test(globalThis.location?.search || ''), archChunks = new Map();
  let archDirty = false, archMod = null;
  const archP = ARCH_ON && import('./arch-instancing.js').then(m => (archMod = m.createArchPool({ root, mats, assetUrl, heightAt, shadows: () => shadowsEnabled }))).catch(() => null);
  const archSet = (key, a) => { if (a?.length ? archChunks.set(key, a) : archChunks.delete(key)) archDirty = true; };
  let totalBytesFetched = 0;
  let shadowsEnabled = true;

  // LOD 반경 프리셋 (2km+ 원경은 단일 draw call HLOD 스카이라인이 담당)
  const LOD_PRESETS = {
    high: { nearR: 850, midR: 1900, evictR: 2500, maxRawCache: 120 },
    med:  { nearR: 680, midR: 1550, evictR: 2100, maxRawCache: 80 },
    low:  { nearR: 520, midR: 1150, evictR: 1650, maxRawCache: 50 },
  };
  let lodCfg = LOD_PRESETS.high;

  function attachTreesInstanced(g, built) {
    const { trees0Mats, trees1Mats, treeBs, tx, tz } = built;
    const addMesh = (slot, mat, matsArr, recvShadow) => {
      if (!matsArr?.length) return;
      const im = new THREE.InstancedMesh(treeGeos[slot], mat, matsArr.length >> 4);
      im.userData.sharedGeo = true;
      im.instanceMatrix.array.set(matsArr);
      im.instanceMatrix.needsUpdate = true;
      im.receiveShadow = recvShadow;
      if (treeBs) im.boundingSphere = new THREE.Sphere(new THREE.Vector3(treeBs[0], treeBs[1], treeBs[2]), treeBs[3]);
      else im.computeBoundingSphere();
      if (!treeGlbDone) treeSwapList.push({ im, slot });
      g.add(im);
    };
    addMesh('pineC', mats.tree0, trees0Mats, shadowsEnabled);
    addMesh('pineT', mats.trunk, trees0Mats, false);
    const k = ((tx * 31 + tz * 17) & 1) ? 'gink' : 'zelk';
    addMesh(k + 'C', mats.tree1, trees1Mats, shadowsEnabled);
    addMesh(k + 'T', mats.trunk, trees1Mats, false);
  }

  function assembleGroup(built, skipDet = false) {
    const g = new THREE.Group(), near = built.lod === 'near', sh = shadowsEnabled;
    const add = (k, mat, cast, recv) => {
      if (!built[k]) return null;
      const m = new THREE.Mesh(makeGeo(built[k]), mat);
      if (cast) m.castShadow = true;
      if (recv) m.receiveShadow = true;
      g.add(m);
      return m;
    };
    add('wall', mats.wall, sh && near, sh && near);
    if (!skipDet) {
      const det = add('det', mats.wall, sh, sh);
      if (det) g.userData.det = det;
    }
    add('glass', mats.glass, sh && near, sh && near);
    const shop = add('shop', mats.shop, 0, sh);
    if (shop) g.userData.shopGeo = shop.geometry;
    add('road', mats.road, 0, sh && near);
    if (built.trees0Mats || built.trees1Mats) attachTreesInstanced(g, built);
    return g;
  }

  async function trackedFetch(url, cx, cz, abortable = true) {
    if (!abortable) return fetch(url);
    const id = nextCtrlId++;
    const ctrl = new AbortController();
    activeControllers.set(id, { ctrl, cx, cz });
    try {
      return await fetch(url, { signal: ctrl.signal });
    } finally {
      activeControllers.delete(id);
    }
  }

  const lruGet = (m, k) => { const v = m.get(k); if (v) { m.delete(k); m.set(k, v); } return v; };
  const lruCap = (m, n) => { while (m.size > n) m.delete(m.keys().next().value); };
  const cMid = (t, s = CHUNK_SIZE) => (t + 0.5) * s;
  const isFastFlight = () => lastSpeed > FAST_SIGN_SPEED_MS || lastAltAbove > FAST_SIGN_ALT_M;

  function cacheDecodedTerrainTile(key, buf) {
    let decoded = lruGet(terrainDataCache, key);
    if (decoded) {
      if (decoded._numKey !== undefined) terrainDataByNum.set(decoded._numKey, decoded);
      return decoded;
    }
    decoded = decodeTerrainTile(buf, 1);
    const numKey = terrainNumberKey(decoded.tx, decoded.tz);
    decoded._numKey = numKey;
    terrainDataCache.set(key, decoded);
    terrainDataByNum.set(numKey, decoded);
    if (terrainDataCache.size > MAX_TERRAIN_DATA_CACHE) {
      for (const [k, v] of terrainDataCache.entries()) {
        if (terrainDataCache.size <= MAX_TERRAIN_DATA_CACHE) break;
        if (!terrainLoaded.has(k)) {
          terrainDataCache.delete(k);
          if (v?._numKey !== undefined) terrainDataByNum.delete(v._numKey);
          if (v === lastTerrainTile) {
            lastTerrainTx = 1e9;
            lastTerrainTz = 1e9;
            lastTerrainTile = null;
          }
        }
      }
    }
    return decoded;
  }

  async function fetchTerrainRaw(tx, tz, abortable = true) {
    const key = terrainTileKey(tx, tz);
    if (!terrainTileSet.has(key)) return null;
    const cached = lruGet(terrainRawCache, key);
    if (cached) {
      if (!terrainDataCache.has(key)) cacheDecodedTerrainTile(key, cached);
      return cached;
    }
    if (terrainFetching.has(key)) {
      const existing = await terrainFetching.get(key);
      if (existing || abortable) return existing;
      // 이전 abortable fetch가 preempt로 중단되어 null을 반환한 경우, 비취소로 1회 재시도
      const retryCached = terrainRawCache.get(key);
      if (retryCached) {
        if (!terrainDataCache.has(key)) cacheDecodedTerrainTile(key, retryCached);
        return retryCached;
      }
      if (terrainFetching.has(key)) return terrainFetching.get(key);
    }

    const cx = cMid(tx, TERRAIN_TILE_SIZE), cz = cMid(tz, TERRAIN_TILE_SIZE);
    const url = assetUrl(terrainTemplate.replace('{tx}', tx).replace('{tz}', tz));
    const prom = (async () => {
      try {
        const res = await trackedFetch(url, cx, cz, abortable);
        if (!res.ok) throw new Error('DEM tile fetch failed ' + key);
        const buf = await res.arrayBuffer();
        totalBytesFetched += buf.byteLength;
        terrainRawCache.set(key, buf);
        lruCap(terrainRawCache, MAX_TERRAIN_DATA_CACHE);
        cacheDecodedTerrainTile(key, buf);
        return buf;
      } catch (err) {
        if (err?.name === 'AbortError') return null;
        throw err;
      } finally {
        if (terrainFetching.get(key) === prom) terrainFetching.delete(key);
      }
    })();
    terrainFetching.set(key, prom);
    return prom;
  }

  async function fetchRaw(key, meta, abortable = true) {
    const cached = lruGet(rawCache, key);
    if (cached) return cached;
    const res = await trackedFetch(assetUrl('chunks/' + meta.file), cMid(meta.tx), cMid(meta.tz), abortable);
    if (!res.ok) throw new Error('Chunk fetch failed ' + meta.file);
    const buf = await res.arrayBuffer();
    totalBytesFetched += buf.byteLength;
    rawCache.set(key, buf);
    lruCap(rawCache, lodCfg.maxRawCache);
    return buf;
  }

  const signCache = new Map();
  let signGlowIntensity = 0.08;

  async function fetchSigns(key, meta, abortable = true) {
    if (!meta.sFile) return null;
    if (signCache.has(key)) return signCache.get(key);
    try {
      const res = await trackedFetch(assetUrl('chunks/' + meta.sFile), cMid(meta.tx), cMid(meta.tz), abortable);
      if (!res.ok) return null;
      const data = await res.json();
      signCache.set(key, data);
      lruCap(signCache, lodCfg.maxRawCache);
      return data;
    } catch { return null; }
  }

  function setSignGlow(v) {
    signGlowIntensity = v;
    root.traverse(o => {
      if (o.isMesh && o.userData.isSign && o.material) {
        o.material.emissiveIntensity = v;
      }
    });
  }

  const MAX_ACTIVE_JOBS = poolSize * 2;
  let activeJobs = 0;
  const initialPins = new Set();

  function isPinned(cx, cz, radius) {
    for (const pin of initialPins) {
      if (Mhypot(cx - pin.x, cz - pin.z) <= radius) return true;
    }
    return false;
  }
  const distLast = (x, z) => Mhypot(x - lastPosX, z - lastPosZ);
  const farUnpinned = (cx, cz, r) => distLast(cx, cz) > r && !isPinned(cx, cz, r);

  function leastBusyWorker() {
    let best = workers[0];
    for (let i = 1; i < workers.length; i++) {
      if (workers[i].busy < best.busy) best = workers[i];
    }
    return best;
  }

  function isChunkFlightCurrent(key, lod, token) {
    const f = inFlight.get(key);
    return !!f && f.lod === lod && f.token === token;
  }
  function clearChunkFlight(key, token) {
    if (inFlight.get(key)?.token === token) inFlight.delete(key);
  }
  function isTerrainFlightCurrent(key, token) {
    return terrainInFlight.get(key) === token;
  }
  function clearTerrainFlight(key, token) {
    if (terrainInFlight.get(key) === token) terrainInFlight.delete(key);
  }

  const pendingDisposals = [];
  function deferDispose(target, immediate = false) {
    if (!target) return;
    if (immediate) {
      if (typeof target.dispose === 'function' && !target.isObject3D) target.dispose();
      else disposeGroup(target);
      return;
    }
    // 그룹은 지오메트리·인스턴스·소유 머티리얼/텍스처 단위로 쪼개 프레임당 시간 예산 안에서 낱개 해제
    if (target.isObject3D) collectDisposables(target, pendingDisposals);
    else pendingDisposals.push(target);
  }
  // 지연 해제 큐 즉시 비우기 (GPU 메모리 계측 직전·dispose 경로용)
  function drainDisposals() {
    while (pendingDisposals.length) disposeOne(pendingDisposals.pop());
  }
  function disposeOne(d) {
    if (d.isObject3D && !d.isInstancedMesh) disposeGroup(d);
    else d.dispose();
    disposedItems++;
  }

  function cancelSignTask(key) {
    const job = signQueue.get(key);
    if (!job) return;
    const m = job.pendingMesh;
    if (m) { m.geometry?.dispose?.(); m.material?.map?.dispose?.(); m.material?.dispose?.(); }
    job.task?.dispose?.();
    signQueue.delete(key);
  }

  const sCtx = (g, b) => ({ shop: g.userData.shopGeo, blds: b, pip: pointInPoly });
  function enqueueSignTask(key, tx, tz, signs) {
    if (signQueue.has(key)) return;
    const entry = loaded.get(key);
    if (!entry || entry.lod !== 'near' || entry.signMesh || entry.ps === null) return;
    const task = createSignChunkTask(signs, heightAt, signGlowIntensity, sCtx(entry.group, collider.byChunk.get(key)));
    if (!task) { entry.ps = null; return; }
    signQueue.set(key, { key, tx, tz, task });
  }

  function attachSign(entry, sm) {
    zeroHitch?.initTexture?.(sm.material?.map);
    entry.group.add(sm);
    entry.signMesh = sm;
    entry.ps = null;
  }

  function requestDeferredSigns(key, entry) {
    if (entry.sf || !entry.meta?.sFile) return;
    entry.sf = true;
    fetchSigns(key, entry.meta, true).then(signs => {
      entry.sf = false;
      const cur = loaded.get(key);
      if (!cur || cur !== entry || cur.lod !== 'near' || cur.signMesh || cur.ps === null) return;
      cur.ps = signs || [];
      if (!isFastFlight() && (!hasPos || distLast(cMid(cur.tx), cMid(cur.tz)) <= 560)) {
        enqueueSignTask(key, cur.tx, cur.tz, cur.ps);
      }
    }).catch(() => { entry.sf = false; });
  }

  let pendingDets = 0;
  function attachDeferredDet(rec) {
    if (!rec?.pd) return false;
    const m = new THREE.Mesh(makeGeo(rec.pd), mats.wall);
    if (shadowsEnabled) { m.castShadow = true; m.receiveShadow = true; }
    rec.group.add(m);
    rec.group.userData.det = m;
    rec.pd = null;
    pendingDets = Mmax(0, pendingDets - 1);
    return true;
  }

  function commitChunkPayload(entry) {
    const { key, meta, lod, built, signs, token } = entry;
    // 이미 다른 요청/언로드로 무효화된 경우 스킵 (immediate 요청은 중복 커밋만 회피)
    const current = isChunkFlightCurrent(key, lod, token);
    if (!entry.immediate && !current) return false;
    if (entry.immediate && !current && loaded.get(key)?.lod === lod) return false;
    clearChunkFlight(key, token);

    const cx = cMid(meta.tx), cz = cMid(meta.tz);
    if (!entry.immediate) {
      if (lod === 'mid' && loaded.get(key)?.lod === 'near' && isPinned(cx, cz, lodCfg.evictR)) return false;
      if (hasPos && farUnpinned(cx, cz, lodCfg.evictR)) return false;
    }

    cancelSignTask(key);
    const prev = loaded.get(key);
    const fast = !entry.immediate && isFastFlight();
    const deferDet = fast && lod === 'near' && !!built.det;
    const group = assembleGroup(built, deferDet);
    let signMesh = null;
    // ps: Array = 준비됨, undefined = sFile 지연 조회 대기, null = 완료/불필요
    let pendingSigns = null;
    if (lod === 'near') {
      const ready = !meta.sFile || signs !== null;
      if (!ready) pendingSigns = undefined;
      else if (signs?.length || group.userData.shopGeo) {
        if (entry.immediate) {
          signMesh = buildSignChunkMesh(signs, heightAt, signGlowIntensity, sCtx(group, built.coll));
          if (signMesh) { zeroHitch?.initTexture?.(signMesh.material?.map); group.add(signMesh); }
        } else {
          pendingSigns = signs || [];
        }
      }
    }
    root.add(group);
    if (prev) {
      if (prev.pd) { prev.pd = null; pendingDets = Mmax(0, pendingDets - 1); }
      root.remove(prev.group);
      deferDispose(prev.group, entry.immediate);
      if (!built.roadSegs) for (const road of prev.roadSegs || []) road.sidewalkSurfaces = undefined;
    }
    if (deferDet) pendingDets++;
    loaded.set(key, {
      key, tx: meta.tx, tz: meta.tz, meta, lod, group, signMesh, ps: pendingSigns, sf: false, pd: deferDet ? built.det : null, /* [BLDG-A36b] 내부 레코드 필드 ps(지연 간판)·sf(간판 요청 중)·pd(고속 비행 지연 det)·wu(마지막 원함 갱신 번호) */
      roadSegs: built.roadSegs || (prev?.roadSegs || null),
      wu: 0,
    });
    if (hlod) hlod.setChunkMasked(meta.tx, meta.tz, true);
    collider.setChunk(key, lod === 'near' ? (built.coll || []) : null);
    collider.setRoad(key, built.road);
    if (ARCH_ON) archSet(key, built.arch);

    if (!entry.immediate && lod === 'near' && pendingSigns !== null) {
      if (fast) skippedFastSigns++;
      else if (pendingSigns && (!hasPos || distLast(cx, cz) <= 560)) enqueueSignTask(key, meta.tx, meta.tz, pendingSigns);
    }
    entry._detDeferred = deferDet ? packBytes(built.det) : 0;
    return true;
  }

  function commitTerrainPayload(entry) {
    const { key, tx, tz, built, token } = entry;
    const current = isTerrainFlightCurrent(key, token);
    if (!entry.immediate && !current) return false;
    if (entry.immediate && !current && terrainLoaded.has(key)) return false;
    clearTerrainFlight(key, token);
    if (built.empty) return false;
    if (!entry.immediate && hasPos && farUnpinned(cMid(tx, TERRAIN_TILE_SIZE), cMid(tz, TERRAIN_TILE_SIZE), lodCfg.evictR + 500)) return false;
    const prev = terrainLoaded.get(key);
    const geo = makeTerrainGeo(built);
    const plazaTile = tx === Mfloor(stationOrigin.x / TERRAIN_TILE_SIZE)
      && tz === Mfloor(stationOrigin.y / TERRAIN_TILE_SIZE);
    const mesh = new THREE.Mesh(geo, plazaTile ? plazaTerrainMat : terrainMat);
    mesh.receiveShadow = shadowsEnabled;
    mesh.castShadow = false;
    terrainGroup.add(mesh);
    if (prev) {
      terrainGroup.remove(prev.mesh);
      deferDispose(prev.mesh.geometry, entry.immediate);
    }
    terrainLoaded.set(key, { key, tx, tz, mesh, wu: 0 });
    setOverviewTileMasked(tx, tz, true);
    return true;
  }

  function nextCommitIndex() {
    let bestIdx = 0;
    let bestScore = Infinity;
    for (let i = 0; i < commitQueue.length; i++) {
      const it = commitQueue[i];
      const s = (it.score ?? 0) - (it.kind === 'terrain' ? 50 : 0);
      if (s < bestScore) { bestScore = s; bestIdx = i; }
    }
    return bestIdx;
  }
  function takeCommitItem(bestIdx) {
    const item = commitQueue[bestIdx];
    const last = commitQueue.pop();
    if (bestIdx < commitQueue.length) commitQueue[bestIdx] = last;
    return item;
  }

  function pickClosestSignJob() {
    let bestKey = null;
    let bestJob = null;
    let bestDist = Infinity;
    for (const [k, job] of signQueue) {
      const d = hasPos ? distLast(cMid(job.tx), cMid(job.tz)) : 0;
      if (d < bestDist) { bestDist = d; bestKey = k; bestJob = job; }
    }
    return bestJob ? { key: bestKey, job: bestJob, dist: bestDist } : null;
  }

  function flushCommits(budgetMs = 1.8) {
    const fast = budgetMs > 0 && isFastFlight();
    const canProcessSigns = !fast && signQueue.size > 0;
    const canHydrateDet = !fast && pendingDets > 0;
    if (!commitQueue.length && !canProcessSigns && !canHydrateDet && !pendingDisposals.length) {
      lastCommitMs = 0;
      lastCommitted = 0;
      return 0;
    }
    const t0 = performance.now();
    let committed = 0;
    let signWorked = false;
    let signAttached = false;
    let nearCommitted = false;

    let frameBytes = 0;
    while (commitQueue.length) {
      if (committed > 0 && budgetMs > 0 && (nearCommitted || fast || performance.now() - t0 >= budgetMs * 0.32)) break;
      const idx = commitQueue.length === 1 ? 0 : nextCommitIndex();
      const bytes = commitQueue[idx].bytes || 0;
      // 다음 렌더의 GPU 업로드량을 프레임당 상한으로 자른다 (첫 항목은 항상 허용해 기아 방지)
      if (budgetMs > 0 && committed > 0 && frameBytes + bytes > MAX_UPLOAD_BYTES_PER_FRAME) { deferredByBytes++; break; }
      const item = takeCommitItem(idx);
      let applied;
      if (item.kind === 'terrain') applied = commitTerrainPayload(item);
      else {
        applied = commitChunkPayload(item);
        if (applied && item.lod === 'near') nearCommitted = true;
      }
      if (applied) frameBytes += Mmax(0, bytes - (item._detDeferred || 0));
      committed++;
      totalCommitted++;
      if (budgetMs > 0 && performance.now() - t0 >= budgetMs) break;
    }

    if (budgetMs <= 0) drainDisposals();
    else if (pendingDisposals.length && committed === 0) {
      // [SENTINEL-08b] 고속 비행 중엔 프레임당 1개만 해제해 gl.deleteBuffer 연속 스톨 차단
      if (fast) disposeOne(pendingDisposals.pop());
      else {
        do disposeOne(pendingDisposals.pop());
        while (pendingDisposals.length && performance.now() - t0 < budgetMs * 0.35);
      }
    }

    if (canHydrateDet && (budgetMs <= 0 || (committed === 0 && !commitQueue.length && performance.now() - t0 < budgetMs * 0.4))) {
      for (const rec of loaded.values()) {
        if (!rec.pd) continue;
        if (attachDeferredDet(rec)) signAttached = true;
        if (budgetMs > 0) break;
      }
    }

    // 잔여 프레임 예산 내 상가 간판 2D 래스터화/텍스처 업로드 분할 실행 (고속 비행·청크 커밋 프레임 스킵)
    if (canProcessSigns && (budgetMs <= 0 || (committed === 0 && !commitQueue.length && performance.now() - t0 < budgetMs * 0.4))) {
      const deadline = budgetMs > 0 ? t0 + budgetMs * 0.78 : Infinity;
      while (signQueue.size > 0) {
        if (budgetMs > 0 && performance.now() >= deadline) break;
        const picked = pickClosestSignJob();
        if (!picked) break;
        const { key: sk, job, dist } = picked;
        const entry = loaded.get(sk);
        if (!entry || entry.lod !== 'near' || entry.signMesh || (budgetMs > 0 && hasPos && dist > 580)) {
          cancelSignTask(sk);
          continue;
        }
        signWorked = true;
        if (job.pendingMesh) {
          const mesh = job.pendingMesh;
          job.pendingMesh = null;
          attachSign(entry, mesh); signAttached = true;
          cancelSignTask(sk);
          if (budgetMs <= 0) continue;
          break;
        }
        if (budgetMs <= 0) {
          while (!job.task.done) {
            const mesh = job.task.step(Infinity, 32, () => signGlowIntensity);
            if (mesh) { attachSign(entry, mesh); signAttached = true; break; }
          }
          cancelSignTask(sk);
        } else {
          const mesh = job.task.step(deadline, 1, () => signGlowIntensity);
          if (mesh) job.pendingMesh = mesh;
          else if (job.task.done) { entry.ps = null; cancelSignTask(sk); }
          break; // 프레임당 최대 1개 간판 청크만 진행해 1.8ms 예산 엄수
        }
      }
    }

    const elapsed = performance.now() - t0;
    lastCommitMs = +elapsed.toFixed(2);
    if (spikeLabel && budgetMs > 0 && elapsed > budgetMs) performance.measure(spikeLabel, { start: t0, end: t0 + elapsed });
    lastCommitted = committed;
    if (budgetMs > 0 && budgetMs < 50 && (committed > 0 || signWorked)) {
      if (elapsed > maxCommitMs) maxCommitMs = lastCommitMs;
      if (elapsed > budgetMs * 1.5) overBudgetFrames++;
      if (frameBytes > maxUploadBytes) maxUploadBytes = frameBytes;
      if (committed > 1 && frameBytes > MAX_UPLOAD_BYTES_PER_FRAME) overCapMultiFrames++; // 설계상 0이어야 함
      commitMsRing[commitMsCount++ & 1023] = elapsed;
      commitFrames++;
    }
    if (committed > 0 || signAttached) {
      if (zeroHitch && lastCamera) zeroHitch.cullChunkDetails(loaded, lastCamera, SIGN_MAX_DIST, fast);
      if (committed > 0) pumpQueues();
    }
    return committed;
  }

  const runWorker = (msg, xfer) => {
    const slot = leastBusyWorker();
    slot.busy++;
    const id = nextJobId++;
    return new Promise((resolve, reject) => {
      pendingJobs.set(id, { resolve, reject });
      slot.w.postMessage({ ...msg, id }, xfer);
    });
  };

  async function runTerrainJob(item, immediate = false, token = item.token) {
    const { key, tx, tz } = item;
    try {
      await workersReady;
      const demRaw = await fetchTerrainRaw(tx, tz, !immediate);
      if (!demRaw) { clearTerrainFlight(key, token); return; }
      if (!immediate && !isTerrainFlightCurrent(key, token)) return;
      const copy = demRaw.slice(0);
      const built = await runWorker({ type: 'buildTerrain', key, demBuf: copy }, [copy]);
      if (!immediate && !isTerrainFlightCurrent(key, token)) return;
      if (!immediate && hasPos && farUnpinned(cMid(tx, TERRAIN_TILE_SIZE), cMid(tz, TERRAIN_TILE_SIZE), lodCfg.evictR + 500)) {
        clearTerrainFlight(key, token);
        return;
      }
      const payload = { kind: 'terrain', key, tx, tz, built, immediate, token, score: item.score ?? item.dist ?? 0, bytes: uploadBytesOf(built) };
      if (immediate) commitTerrainPayload(payload);
      else commitQueue.push(payload);
    } catch (e) {
      clearTerrainFlight(key, token);
      if (e?.name !== 'AbortError') console.warn('terrain build err', key, e);
    } finally {
      if (!immediate) { activeJobs = Mmax(0, activeJobs - 1); pumpQueues(); }
    }
  }

  async function runChunkJob(item, immediate = false, token = item.token) {
    const { key, meta, lod } = item;
    try {
      await workersReady;
      const ttx = Mfloor(meta.tx / 2), ttz = Mfloor(meta.tz / 2);
      const tKey = terrainTileKey(ttx, ttz);
      const ndx = (meta.tx & 1) ? 1 : -1, ndz = (meta.tz & 1) ? 1 : -1;
      const skipSignFetch = !immediate && isFastFlight();
      const [raw, demRaw, dX, dZ, dXZ, signs] = await Promise.all([
        fetchRaw(key, meta, !immediate),
        ...[[0, 0], [ndx, 0], [0, ndz], [ndx, ndz]].map(([a, b]) => fetchTerrainRaw(ttx + a, ttz + b, !immediate)),
        (lod === 'near' && !skipSignFetch) ? fetchSigns(key, meta, !immediate) : null,
      ]);
      // 10m DEM 타일이 존재하나 fetch가 중단(aborted)된 경우 저해상도 80m 개요 폴백 금지
      if (terrainTileSet.has(tKey) && !demRaw) { clearChunkFlight(key, token); return; }
      if (!immediate && !isChunkFlightCurrent(key, lod, token)) return;
      // [ARCH-3] 원본 버퍼 전송 전 arch-inst 검증(SHA-256) → 워커엔 렌더 생략 비트 마스크만
      const am = ARCH_ON && await archP.then(m => m?.prep(meta, raw)).catch(() => null);
      if (!immediate && !isChunkFlightCurrent(key, lod, token)) return;
      const copy = raw.slice(0), demCopy = demRaw ? demRaw.slice(0) : null;
      const extraDemBufs = [dX, dZ, dXZ].filter(Boolean).map(ex => ex.slice(0));
      const transfers = demCopy ? [copy, demCopy, ...extraDemBufs] : [copy, ...extraDemBufs];
      if (am) transfers.push(am.mask.buffer);
      const built = await runWorker({ type: 'build', key, lod, buffer: copy, demBuf: demCopy, extraDemBufs, arch: am?.mask }, transfers);
      if (am) built.arch = built.archVeto ? am.drop(built.archVeto) : am.inst;
      if (!immediate && !isChunkFlightCurrent(key, lod, token)) return;
      if (!immediate && hasPos && farUnpinned(cMid(meta.tx), cMid(meta.tz), lodCfg.evictR)) {
        clearChunkFlight(key, token);
        return;
      }
      const payload = { kind: 'chunk', key, meta, lod, built, signs, immediate, token, score: item.score ?? item.dist ?? 0, bytes: uploadBytesOf(built) };
      if (immediate) commitChunkPayload(payload);
      else commitQueue.push(payload);
    } catch (e) {
      clearChunkFlight(key, token);
      if (e?.name !== 'AbortError') console.warn('chunk build err', key, e);
    } finally {
      if (!immediate) { activeJobs = Mmax(0, activeJobs - 1); pumpQueues(); }
    }
  }

  function pumpQueues() {
    while (activeJobs + commitQueue.length < MAX_ACTIVE_JOBS && (terrainQueue.length || chunkQueue.length)) {
      // 지형 타일과 500m 청크 중 우선순위 점수(score)가 낮은 쪽 먼저 처리
      const hasT = terrainQueue.length > 0;
      const hasC = chunkQueue.length > 0;
      if (hasT && (!hasC || terrainQueue[0].score <= chunkQueue[0].score)) {
        const item = terrainQueue.shift();
        if (terrainLoaded.has(item.key) || terrainInFlight.has(item.key)) continue;
        const token = nextFlightToken++;
        terrainInFlight.set(item.key, token);
        activeJobs++;
        runTerrainJob(item, false, token);
      } else {
        const item = chunkQueue.shift();
        const cur = loaded.get(item.key);
        if (cur && cur.lod === item.lod) continue;
        if (cur && cur.lod === 'near' && item.lod === 'mid' && isPinned(cMid(item.meta.tx), cMid(item.meta.tz), lodCfg.evictR)) continue;
        const inf = inFlight.get(item.key);
        if (inf && (inf.lod === item.lod || inf.immediate || (inf.lod === 'near' && item.lod === 'mid'))) continue;
        const token = nextFlightToken++;
        inFlight.set(item.key, { lod: item.lod, token });
        activeJobs++;
        runChunkJob(item, false, token);
      }
    }
  }

  // 원거리 텔레포트 시 구 영역 진행 중 fetch 선점 취소
  function preempt(x, z) {
    lastPosX = x; lastPosZ = z; hasPos = true;
    const cutoff = lodCfg.evictR;
    for (const [id, entry] of activeControllers) {
      if (distLast(entry.cx, entry.cz) > cutoff && !isPinned(entry.cx, entry.cz, cutoff + 500)) {
        entry.ctrl.abort();
        activeControllers.delete(id);
        abortedFetches++;
      }
    }
    chunkQueue.length = 0;
    terrainQueue.length = 0;
    // 커밋 큐에 남은 원거리 페이로드 정리
    for (let i = commitQueue.length - 1; i >= 0; i--) {
      const it = commitQueue[i];
      if (it.immediate) continue;
      const cx = it.kind === 'terrain' ? cMid(it.tx, TERRAIN_TILE_SIZE) : cMid(it.meta.tx);
      const cz = it.kind === 'terrain' ? cMid(it.tz, TERRAIN_TILE_SIZE) : cMid(it.meta.tz);
      if (farUnpinned(cx, cz, cutoff + 500)) {
        (it.kind === 'terrain' ? clearTerrainFlight : clearChunkFlight)(it.key, it.token);
        commitQueue.splice(i, 1);
      }
    }
    for (const [k, job] of signQueue) {
      if (distLast(cMid(job.tx), cMid(job.tz)) > 580) cancelSignTask(k);
    }
  }

  let lastUpdateT = -1, commitNext = false;
  let updateSerial = 0;
  function update(pos, vel = null, force = false, forwardOrCam = null) {
    // 3번째 인자로 forward/camera 객체가 직접 전달되는 호출 규약도 호환 지원
    if (typeof force === 'object' && force !== null) {
      forwardOrCam = force;
      force = false;
    }
    if (archMod) try { if (archDirty) { archDirty = false; archMod.flush(archChunks); } archMod.sync(); } catch (e) { archMod = null; console.warn('[ARCH-3]', e); } // 실패 시 인스턴싱만 중단
    let forward = forwardOrCam;
    if (forwardOrCam?.isCamera) {
      lastCamera = forwardOrCam;
    }

    lastPosX = pos.x; lastPosZ = pos.z; hasPos = true;
    lastSpeed = vel ? Mhypot(vel.x || 0, vel.y || 0, vel.z || 0) : 0;
    lastAltAbove = pos.y - heightAt(pos.x, pos.z);

    // 매 프레임 1.8ms 예산 내로 완료된 워커 지오메트리를 점진적으로 GPU 커밋 (히치 제로)
    const now = performance.now(), due = force || now - lastUpdateT >= 160, fast = !force && isFastFlight();
    _pxShared.uTime.value = now * 0.001;
    if (due && fast && !commitNext) commitNext = true;
    else { commitNext = false; flushCommits(1.8); if (due && fast) return; }
    if (!due) return;
    lastUpdateT = now;
    const wantedUpdate = ++updateSerial;

    if (forwardOrCam?.isCamera) {
      forwardOrCam.getWorldDirection(_camDirScratch);
      forward = _camDirScratch;
    }
    if (zeroHitch && lastCamera) {
      zeroHitch.updateFrustum(lastCamera);
      zeroHitch.cullChunkDetails(loaded, lastCamera, SIGN_MAX_DIST, isFastFlight());
    }

    // 저속/보행 시 근접 청크의 지연 상가 간판 큐 복구
    if (!isFastFlight()) {
      for (const entry of loaded.values()) {
        const k = entry.key;
        if (entry.lod !== 'near' || entry.signMesh || entry.ps === null || signQueue.has(k)) continue;
        if (distLast(cMid(entry.tx), cMid(entry.tz)) > 540) continue;
        if (entry.ps) enqueueSignTask(k, entry.tx, entry.tz, entry.ps);
        else if (entry.meta?.sFile && !entry.sf) requestDeferredSigns(k, entry);
      }
    }

    // 전방 시야 방향 + 이동 속도 벡터 결합
    let fwdX = 0, fwdZ = 0, hasFwd = false;
    const fv = forward || vel, fl = fv ? Mhypot(fv.x || 0, fv.z || 0) : 0;
    if (fl > (forward ? 1e-3 : 1)) { fwdX = fv.x / fl; fwdZ = fv.z / fl; hasFwd = true; }

    const lx = pos.x + (vel ? vel.x * 2.5 : 0);
    const lz = pos.z + (vel ? vel.z * 2.5 : 0);
    const scoreOf = (cx, cz, lim) => {
      const dx = cx - pos.x, dz = cz - pos.z, dNow = Mhypot(dx, dz), dist = Mmin(dNow, Mhypot(cx - lx, cz - lz));
      if (dist > lim) return null;
      const dot = hasFwd && dNow >= 1 ? Mmax(0, Mmin(1, (dx * fwdX + dz * fwdZ) / Mmax(1, dNow))) : 0;
      return { dist, score: dist / (1 + 1.2 * dot) };
    };

    // 1) 1000m 타일형 DEM 스케줄링 & LRU 회수
    const pttx = Mfloor(pos.x / TERRAIN_TILE_SIZE), pttz = Mfloor(pos.z / TERRAIN_TILE_SIZE);
    const terrainLoadR = lodCfg.midR + 500;
    const terrainEvictR = lodCfg.evictR + 500;
    const tSpan = Math.ceil(terrainLoadR / TERRAIN_TILE_SIZE) + 1;

    terrainQueue.length = 0;

    for (let dz = -tSpan; dz <= tSpan; dz++) {
      for (let dx = -tSpan; dx <= tSpan; dx++) {
        const tx = pttx + dx, tz = pttz + dz;
        const key = terrainKeys.get(terrainNumberKey(tx, tz));
        if (key === undefined) continue;
        const sc = scoreOf(cMid(tx, TERRAIN_TILE_SIZE), cMid(tz, TERRAIN_TILE_SIZE), terrainLoadR);
        if (!sc) continue;
        const cur = terrainLoaded.get(key);
        if (cur) { cur.wu = wantedUpdate; continue; }
        if (terrainInFlight.has(key)) continue;
        terrainQueue.push({ key, tx, tz, ...sc });
      }
    }
    terrainQueue.sort((a, b) => a.score - b.score);

    for (const entry of terrainLoaded.values()) {
      if (entry.wu === wantedUpdate) continue;
      if (farUnpinned(cMid(entry.tx, TERRAIN_TILE_SIZE), cMid(entry.tz, TERRAIN_TILE_SIZE), terrainEvictR)) {
        terrainGroup.remove(entry.mesh);
        deferDispose(entry.mesh.geometry); // [SENTINEL-08b] 프레임 예산 안 낱개 해제
        terrainLoaded.delete(entry.key);
        terrainInFlight.delete(entry.key);
        setOverviewTileMasked(entry.tx, entry.tz, false);
      }
    }

    // 2) 500m 도시 청크 스케줄링 & LRU 회수
    const ptx = Mfloor(pos.x / CHUNK_SIZE), ptz = Mfloor(pos.z / CHUNK_SIZE);
    const span = Math.ceil(lodCfg.midR / CHUNK_SIZE) + 1;

    chunkQueue.length = 0;

    for (let dz = -span; dz <= span; dz++) {
      for (let dx = -span; dx <= span; dx++) {
        const tx = ptx + dx, tz = ptz + dz;
        const key = chunkKeys.get(collNumKey(tx, tz));
        if (key === undefined) continue;
        const meta = manifest.chunks[key];
        if (!meta) continue;
        const cx = cMid(tx), cz = cMid(tz);
        const sc = scoreOf(cx, cz, lodCfg.midR);
        if (!sc) continue;

        const targetLod = sc.dist <= lodCfg.nearR ? 'near' : 'mid';
        const cur = loaded.get(key);
        if (cur) {
          cur.wu = wantedUpdate;
          if (cur.lod === targetLod) continue;
          if (cur.lod === 'near' && targetLod === 'mid' && isPinned(cx, cz, lodCfg.evictR)) continue;
        }
        const inf = inFlight.get(key);
        if (inf && (inf.lod === targetLod || inf.immediate || (inf.lod === 'near' && targetLod === 'mid'))) continue;
        chunkQueue.push({ key, meta, lod: targetLod, ...sc });
      }
    }

    chunkQueue.sort((a, b) => a.score - b.score);
    pumpQueues();

    // 시야 반경 밖 청크 LRU 해제 (VRAM / 힙 누수 방지)
    for (const entry of loaded.values()) {
      if (entry.wu === wantedUpdate) continue;
      const key = entry.key;
      if (farUnpinned(cMid(entry.tx), cMid(entry.tz), lodCfg.evictR)) {
        cancelSignTask(key);
        if (entry.pd) { entry.pd = null; pendingDets = Mmax(0, pendingDets - 1); }
        root.remove(entry.group);
        deferDispose(entry.group); // [SENTINEL-08b] 지오메트리·인스턴스 단위로 쪼개 flushCommits 예산 안에서 해제
        loaded.delete(key);
        if (hlod) hlod.setChunkMasked(entry.tx, entry.tz, false);
        collider.setChunk(key, null);
        collider.setRoad(key, null);
        if (ARCH_ON) archSet(key, null);
        inFlight.delete(key);
      }
    }
  }

  // 초기 스폰 또는 shot() 지점 주변 타일형 DEM + 3×3 청크 즉시 로드 (커밋 큐 바이패스)
  async function ensureInitial(x, z, onProgress) {
    const pin = { x, z };
    initialPins.add(pin);
    try {
      await workersReady;
      if (hasPos && Mhypot(x - lastPosX, z - lastPosZ) > lodCfg.evictR) {
        preempt(x, z);
      }
      lastPosX = x; lastPosZ = z; hasPos = true;

      const [stx, stz] = chunkCoords(x, z);
      const tJobs = [];
      const seenT = new Set();
      const cJobs = [];
      const cKeys = new Set();
      const signHydrates = [];

      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const cx = stx + dx, cz = stz + dz;
        const ttx = Mfloor(cx / 2), ttz = Mfloor(cz / 2);
        const tKey = terrainTileKey(ttx, ttz);
        if (terrainTileSet.has(tKey) && !seenT.has(tKey)) {
          seenT.add(tKey);
          if (!terrainLoaded.has(tKey)) {
            const token = nextFlightToken++;
            terrainInFlight.set(tKey, token);
            tJobs.push({ key: tKey, tx: ttx, tz: ttz, token, dist: Mhypot(cMid(ttx, TERRAIN_TILE_SIZE) - x, cMid(ttz, TERRAIN_TILE_SIZE) - z) });
          }
        }
        const key = chunkKey(cx, cz);
        const meta = manifest.chunks[key];
        if (!meta) continue;
        cKeys.add(key);
        const cur = loaded.get(key);
        if (cur && cur.lod === 'near') {
          if (inFlight.get(key)?.lod === 'mid') inFlight.delete(key);
          if (!cur.signMesh && cur.ps !== null) {
            signHydrates.push((async () => {
              const signs = cur.ps ?? await fetchSigns(key, meta, false);
              if (loaded.get(key) === cur && !cur.signMesh && cur.ps !== null) {
                cancelSignTask(key);
                const sm = buildSignChunkMesh(signs, heightAt, signGlowIntensity, sCtx(cur.group, collider.byChunk.get(key)));
                if (sm) attachSign(cur, sm);
                else cur.ps = null;
              }
            })());
          }
          continue;
        }
        const token = nextFlightToken++;
        inFlight.set(key, { lod: 'near', token, immediate: true });
        cJobs.push({ key, meta, lod: 'near', token, dist: Mhypot(dx, dz) });
      }

      // 3×3 즉시 로드 대상 키의 잔여 백그라운드 큐/커밋 엔트리 정리 (mid 다운그레이드 클로버 방지)
      const pruneQ = (q, set) => { for (let i = q.length - 1; i >= 0; i--) if (set.has(q[i].key)) q.splice(i, 1); };
      pruneQ(terrainQueue, seenT);
      pruneQ(chunkQueue, cKeys);
      for (let i = commitQueue.length - 1; i >= 0; i--) {
        const it = commitQueue[i];
        if (it.immediate) continue;
        if (it.kind === 'terrain' && seenT.has(it.key)) {
          clearTerrainFlight(it.key, it.token);
          commitQueue.splice(i, 1);
        } else if (it.kind === 'chunk' && cKeys.has(it.key)) {
          clearChunkFlight(it.key, it.token);
          commitQueue.splice(i, 1);
        }
      }

      tJobs.sort((a, b) => a.dist - b.dist);
      cJobs.sort((a, b) => a.dist - b.dist);
      const total = Mmax(1, tJobs.length + cJobs.length);
      let done = 0;

      // 1) 인접 1000m DEM 타일 데이터 및 메쉬 즉시 확보 (10m 정확 고도 보장)
      await Promise.all(tJobs.map(j => runTerrainJob(j, true).then(() => onProgress?.(++done / total))));
      // 2) 주변 3×3 도시 청크 즉시 빌드 & 커밋
      await Promise.all(cJobs.map(j => runChunkJob(j, true).then(() => onProgress?.(++done / total))));
      if (signHydrates.length) await Promise.all(signHydrates);
      // 혹시 남은 커밋 큐도 즉시 비워 첫 프레임/shot() 일관성 보장
      flushCommits(0);
    } finally {
      initialPins.delete(pin);
    }
  }

  function nearestRoad(x, z, maxD = 80) {
    const [tx, tz] = chunkCoords(x, z);
    let best = null, bd = maxD;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const entry = loaded.get(chunkKey(tx + dx, tz + dz));
      if (!entry?.roadSegs) continue;
      for (const s of entry.roadSegs) {
        if (s.c > 5) continue;
        const P = s.pts;
        for (let i = 0; i + 1 < P.length; i++) {
          const [ax, az] = P[i], [bx, bz] = P[i + 1];
          if (Mmin(ax, bx) > x + bd || Mmax(ax, bx) < x - bd || Mmin(az, bz) > z + bd || Mmax(az, bz) < z - bd) continue;
          const dx2 = bx - ax, dz2 = bz - az, L = dx2 * dx2 + dz2 * dz2;
          let t = L ? ((x - ax) * dx2 + (z - az) * dz2) / L : 0;
          t = Mmax(0, Mmin(1, t));
          const d = Mhypot(x - ax - t * dx2, z - az - t * dz2);
          if (d < bd) { bd = d; const l = Math.sqrt(L) || 1; best = { x: ax + t * dx2, z: az + t * dz2, dx: dx2 / l, dz: dz2 / l, w: s.w }; }
        }
      }
    }
    return best;
  }

  function setQuality(level) {
    lodCfg = LOD_PRESETS[level] || LOD_PRESETS.high;
    shadowsEnabled = level !== 'low';
    for (const entry of terrainLoaded.values()) {
      entry.mesh.receiveShadow = shadowsEnabled;
    }
  }

  function resetPerfCounters() {
    lastCommitMs = maxCommitMs = overBudgetFrames = skippedFastSigns = maxUploadBytes = commitFrames = deferredByBytes = disposedItems = overCapMultiFrames = commitMsCount = 0;
  }

  // 커밋 프레임 소요 시간 백분위 (최근 1024 프레임)
  function commitPercentile(p) {
    const n = Mmin(commitMsCount, 1024);
    if (!n) return 0;
    const a = Array.from(commitMsRing.subarray(0, n)).sort((x, y) => x - y);
    return +a[Mmin(n - 1, Mfloor(p * n))].toFixed(2);
  }

  function stats() {
    let near = 0, mid = 0;
    for (const e of loaded.values()) { if (e.lod === 'near') near++; else mid++; }
    return {
      near, mid, totalLoaded: loaded.size,
      totalChunks: Object.keys(manifest.chunks).length,
      queued: chunkQueue.length + terrainQueue.length,
      inFlight: inFlight.size + terrainInFlight.size,
      maxActiveJobs: MAX_ACTIVE_JOBS,
      commitQueueLen: commitQueue.length,
      abortedFetches,
      workers: poolSize,
      bytesFetched: totalBytesFetched,
      hlodBlocks: hlod ? hlod.blocks.length : 0,
      terrainLoaded: terrainLoaded.size,
      terrainCached: terrainDataCache.size,
      terrainTotal: terrainTileSet.size,
      zeroHitch: {
        commitQueue: commitQueue.length,
        signQueue: signQueue.size,
        lastCommitMs,
        maxCommitMs,
        overBudgetFrames,
        lastCommitted,
        totalCommitted,
        skippedFastSigns,
        maxUploadBytes,
        commitFrames,
        deferredByBytes,
        overCapMultiFrames,
        disposedItems,
        pendingDisposals: pendingDisposals.length,
        signFetching: [...loaded.values()].filter(e => e.sf).length, // [BLDG-A5ca] 다운로드 중인 지연 간판(shot 정지 조건)
        p95CommitMs: commitPercentile(0.95),
      },
    };
  }

  function* roadWaysAround(x, z, radius) {
    const [x0, z0] = chunkCoords(x - radius, z - radius);
    const [x1, z1] = chunkCoords(x + radius, z + radius);
    for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) {
      const entry = loaded.get(chunkKey(tx, tz));
      if (entry?.lod === 'near' && entry.roadSegs) yield* entry.roadSegs;
    }
  }

  function roadSegsAround(x, z, maxR = 80, maxCls = 5) {
    const out = [];
    for (const s of roadWaysAround(x, z, maxR)) {
      if (s.c > maxCls) continue;
      const P = s.pts;
      for (let i = 0; i + 1 < P.length; i++) {
        const [ax, az] = P[i], [bx, bz] = P[i + 1];
        if (Mmin(ax, bx) > x + maxR || Mmax(ax, bx) < x - maxR || Mmin(az, bz) > z + maxR || Mmax(az, bz) < z - maxR) continue;
        out.push({ c: s.c, w: s.w, ax, az, bx, bz });
      }
    }
    return out;
  }

  function deckHeightAt(x, z, curY = Infinity, maxStep = 2.8) {
    let best = -Infinity, lim = curY + maxStep;
    for (const e of loaded.values()) {
      if (e.lod !== 'near' || !e.roadSegs) continue;
      const ev = e._ev ||= e.roadSegs.reduce((a, s) => {
        if (!s.ys) return a;
        let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
        for (const [px, pz] of s.pts) { x0 = Mmin(x0, px); x1 = Mmax(x1, px); z0 = Mmin(z0, pz); z1 = Mmax(z1, pz); }
        const r = s.w * 0.5 + 0.6;
        a.push([s, x0 - r, z0 - r, x1 + r, z1 + r, r]);
        return a;
      }, []);
      for (const [s, x0, z0, x1, z1, r] of ev) {
        if (x < x0 || x > x1 || z < z0 || z > z1) continue;
        const P = s.pts, Y = s.ys, r2 = r * r;
        let bd = Infinity, wy = -Infinity;
        for (let i = 0; i + 1 < P.length; i++) {
          const [ax, az] = P[i], [bx, bz] = P[i + 1];
          if (Mmin(ax, bx) - r > x || Mmax(ax, bx) + r < x || Mmin(az, bz) - r > z || Mmax(az, bz) + r < z) continue;
          const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
          const t = L ? Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
          const d2 = (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2;
          if (d2 <= r2) {
            const y = Y[i] + (Y[i + 1] - Y[i]) * t;
            if (y <= lim && (y > wy + 2.5 || wy <= y + 2.5 && d2 < bd)) { bd = d2; wy = y; }
          }
        }
        if (wy > best) best = wy;
      }
    }
    return best;
  }

  function setGroundFill(hex) {
    for (const m of [mats.road, terrainMat, plazaTerrainMat]) m.emissive.setHex(hex);
  }

  function setTod(preset) {
    setParallaxNight(preset?.nightFactor ?? 0);
    _pxShared.uWindowRates.value = WINDOW_LIGHT_RATES[preset?.id] ?? WINDOW_LIGHT_RATES.noon;
    _pxShared.uFacadeFill.value = preset?.facadeFill ?? 0;
    const id = preset?.id;
    _pxShared.uSkyTint.value.setHex(id === 'night' ? 0x162948 : id === 'sunset' ? 0xffae66 : id === 'morning' ? 0xc4d8ee : 0x7bb2e2);
  }

  return {
    root, mats, hlod, collider,
    arch: () => ({ chunks: archChunks.size, ...(archMod?.stats() || { on: ARCH_ON }) }), // [ARCH-3] 진단
    isChunkLoaded: (tx, tz) => loaded.has(chunkKey(tx, tz)),
    hasTerrainAt: (x, z) => !!getCachedTerrainTile(x, z),
    isFastFlight,
    get committedCount() { return totalCommitted; },
    setSpikeLabel: label => { spikeLabel = label || null; }, // perf 고속 비행: 예산 초과 커밋 트레이스 표시
    drainDisposals,
    update, ensureInitial, preempt, flushCommits, nearestRoad, roadSegsAround, roadWaysAround, deckHeightAt, setQuality, setSignGlow, setGroundFill, setTod, setWeatherPbr,
    ensurePbrTextures, getPbrTextures,
    resetPerfCounters, stats,
  };
}
