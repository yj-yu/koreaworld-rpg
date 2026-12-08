import { WINDOW_LIGHT_GLSL, WINDOW_LIGHT_RATES } from './night-windows.js';
// 3-Tier LOD 바이너리 청크 + 2-Tier 타일형 DEM 스트리머 + Web Worker 풀 + 프레임 예산 GPU 커밋 큐 + AbortController 선점
import * as THREE from './three-ns.js';
import {
  CHUNK_SIZE, chunkCoords, chunkKey, decodeHLOD,
  TERRAIN_TILE_SIZE, terrainTileCoords, terrainTileKey,
  decodeTerrainTile, decodeTerrainOverview, COVER_COL, groundMottle, ROOF_PALETTE,
} from './chunk-format.js';
import { WORKER_TABLES } from './worker-tables.js'; // [JS-DIET-5] 워커 상수 표 → init 전달
import { buildSignChunkMesh, createSignChunkTask } from './signs.js';
import { SEOUL_HERO_LANDMARKS, SEOUL_ORIGIN } from './districts.js';
import { disposeObject3D } from './zero-hitch.js';
import { HAN_BRIDGE_PACKED } from './han-geo.js'; // [JS-DIET-2] 부팅 시 han-river.json에서 주입된 live binding
import { loadGlbGeometries } from './glb-lite.js';
const { hypot: Mhypot, min: Mmin, floor: Mfloor, round: Mround } = Math; // [BLDG-A36b] Math 별칭(같은 내장 함수·상수 — 출력 동일, gzip 절감)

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
  fx = Mmin(Math.max(fx, 0), nx - 1.0001);
  fz = Mmin(Math.max(fz, 0), nz - 1.0001);
  const i = Mfloor(fx), j = Mfloor(fz), u = fx - i, v = fz - j;
  const ha = H[j * nx + i], hb = H[j * nx + i + 1], hc = H[(j + 1) * nx + i], hd = H[(j + 1) * nx + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
}

export function heightAt(x, z) {
  return readTerrainHeight(x, z);
}

function readTerrainHeight(x, z, output, index) {
  const tile = getCachedTerrainTile(x, z);
  if (tile) {
    const fx = (x - tile.x0) / tile.cell, fz = (z - tile.z0) / tile.cell;
    if (fx >= 0 && fz >= 0 && fx <= tile.n - 1.0001 && fz <= tile.n - 1.0001) {
      const i = Mfloor(fx), j = Mfloor(fz), u = fx - i, v = fz - j, n = tile.n;
      const H = tile.heights;
      const ha = H[j * n + i], hb = H[j * n + i + 1], hc = H[(j + 1) * n + i], hd = H[(j + 1) * n + i + 1];
      const height = u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
      if (output) {
        output[index] = height;
        return;
      }
      return height;
    }
  }
  let height = 0;
  if (OV) height = sampleTriHeight(OV.heights, OV.nx, OV.nz, OV.x0, OV.z0, OV.cell, x, z);
  if (output) {
    output[index] = height;
    return;
  }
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

function rnd(a, b) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663), 2654435761);
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// ── 원거리 개요 지형 스커트 (단일 1 Draw Call, 로드된 10m 고해상도 타일 영역은 인덱스 마스킹으로 관통 원천 차단) ──
let _overviewRef = null;

function setOverviewTileMasked(tx, tz, masked) {
  const ov = _overviewRef;
  if (!ov) return;
  const k = terrainNumberKey(tx, tz);
  if (masked ? ov.masked.has(k) : !ov.masked.has(k)) return;
  masked ? ov.masked.add(k) : ov.masked.delete(k);
  const { idx, baseIdx, nx, nz, x0, z0, cell, idxAttr } = ov;
  const i0 = Math.max(0, Mround((tx * TERRAIN_TILE_SIZE - x0) / cell));
  const i1 = Mmin(nx - 1, Mround(((tx + 1) * TERRAIN_TILE_SIZE - x0) / cell));
  const j0 = Math.max(0, Mround((tz * TERRAIN_TILE_SIZE - z0) / cell));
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

  let k = 0;
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++, k++) {
      const q = j * nx + i;
      const y = H[q];
      pos[k * 3] = x0 + i * cell;
      pos[k * 3 + 1] = y - DEPRESS;
      pos[k * 3 + 2] = z0 + j * cell;
      const cv = CV[q];
      const c = COVER_COL[cv] || COVER_COL[0];
      const sx = H[j * nx + Mmin(i + 1, nx - 1)] - H[j * nx + Math.max(i - 1, 0)];
      const sz = H[Mmin(j + 1, nz - 1) * nx + i] - H[Math.max(j - 1, 0) * nx + i];
      const slope = Mhypot(sx, sz) / (2 * cell);
      const rock = cv === 1 ? Math.max(0, Mmin(1, (slope - 0.55) * 2.2 + (y - 450) / 300)) : 0;
      const jit = 0.94 + rnd(i, j) * 0.12;
      gc[0] = c[0]; gc[1] = c[1]; gc[2] = c[2];
      groundMottle(cv, x0 + i * cell, z0 + j * cell, gc);
      col[k * 3] = (gc[0] * (1 - rock) + 0.58 * rock) * jit;
      col[k * 3 + 1] = (gc[1] * (1 - rock) + 0.58 * rock) * jit;
      col[k * 3 + 2] = (gc[2] * (1 - rock) + 0.58 * rock) * jit;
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

export function buildTerrain(scene) {
  return buildTerrainOverview(scene);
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
      gradRect(g, 0, 84, 0, 230, [[0, '#ffe8be'], [.5, '#f0be74'], [1, '#8c6538']], [[10, 84, 150, 146], [172, 84, 74, 146]]);
      fillRects(g, [['rgba(20,16,12,.38)', 10, 154, 150, 10, 10, 198, 150, 32]]);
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

// Anti-halo RGB fill for alpha-cutout textures: transparent pixels inherit foliage color so mipmaps never bleed black
function bleedTransparentRgb(ctx, size, r, g, b) {
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 16) { d[i] = r; d[i + 1] = g; d[i + 2] = b; }
  }
  ctx.putImageData(img, 0, 0);
}

// 512x512 procedural RGBA botanical broadleaf leaf-spray card (Zelkova / Ginkgo) with sky-peek gaps
function foliageBroadleafTexture() {
  const S = 512;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);
  let seed = 40217;
  const prng = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

  // Delicate branching woody twigs radiating from spray base
  g.lineCap = 'round';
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

  // Draw crisp serrated botanical leaf (neutral sunlit sage-white so vertex colors drive species hue & AO)
  const drawLeaf = (cx, cy, ang, len, wid, tone) => {
    g.save();
    g.translate(cx, cy);
    g.rotate(ang);
    const l0 = Mround(168 + tone * 76);
    const l1 = Mround(186 + tone * 64);
    const l2 = Mround(140 + tone * 58);
    const grd = g.createLinearGradient(0, 0, len, 0);
    grd.addColorStop(0, `rgb(${l0 - 28},${l1 - 24},${l2 - 22})`);
    grd.addColorStop(0.6, `rgb(${l0},${l1},${l2})`);
    grd.addColorStop(1, `rgb(${Mmin(255, l0 + 18)},${Mmin(255, l1 + 14)},${Mmin(255, l2 + 8)})`);
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(0, 0);
    const teeth = 4;
    for (let i = 1; i <= teeth; i++) {
      const t = i / (teeth + 0.5);
      const env = Math.sin(t * Math.PI);
      g.lineTo(len * (t - 0.05), -wid * env * 0.86);
      g.lineTo(len * t, -wid * env * 1.05);
    }
    g.lineTo(len, 0);
    for (let i = teeth; i >= 1; i--) {
      const t = i / (teeth + 0.5);
      const env = Math.sin(t * Math.PI);
      g.lineTo(len * t, wid * env * 1.05);
      g.lineTo(len * (t - 0.05), wid * env * 0.86);
    }
    g.closePath();
    g.fill();
    // Subtle central midrib vein
    g.strokeStyle = 'rgba(235,245,215,0.28)';
    g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(2, 0); g.lineTo(len * 0.86, 0); g.stroke();
    g.restore();
  };

  // Layer 1: Deeper shaded back leaves along stems + Layer 2: Sunlit outer leaves (total ~82 leaves with airy gaps)
  for (let pass = 0; pass < 2; pass++) {
    for (const [x0, y0, x1, y1] of stems) {
      const dx = x1 - x0, dy = y1 - y0;
      const baseAng = Math.atan2(dy, dx);
      const count = pass === 0 ? 5 : 4;
      for (let i = 0; i < count; i++) {
        const t = 0.22 + (i / Math.max(1, count - 1)) * 0.78 + (prng() - 0.5) * 0.08;
        const px = x0 + dx * t + (prng() - 0.5) * 28;
        const py = y0 + dy * t + (prng() - 0.5) * 24;
        const side = (i % 2 === 0 ? 1 : -1) * (0.42 + prng() * 0.65);
        const len = (pass === 0 ? 46 : 38) + prng() * 28;
        const wid = len * (0.34 + prng() * 0.14);
        const tone = pass === 0 ? (0.12 + prng() * 0.38) : (0.50 + prng() * 0.48);
        drawLeaf(px, py, baseAng + side, len, wid, tone);
      }
      if (pass === 1) {
        drawLeaf(x1, y1, baseAng + (prng() - 0.5) * 0.35, 40 + prng() * 20, 16 + prng() * 6, 0.72 + prng() * 0.26);
      }
    }
  }
  bleedTransparentRgb(g, S, 185, 202, 154);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// 512x512 procedural RGBA Korean Red Pine needle-tuft rosette card with airy spiky silhouettes
function foliagePineTexture() {
  const S = 512;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);
  let seed = 40239;
  const prng = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

  g.lineCap = 'round';
  // Radiating reddish-brown woody pine shoots
  const hubs = [
    [256, 260], [170, 210], [344, 214], [148, 304], [362, 300],
    [212, 146], [302, 148], [254, 344], [116, 248], [396, 248],
    [256, 186], [194, 272], [320, 270], [182, 356], [332, 354],
    [256, 114],
  ];
  g.strokeStyle = 'rgba(116,74,50,0.95)';
  g.lineWidth = 4.2;
  for (let i = 1; i < hubs.length; i++) {
    g.beginPath(); g.moveTo(256, 268);
    g.quadraticCurveTo(256 + (hubs[i][0] - 256) * 0.45, 268 + (hubs[i][1] - 268) * 0.55, hubs[i][0], hubs[i][1]);
    g.stroke();
  }

  // Dense radiating fascicles of crisp pine needles (darker inner -> sunlit outer needle tips)
  for (let pass = 0; pass < 2; pass++) {
    for (let h = 0; h < hubs.length; h++) {
      const [hx, hy] = hubs[h];
      const nNeedles = pass === 0 ? 18 : 16;
      for (let i = 0; i < nNeedles; i++) {
        const ang = (i / nNeedles) * Math.PI * 2 + prng() * 0.32;
        const len = (pass === 0 ? 44 : 36) + prng() * 44;
        const tone = pass === 0 ? (0.14 + prng() * 0.35) : (0.50 + prng() * 0.48);
        const r = Mround(145 + tone * 82);
        const gv = Mround(174 + tone * 74);
        const b = Mround(138 + tone * 64);
        g.strokeStyle = `rgb(${r},${gv},${b})`;
        g.lineWidth = pass === 0 ? (3.0 + prng() * 1.4) : (2.1 + prng() * 1.1);
        const ex = hx + Math.cos(ang) * len;
        const ey = hy + Math.sin(ang) * len;
        const mx = hx + Math.cos(ang + (prng() - 0.5) * 0.16) * len * 0.52;
        const my = hy + Math.sin(ang + (prng() - 0.5) * 0.16) * len * 0.52;
        g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
      }
    }
  }
  bleedTransparentRgb(g, S, 166, 192, 152);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ── Poly Haven CC0 PBR 텍스처 비동기 로더 (실패 시 무에러 프로시저럴 폴백) ──
function loadPbrTexture(relPath, { srgb = false, repeatX = 1, repeatY = 1, anisotropy = 8 } = {}) {
  return new Promise(resolve => {
    if (typeof Image === 'undefined') { resolve(null); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let settled = false;
    const finish = (tex) => {
      if (settled) return;
      settled = true;
      resolve(tex);
    };
    const timer = setTimeout(() => finish(null), 4000);
    img.onload = () => {
      clearTimeout(timer);
      if (settled) return;
      const tex = new THREE.Texture(img);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.anisotropy = anisotropy;
      if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      finish(tex);
    };
    img.onerror = () => {
      clearTimeout(timer);
      if (settled) return;
      finish(null);
    };
    img.src = assetUrl(relPath);
  });
}

// ── Parallax Interior Mapping Shader (onBeforeCompile, GLSL ES 3.00 spec-safe, 0 Extra Draw Calls) ──
const _pxShared = { uNight: { value: 0.0 }, uFacadeFill: { value: 0 }, uWindowRates: { value: WINDOW_LIGHT_RATES.noon } };

export function setParallaxNight(v) {
  _pxShared.uNight.value = Number.isFinite(v) ? Math.max(0, Mmin(1, v)) : 0;
}

export function applyParallaxInterior(material, {
  roomScale = [0.5, 1.0],
  depth = 0.72,
  cacheKey = 'seoul-parallax-glass-v2-t45',
} = {}) {
  const uRS = { value: new THREE.Vector2(roomScale[0], roomScale[1]) };
  const uRD = { value: depth };
  material.customProgramCacheKey = () => cacheKey;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = _pxShared.uNight;
    shader.uniforms.uFacadeFill = _pxShared.uFacadeFill;
    shader.uniforms.uWindowRates = _pxShared.uWindowRates;
    shader.uniforms.uRS = uRS;
    shader.uniforms.uRD = uRD;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPxW,vPxN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPxW=(modelMatrix*vec4(transformed,1.)).xyz;vPxN=normalize(mat3(modelMatrix)*objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
${WINDOW_LIGHT_GLSL}
uniform float uNight,uRD,uFacadeFill;uniform vec2 uRS;varying vec3 vPxW,vPxN;float pxH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float gPm=0.,gRefuge=0.,gSpR=.44,gSpM=.36,gWm=0.;
#ifdef USE_MAP
{vec3 gN=normalize(vPxN);gWm=smoothstep(.35,.75,1.-abs(gN.y));if(gWm>.01){vec2 pu=fract(vMapUv*vec2(uRS.x*2.,uRS.y));float fl=float(t45Cell(vMapUv).z);float fwX=fwidth(vMapUv.x);float aa=1.-smoothstep(.10,.36,fwX);vec3 bc=vec3(.35,.52,.72);
#ifdef USE_COLOR
bc=vColor.rgb;
#endif
vec3 chr=bc/max(bc.r+bc.g+bc.b,1e-4);int gs=chr.g>.35?1:chr.b>.49?4:chr.r>=.285?3:chr.r>=.25?2:0;float rK=mod(float(gs)*2.,5.),rCad=12.+rK,r0=10.+rK;gRefuge=step(r0,fl)*(1.-step(.5,mod(fl-r0,rCad)));vec3 gV=normalize(cameraPosition-vPxW);float gFr=pow(1.-clamp(dot(gN,gV),0.,1.),2.7);float skyB=1.-uNight*.76;if(gRefuge>.5){float sl=.70+.30*sin(pu.y*56.)*aa;float tr=clamp(step(pu.y,.10)+step(.90,pu.y)+step(pu.x,.05)+step(.95,pu.x),0.,1.);diffuseColor.rgb=mix(vec3(.145,.165,.192)*sl,vec3(.24,.265,.30),tr)+vec3(.075,.10,.135)*gFr*skyB*sl;gSpR=mix(.35,.28,tr);gSpM=mix(.58,.46,tr);gPm=0.;}else{float mm=1.,sm=1.,shd=1.;vec3 spC=vec3(.11,.13,.16),glT=vec3(.12,.21,.32),skyT=vec3(.36,.52,.68);if(gs==0){mm=smoothstep(.04,.08,pu.x)*smoothstep(.04,.08,1.-pu.x);sm=smoothstep(.14,.18,pu.y)*smoothstep(.015,.04,1.-pu.y);spC=mix(vec3(.07,.085,.105),vec3(.19,.22,.26),step(.92,pu.x)+step(pu.x,.08));glT=vec3(.08,.16,.27);skyT=vec3(.34,.50,.68);gSpR=.38;gSpM=.48;}else if(gs==1){mm=mix(1.,smoothstep(.012,.03,pu.x)*smoothstep(.012,.03,1.-pu.x),aa);sm=smoothstep(.24,.27,pu.y)*smoothstep(.86,.83,pu.y);shd=1.-.34*smoothstep(.76,.84,pu.y);spC=vec3(.31,.34,.37)*(.92+.14*pu.y);glT=vec3(.07,.16,.20);skyT=vec3(.30,.46,.54);gSpR=.42;gSpM=.28;}else if(gs==2){float bp=abs(fract(vMapUv.x*.5)-.5);float mega=1.-smoothstep(.41,.44,bp);float sub=mix(1.,smoothstep(.018,.04,pu.x)*smoothstep(.018,.04,1.-pu.x),aa);mm=mega*sub;sm=smoothstep(.19,.23,pu.y)*smoothstep(.02,.05,1.-pu.y);shd=1.-.26*smoothstep(.88,.96,pu.y);spC=mix(vec3(.14,.115,.095),vec3(.07,.06,.052),step(.41,bp));glT=vec3(.12,.11,.095);skyT=vec3(.46,.42,.36);gSpR=.40;gSpM=.38;}else if(gs==3){float fin=mix(1.,smoothstep(.10,.20,fract(pu.x*2.)),aa*.82);mm=smoothstep(.04,.08,pu.x)*smoothstep(.04,.08,1.-pu.x)*fin;sm=smoothstep(.20,.24,pu.y)*smoothstep(.03,.06,1.-pu.y);spC=vec3(.34,.36,.39)*(.92+.14*smoothstep(.0,.22,pu.y));glT=vec3(.08,.11,.15);skyT=vec3(.42,.50,.58);gSpR=.34;gSpM=.50;}else{float band3=1.-step(.5,mod(fl,3.));mm=mix(1.,smoothstep(.015,.035,pu.x)*smoothstep(.015,.035,1.-pu.x),aa);sm=smoothstep(mix(.12,.22,band3),mix(.15,.25,band3),pu.y)*smoothstep(.015,.035,1.-pu.y);spC=mix(vec3(.05,.07,.11),vec3(.15,.19,.25),band3);glT=vec3(.05,.10,.22);skyT=vec3(.28,.45,.68);gSpR=.36;gSpM=.45;}gPm=mm*sm*gWm;vec3 gCol=mix(glT,skyT*skyB,clamp(.24+gFr*.72,0.,.92))*shd;diffuseColor.rgb=mix(spC*(.92+.12*pxH(floor(vPxW.xz*.04)+fl*.1)),gCol,gPm);}}}
#endif
`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,mix(gSpR,.12,gPm),gWm);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
metalnessFactor=mix(metalnessFactor,mix(gSpM,.38,gPm),gWm);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#ifdef USE_MAP
{vec3 tf=vPxW-cameraPosition;float d2=dot(tf,tf);float pm=gPm*(1.-gRefuge);ivec4 windowCell=t45Cell(vMapUv);bool tagged=vMapUv.y>=512.;float cellLit=tagged?t45Lit(windowCell,windowCell.w):1.;totalEmissiveRadiance*=cellLit;if(gRefuge>.5)totalEmissiveRadiance=vec3(0.);else if(d2<122500.&&pm>.001){float df=1.-smoothstep(57600.,122500.,d2);vec3 N=normalize(vPxN);vec3 cr=cross(vec3(0.,1.,0.),N);vec3 T=length(cr)>1e-4?normalize(cr):vec3(1.,0.,0.);vec3 B=normalize(cross(N,T));vec3 V=tf*inversesqrt(max(d2,1e-6));vec3 r=vec3(dot(V,T),dot(V,B),-dot(V,N));float rx=abs(r.x)<1e-4?(r.x>=0.?1e-4:-1e-4):r.x;float ry=abs(r.y)<1e-4?(r.y>=0.?1e-4:-1e-4):r.y;float rz=max(.05,r.z);vec2 su=vMapUv*uRS,cid=vec2(floor(su.x),float(windowCell.z)),lu=fract(su);float tx=((rx>0.?1.:0.)-lu.x)/rx,ty=((ry>0.?1.:0.)-lu.y)/ry,tz=uRD/rz;float th=min(min(tx,ty),tz);vec3 hp=vec3(lu.x+rx*th,lu.y+ry*th,rz*th);float dz=clamp(hp.z/uRD,0.,1.);vec2 bs=floor(vPxW.xz*.03);float h1=pxH(cid+bs*1.37),h2=pxH(cid*1.73+bs*.71+19.1),h3=pxH(cid*2.41+bs*.53+73.7);vec3 rc;float cl=0.;if(ty<=tx&&ty<=tz){if(ry>0.){rc=vec3(.74,.76,.78);float lx=fract(hp.x*2.),lz=fract(dz*2.);cl=step(.3,lx)*step(lx,.7)*step(.22,lz)*step(lz,.78);}else rc=mix(vec3(.18,.19,.21),vec3(.32,.26,.2),h2);}else if(tz<=tx&&tz<=ty){rc=mix(vec3(.54,.56,.59),vec3(.64,.6,.54),h1)*mix(1.,.62,step(hp.y,.3));}else rc=mix(vec3(.46,.49,.53),vec3(.56,.52,.47),h1);rc*=mix(.44,1.,smoothstep(0.,.22,min(hp.x,1.-hp.x))*.5+.5)*mix(.56,1.,smoothstep(0.,.18,min(hp.y,1.-hp.y)))*mix(1.,.5,dz);float bd=h3<.38?mix(.22,.72,fract(h3*7.3)):0.,ib=step(1.-bd,lu.y);if(ib>.5)rc=mix(rc,mix(vec3(.64,.66,.68),vec3(.7,.67,.61),h2)*(.86+.14*sin(lu.y*95.)),.85);float lp=mix(.2,.68,uNight),il=tagged?cellLit:1.-smoothstep(lp-.08,lp+.08,h1);vec3 lt=mix(vec3(1.,.82,.6),vec3(.84,.92,1.),tagged?float(windowCell.w):step(.48,h2));float om=1.-clamp(dot(N,-V),0.,1.),fr=om*om*om;float pmd=pm*df;diffuseColor.rgb=mix(diffuseColor.rgb,rc*mix(vec3(.34,.42,.50),vec3(.85,.9,.96),il*.5),pmd*(1.-fr*.72));vec3 re=rc*lt*il*mix(.14,1.45,uNight)+lt*cl*il*mix(.10,1.1,uNight)*(1.-ib);totalEmissiveRadiance=mix(totalEmissiveRadiance*pm,re,pmd*(1.-fr*.45));}else{totalEmissiveRadiance*=pm;}}
#endif
totalEmissiveRadiance=max(totalEmissiveRadiance,uFacadeFill*vec3(0.55,0.72,1.0));`);
  };
  material.needsUpdate = true;
  return material;
}

// ── R01 Poly Haven CC0 실사 디테일 팩 (한옥 먹기와 · 화강석 기단 · 보도 화강판석) ──
// 기존 공유 재질(mats.wall / mats.road)에 onBeforeCompile 1회 주입 → 추가 Mesh · Draw Call 0.
// Show the original material while detail images load.
// 각 알베도의 선형 평균 휘도(오프라인 측정)로 나눠 detail 배율로 쓰므로 청크 정점색(데이터 팔레트) 톤은 보존된다.
const R01_MEAN = { giwa: 0.1128, granite: 0.1091, walk: 0.0764 };
const R01_SCALE = { giwa: 3.0, granite: 1.8, walk: 2.3 }; // Poly Haven 원본 실측 타일 크기(m)

const R01_VERT_DECL = 'attribute float surfaceDetail;varying vec3 vR01W,vR01N;varying float vR01Detail;';
const R01_VERT_BODY = '{vec4 r01p=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nr01p=instanceMatrix*r01p;\n#endif\nr01p=modelMatrix*r01p;vR01W=r01p.xyz;vR01N=normalize(mat3(modelMatrix)*objectNormal);vR01Detail=surfaceDetail;}';
const R01_FRAG_COMMON = 'varying vec3 vR01W,vR01N;varying float vR01Detail;vec3 r01PerturbView(vec3 tn,vec3 T,vec3 B,vec3 N,float s){tn=tn*2.-1.;tn.xy*=s;return normalize((viewMatrix*vec4(normalize(T*tn.x+B*tn.y+N*tn.z),0.)).xyz);}';
const GLSL_N2 = 'float trH(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}float trN(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(trH(i),trH(i+vec2(1.,0.)),f.x),mix(trH(i+vec2(0.,1.)),trH(i+vec2(1.)),f.x),f.y);}';

function r01InjectVertex(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${R01_VERT_DECL}`)
    .replace('#include <project_vertex>', `#include <project_vertex>\n${R01_VERT_BODY}`);
}

function installFoliageDetail(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = _pxShared.uNight;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifndef FLAT_SHADED\nnormal=normalize(vNormal);\n#endif')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.09,.13,.06)*(1.-uNight*.85);');
  };
  mat.customProgramCacheKey = () => 'seoul-foliage-cards-v1';
}

const TERRAIN_FRAG_COMMON = `${GLSL_N2}float trFbm(vec2 p){return .55*trN(p)+.3*trN(p*2.13+7.1)+.15*trN(p*4.47+19.3);}`;
const TERRAIN_COLOR_BODY = (w, n) => `vec3 trNw=normalize(${n});float trGreen=clamp((vColor.g-max(vColor.r,vColor.b))*9.,0.,1.),trWater=clamp((vColor.b-vColor.g)*8.,0.,1.),trField=clamp((vColor.r-vColor.b-.12)*7.,0.,1.)*(1.-trGreen)*(1.-trWater),trUrban=(1.-trGreen)*(1.-trWater)*(1.-trField),trMac=trFbm(${w}.xz*.032),trMes=trFbm(${w}.xz*.18+31.7),trMic=trN(${w}.xz*1.45)*.62+trN(${w}.xz*4.2+13.1)*.38,trLawn=smoothstep(.37,.54,vColor.g);vec3 trNatG=mix(vec3(.048,.056,.028),vec3(.072,.13,.04),clamp(trMac*.82+trMes*.48,0.,1.));trNatG=mix(trNatG,vec3(.138,.2,.062),smoothstep(.36,.76,trMac*.64+trMes*.36+trLawn*.34));trNatG=mix(trNatG,vec3(.118,.088,.046),smoothstep(.6,.86,trMes)*(1.-trLawn*.7)*.52)*(.78+.42*trMic);vec3 trBase=mix(mix(diffuseColor.rgb,trNatG,trGreen),diffuseColor.rgb*(.85+.15*trMac)*(.9+.2*trMic),trUrban);trBase=mix(trBase,diffuseColor.rgb*(.92+.14*trMac)*(.94+.12*trMic),trField);float trRock=max(max(smoothstep(.9,.72,trNw.y+(trMac-.5)*.07)*(1.-trUrban),smoothstep(.74,.58,trNw.y+(trMac-.5)*.05)*trUrban)*(1.-trWater)*(1.-trField),smoothstep(.945,.86,trNw.y)*smoothstep(.58,.78,trMac)*trGreen*.65),trStrata=.5+.5*sin(${w}.y*1.15+trFbm(${w}.xz*.09)*5.2),trCrack=smoothstep(.04,.18,abs(trN(${w}.xz*.28+vec2(${w}.y*.14,-${w}.y*.11))-.5));diffuseColor.rgb=mix(trBase,mix(vec3(.14,.135,.128),vec3(.3,.29,.27),trStrata*.64+trMic*.36)*(.66+.34*trCrack),trRock);`;
const TERRAIN_ROUGH_BODY = 'roughnessFactor=mix(roughnessFactor,clamp(mix(.94-.09*trMic,.79+.15*(1.-trCrack),trRock),.76,.98),1.-trWater);';
const TERRAIN_NORM_BODY = (w) => `{vec3 d=${w}-cameraPosition;float d2=dot(d,d);if(d2<102400.&&trWater<.5){float f=(1.-smoothstep(25600.,102400.,d2))*(1.-trWater),h0=trN(${w}.xz*.55)*.55+trN(${w}.xz*1.75)*.45,hx=trN((${w}.xz+vec2(.35,0.))*.55)*.55+trN((${w}.xz+vec2(.35,0.))*1.75)*.45,hz=trN((${w}.xz+vec2(0.,.35))*.55)*.55+trN((${w}.xz+vec2(0.,.35))*1.75)*.45,ba=mix(mix(.18,.32,trGreen),.68,trRock)*f;normal=normalize(mix(normal,normalize((viewMatrix*vec4(normalize(trNw+vec3((h0-hx)*ba,0.,(h0-hz)*ba)),0.)).xyz),f*.75));}}`;

export function installTerrainDetail(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTrW,vTrN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvTrW=(modelMatrix*vec4(transformed,1.)).xyz;vTrN=normalize(mat3(modelMatrix)*objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vTrW,vTrN;\n${TERRAIN_FRAG_COMMON}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${TERRAIN_COLOR_BODY('vTrW', 'vTrN')}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${TERRAIN_ROUGH_BODY}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${TERRAIN_NORM_BODY('vTrW')}`);
  };
  mat.customProgramCacheKey = () => 'seoul-natural-terrain-v2';
}

function installWallDetail(mat, u) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.uniforms.uNight = _pxShared.uNight;
    shader.uniforms.uFacadeFill = _pxShared.uFacadeFill;
    shader.uniforms.uWindowRates = _pxShared.uWindowRates;
    r01InjectVertex(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${R01_FRAG_COMMON}\n${WINDOW_LIGHT_GLSL}\nuniform float uNight,uFacadeFill,uR01Giwa,uR01Granite;uniform sampler2D tR01GiwaA,tR01GiwaN,tR01GranA,tR01GranN;float wHash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 r01Nw=normalize(vR01N);float r01Roof=uR01Giwa*(1.-step(-5000.,vR01Detail)),r01BandAA=clamp(fwidth(vR01Detail),1e-4,.25),r01Plinth=uR01Granite*(1.-step(.3,abs(r01Nw.y)))*(1.-smoothstep(1.-r01BandAA,1.+r01BandAA,vR01Detail));vec2 r01RoofUv=vec2(vR01W.x,-vR01W.z)/${R01_SCALE.giwa.toFixed(2)},r01RoofDx=dFdx(r01RoofUv),r01RoofDy=dFdy(r01RoofUv);vec3 r01WallT=normalize(cross(vec3(0.,1.,0.),r01Nw)+vec3(1e-5,0.,0.));vec2 r01WallUv=vec2(dot(vR01W,r01WallT),vR01W.y)/${R01_SCALE.granite.toFixed(2)},r01WallDx=dFdx(r01WallUv),r01WallDy=dFdy(r01WallUv);float wFacade=(1.-step(.45,abs(r01Nw.y)))*(1.-max(r01Roof,r01Plinth)),wWinMask=0.,wWinSurf=0.,wRefuge=0.,wRoughW=.86,wMetalW=.03,wWh1=.5,wWh2=.5;int wArch=1;ivec4 wallCell=ivec4(0);vec2 wFu=vec2(.06,.5);\n#ifdef USE_MAP\nif(wFacade>.01){wFu=fract(vMapUv);wallCell=t45Cell(vMapUv);vec2 wCell=vec2(wallCell.yz),wBld=floor(vR01W.xz*.065);float wU=dot(vR01W,r01WallT);wWinSurf=step(1e-5,fwidth(vMapUv.x))*step(1e-5,fwidth(vMapUv.y));wWh1=wHash(wCell+wBld*1.73);wWh2=wHash(wCell*1.91+wBld*.61+17.3);if(wWinSurf>.5){vec3 baseC=vColor.rgb;float wOv=step(5500.,vR01Detail)*(1.-step(8500.,vR01Detail)),rb=(baseC.r-baseC.b)/max(baseC.r+baseC.g+baseC.b,1e-4);wArch=wOv>.5?(vR01Detail<6500.?6:vR01Detail<7500.?1:4):(rb<-.055?0:rb<.018?5:rb<.048?3:rb<.088?1:rb<.125?2:4);float aa=1.-smoothstep(.1,.36,fwidth(vMapUv.x)),fl=wCell.y,streak=.94+.08*wHash(vec2(floor(wU*1.4),wBld.x)),micro=.96+.08*wHash(floor(vec2(wU,vR01W.y)*5.5)),rK=wArch==5?4.:mod(float(wArch)*2.+1.,5.),r0=10.+rK,isRefuge=(wArch!=3&&wArch!=4&&wArch!=6)?step(r0,fl)*(1.-step(.5,mod(fl-r0,12.+rK))):0.;vec3 wallC=baseC*streak*micro,glBase=vec3(.04,.055,.075),skyTint=vec3(.34,.46,.6);float glMask=0.,shd=1.;if(isRefuge>.5){float slat=.7+.3*sin(wFu.y*56.)*aa,trim=clamp(step(wFu.y,.1)+step(.9,wFu.y)+step(wFu.x,.05)+step(.95,wFu.x),0.,1.),wFrr=pow(1.-clamp(dot(r01Nw,normalize(cameraPosition-vR01W)),0.,1.),2.6);wallC=mix(vec3(.145,.162,.186)*slat,vec3(.24,.26,.29),trim)+vec3(.07,.095,.13)*wFrr*(1.-uNight*.76)*slat;wRoughW=mix(.35,.28,trim);wMetalW=mix(.56,.44,trim);wRefuge=aa;}else if(wArch==0){glMask=step(.07,wFu.x)*step(wFu.x,.93)*step(.16,wFu.y)*step(wFu.y,.9)*mix(1.,step(.024,abs(wFu.x-.5)),aa);wallC=mix(vec3(.08,.1,.13),vec3(.17,.2,.24),clamp(step(wFu.x,.07)+step(.93,wFu.x),0.,1.))*streak;glBase=vec3(.045,.085,.135);skyTint=vec3(.32,.48,.66);wRoughW=.4;wMetalW=.42;}else if(wArch==1){glMask=step(.21,wFu.x)*step(wFu.x,.79)*step(.23,wFu.y)*step(wFu.y,.8)*mix(1.,step(.022,abs(wFu.x-.5))*step(.016,abs(wFu.y-.64)),aa);wallC=baseC*vec3(.96,.94,.9)*(1.-.12*(1.-smoothstep(.02,.06,abs(fract(vR01W.y*.9)-.5)*2.))*aa)*(1.-.28*smoothstep(.78,.84,wFu.y)*step(.18,wFu.x)*step(wFu.x,.82))*(.92+.1*step(.82,wFu.y))*micro;shd=1.-.24*smoothstep(.72,.8,wFu.y);wRoughW=.74;wMetalW=.04;}else if(wArch==2){glMask=step(.24,wFu.y)*step(wFu.y,.79)*mix(1.,step(.022,wFu.x)*step(wFu.x,.978)*step(.016,abs(wFu.x-.5)),aa);shd=1.-.34*smoothstep(.71,.79,wFu.y);wallC=mix(baseC*.78,vec3(.4,.39,.37),.35)*(.94+.1*smoothstep(0.,.24,wFu.y))*streak;glBase=vec3(.04,.06,.08);skyTint=vec3(.36,.48,.6);wRoughW=.46;wMetalW=.22;}else if(wArch==3){float rail=step(.12,wFu.x)*step(wFu.x,.88)*step(.16,wFu.y)*step(wFu.y,.41),cplxH=wHash(floor(vR01W.xz/140.)+9.2),isBand=step(3.,float(wallCell.z)+wFu.y)*(1.-step(.5,mod(fl,5.)))*(1.-step(.16,wFu.y)*step(wFu.y,.84));glMask=step(.12,wFu.x)*step(wFu.x,.88)*step(.41,wFu.y)*step(wFu.y,.82)*mix(1.,step(.018,abs(wFu.x-.37))*step(.018,abs(wFu.x-.63)),aa);wallC=mix(baseC*vec3(.98,.97,.94)*micro,cplxH<.34?vec3(.11,.145,.2):cplxH<.68?vec3(.24,.135,.095):vec3(.15,.17,.14),isBand*.72);if(rail>.5)wallC=mix(baseC*.64,vec3(.18,.21,.24),.38)*(.86+.14*sin(wFu.x*52.)*aa);wRoughW=mix(.84,.44,rail);wMetalW=mix(.02,.18,rail);}else if(wArch==4){float lintel=step(.2,wFu.x)*step(wFu.x,.8)*step(.79,wFu.y)*step(wFu.y,.87),bRow=floor(vR01W.y*6.5);vec2 bUv=vec2(wU*2.2+mod(bRow,2.)*.5,vR01W.y*6.5),bf=fract(bUv);float mortar=(1.-smoothstep(.04,.1,min(bf.x,1.-bf.x))*smoothstep(.06,.14,min(bf.y,1.-bf.y)))*aa;glMask=step(.24,wFu.x)*step(wFu.x,.76)*step(.23,wFu.y)*step(wFu.y,.79)*mix(1.,step(.022,abs(wFu.x-.5)),aa);wallC=mix(mix(baseC*mix(.82,.94,wOv)*(.86+.24*wHash(floor(bUv))),vec3(.24,.22,.2),mortar*.55),vec3(.06,.065,.072),lintel);wRoughW=mix(.9,.42,lintel);wMetalW=mix(.02,.34,lintel);}else if(wArch==6){glMask=step(.12,wFu.x)*step(wFu.x,.88)*step(.24,wFu.y)*step(wFu.y,.76)*mix(1.,step(.022,abs(wFu.x-.5)),aa);float pj=1.-.11*(1.-smoothstep(.02,.055,min(abs(fract(wU*.75)-.5)*2.,abs(fract(vR01W.y*.65)-.5)*2.)))*aa;wallC=baseC*pj*(.95+.07*smoothstep(0.,.24,wFu.y))*streak*micro;glBase=vec3(.04,.055,.08);skyTint=vec3(.34,.48,.64);shd=1.-.26*smoothstep(.68,.76,wFu.y);wRoughW=.34;wMetalW=.24;}else{glMask=step(.09,wFu.x)*step(wFu.x,.91)*step(.2,wFu.y)*step(wFu.y,.84)*mix(1.,step(.14,fract(wFu.x*3.)),aa*.85);wallC=mix(vec3(.33,.35,.38),baseC*.75,.25)*(.92+.14*smoothstep(0.,.22,wFu.y))*streak;glBase=vec3(.04,.06,.085);skyTint=vec3(.4,.5,.62);wRoughW=.4;wMetalW=.36;}wWinMask=glMask*wFacade;if(wWinMask>.5){float wFr=pow(1.-clamp(dot(r01Nw,normalize(cameraPosition-vR01W)),0.,1.),3.),blind=step(.64,wWh2)*smoothstep(.42,.75,wFu.y);diffuseColor.rgb=mix(mix(glBase,vec3(.14,.15,.16),wWh1*.55+blind*.45),mix(skyTint*.38,skyTint,wFr)*(1.-uNight*.76),clamp(.28+wFr*.66,0.,.92))*shd;}else diffuseColor.rgb=wallC;}else diffuseColor.rgb*=(.95+.1*wHash(wBld+3.1))*(.96+.08*wHash(floor(vec2(wU,vR01W.y)*6.)));}\n#endif\nif(r01Roof>.001)diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*(textureGrad(tR01GiwaA,r01RoofUv,r01RoofDx,r01RoofDy).r/${R01_MEAN.giwa}),r01Roof);if(r01Plinth>.001)diffuseColor.rgb=mix(diffuseColor.rgb,(textureGrad(tR01GranA,r01WallUv,r01WallDx,r01WallDy).rgb/${R01_MEAN.granite})*mix(vec3(.23,.225,.22),vColor.rgb*.62,.25),r01Plinth);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(mix(roughnessFactor,mix(wRoughW,.11,wWinMask),wFacade),.8,r01Roof),.58,r01Plinth);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,mix(wMetalW,.42,wWinMask),wFacade);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(wFacade>.01&&wWinSurf>.5&&wWinMask<.5){float ny=(smoothstep(.8,.84,wFu.y)-smoothstep(.84,.88,wFu.y))*.26-(smoothstep(.18,.22,wFu.y)-smoothstep(.22,.26,wFu.y))*.24+(wRefuge>.01?cos(wFu.y*56.)*.24*wRefuge:0.),nx=wArch==1?(smoothstep(.18,.21,wFu.x)-smoothstep(.79,.82,wFu.x))*.28:(wArch==0||wArch==5)?(smoothstep(0.,.05,wFu.x)-smoothstep(.95,1.,wFu.x))*.24:(smoothstep(0.,.02,wFu.x)-smoothstep(.02,.04,wFu.x))*.16;if(abs(nx)+abs(ny)>.005)normal=normalize(mix(normal,normalize((viewMatrix*vec4(normalize(r01Nw+r01WallT*nx+vec3(0.,1.,0.)*ny),0.)).xyz),.65));}if(r01Roof>.001)normal=normalize(mix(normal,r01PerturbView(textureGrad(tR01GiwaN,r01RoofUv,r01RoofDx,r01RoofDy).xyz,vec3(1.,0.,0.),vec3(0.,0.,-1.),vec3(0.,1.,0.),1.),r01Roof));if(r01Plinth>.001)normal=normalize(mix(normal,r01PerturbView(textureGrad(tR01GranN,r01WallUv,r01WallDx,r01WallDy).xyz,r01WallT,vec3(0.,1.,0.),r01Nw,1.),r01Plinth));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(wFacade>.01&&wWinSurf>.5){float il=t45Lit(wallCell,wallCell.w)*wWinMask;totalEmissiveRadiance=emissive*mix(mix(vec3(1.,.74,.42),vec3(1.,.9,.72),fract(wWh2*3.7)),vec3(.72,.88,1.),float(wallCell.w))*il*(.45+.85*fract(wWh1*5.3));}else totalEmissiveRadiance=vec3(0.);totalEmissiveRadiance=max(totalEmissiveRadiance*(1.-max(r01Roof,r01Plinth)),uFacadeFill*vec3(.55,.72,1.));');
  };
  mat.customProgramCacheKey = () => 'r01-wall-detail-v4-t45';
}

function installShopDetail(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = _pxShared.uNight;
    shader.uniforms.uFacadeFill = _pxShared.uFacadeFill;
    shader.uniforms.uWindowRates = _pxShared.uWindowRates;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vShW,vShN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvShW=(modelMatrix*vec4(transformed,1.)).xyz;vShN=normalize(mat3(modelMatrix)*objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + WINDOW_LIGHT_GLSL + '\nuniform float uNight,uFacadeFill;varying vec3 vShW,vShN;float shH(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}')
      .replace('#include <color_fragment>', 'float shOcc=1.,shG=0.,shF=0.,shK=0.,shC=0.,shS=shH(floor(vShW.xz*.24));\n#ifdef USE_MAP\n{vec2 su=fract(vMapUv);shOcc=t45Lit(t45Cell(vMapUv),2);shF=smoothstep(.71,.75,su.y);shK=1.-smoothstep(.075,.095,su.y);shG=clamp((1.-shF)*(1.-shK)*(1.-clamp(step(su.x,.036)+step(.964,su.x)+step(abs(su.x-.648),.018),0.,1.)),0.,1.);vec3 rawC=vec3(.2);\n#if defined(USE_COLOR)\nrawC=vColor.rgb;\n#endif\nvec3 pal=shS<.22?vec3(.065,.068,.074):shS<.44?vec3(.115,.092,.072):shS<.64?vec3(.105,.12,.138):shS<.82?vec3(.3,.275,.238):vec3(.185,.11,.088),fc=diffuseColor.rgb*mix(pal,clamp(mix(vec3(dot(rawC,vec3(.299,.587,.114))),rawC,.24)*.42+.04,.04,.34),.35),shV=normalize(cameraPosition-vShW);float shFr=pow(1.-clamp(dot(normalize(vShN),shV),0.,1.),2.6),shSw=(vShW.x+vShW.z)*.32+dot(shV.xz,vec2(1.4,-1.1)),shSt=smoothstep(.22,.9,sin(su.x*9.42+shSw)*.55+sin(su.x*21.-su.y*4.8+shSw*1.7)*.45)*smoothstep(.08,.55,su.y);shC=smoothstep(.24,.68,su.y)*(.55+.45*sin(su.x*12.566+shS*6.28))*(.55+.45*shH(floor(vShW.xz*.24)+4.1));vec3 gc=mix(diffuseColor.rgb*.58+mix(vec3(.03,.036,.046),vec3(.25,.18,.105),shC*.72),mix(vec3(.11,.16,.23),vec3(.44,.56,.7),clamp(shFr+shSt*.44,0.,1.))*(1.-uNight*.76),clamp(.2+shFr*.64+shSt*.26,0.,.92));diffuseColor.rgb=mix(mix(mix(vec3(.042,.045,.05),gc,shG),fc,shF),vec3(.115,.11,.104)*(.9+.18*shH(floor(vShW.xz*4.))),shK);}\n#endif')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.52,.86,shK),.1,shG);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(mix(.22,.04,shK),.38,shG);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance=max(totalEmissiveRadiance*mix(vec3(.88,.86,.82)*mix(.04,.68,uNight),vec3(1.,.8,.5)*mix(.14+.1*shC,1.35,uNight)*shOcc,shG)*(1.-shK),uFacadeFill*vec3(.55,.72,1.));');
  };
  mat.customProgramCacheKey = () => 'seoul-shop-detail-v1-t45';
}

export function installGroundDetail(mat) {
  const prevHook = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevHook) prevHook.call(mat, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGdW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvGdW=(modelMatrix*vec4(transformed,1.)).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vGdW;${GLSL_N2.replaceAll('tr', 'gd')}float gdFade(float fw,float s){return 1.-smoothstep(s*.12,s*.45,fw);}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 gdC=diffuseColor.rgb;float gdMx=max(gdC.r,max(gdC.g,gdC.b)),gdU=1.-smoothstep(.145,.165,(gdMx-min(gdC.r,min(gdC.g,gdC.b)))/max(gdMx,1e-3)),gdP=0.;if(gdU>.01){vec2 p=vGdW;float fw=length(fwidth(p)),k=mix(1.,.86+.24*gdN(p/6.),gdFade(fw,6.));gdP=smoothstep(.66,.72,gdN(p/1.4+17.))*gdFade(fw,1.4);float cr=abs(gdN(p/2.6+5.3+(gdN(p*1.3)-.5)*.35)-.5),crW=.03/max(fw,1e-4);k*=(1.-.13*gdP)*(1.-.28*(1.-smoothstep(crW*.5,crW*.5+1.,cr/max(length(vec2(dFdx(cr),dFdy(cr))),1e-5)))*min(crW,1.)*step(.6,gdN(p/15.+2.)))*mix(1.,.95+.1*gdH(floor(p*5.)),gdFade(fw,.2));diffuseColor.rgb*=mix(1.,k,gdU);}')
      .replace('#include <normal_fragment_begin>', 'roughnessFactor=mix(roughnessFactor,.78,gdP*gdU);\n#include <normal_fragment_begin>'); // [QA-1] R07 지형 거칠기 뒤에 적용
  };
  mat.customProgramCacheKey = () => (prevKey ? prevKey.call(mat) + '+' : '') + 'sentinel14c-ground-detail-v1';
}

function installRoadDetail(mat, u, plazaOrigin = null) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    r01InjectVertex(shader);
    if (plazaOrigin) {
      shader.uniforms.uPlazaOrigin = { value: plazaOrigin };
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${R01_FRAG_COMMON}\n${TERRAIN_FRAG_COMMON}\nuniform float uR01Walk;uniform vec2 uPlazaOrigin;uniform sampler2D tR01WalkA,tR01WalkN;`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${TERRAIN_COLOR_BODY('vR01W', 'vR01N')}\nvec2 pl=vR01W.xz-uPlazaOrigin;float r01Walk=uR01Walk*smoothstep(38.,44.,pl.x)*(1.-smoothstep(100.,114.,pl.x))*(1.-smoothstep(33.,43.,abs(pl.y)));vec2 r01WalkUv=vec2(vR01W.x,-vR01W.z)/${R01_SCALE.walk.toFixed(2)},r01WalkDx=dFdx(r01WalkUv),r01WalkDy=dFdy(r01WalkUv);if(r01Walk>.001)diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*(textureGrad(tR01WalkA,r01WalkUv,r01WalkDx,r01WalkDy).r/${R01_MEAN.walk}),r01Walk);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${TERRAIN_ROUGH_BODY}\nroughnessFactor=mix(roughnessFactor,.82,r01Walk);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${TERRAIN_NORM_BODY('vR01W')}\nif(r01Walk>.001)normal=normalize(mix(normal,r01PerturbView(textureGrad(tR01WalkN,r01WalkUv,r01WalkDx,r01WalkDy).xyz,vec3(1.,0.,0.),vec3(0.,0.,-1.),vec3(0.,1.,0.),1.),r01Walk));`);
      return;
    }
    shader.uniforms.uRoadNight = _pxShared.uNight;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRdUv;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvRdUv=uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
${R01_FRAG_COMMON}
varying vec2 vRdUv;
uniform float uR01Walk,uRoadNight;
uniform sampler2D tR01WalkA,tR01WalkN;
float rdH(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}
float rdN(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(rdH(i),rdH(i+vec2(1.,0.)),f.x),mix(rdH(i+vec2(0.,1.)),rdH(i+vec2(1.,1.)),f.x),f.y);}
float rdArr(vec2 p,float k){float m=0.,st=(abs(p.x)<.14&&p.y>1.25&&p.y<4.5)?1.:0.,hd=(p.y>=.15&&p.y<=1.42&&abs(p.x)<(p.y-.15)*.44)?1.:0.;if(k<.5)m=max(st,hd);else if(k<1.5){float s2=(abs(p.x)<.14&&p.y>1.6&&p.y<4.5)?1.:0.,nk=(p.x<.14&&p.x>-.46&&abs(p.y-1.76)<.14)?1.:0.,lh=(p.x>=-.94&&p.x<=-.34&&abs(p.y-1.76)<(p.x+.94)*.68)?1.:0.;m=max(max(s2,nk),lh);}else{float rk=(p.x>-.06&&p.x<.46&&abs(p.y-2.32)<.13)?1.:0.,rh=(p.x>=.36&&p.x<=.92&&abs(p.y-2.32)<(.92-p.x)*.68)?1.:0.;m=max(max(st,hd),max(rk,rh));}return m;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float rdDet=vR01Detail,rdRough=-1.,rdAsp=0.,rdWt=0.,rdAa=clamp(max(fwidth(vRdUv.x*5.),.015),.015,.16);
vec3 rdStud=vec3(0.);
float isWalk=step(.5,rdDet)*(1.-step(1.5,rdDet)),r01Walk=uR01Walk*isWalk;
vec2 r01WalkUv=vec2(vR01W.x,-vR01W.z)/${R01_SCALE.walk.toFixed(2)},r01WalkDx=dFdx(r01WalkUv),r01WalkDy=dFdy(r01WalkUv);
if(isWalk>.5){float cw=vRdUv.x,cl=vRdUv.y,wf=clamp(length(fwidth(vRdUv)),.004,.22);vec2 bUv=vec2(cw*2.5,cl*2.5);bUv.x+=mod(floor(bUv.y),2.)*.5;vec2 bf=abs(fract(bUv)-.5);float bVar=.94+.10*rdH(floor(bUv)),bJoint=(1.-smoothstep(.45-wf*.6,.49,max(bf.x,bf.y)))*(1.-smoothstep(.05,.18,wf));vec3 wCol=vColor.rgb*bVar*(1.-.16*(1.-bJoint));if(r01Walk>.001){float w=textureGrad(tR01WalkA,r01WalkUv,r01WalkDx,r01WalkDy).r/${R01_MEAN.walk};wCol=mix(wCol,vColor.rgb*w*bVar,r01Walk*.72);}float isEdge=1.-smoothstep(.20,.24,cw);wCol=mix(wCol,vec3(.44,.43,.40)*(.95+.08*rdN(vR01W.xz*3.)),isEdge);float isTac=smoothstep(.40,.43,cw)*(1.-smoothstep(.70,.73,cw));if(isTac>.01){vec2 tf=fract(vec2((cw-.42)/.30,cl/.30));float rib=.88+.18*smoothstep(.35,.65,sin(tf.x*25.13)),tJ=smoothstep(.04,.09,min(min(tf.x,1.-tf.x),min(tf.y,1.-tf.y)));wCol=mix(wCol,vec3(.56,.38,.035)*rib*(.82+.18*tJ),isTac);}diffuseColor.rgb=wCol;rdRough=mix(.84,.72,isEdge);}
else if(rdDet<-1.5){float pf=clamp(1.-smoothstep(.05,.09,abs(fract(vRdUv.y*.4)-.5)*2.5)+step(.92,vRdUv.x)+step(vRdUv.x,.08),0.,1.);diffuseColor.rgb=mix(vColor.rgb*(.92+.08*sin(vR01W.y*34.)),vec3(.16,.18,.20),pf);rdRough=mix(.24,.52,pf);}
else if(rdDet<-.5){float gr=.93+.13*rdN(vR01W.xz*4.8+vR01W.y*6.5),jt=1.-.14*(1.-smoothstep(.012,.032,abs(fract(vRdUv.y)-.5)*2.)),ny=normalize(vR01N).y;diffuseColor.rgb=vColor.rgb*gr*jt*(1.+.10*smoothstep(.7,.98,ny)*smoothstep(0.,.35,vRdUv.x))*(1.-.16*(1.-smoothstep(0.,.35,vRdUv.x))*(1.-abs(ny)))*(1.+.65*max(0.,-ny));rdRough=mix(.84,.72,smoothstep(.7,.98,ny));}
else if(rdDet>1.5&&rdDet<2.5){float ac=vRdUv.x,al=vRdUv.y,hw=vColor.r*30.,ow=step(.5,vColor.g),ha=step(.5,vColor.b),aa=clamp(max(fwidth(ac),.016),.016,.11),pnt=0.;if(al>=0.&&al<=3.6&&abs(ac)<hw-.52){float zf=abs(fract((ac+hw)/.96)-.5);pnt=max(pnt,(1.-smoothstep(.24-aa,.24+aa,zf))*smoothstep(0.,.05,al)*smoothstep(3.6,3.55,al));}if(ha>.5&&al>=5.05&&al<=5.52){pnt=max(pnt,ow>.5?(1.-smoothstep(hw-.45-aa,hw-.45+aa,abs(ac))):(smoothstep(.24-aa,.24+aa,ac)*(1.-smoothstep(hw-.45-aa,hw-.45+aa,ac))));}if(ha>.5&&al>=7.&&al<=11.8&&hw>=4.){float x0=ow>.5?-(hw-.5):.2,x1=hw-.5,sp=max(2.2,x1-x0);if(ac>x0&&ac<x1){float nl=max(1.,floor(sp/3.15+.35)),lw=sp/nl,li=floor((ac-x0)/lw),ak=(nl>=2.&&li<.5)?1.:((nl>=3.&&li>nl-1.5)?2.:0.);pnt=max(pnt,rdArr(vec2((ac-x0)-(li+.5)*lw,al-7.),ak));}}if(pnt<.48)discard;float wr=.84+.12*rdN(vR01W.xz*1.3)+.06*rdN(vR01W.xz*6.5);diffuseColor.rgb=vec3(.67,.66,.62)*wr;rdRough=.77+.05*(1.-wr);}
else if(rdDet>=9.5){float code=floor(rdDet+.5),flg=mod(code,16.),ow=step(.5,mod(flg,2.)),isBus=step(.5,mod(floor(flg*.5),2.)),isRbt=step(.5,mod(floor(flg*.25),2.)),isExp=step(.5,floor(flg*.125)),hw=floor(code/16.)*.1,ac=vRdUv.x*5.,al=vRdUv.y*5.,aa=rdAa,absA=abs(ac),jDist=vColor.g*24.-6.;
float gFade=1.-smoothstep(.06,.28,length(fwidth(vR01W.xz))),mac=rdN(vR01W.xz*.14)*.65+rdN(vR01W.xz*.52+7.1)*.35,grit=rdN(vR01W.xz*3.)*.55+mix(.5,rdN(vR01W.xz*13.5+3.7),gFade)*.45,agg=(.91+.12*mac)*(.94+.12*grit);
vec3 col=vec3(.95,.97,1.03)*(vColor.r*.72*agg)*(1.-.15*smoothstep(hw-.55,hw,absA)*smoothstep(0.,2.,jDist));
float isOne=max(ow,isRbt),sideW=max(2.2,hw-.5),useW=max(2.8,2.*hw-1.),nL=isOne>.5?max(1.,floor(useW/3.2+.35)):max(1.,floor(sideW/3.15+.35)),lw=(isOne>.5?useW:sideW)/nL,xL=ac+hw-.5,laneF=isOne>.5?(xL/lw):(absA/lw),laneU=fract(laneF),inRoad=step(absA,hw-.45);
float wt=inRoad*(exp(-pow((laneU-.27)*6.8,2.))+exp(-pow((laneU-.73)*6.8,2.)))*smoothstep(-1.,2.,jDist),boxW=(1.-smoothstep(0.,2.,jDist))*(.35+.35*rdN(vR01W.xz*.45));
col*=(1.-.10*wt-.05*boxW);rdRough=clamp(.92-.20*wt-.08*boxW+(grit-.5)*.06,.66,.95);rdAsp=1.;rdWt=max(wt,boxW*.6);
float edgeF=isRbt>.5?1.:smoothstep(.6,1.3,jDist),yF=isRbt>.5?1.:smoothstep(4.3,4.75,jDist),busF=isRbt>.5?0.:smoothstep(4.6,5.05,jDist),dashF=isRbt>.5?1.:smoothstep(5.5,5.95,jDist);
float busActive=isBus*(1.-isRbt)*(1.-isExp)*step(6.5,hw)*busF,blueLine=0.;
if(busActive>.01){float bRef=ow>.5?xL:absA,inBus=smoothstep(ow>.5?.14:.30,ow>.5?.20:.36,bRef)*(1.-smoothstep(lw-.20,lw-.14,bRef)),dB=abs(bRef-lw);blueLine=max(1.-smoothstep(.065-aa,.065+aa,abs(dB-.12)),1.-smoothstep(.065-aa,.065+aa,abs(dB+.12)))*busF;col=mix(col,vec3(.036,.105,.28)*agg*(1.-.10*wt),inBus*.38*busF);}
float yMask=0.,dCStud=99.;
if(isOne<.5){if(nL>=2.){dCStud=abs(absA-.145);yMask=1.-smoothstep(.075-aa,.075+aa,dCStud);}else if(hw>=3.2){dCStud=absA;yMask=1.-smoothstep(.08-aa,.08+aa,dCStud);}}
else if(isRbt<.5&&hw>=6.5){dCStud=abs(ac+(hw-.52));yMask=1.-smoothstep(.085-aa,.085+aa,dCStud);}
yMask*=yF;
float wMask=0.,dLnStud=99.;
if(hw>=3.){wMask=max(wMask,(1.-smoothstep(.085-aa,.085+aa,abs(ac-(hw-.52))))*edgeF);if(isOne<.5||isRbt>.5||hw<6.5)wMask=max(wMask,(1.-smoothstep(.085-aa,.085+aa,abs(ac+(hw-.52))))*edgeF);}
if(nL>=2.&&inRoad>.5){float nr=floor(laneF+.5),isIn=step(.5,nr)*step(nr,nL-.5),skipB=step(.5,isBus*(1.-isRbt)*(1.-isExp)*step(6.5,hw))*step(abs(nr-1.),.1),dLn=abs(laneF-nr)*lw,pt=isRbt>.5?4.4:8.,du=isRbt>.5?.45:.375;wMask=max(wMask,isIn*(1.-skipB)*max(step(fract(al/pt),du),(1.-isRbt)*(1.-smoothstep(11.5,13.5,jDist)))*dashF*(1.-smoothstep(.075-aa,.075+aa,dLn)));if(isIn>.5&&skipB<.5)dLnStud=dLn;}
float pChip=.86+.14*grit-.11*wt,pAlpha=.90+.10*smoothstep(.25,.72,grit),pkM=0.,gnM=0.;
if(hw>=8.5&&isRbt<.5&&nL>=2.&&inRoad>.5){float li=floor(laneF),gB=1.-smoothstep(.35-aa,.35+aa,abs(laneU-.5)*lw),ph=fract(al/92.),gE=smoothstep(5.1,5.7,jDist)*max(1.-smoothstep(16.6,17.95,jDist),smoothstep(.04,.10,ph)*(1.-smoothstep(.54,.60,ph))),pLn=busActive>.01?1.:0.,gLn=nL-1.;pkM=gB*gE*(1.-step(.5,abs(li-pLn)));gnM=gB*gE*(1.-step(.5,abs(li-gLn)))*(1.-pkM);}
col=mix(col,vec3(.60,.115,.225)*pChip,pkM*.86);
col=mix(col,vec3(.036,.32,.145)*pChip,gnM*.86);
col=mix(col,vec3(.66,.65,.61)*pChip,wMask*pAlpha);
col=mix(col,vec3(.70,.44,.03)*pChip,yMask*pAlpha);
col=mix(col,vec3(.045,.165,.56)*pChip,blueLine*pAlpha);
if(hw>=5.5||isExp>.5){float sFw=clamp(max(fwidth(al),fwidth(ac)),.03,.24),alA=abs(fract(al/8.)-.5)*8.,alW=abs(fract(al/8.-.6875)-.5)*8.,dEd=(isExp>.5||hw>=8.5)?abs(absA-(hw-.52)):99.;float cS=smoothstep(.16+sFw,.04,length(vec2(dCStud,alA)))*yF,wS=smoothstep(.15+sFw,.04,length(vec2(min(dLnStud,dEd),alW)))*dashF;col=mix(col,vec3(.22,.23,.25),max(cS,wS)*.4);rdStud=vec3(2.9,1.35,.14)*cS+vec3(1.85,2.25,2.9)*wS;}
float anyP=clamp(max(max(max(wMask,yMask),blueLine),max(pkM,gnM)),0.,1.);
rdRough=mix(rdRough,.77+.05*(1.-grit),anyP);diffuseColor.rgb=col;}
else if(rdDet>=-.5&&rdDet<=.5){float gFade=1.-smoothstep(.06,.28,length(fwidth(vR01W.xz))),mac=rdN(vR01W.xz*.16),grit=rdN(vR01W.xz*3.)*.55+mix(.5,rdN(vR01W.xz*12.+3.7),gFade)*.45;diffuseColor.rgb*=(.72+.08*mac)*(.94+.12*grit);rdRough=.88+.06*(grit-.5);rdAsp=.7;}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
if(rdRough>=0.)roughnessFactor=rdRough;roughnessFactor=mix(roughnessFactor,.82,r01Walk);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if(r01Walk>.001){vec3 nv=r01PerturbView(textureGrad(tR01WalkN,r01WalkUv,r01WalkDx,r01WalkDy).xyz,vec3(1.,0.,0.),vec3(0.,0.,-1.),vec3(0.,1.,0.),1.);normal=normalize(mix(normal,nv,r01Walk));}else if(rdAsp>.1){float rdFade=(1.-smoothstep(.05,.25,length(fwidth(vR01W.xz))))*rdAsp*(1.-.5*rdWt);if(rdFade>.01){vec2 ep=vR01W.xz*6.5;float h0=rdN(ep);vec3 pw=normalize(vec3((rdN(ep+vec2(.18,0.))-h0)*.32*rdFade,1.,(rdN(ep+vec2(0.,.18))-h0)*.32*rdFade));normal=normalize(mix(normal,normalize((viewMatrix*vec4(pw,0.)).xyz),.7));}}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance+=rdStud*smoothstep(.12,.65,uRoadNight)*1.45;`);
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
  g.setAttribute('position', new THREE.BufferAttribute(pack.pos, 3));
  if (pack.detail) g.setAttribute('surfaceDetail', new THREE.BufferAttribute(pack.detail, 1));
  g.setAttribute('normal', new THREE.BufferAttribute(pack.norm, 3));
  g.setAttribute('color', new THREE.BufferAttribute(pack.col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(pack.uv, 2));
  g.setIndex(new THREE.BufferAttribute(pack.idx, 1));
  if (pack.bs) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(pack.bs[0], pack.bs[1], pack.bs[2]), pack.bs[3]);
  else g.computeBoundingSphere();
  return g;
}

function makeTerrainGeo(built) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(built.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(built.norm, 3));
  g.setAttribute('color', new THREE.BufferAttribute(built.col, 3));
  g.setIndex(new THREE.BufferAttribute(built.idx, 1));
  if (built.bs) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(built.bs[0], built.bs[1], built.bs[2]), built.bs[3]);
  else g.computeBoundingSphere();
  return g;
}

function disposeGroup(g) {
  disposeObject3D(g);
}

// [SENTINEL-08b] 커밋 → 다음 렌더에서 GPU로 올라갈 버퍼 바이트 (지오메트리 업로드 프레임당 상한 계산용)
const PACK_KEYS = ['wall', 'det', 'glass', 'shop', 'road', 'water', 'line'];
const ATTR_KEYS = ['pos', 'norm', 'col', 'uv', 'idx', 'detail'];
function packBytes(pack) {
  if (!pack) return 0;
  let n = 0;
  for (const k of ATTR_KEYS) n += pack[k]?.byteLength || 0;
  return n;
}
export function uploadBytesOf(built) {
  if (!built || built.empty) return 0;
  if (built.pos) return packBytes(built); // 지형 타일
  let n = 0;
  for (const k of PACK_KEYS) n += packBytes(built[k]);
  n += (built.trees0Mats?.byteLength || 0) + (built.trees1Mats?.byteLength || 0) + (built.trunkMats?.byteLength || 0);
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
  const perp = Math.abs(qx * uz - qz * ux) / r[5], end = r[6] ? Math.max(0, -a, a - L) / r[6] : 0;
  return b.top - r[4] * Mmin(1, Math.max(perp, end));
}

export class ChunkCollider {
  constructor() {
    this.quads = quadsOf; // [BLDG-A35b] 소품 번들이 import 없이 쓰게(streetProps의 coll = 이 충돌체)
    this.byChunk = new Map();
    this._byNum = new Map();
    this._gNum = new Map(); // [BLDG-A5f] 지상 판정용: 옥상 부속(bx 보유 — 파라펫 띠·물탱크·옥탑방) 뺀 목록
    this._lists = [];
    this._hit = { nx: 0, nz: 0, b: null }; // 재사용 결과 객체 (호출 직후 소비 전제)
    this.extra = [];
    this.propObstacles = null;
    this.lastRoof = null;
  }
  setChunk(key, list) {
    const c = key.indexOf(',');
    const nk = collNumKey(+key.slice(0, c), +key.slice(c + 1));
    if (list && list.length) { this.byChunk.set(key, list); this._byNum.set(nk, list); this._gNum.set(nk, list.filter(b => b.bx === undefined)); }
    else { this.byChunk.delete(key); this._byNum.delete(nk); this._gNum.delete(nk); }
  }
  addExtra(list) { this.extra.push(...list); }
  // [BLDG-A5f] y 생략(지상 배치·스폰·텔레포트·소품 isBlocked 프로브)은 옥상 부속(bx)을 건너뛴 목록으로 판정 — 옥상 부속은 소속 건물 풋프린트 안 지붕 위라
  //   지상 결과는 건물 자체가 막는 것과 같고 탐색량만 줄어든다. y를 넘기는 보행·비행·차량 판정은 전체 목록(옥상 난간 막힘 유지)
  push(p, r, y = -Infinity) {
    let hit = null;
    const tx = Mfloor(p.x / CHUNK_SIZE), tz = Mfloor(p.z / CHUNK_SIZE);
    const lists = this._lists, src = y === -Infinity ? this._gNum : this._byNum;
    lists.push(this.extra);
    if (this.propObstacles) lists.push(this.propObstacles);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const list = src.get(collNumKey(tx + dx, tz + dz));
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
            t = Math.max(0, Mmin(1, t));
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
    const ex = Math.max(0, cs * b.w * 0.5 + sn * b.d * 0.5 - 0.5), ez = Math.max(0, sn * b.w * 0.5 + cs * b.d * 0.5 - 0.5);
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
      loadRefs[idx] = wantHide ? before + 1 : Math.max(0, before - 1);
      const flag = loadRefs[idx] > 0 ? 1 : 0;
      if (masked[idx] === flag) continue;
      masked[idx] = flag;
      const o = idx * 16;
      if (flag) {
        for (let e = 0; e < 12; e++) if (e % 4 !== 3) arr[o + e] = 0;
      } else {
        for (let e = 0; e < 12; e++) arr[o + e] = baseMatrices[o + e];
      }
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
    masked,
    setChunkMasked,
    isChunkMasked: (tx, tz) => chunkMasked.has(ckOf(tx, tz)),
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
  const mats = {
    wall: new THREE.MeshStandardMaterial({
      map: windowTexture(false), emissiveMap: windowTexture(true),
      emissive: new THREE.Color(0xffd28c), emissiveIntensity: 0,
      vertexColors: true, roughness: 0.90, metalness: 0.03,
      normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 0.78,
    }),
    glass: applyParallaxInterior(new THREE.MeshStandardMaterial({
      map: glassTexture(false), emissiveMap: glassTexture(true),
      emissive: new THREE.Color(0x6da8e6), emissiveIntensity: 0.06,
      vertexColors: true, roughness: 0.18, metalness: 0.28,
      normalScale: new THREE.Vector2(0.28, 0.28), envMapIntensity: 1.25,
    }), { roomScale: [0.5, 1.0], depth: 0.72, cacheKey: 'seoul-parallax-glass-v2-t45' }),
    shop: new THREE.MeshStandardMaterial({
      map: shopTexture(false), emissiveMap: shopTexture(true),
      emissive: new THREE.Color(0xffdfa8), emissiveIntensity: 0.05,
      vertexColors: true, roughness: 0.65, metalness: 0.12,
      normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 1.05,
    }),
    road: new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.94, metalness: 0.02,
      normalScale: new THREE.Vector2(0.6, 0.6), envMapIntensity: 0.25,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    }),
    water: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, metalness: 0.14, envMapIntensity: 1.15, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    line: new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }),
    tree0: new THREE.MeshStandardMaterial({
      color: 0xffffff, map: pineFoliageTex, alphaTest: 0.42, side: THREE.DoubleSide, transparent: false,
      vertexColors: true, roughness: 0.80, metalness: 0.0, envMapIntensity: 0.35,
    }),
    tree1: new THREE.MeshStandardMaterial({
      color: 0xffffff, map: leafFoliageTex, alphaTest: 0.42, side: THREE.DoubleSide, transparent: false,
      vertexColors: true, roughness: 0.78, metalness: 0.0, envMapIntensity: 0.35,
    }),
    trunk: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.24 }),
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
  r01KeepHookOnClone(mats.wall);
  r01KeepHookOnClone(mats.shop);
  r01KeepHookOnClone(mats.road);
  r01KeepHookOnClone(mats.glass);
  r01KeepHookOnClone(mats.tree0);
  r01KeepHookOnClone(mats.tree1);
  r01KeepHookOnClone(plazaTerrainMat);
  const trunkBaseColor = mats.trunk.color.clone();

  // Poly Haven CC0 PBR 아틀라스 백그라운드 로드 (실패 시 무에러 프로시저럴 폴백 유지)
  const pbrTextures = [pineFoliageTex, leafFoliageTex];
  const pbrBindings = [
    { mat: mats.tree0, slot: 'map', tex: pineFoliageTex },
    { mat: mats.tree1, slot: 'map', tex: leafFoliageTex },
  ];
  zeroHitch?.initTexture?.(pineFoliageTex);
  zeroHitch?.initTexture?.(leafFoliageTex);
  const r01UniformBindings = [];
  let pbrDisposed = false;
  const pbrReadyPromise = Promise.all([
    loadPbrTexture('textures/wall_rough.webp', { repeatX: 1, repeatY: 1 }),
    loadPbrTexture('textures/glass_rough.webp', { repeatX: 1, repeatY: 1 }),
    loadPbrTexture('textures/shop_rough.webp', { repeatX: 1, repeatY: 1 }),
    loadPbrTexture('textures/road_albedo.webp', { srgb: true, repeatX: 1, repeatY: 1 }),
    loadPbrTexture('textures/road_rough.webp', { repeatX: 1, repeatY: 1 }),
    // R01: 한옥 먹기와 · 화강석 기단 · 보도 화강판석 · 느티나무 수피 (512² WebP, 합계 234.4 KiB)
    loadPbrTexture('textures/hanok_giwa_albedo.webp', { srgb: true }),
    loadPbrTexture('textures/hanok_giwa_normal.webp'),
    loadPbrTexture('textures/granite_wall_albedo.webp', { srgb: true }),
    loadPbrTexture('textures/granite_wall_normal.webp'),
    loadPbrTexture('textures/sidewalk_granite_albedo.webp', { srgb: true }),
    loadPbrTexture('textures/sidewalk_granite_normal.webp'),
    loadPbrTexture('textures/bark_albedo.webp', { srgb: true, repeatX: 1, repeatY: 2.5 }),
    loadPbrTexture('textures/bark_normal.webp', { repeatX: 1, repeatY: 2.5 }),
  ]).then((loaded) => {
    if (pbrDisposed) {
      for (const tex of loaded) {
        if (tex) tex.dispose();
      }
      return pbrTextures;
    }
    const [wr, gr, sr, ra, rr, giA, giN, grA, grN, wkA, wkN, bkA, bkN] = loaded;
    // R01 셰이더 유니폼 바인딩: 알베도·노멀 한 쌍이 모두 로드된 경우에만 토글 ON (부분 실패 시 해당 기능만 무에러 OFF)
    const bindPair = (u, flag, aKey, nKey, a, n) => {
      if (!a || !n) {
        if (a) a.dispose();
        if (n) n.dispose();
        return;
      }
      u[aKey].value = a; u[nKey].value = n; u[flag].value = 1;
      pbrTextures.push(a, n);
      r01UniformBindings.push({ u, flag, aKey, nKey });
    };
    bindPair(r01Wall, 'uR01Giwa', 'tR01GiwaA', 'tR01GiwaN', giA, giN);
    bindPair(r01Wall, 'uR01Granite', 'tR01GranA', 'tR01GranN', grA, grN);
    bindPair(r01Road, 'uR01Walk', 'tR01WalkA', 'tR01WalkN', wkA, wkN);
    if (bkA && bkN) {
      // 느티나무 수피: 정점 컬러(종별 수피 톤) × R01 수피 알베도(선형 평균 ~0.25) 균형 보정
      mats.trunk.color.setRGB(1.55, 1.50, 1.44);
      mats.trunk.normalScale.set(0.9, 0.9);
    } else {
      if (bkA) bkA.dispose();
      if (bkN) bkN.dispose();
    }
    const bind = (mat, slot, tex) => {
      if (!tex) return;
      mat[slot] = tex;
      mat.needsUpdate = true;
      pbrTextures.push(tex);
      pbrBindings.push({ mat, slot, tex });
    };
    bind(mats.wall, 'roughnessMap', wr);
    bind(mats.glass, 'roughnessMap', gr);
    bind(mats.shop, 'roughnessMap', sr);
    bind(mats.road, 'map', ra);
    bind(mats.road, 'roughnessMap', rr);
    if (bkA && bkN) {
      bind(mats.trunk, 'map', bkA);
      bind(mats.trunk, 'normalMap', bkN);
    }
    // Track every loaded texture before prewarming can fail.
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
    ginkC: null,
    ginkT: null,
  };
  treeGeos.ginkC = treeGeos.zelkC;
  treeGeos.ginkT = treeGeos.zelkT;
  const treeSwapList = []; // { im, slot } for hot-swap if chunk committed before GLB ready
  let treeGlbDone = false;

  const treeGlbReady = Promise.all([
    loadGlbGeometries(assetUrl('models/tree-pine.glb')).catch(() => null),
    loadGlbGeometries(assetUrl('models/tree-zelkova.glb')).catch(() => null),
    loadGlbGeometries(assetUrl('models/tree-ginkgo.glb')).catch(() => null),
  ]).then(([pine, zelk, gink]) => {
    if (pbrDisposed) {
      for (const glb of [pine, zelk, gink]) if (glb) for (const g of Object.values(glb)) g.dispose();
      treeGlbDone = true;
      treeSwapList.length = 0;
      return;
    }
    const oldSet = new Set();
    const swapSlot = (slot, geo) => {
      if (!geo) return;
      if (treeGeos[slot]) oldSet.add(treeGeos[slot]);
      treeGeos[slot] = geo;
    };
    if (pine?.Canopy && pine?.Trunk) { swapSlot('pineC', pine.Canopy); swapSlot('pineT', pine.Trunk); }
    if (zelk?.Canopy && zelk?.Trunk) { swapSlot('zelkC', zelk.Canopy); swapSlot('zelkT', zelk.Trunk); }
    if (gink?.Canopy && gink?.Trunk) { swapSlot('ginkC', gink.Canopy); swapSlot('ginkT', gink.Trunk); }
    treeGlbDone = true;
    for (const { im, slot } of treeSwapList) {
      if (im && treeGeos[slot]) im.geometry = treeGeos[slot];
    }
    treeSwapList.length = 0;
    const live = new Set(Object.values(treeGeos));
    for (const og of oldSet) if (!live.has(og)) og.dispose();
  }).catch(() => { treeGlbDone = true; treeSwapList.length = 0; });

  function ensurePbrTextures() {
    return Promise.all([pbrReadyPromise, treeGlbReady]).then(() => pbrTextures);
  }

  function getPbrTextures() {
    return pbrTextures;
  }

  function disposePbrTextures() {
    pbrDisposed = true;
    const touchedMats = new Set();
    for (const { mat, slot, tex } of pbrBindings) {
      if (mat[slot] === tex) {
        mat[slot] = null;
        touchedMats.add(mat);
      }
    }
    pbrBindings.length = 0;
    for (const mat of touchedMats) mat.needsUpdate = true;
    // Clear custom sampler uniforms before disposing their textures.
    for (const { u, flag, aKey, nKey } of r01UniformBindings) {
      u[flag].value = 0;
      u[aKey].value = null;
      u[nKey].value = null;
    }
    r01UniformBindings.length = 0;
    mats.trunk.color.copy(trunkBaseColor);
    mats.trunk.normalScale.set(1, 1);
    for (const tex of pbrTextures) tex.dispose();
    pbrTextures.length = 0;
  }

  // 원거리 HLOD 스카이라인 (활성 청크가 없는 2.5km+ 원경 담당)
  const hlod = hlodBuf ? buildHLODMesh(scene, decodeHLOD(hlodBuf)) : null;

  // Web Worker 풀 (CPU 코어에 맞춰 2~4개)
  const poolSize = Math.max(2, Mmin(4, (navigator.hardwareConcurrency || 2)));
  const workers = [];
  const pendingJobs = new Map();
  let nextJobId = 1;

  // 실측 건물 외벽색·마감 스타일·부착 디테일 & 수목 제외 원 (메인에서 1회 병렬 로드 후 워커 init으로 전달 — 중복 fetch·워커 번들 제거)
  const initDataP = Promise.all([
    fetch(assetUrl('data/building-colors.json')).then(r => (r.ok ? r.json() : null)).catch(() => null),
    fetch(assetUrl('data/landmark-tree-clear.json')).then(r => (r.ok ? r.json() : null)).catch(() => null),
  ]).then(([bc, tc]) => {
    const hex = s => (typeof s === 'string' && s.length === 7 ? [1, 3, 5].map(o => Math.pow(parseInt(s.slice(o, o + 2), 16) / 255, 2.2)) : null);
    const sm = { panel: 1, stone: 2, brick: 3, glass: 4 };
    const dm = { crown: 1, band: 2, fins: 4, sign: 8 };
    const bldgColors = (bc?.buildings || []).map(b => {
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
    const treeClear = (tc?.circles || []).map(([lat, lon, r]) => [
      (lon - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx,
      (SEOUL_ORIGIN.lat - lat) * SEOUL_ORIGIN.kz,
      r * r,
    ]);
    return { bldgColors, treeClear };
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
        slot.busy = Math.max(0, slot.busy - 1);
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
    return { w, x1, z1, ux, uz, nx, nz, sw0, sw1, s0, s1, x0: Mmin(...xs), x1b: Math.max(...xs), z0: Mmin(...zs), z1b: Math.max(...zs) };
  });
  initDataP.then(({ bldgColors, treeClear }) => {
    for (const slot of workers) {
      slot.w.postMessage({ type: 'init', grid: manifest.grid, overview: overviewBuf ? OV : null, hanBridges, roofPalette: ROOF_PALETTE, bldgColors, treeClear, tables: WORKER_TABLES });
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
  const archP = ARCH_ON && import('./arch-instancing.js').then(m => (archMod = m.createArchPool({ root, mats, assetUrl, heightAt, shadows: () => shadowsEnabled, onModel: () => { archDirty = true; } })));
  const archSet = (key, a) => { if (a ? archChunks.set(key, a) : archChunks.delete(key)) archDirty = true; };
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
    if ((!trees0Mats || !trees0Mats.length) && (!trees1Mats || !trees1Mats.length)) return;
    const setTreeBounds = im => {
      if (treeBs) im.boundingSphere = new THREE.Sphere(new THREE.Vector3(treeBs[0], treeBs[1], treeBs[2]), treeBs[3]);
      else im.computeBoundingSphere();
    };
    const addMesh = (slot, mat, matsArr, recvShadow) => {
      if (!matsArr || !matsArr.length) return;
      const count = matsArr.length >> 4;
      const im = new THREE.InstancedMesh(treeGeos[slot], mat, count);
      im.userData.sharedGeo = true;
      im.instanceMatrix.array.set(matsArr);
      im.instanceMatrix.needsUpdate = true;
      im.receiveShadow = recvShadow;
      setTreeBounds(im);
      if (!treeGlbDone) treeSwapList.push({ im, slot });
      g.add(im);
    };
    if (trees0Mats?.length) {
      addMesh('pineC', mats.tree0, trees0Mats, shadowsEnabled);
      addMesh('pineT', mats.trunk, trees0Mats, false);
    }
    if (trees1Mats?.length) {
      const useGinkgo = ((tx * 31 + tz * 17) & 1) !== 0;
      addMesh(useGinkgo ? 'ginkC' : 'zelkC', mats.tree1, trees1Mats, shadowsEnabled);
      addMesh(useGinkgo ? 'ginkT' : 'zelkT', mats.trunk, trees1Mats, false);
    }
  }

  function assembleGroup(built) {
    const g = new THREE.Group();
    const isNear = built.lod === 'near';
    if (built.wall) {
      const m = new THREE.Mesh(makeGeo(built.wall), mats.wall);
      m.castShadow = m.receiveShadow = shadowsEnabled && isNear;
      g.add(m);
    }
    if (built.det) { // [T46] 근거리 디테일: zero-hitch.cullChunkDetails가 청크 거리로 표시/숨김
      const m = g.userData.det = new THREE.Mesh(makeGeo(built.det), mats.wall);
      m.castShadow = m.receiveShadow = shadowsEnabled;
      g.add(m);
    }
    if (built.glass) {
      const m = new THREE.Mesh(makeGeo(built.glass), mats.glass);
      m.castShadow = m.receiveShadow = shadowsEnabled && isNear;
      g.add(m);
    }
    if (built.shop) {
      const m = new THREE.Mesh(makeGeo(built.shop), mats.shop);
      m.receiveShadow = shadowsEnabled;
      g.add(m);
    }
    if (built.road) {
      const m = new THREE.Mesh(makeGeo(built.road), mats.road);
      m.receiveShadow = shadowsEnabled && isNear;
      g.add(m);
    }
    if (built.water) {
      g.add(new THREE.Mesh(makeGeo(built.water), mats.water));
    }
    if (built.line) {
      g.add(new THREE.Mesh(makeGeo(built.line), mats.line));
    }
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

  function cacheDecodedTerrainTile(key, buf) {
    let decoded = terrainDataCache.get(key);
    if (decoded) {
      terrainDataCache.delete(key);
      terrainDataCache.set(key, decoded);
      if (decoded._numKey !== undefined) terrainDataByNum.set(decoded._numKey, decoded);
      return decoded;
    }
    decoded = decodeTerrainTile(buf);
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
    const cached = terrainRawCache.get(key);
    if (cached) {
      terrainRawCache.delete(key);
      terrainRawCache.set(key, cached);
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

    const cx = tx * TERRAIN_TILE_SIZE + TERRAIN_TILE_SIZE * 0.5;
    const cz = tz * TERRAIN_TILE_SIZE + TERRAIN_TILE_SIZE * 0.5;
    const url = assetUrl(terrainTemplate.replace('{tx}', tx).replace('{tz}', tz));
    const prom = (async () => {
      try {
        const res = await trackedFetch(url, cx, cz, abortable);
        if (!res.ok) throw new Error('DEM tile fetch failed ' + key);
        const buf = await res.arrayBuffer();
        totalBytesFetched += buf.byteLength;
        terrainRawCache.set(key, buf);
        while (terrainRawCache.size > MAX_TERRAIN_DATA_CACHE) {
          const oldest = terrainRawCache.keys().next().value;
          terrainRawCache.delete(oldest);
        }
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
    const cached = rawCache.get(key);
    if (cached) {
      rawCache.delete(key); rawCache.set(key, cached);
      return cached;
    }
    const cx = meta.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
    const cz = meta.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
    const res = await trackedFetch(assetUrl('chunks/' + meta.file), cx, cz, abortable);
    if (!res.ok) throw new Error('Chunk fetch failed ' + meta.file);
    const buf = await res.arrayBuffer();
    totalBytesFetched += buf.byteLength;
    rawCache.set(key, buf);
    while (rawCache.size > lodCfg.maxRawCache) {
      const oldest = rawCache.keys().next().value;
      rawCache.delete(oldest);
    }
    return buf;
  }

  const signCache = new Map();
  let signGlowIntensity = 0.08;

  async function fetchSigns(key, meta, abortable = true) {
    if (!meta.sFile) return null;
    if (signCache.has(key)) return signCache.get(key);
    const cx = meta.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
    const cz = meta.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
    try {
      const res = await trackedFetch(assetUrl('chunks/' + meta.sFile), cx, cz, abortable);
      if (!res.ok) return null;
      const data = await res.json();
      signCache.set(key, data);
      while (signCache.size > lodCfg.maxRawCache) {
        signCache.delete(signCache.keys().next().value);
      }
      return data;
    } catch (err) {
      if (err?.name === 'AbortError') return null;
      return null;
    }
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
    if (job) {
      if (job.pendingMesh) {
        job.pendingMesh.geometry?.dispose?.();
        job.pendingMesh.material?.map?.dispose?.();
        job.pendingMesh.material?.dispose?.();
        job.pendingMesh = null;
      }
      job.task?.dispose?.();
      signQueue.delete(key);
    }
  }

  function enqueueSignTask(key, tx, tz, signs) {
    if (!signs?.length || signQueue.has(key)) return;
    const entry = loaded.get(key);
    if (!entry || entry.lod !== 'near' || entry.signMesh) return;
    const task = createSignChunkTask(signs, heightAt, signGlowIntensity);
    if (!task) { entry.ps = null; return; }
    signQueue.set(key, { key, tx, tz, task });
  }

  function requestDeferredSigns(key, entry) {
    if (entry.sf || !entry.meta?.sFile) return;
    entry.sf = true;
    fetchSigns(key, entry.meta, true).then(signs => {
      entry.sf = false;
      const cur = loaded.get(key);
      if (!cur || cur !== entry || cur.lod !== 'near' || cur.signMesh) return;
      cur.ps = signs;
      if (signs?.length && lastSpeed <= FAST_SIGN_SPEED_MS && lastAltAbove <= FAST_SIGN_ALT_M) {
        const cx = cur.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        const cz = cur.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        if (!hasPos || Mhypot(cx - lastPosX, cz - lastPosZ) <= 560) {
          enqueueSignTask(key, cur.tx, cur.tz, signs);
        }
      }
    }).catch(() => { entry.sf = false; });
  }

  function commitChunkPayload(entry) {
    const { key, meta, lod, built, signs, token } = entry;
    // 이미 다른 요청/언로드로 무효화된 경우 스킵 (immediate 요청은 중복 커밋만 회피)
    const current = isChunkFlightCurrent(key, lod, token);
    if (!entry.immediate && !current) return false;
    if (entry.immediate && !current && loaded.get(key)?.lod === lod) return false;
    clearChunkFlight(key, token);

    if (!entry.immediate) {
      const cx = meta.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      const cz = meta.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      if (lod === 'mid' && loaded.get(key)?.lod === 'near' && isPinned(cx, cz, lodCfg.evictR)) return false;
      if (hasPos && Mhypot(cx - lastPosX, cz - lastPosZ) > lodCfg.evictR && !isPinned(cx, cz, lodCfg.evictR)) return false;
    }

    cancelSignTask(key);
    const prev = loaded.get(key);
    const group = assembleGroup(built);
    let signMesh = null;
    let pendingSigns = null;
    if (lod === 'near' && signs?.length) {
      if (entry.immediate) {
        signMesh = buildSignChunkMesh(signs, heightAt, signGlowIntensity);
        if (signMesh) {
          zeroHitch?.initTexture?.(signMesh.material?.map);
          group.add(signMesh);
        }
      } else {
        pendingSigns = signs;
      }
    }
    root.add(group);
    if (prev) {
      root.remove(prev.group);
      deferDispose(prev.group, entry.immediate);
    }
    loaded.set(key, {
      key, tx: meta.tx, tz: meta.tz, meta, lod, group, signMesh, ps: pendingSigns, sf: false, /* [BLDG-A36b] 내부 레코드 필드 ps(지연 간판)·sf(간판 요청 중)·wu(마지막 원함 갱신 번호) — 이 파일 안에서만 읽음(X30 5위) */
      roadSegs: built.roadSegs || (prev?.roadSegs || null),
      wu: 0,
    });
    if (hlod) hlod.setChunkMasked(meta.tx, meta.tz, true);
    if (lod === 'near') collider.setChunk(key, built.coll || []);
    else collider.setChunk(key, null);
    if (ARCH_ON) archSet(key, built.arch);

    if (!entry.immediate && lod === 'near') {
      if (lastSpeed > FAST_SIGN_SPEED_MS || lastAltAbove > FAST_SIGN_ALT_M) {
        if (pendingSigns?.length || meta.sFile) skippedFastSigns++;
      } else if (pendingSigns?.length) {
        const cx = meta.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        const cz = meta.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        if (!hasPos || Mhypot(cx - lastPosX, cz - lastPosZ) <= 560) {
          enqueueSignTask(key, meta.tx, meta.tz, pendingSigns);
        }
      }
    }
    return true;
  }

  function commitTerrainPayload(entry) {
    const { key, tx, tz, built, token } = entry;
    const current = isTerrainFlightCurrent(key, token);
    if (!entry.immediate && !current) return false;
    if (entry.immediate && !current && terrainLoaded.has(key)) return false;
    clearTerrainFlight(key, token);
    if (built.empty) return false;
    if (!entry.immediate && hasPos) {
      const cx = tx * TERRAIN_TILE_SIZE + TERRAIN_TILE_SIZE * 0.5;
      const cz = tz * TERRAIN_TILE_SIZE + TERRAIN_TILE_SIZE * 0.5;
      if (Mhypot(cx - lastPosX, cz - lastPosZ) > lodCfg.evictR + 500 && !isPinned(cx, cz, lodCfg.evictR + 500)) return false;
    }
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
      const cx = job.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      const cz = job.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      const d = hasPos ? Mhypot(cx - lastPosX, cz - lastPosZ) : 0;
      if (d < bestDist) { bestDist = d; bestKey = k; bestJob = job; }
    }
    return bestJob ? { key: bestKey, job: bestJob, dist: bestDist } : null;
  }

  function flushCommits(budgetMs = 1.8) {
    const fastFlight = budgetMs > 0 && (lastSpeed > FAST_SIGN_SPEED_MS || lastAltAbove > FAST_SIGN_ALT_M);
    const canProcessSigns = !fastFlight && signQueue.size > 0;
    if (!commitQueue.length && !canProcessSigns && !pendingDisposals.length) {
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
      if (committed > 0 && budgetMs > 0 && (nearCommitted || performance.now() - t0 >= budgetMs * 0.32)) break;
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
      if (applied) frameBytes += bytes;
      committed++;
      totalCommitted++;
      if (budgetMs > 0 && performance.now() - t0 >= budgetMs) break;
    }

    if (budgetMs <= 0) {
      while (pendingDisposals.length) disposeOne(pendingDisposals.pop());
    } else if (pendingDisposals.length && committed === 0) {
      // 낱개 자원 단위 해제: 최소 1개, 이후 예산 45% 소진 시 다음 프레임으로 이월
      do disposeOne(pendingDisposals.pop());
      while (pendingDisposals.length && performance.now() - t0 < budgetMs * 0.45);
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
        if (budgetMs <= 0) {
          if (job.pendingMesh) {
            const mesh = job.pendingMesh;
            job.pendingMesh = null;
            zeroHitch?.initTexture?.(mesh.material?.map);
            entry.group.add(mesh);
            entry.signMesh = mesh;
            entry.ps = null;
            signAttached = true;
            cancelSignTask(sk);
            continue;
          }
          while (!job.task.done) {
            const mesh = job.task.step(Infinity, 32, () => signGlowIntensity);
            if (mesh) {
              zeroHitch?.initTexture?.(mesh.material?.map);
              entry.group.add(mesh);
              entry.signMesh = mesh;
              entry.ps = null;
              signAttached = true;
              break;
            }
          }
          cancelSignTask(sk);
        } else {
          if (job.pendingMesh) {
            const mesh = job.pendingMesh;
            job.pendingMesh = null;
            zeroHitch?.initTexture?.(mesh.material?.map);
            entry.group.add(mesh);
            entry.signMesh = mesh;
            entry.ps = null;
            signAttached = true;
            cancelSignTask(sk);
            break;
          }
          const mesh = job.task.step(deadline, 1, () => signGlowIntensity);
          if (mesh) {
            job.pendingMesh = mesh;
          }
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
      if (zeroHitch && lastCamera) zeroHitch.cullChunkDetails(loaded, lastCamera, SIGN_MAX_DIST);
      if (committed > 0) pumpQueues();
    }
    return committed;
  }

  async function runTerrainJob(item, immediate = false, token = item.token) {
    const { key, tx, tz } = item;
    try {
      await workersReady;
      const demRaw = await fetchTerrainRaw(tx, tz, !immediate);
      if (!demRaw) { clearTerrainFlight(key, token); return; }
      if (!immediate && !isTerrainFlightCurrent(key, token)) return;
      const slot = leastBusyWorker();
      slot.busy++;
      const id = nextJobId++;
      const copy = demRaw.slice(0);
      const built = await new Promise((resolve, reject) => {
        pendingJobs.set(id, { resolve, reject });
        slot.w.postMessage({ type: 'buildTerrain', id, key, demBuf: copy }, [copy]);
      });
      if (!immediate && !isTerrainFlightCurrent(key, token)) return;
      if (!immediate && hasPos) {
        const cx = tx * TERRAIN_TILE_SIZE + TERRAIN_TILE_SIZE * 0.5;
        const cz = tz * TERRAIN_TILE_SIZE + TERRAIN_TILE_SIZE * 0.5;
        if (Mhypot(cx - lastPosX, cz - lastPosZ) > lodCfg.evictR + 500 && !isPinned(cx, cz, lodCfg.evictR + 500)) {
          clearTerrainFlight(key, token);
          return;
        }
      }
      const payload = { kind: 'terrain', key, tx, tz, built, immediate, token, score: item.score ?? item.dist ?? 0, bytes: uploadBytesOf(built) };
      if (immediate) commitTerrainPayload(payload);
      else commitQueue.push(payload);
    } catch (e) {
      clearTerrainFlight(key, token);
      if (e?.name !== 'AbortError') console.warn('terrain build err', key, e);
    } finally {
      if (!immediate) {
        activeJobs = Math.max(0, activeJobs - 1);
        pumpQueues();
      }
    }
  }

  async function runChunkJob(item, immediate = false, token = item.token) {
    const { key, meta, lod } = item;
    try {
      await workersReady;
      const ttx = Mfloor(meta.tx / 2), ttz = Mfloor(meta.tz / 2);
      const tKey = terrainTileKey(ttx, ttz);
      const ndx = (meta.tx & 1) ? 1 : -1, ndz = (meta.tz & 1) ? 1 : -1;
      const skipSignFetch = !immediate && (lastSpeed > FAST_SIGN_SPEED_MS || lastAltAbove > FAST_SIGN_ALT_M);
      const [raw, demRaw, dX, dZ, dXZ, signs] = await Promise.all([
        fetchRaw(key, meta, !immediate),
        fetchTerrainRaw(ttx, ttz, !immediate),
        fetchTerrainRaw(ttx + ndx, ttz, !immediate),
        fetchTerrainRaw(ttx, ttz + ndz, !immediate),
        fetchTerrainRaw(ttx + ndx, ttz + ndz, !immediate),
        (lod === 'near' && !skipSignFetch) ? fetchSigns(key, meta, !immediate) : Promise.resolve(null),
      ]);
      // 10m DEM 타일이 존재하나 fetch가 중단(aborted)된 경우 저해상도 80m 개요 폴백 금지
      if (terrainTileSet.has(tKey) && !demRaw) {
        clearChunkFlight(key, token);
        return;
      }
      if (!immediate && !isChunkFlightCurrent(key, lod, token)) return;
      // [ARCH-3] 원본 버퍼 전송 전 arch-inst 검증(SHA-256) → 워커엔 렌더 생략 비트 마스크만
      const am = ARCH_ON && await archP.then(m => m.prep(meta, raw)).catch(() => null);
      const slot = leastBusyWorker();
      slot.busy++;
      const id = nextJobId++;
      const copy = raw.slice(0);
      const demCopy = demRaw ? demRaw.slice(0) : null;
      const extraDemBufs = [];
      for (const ex of [dX, dZ, dXZ]) if (ex) extraDemBufs.push(ex.slice(0));
      const transfers = demCopy ? [copy, demCopy, ...extraDemBufs] : [copy, ...extraDemBufs];
      if (am) transfers.push(am.mask.buffer);
      const built = await new Promise((resolve, reject) => {
        pendingJobs.set(id, { resolve, reject });
        slot.w.postMessage({ type: 'build', id, key, lod, buffer: copy, demBuf: demCopy, extraDemBufs, arch: am?.mask }, transfers);
      });
      if (am) built.arch = built.archVeto ? am.drop(built.archVeto) : am.inst;
      if (!immediate && !isChunkFlightCurrent(key, lod, token)) return;
      if (!immediate && hasPos) {
        const cx = meta.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        const cz = meta.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        if (Mhypot(cx - lastPosX, cz - lastPosZ) > lodCfg.evictR && !isPinned(cx, cz, lodCfg.evictR)) {
          clearChunkFlight(key, token);
          return;
        }
      }
      const payload = { kind: 'chunk', key, meta, lod, built, signs, immediate, token, score: item.score ?? item.dist ?? 0, bytes: uploadBytesOf(built) };
      if (immediate) commitChunkPayload(payload);
      else commitQueue.push(payload);
    } catch (e) {
      clearChunkFlight(key, token);
      if (e?.name !== 'AbortError') console.warn('chunk build err', key, e);
    } finally {
      if (!immediate) {
        activeJobs = Math.max(0, activeJobs - 1);
        pumpQueues();
      }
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
        if (cur && cur.lod === 'near' && item.lod === 'mid' && isPinned(item.meta.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5, item.meta.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5, lodCfg.evictR)) continue;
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
    const cutoff = lodCfg.evictR;
    for (const [id, entry] of activeControllers) {
      if (Mhypot(entry.cx - x, entry.cz - z) > cutoff && !isPinned(entry.cx, entry.cz, cutoff + 500)) {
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
      const cx = it.kind === 'terrain' ? it.tx * TERRAIN_TILE_SIZE + 500 : it.meta.tx * CHUNK_SIZE + 250;
      const cz = it.kind === 'terrain' ? it.tz * TERRAIN_TILE_SIZE + 500 : it.meta.tz * CHUNK_SIZE + 250;
      if (Mhypot(cx - x, cz - z) > cutoff + 500 && !isPinned(cx, cz, cutoff + 500)) {
        if (it.kind === 'terrain') clearTerrainFlight(it.key, it.token);
        else clearChunkFlight(it.key, it.token);
        commitQueue.splice(i, 1);
      }
    }
    for (const [k, job] of signQueue) {
      const cx = job.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      const cz = job.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      if (Mhypot(cx - x, cz - z) > 580) {
        cancelSignTask(k);
      }
    }
    lastPosX = x; lastPosZ = z; hasPos = true;
  }

  function viewPriorityScore(dist, dNow, dx, dz, fwdX, fwdZ, hasFwd) {
    if (!hasFwd || dNow < 1) return dist;
    const dot = Math.max(0, Mmin(1, (dx * fwdX + dz * fwdZ) / Math.max(1, dNow))); // 0..1
    // 전방 시야 콘(dot > 0) 타일에 최대 2.2x 우선순위 가중 (낮을수록 우선)
    return dist / (1 + 1.2 * dot);
  }

  let lastUpdateT = -1;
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
    flushCommits(1.8);

    const now = performance.now();
    if (!force && now - lastUpdateT < 160) return;
    lastUpdateT = now;
    const wantedUpdate = ++updateSerial;

    if (forwardOrCam?.isCamera) {
      forwardOrCam.getWorldDirection(_camDirScratch);
      forward = _camDirScratch;
    }
    if (zeroHitch && lastCamera) {
      zeroHitch.updateFrustum(lastCamera);
      zeroHitch.cullChunkDetails(loaded, lastCamera, SIGN_MAX_DIST);
    }

    // 저속/보행 시 근접 청크의 지연 상가 간판 큐 복구
    if (lastSpeed <= FAST_SIGN_SPEED_MS && lastAltAbove <= FAST_SIGN_ALT_M) {
      for (const entry of loaded.values()) {
        const k = entry.key;
        if (entry.lod !== 'near' || entry.signMesh || signQueue.has(k)) continue;
        const cx = entry.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        const cz = entry.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        if (Mhypot(cx - pos.x, cz - pos.z) > 540) continue;
        if (entry.ps?.length) enqueueSignTask(k, entry.tx, entry.tz, entry.ps);
        else if (entry.meta?.sFile && !entry.sf) requestDeferredSigns(k, entry);
      }
    }

    // 전방 시야 방향 + 이동 속도 벡터 결합
    let fwdX = 0, fwdZ = 0, hasFwd = false;
    if (forward) {
      const fl = Mhypot(forward.x || 0, forward.z || 0);
      if (fl > 1e-3) { fwdX = forward.x / fl; fwdZ = forward.z / fl; hasFwd = true; }
    } else if (vel) {
      const vl = Mhypot(vel.x || 0, vel.z || 0);
      if (vl > 1) { fwdX = vel.x / vl; fwdZ = vel.z / vl; hasFwd = true; }
    }

    const lx = pos.x + (vel ? vel.x * 2.5 : 0);
    const lz = pos.z + (vel ? vel.z * 2.5 : 0);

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
        const cx = tx * TERRAIN_TILE_SIZE + TERRAIN_TILE_SIZE * 0.5;
        const cz = tz * TERRAIN_TILE_SIZE + TERRAIN_TILE_SIZE * 0.5;
        const dNow = Mhypot(cx - pos.x, cz - pos.z);
        const dLook = Mhypot(cx - lx, cz - lz);
        const dist = Mmin(dNow, dLook);
        if (dist > terrainLoadR) continue;
        const cur = terrainLoaded.get(key);
        if (cur) { cur.wu = wantedUpdate; continue; }
        if (terrainInFlight.has(key)) continue;
        const score = viewPriorityScore(dist, dNow, cx - pos.x, cz - pos.z, fwdX, fwdZ, hasFwd);
        terrainQueue.push({ key, tx, tz, score, dist });
      }
    }
    terrainQueue.sort((a, b) => a.score - b.score);

    for (const entry of terrainLoaded.values()) {
      if (entry.wu === wantedUpdate) continue;
      const key = entry.key;
      const cx = entry.tx * TERRAIN_TILE_SIZE + TERRAIN_TILE_SIZE * 0.5;
      const cz = entry.tz * TERRAIN_TILE_SIZE + TERRAIN_TILE_SIZE * 0.5;
      if (Mhypot(cx - pos.x, cz - pos.z) > terrainEvictR && !isPinned(cx, cz, terrainEvictR)) {
        terrainGroup.remove(entry.mesh);
        deferDispose(entry.mesh.geometry); // [SENTINEL-08b] 프레임 예산 안 낱개 해제
        terrainLoaded.delete(key);
        terrainInFlight.delete(key);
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
        const cx = tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        const cz = tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        const dNow = Mhypot(cx - pos.x, cz - pos.z);
        const dLook = Mhypot(cx - lx, cz - lz);
        const dist = Mmin(dNow, dLook);
        if (dist > lodCfg.midR) continue;

        const targetLod = dist <= lodCfg.nearR ? 'near' : 'mid';
        const cur = loaded.get(key);
        if (cur) {
          cur.wu = wantedUpdate;
          if (cur.lod === targetLod) continue;
          if (cur.lod === 'near' && targetLod === 'mid' && isPinned(cx, cz, lodCfg.evictR)) continue;
        }
        const inf = inFlight.get(key);
        if (inf && (inf.lod === targetLod || inf.immediate || (inf.lod === 'near' && targetLod === 'mid'))) continue;
        const score = viewPriorityScore(dist, dNow, cx - pos.x, cz - pos.z, fwdX, fwdZ, hasFwd);
        chunkQueue.push({ key, meta, lod: targetLod, score, dist });
      }
    }

    chunkQueue.sort((a, b) => a.score - b.score);
    pumpQueues();

    // 시야 반경 밖 청크 LRU 해제 (VRAM / 힙 누수 방지)
    for (const entry of loaded.values()) {
      if (entry.wu === wantedUpdate) continue;
      const key = entry.key;
      const cx = entry.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      const cz = entry.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      if (Mhypot(cx - pos.x, cz - pos.z) > lodCfg.evictR && !isPinned(cx, cz, lodCfg.evictR)) {
        cancelSignTask(key);
        root.remove(entry.group);
        deferDispose(entry.group); // [SENTINEL-08b] 지오메트리·인스턴스 단위로 쪼개 flushCommits 예산 안에서 해제
        loaded.delete(key);
        if (hlod) hlod.setChunkMasked(entry.tx, entry.tz, false);
        collider.setChunk(key, null);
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
            tJobs.push({ key: tKey, tx: ttx, tz: ttz, token, dist: Mhypot(ttx * 1000 + 500 - x, ttz * 1000 + 500 - z) });
          }
        }
        const key = chunkKey(cx, cz);
        const meta = manifest.chunks[key];
        if (!meta) continue;
        cKeys.add(key);
        const cur = loaded.get(key);
        if (cur && cur.lod === 'near') {
          if (inFlight.get(key)?.lod === 'mid') inFlight.delete(key);
          if (!cur.signMesh && meta.sFile) {
            signHydrates.push((async () => {
              const signs = cur.ps || await fetchSigns(key, meta, false);
              if (loaded.get(key) === cur && !cur.signMesh && signs?.length) {
                cancelSignTask(key);
                const sm = buildSignChunkMesh(signs, heightAt, signGlowIntensity);
                if (sm) {
                  zeroHitch?.initTexture?.(sm.material?.map);
                  cur.group.add(sm);
                  cur.signMesh = sm;
                  cur.ps = null;
                }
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
      for (let i = terrainQueue.length - 1; i >= 0; i--) {
        if (seenT.has(terrainQueue[i].key)) terrainQueue.splice(i, 1);
      }
      for (let i = chunkQueue.length - 1; i >= 0; i--) {
        if (cKeys.has(chunkQueue[i].key)) chunkQueue.splice(i, 1);
      }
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
      const total = Math.max(1, tJobs.length + cJobs.length);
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
          if (Mmin(ax, bx) > x + bd || Math.max(ax, bx) < x - bd || Mmin(az, bz) > z + bd || Math.max(az, bz) < z - bd) continue;
          const dx2 = bx - ax, dz2 = bz - az, L = dx2 * dx2 + dz2 * dz2;
          let t = L ? ((x - ax) * dx2 + (z - az) * dz2) / L : 0;
          t = Math.max(0, Mmin(1, t));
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
    lastCommitMs = 0;
    maxCommitMs = 0;
    overBudgetFrames = 0;
    skippedFastSigns = 0;
    maxUploadBytes = 0;
    commitFrames = 0;
    deferredByBytes = 0;
    disposedItems = 0;
    overCapMultiFrames = 0;
    commitMsCount = 0;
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
        signFetching: [...loaded.values()].filter(e => e.signFetching).length, // [BLDG-A5ca] 다운로드 중인 지연 간판(shot 정지 조건)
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
        if (Mmin(ax, bx) > x + maxR || Math.max(ax, bx) < x - maxR || Mmin(az, bz) > z + maxR || Math.max(az, bz) < z - maxR) continue;
        out.push({ c: s.c, w: s.w, ax, az, bx, bz });
      }
    }
    return out;
  }

  function setGroundFill(hex) {
    mats.road.emissive.setHex(hex);
    terrainMat.emissive.setHex(hex);
    plazaTerrainMat.emissive.setHex(hex);
  }

  function setTod(preset) {
    setParallaxNight(preset?.nightFactor ?? 0);
    _pxShared.uWindowRates.value = WINDOW_LIGHT_RATES[preset?.id] ?? WINDOW_LIGHT_RATES.noon;
    _pxShared.uFacadeFill.value = preset?.facadeFill ?? 0;
  }

  return {
    root, terrainGroup, mats, hlod, collider,
    arch: () => ({ chunks: archChunks.size, ...(archMod?.stats() || { on: ARCH_ON }) }), // [ARCH-3] 진단
    isChunkLoaded: (tx, tz) => loaded.has(chunkKey(tx, tz)),
    hasTerrainAt: (x, z) => !!getCachedTerrainTile(x, z),
    get committedCount() { return totalCommitted; },
    setSpikeLabel: label => { spikeLabel = label || null; }, // perf 고속 비행: 예산 초과 커밋 트레이스 표시
    drainDisposals,
    update, ensureInitial, preempt, flushCommits, nearestRoad, roadSegsAround, roadWaysAround, setQuality, setSignGlow, setGroundFill, setTod,
    ensurePbrTextures, getPbrTextures, disposePbrTextures,
    resetPerfCounters, stats,
  };
}
