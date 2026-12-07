// 3-Tier LOD 바이너리 청크 + 2-Tier 타일형 DEM 스트리머 + Web Worker 풀 + 프레임 예산 GPU 커밋 큐 + AbortController 선점
import * as THREE from './three-ns.js';
import {
  CHUNK_SIZE, chunkCoords, chunkKey, decodeHLOD,
  TERRAIN_TILE_SIZE, terrainTileCoords, terrainTileKey,
  decodeTerrainTile, decodeTerrainOverview, COVER_COL, groundMottle,
} from './chunk-format.js';
import { buildSignChunkMesh, createSignChunkTask } from './signs.js';
import { SEOUL_HERO_LANDMARKS, SEOUL_ORIGIN } from './districts.js';
import { disposeObject3D } from './zero-hitch.js';
import { HAN_BRIDGE_PACKED } from './han-bridge-data.js';
import { loadGlbGeometries } from './glb-lite.js';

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
  const tx = Math.floor(x / TERRAIN_TILE_SIZE);
  const tz = Math.floor(z / TERRAIN_TILE_SIZE);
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
  fx = Math.min(Math.max(fx, 0), nx - 1.0001);
  fz = Math.min(Math.max(fz, 0), nz - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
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
      const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = tile.n;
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
    const i = Math.round((x - tile.x0) / tile.cell), j = Math.round((z - tile.z0) / tile.cell);
    if (i >= 0 && j >= 0 && i < tile.n && j < tile.n) return tile.cover[j * tile.n + i];
  }
  if (OV) {
    const i = Math.round((x - OV.x0) / OV.cell), j = Math.round((z - OV.z0) / OV.cell);
    return i < 0 || j < 0 || i >= OV.nx || j >= OV.nz ? 0 : OV.cover[j * OV.nx + i];
  }
  return 0;
}

export const bounds = () => ({ x0: G.x0, z0: G.z0, x1: G.x0 + (G.nx - 1) * G.cell, z1: G.z0 + (G.nz - 1) * G.cell });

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

// ── 원거리 개요 지형 스커트 (단일 1 Draw Call, -1.5m 하강해 고해상도 타일과 Z-fighting 방지) ──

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
      const sx = H[j * nx + Math.min(i + 1, nx - 1)] - H[j * nx + Math.max(i - 1, 0)];
      const sz = H[Math.min(j + 1, nz - 1) * nx + i] - H[Math.max(j - 1, 0) * nx + i];
      const slope = Math.hypot(sx, sz) / (2 * cell);
      const rock = cv === 1 ? Math.max(0, Math.min(1, (slope - 0.55) * 2.2 + (y - 450) / 300)) : 0;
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
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'terrain-overview-skirt';
  mesh.receiveShadow = false;
  mesh.castShadow = false;
  scene.add(mesh);
  return { mesh, mat };
}

export function buildTerrain(scene) {
  return buildTerrainOverview(scene);
}

// ── 공유 프로시저럴 텍스처 & 야간 발광 맵 ───────────────────
function windowTexture(nightGlow = false) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  if (nightGlow) {
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    const panes = [[49, 62, 74, 30], [133, 62, 74, 30], [49, 101, 74, 84], [133, 101, 74, 84]];
    for (const [x, y, w, h] of panes) {
      const grd = g.createLinearGradient(0, y, 0, y + h);
      grd.addColorStop(0, '#fff2d2'); grd.addColorStop(1, '#e8c488');
      g.fillStyle = grd; g.fillRect(x, y, w, h);
    }
  } else {
    // Architectural precast cladding with floor slab ledge, panel seam, recessed window & sill
    g.fillStyle = '#f3f2ef'; g.fillRect(0, 0, 256, 256);
    // Horizontal floor slab spandrel band & cast lip shadow
    g.fillStyle = '#e5e3de'; g.fillRect(0, 0, 256, 12); g.fillRect(0, 244, 256, 12);
    g.fillStyle = 'rgba(28,32,38,.20)'; g.fillRect(0, 12, 256, 5);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 242, 256, 3);
    // Subtle vertical precast panel joint seams
    g.fillStyle = 'rgba(30,34,40,.14)'; g.fillRect(0, 0, 3, 256); g.fillRect(253, 0, 3, 256);
    // Outer window reveal shadow + header lintel
    g.fillStyle = 'rgba(20,24,30,.28)'; g.fillRect(39, 51, 178, 143);
    g.fillStyle = '#404850'; g.fillRect(42, 54, 172, 138);
    // Inner reflective architectural glass gradient
    const grd = g.createLinearGradient(0, 60, 0, 186);
    grd.addColorStop(0, '#5a738b'); grd.addColorStop(0.45, '#3b4e62'); grd.addColorStop(1, '#263340');
    g.fillStyle = grd; g.fillRect(48, 60, 160, 126);
    // Subtle upper sky bounce highlight inside glass
    g.fillStyle = 'rgba(220,238,255,.16)'; g.fillRect(48, 60, 160, 22);
    // Dark anodized aluminum mullions & upper transom
    g.fillStyle = '#2d343c'; g.fillRect(125, 58, 6, 130); g.fillRect(46, 94, 164, 5);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(126, 58, 2, 130);
    // Protruding concrete sill + cast underside shadow
    g.fillStyle = '#e7e5e0'; g.fillRect(34, 192, 188, 11);
    g.fillStyle = '#bab7b0'; g.fillRect(34, 201, 188, 3);
    g.fillStyle = 'rgba(20,24,30,.22)'; g.fillRect(38, 204, 180, 9);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function glassTexture(nightGlow = false) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  if (nightGlow) {
    g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#9ecbff'; g.fillRect(8, 12, 112, 86);
  } else {
    const grd = g.createLinearGradient(0, 0, 128, 128);
    grd.addColorStop(0, '#c9dbe8'); grd.addColorStop(0.5, '#8fa9bf'); grd.addColorStop(1, '#b4c8d8');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, 0, 128, 10);
    g.fillStyle = '#e8edf0'; g.fillRect(0, 0, 3, 128); g.fillRect(125, 0, 3, 128);
    g.fillStyle = '#6d7f8e'; g.fillRect(0, 108, 128, 20);
    g.fillStyle = '#dfe5ea'; g.fillRect(0, 106, 128, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function shopTexture(nightGlow = false) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  if (nightGlow) {
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#d8d2c6'; g.fillRect(26, 22, 146, 20);
    const ng = g.createLinearGradient(0, 84, 0, 230);
    ng.addColorStop(0, '#ffe8be'); ng.addColorStop(0.5, '#f0be74'); ng.addColorStop(1, '#8c6538');
    g.fillStyle = ng; g.fillRect(10, 84, 150, 146); g.fillRect(172, 84, 74, 146);
    g.fillStyle = 'rgba(20,16,12,.38)'; g.fillRect(10, 154, 150, 10); g.fillRect(10, 198, 150, 32);
  } else {
    // Authentic Seoul ground-floor retail facade: matte architectural fascia + dark steel storefront + granite plinth
    g.fillStyle = '#2b3036'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#e8e6e2'; g.fillRect(0, 4, 256, 60);
    g.fillStyle = '#262b30'; g.fillRect(0, 0, 256, 5); g.fillRect(0, 62, 256, 8);
    g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(12, 12, 232, 42);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(26, 24, 96, 7); g.fillRect(26, 36, 62, 4);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(198, 22, 32, 20);
    g.fillStyle = 'rgba(10,12,16,.48)'; g.fillRect(0, 70, 256, 12);
    const grd = g.createLinearGradient(0, 82, 0, 234);
    grd.addColorStop(0, '#32404e'); grd.addColorStop(0.48, '#1e2833'); grd.addColorStop(1, '#2b3640');
    g.fillStyle = grd; g.fillRect(8, 82, 240, 152);
    // Warm recessed interior ceiling glow & subtle display shelving depth
    const warm = g.createLinearGradient(0, 82, 0, 150);
    warm.addColorStop(0, 'rgba(255,224,174,.44)'); warm.addColorStop(1, 'rgba(255,224,174,0)');
    g.fillStyle = warm; g.fillRect(8, 82, 240, 68);
    g.fillStyle = 'rgba(255,232,196,.18)'; g.fillRect(22, 148, 124, 4); g.fillRect(22, 178, 124, 3);
    // Soft vertical plate-glass reflection ribbons
    g.fillStyle = 'rgba(205,228,248,.14)'; g.fillRect(28, 82, 22, 150); g.fillRect(96, 82, 14, 150); g.fillRect(192, 82, 20, 150);
    g.fillStyle = '#22262b';
    g.fillRect(0, 70, 8, 166); g.fillRect(248, 70, 8, 166);
    g.fillRect(162, 70, 8, 166); g.fillRect(8, 198, 154, 4);
    g.fillStyle = '#b4bcc4'; g.fillRect(176, 148, 4, 42);
    g.fillStyle = '#4e4c49'; g.fillRect(0, 234, 256, 22);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 234, 256, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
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
    const l0 = Math.round(168 + tone * 76);
    const l1 = Math.round(186 + tone * 64);
    const l2 = Math.round(140 + tone * 58);
    const grd = g.createLinearGradient(0, 0, len, 0);
    grd.addColorStop(0, `rgb(${l0 - 28},${l1 - 24},${l2 - 22})`);
    grd.addColorStop(0.6, `rgb(${l0},${l1},${l2})`);
    grd.addColorStop(1, `rgb(${Math.min(255, l0 + 18)},${Math.min(255, l1 + 14)},${Math.min(255, l2 + 8)})`);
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
        const r = Math.round(145 + tone * 82);
        const gv = Math.round(174 + tone * 74);
        const b = Math.round(138 + tone * 64);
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
const _pxShared = { uNight: { value: 0.0 }, uFacadeFill: { value: 0 } };

export function setParallaxNight(v) {
  _pxShared.uNight.value = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
}

export function applyParallaxInterior(material, {
  roomScale = [0.5, 1.0],
  depth = 0.72,
  cacheKey = 'seoul-parallax-glass-v2',
} = {}) {
  const uRS = { value: new THREE.Vector2(roomScale[0], roomScale[1]) };
  const uRD = { value: depth };
  material.customProgramCacheKey = () => cacheKey;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = _pxShared.uNight;
    shader.uniforms.uFacadeFill = _pxShared.uFacadeFill;
    shader.uniforms.uRS = uRS;
    shader.uniforms.uRD = uRD;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPxW,vPxN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPxW=(modelMatrix*vec4(transformed,1.)).xyz;vPxN=normalize(mat3(modelMatrix)*objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uNight,uRD,uFacadeFill;uniform vec2 uRS;varying vec3 vPxW,vPxN;
float pxH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float gPm=0.,gRefuge=0.,gSpR=.44,gSpM=.36,gWm=0.;
#ifdef USE_MAP
{
  vec3 gN=normalize(vPxN);
  gWm=smoothstep(.35,.75,1.-abs(gN.y));
  if(gWm>.01){
    vec2 pu=fract(vMapUv*vec2(uRS.x*2.,uRS.y));
    float fl=floor(vMapUv.y);
    float fwX=fwidth(vMapUv.x);
    float aa=1.-smoothstep(.10,.36,fwX);
    vec3 bc=vec3(.35,.52,.72);
    #ifdef USE_COLOR
      bc=vColor.rgb;
    #endif
    vec3 chr=bc/max(bc.r+bc.g+bc.b,1e-4);
    // 5 building-invariant Seoul curtain-wall tower archetypes (zero mid-wall seams)
    int gs=chr.g>.35?1:chr.b>.49?4:chr.r>=.285?3:chr.r>=.25?2:0;
    float rK=mod(float(gs)*2.,5.),rCad=12.+rK,r0=10.+rK;
    gRefuge=step(r0,fl)*(1.-step(.5,mod(fl-r0,rCad)));
    vec3 gV=normalize(cameraPosition-vPxW);
    float gFr=pow(1.-clamp(dot(gN,gV),0.,1.),2.7);
    float skyB=1.-uNight*.76;
    if(gRefuge>.5){
      float sl=.70+.30*sin(pu.y*56.)*aa;
      float tr=clamp(step(pu.y,.10)+step(.90,pu.y)+step(pu.x,.05)+step(.95,pu.x),0.,1.);
      diffuseColor.rgb=mix(vec3(.145,.165,.192)*sl,vec3(.24,.265,.30),tr)+vec3(.075,.10,.135)*gFr*skyB*sl;
      gSpR=mix(.35,.28,tr);gSpM=mix(.58,.46,tr);gPm=0.;
    }else{
      float mm=1.,sm=1.,shd=1.;
      vec3 spC=vec3(.11,.13,.16),glT=vec3(.12,.21,.32),skyT=vec3(.36,.52,.68);
      if(gs==0){
        // Blue-Steel Curtain-Wall + sleek anodized vertical aluminum fins
        mm=smoothstep(.04,.08,pu.x)*smoothstep(.04,.08,1.-pu.x);
        sm=smoothstep(.14,.18,pu.y)*smoothstep(.015,.04,1.-pu.y);
        spC=mix(vec3(.07,.085,.105),vec3(.19,.22,.26),step(.92,pu.x)+step(pu.x,.08));
        glT=vec3(.08,.16,.27);skyT=vec3(.34,.50,.68);gSpR=.38;gSpM=.48;
      }else if(gs==1){
        // Gangnam Horizontal Ribbon-Glass + refined silver-aluminum composite spandrel
        mm=mix(1.,smoothstep(.012,.03,pu.x)*smoothstep(.012,.03,1.-pu.x),aa);
        sm=smoothstep(.24,.27,pu.y)*smoothstep(.86,.83,pu.y);
        shd=1.-.34*smoothstep(.76,.84,pu.y);
        spC=vec3(.31,.34,.37)*(.92+.14*pu.y);
        glT=vec3(.07,.16,.20);skyT=vec3(.30,.46,.54);gSpR=.42;gSpM=.28;
      }else if(gs==2){
        // Warm-Bronze / Charcoal Corporate Mega-Frame (bold piers every 2 bays)
        float bp=abs(fract(vMapUv.x*.5)-.5);
        float mega=1.-smoothstep(.41,.44,bp);
        float sub=mix(1.,smoothstep(.018,.04,pu.x)*smoothstep(.018,.04,1.-pu.x),aa);
        mm=mega*sub;
        sm=smoothstep(.19,.23,pu.y)*smoothstep(.02,.05,1.-pu.y);
        shd=1.-.26*smoothstep(.88,.96,pu.y);
        spC=mix(vec3(.14,.115,.095),vec3(.07,.06,.052),step(.41,bp));
        glT=vec3(.12,.11,.095);skyT=vec3(.46,.42,.36);gSpR=.40;gSpM=.38;
      }else if(gs==3){
        // Contemporary Silver-Steel Brise-Soleil / Louver Tower
        float fin=mix(1.,smoothstep(.10,.20,fract(pu.x*2.)),aa*.82);
        mm=smoothstep(.04,.08,pu.x)*smoothstep(.04,.08,1.-pu.x)*fin;
        sm=smoothstep(.20,.24,pu.y)*smoothstep(.03,.06,1.-pu.y);
        spC=vec3(.34,.36,.39)*(.92+.14*smoothstep(.0,.22,pu.y));
        glT=vec3(.08,.11,.15);skyT=vec3(.42,.50,.58);gSpR=.34;gSpM=.50;
      }else{
        // Deep Cobalt Yeouido Unitized Structural Glass + every-3-floor accent band
        float band3=1.-step(.5,mod(fl,3.));
        mm=mix(1.,smoothstep(.015,.035,pu.x)*smoothstep(.015,.035,1.-pu.x),aa);
        sm=smoothstep(mix(.12,.22,band3),mix(.15,.25,band3),pu.y)*smoothstep(.015,.035,1.-pu.y);
        spC=mix(vec3(.05,.07,.11),vec3(.15,.19,.25),band3);
        glT=vec3(.05,.10,.22);skyT=vec3(.28,.45,.68);gSpR=.36;gSpM=.45;
      }
      gPm=mm*sm*gWm;
      vec3 gCol=mix(glT,skyT*skyB,clamp(.24+gFr*.72,0.,.92))*shd;
      diffuseColor.rgb=mix(spC*(.92+.12*pxH(floor(vPxW.xz*.04)+fl*.1)),gCol,gPm);
    }
  }
}
#endif`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,mix(gSpR,.12,gPm),gWm);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
metalnessFactor=mix(metalnessFactor,mix(gSpM,.38,gPm),gWm);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#ifdef USE_MAP
{
vec3 tf=vPxW-cameraPosition;float d2=dot(tf,tf);
float pm=gPm*(1.-gRefuge);
if(gRefuge>.5)totalEmissiveRadiance=vec3(0.);
else if(d2<122500.&&pm>.001){
float df=1.-smoothstep(57600.,122500.,d2);
vec3 N=normalize(vPxN);
vec3 cr=cross(vec3(0.,1.,0.),N);
vec3 T=length(cr)>1e-4?normalize(cr):vec3(1.,0.,0.);
vec3 B=normalize(cross(N,T));
vec3 V=tf*inversesqrt(max(d2,1e-6));
vec3 r=vec3(dot(V,T),dot(V,B),-dot(V,N));
float rx=abs(r.x)<1e-4?(r.x>=0.?1e-4:-1e-4):r.x;
float ry=abs(r.y)<1e-4?(r.y>=0.?1e-4:-1e-4):r.y;
float rz=max(.05,r.z);
vec2 su=vMapUv*uRS,cid=floor(su),lu=fract(su);
float tx=((rx>0.?1.:0.)-lu.x)/rx,ty=((ry>0.?1.:0.)-lu.y)/ry,tz=uRD/rz;
float th=min(min(tx,ty),tz);
vec3 hp=vec3(lu.x+rx*th,lu.y+ry*th,rz*th);
float dz=clamp(hp.z/uRD,0.,1.);
vec2 bs=floor(vPxW.xz*.03);
float h1=pxH(cid+bs*1.37),h2=pxH(cid*1.73+bs*.71+19.1),h3=pxH(cid*2.41+bs*.53+73.7);
vec3 rc;float cl=0.;
if(ty<=tx&&ty<=tz){
if(ry>0.){rc=vec3(.74,.76,.78);float lx=fract(hp.x*2.),lz=fract(dz*2.);cl=step(.3,lx)*step(lx,.7)*step(.22,lz)*step(lz,.78);}
else rc=mix(vec3(.18,.19,.21),vec3(.32,.26,.2),h2);
}else if(tz<=tx&&tz<=ty){
rc=mix(vec3(.54,.56,.59),vec3(.64,.6,.54),h1)*mix(1.,.62,step(hp.y,.3));
}else rc=mix(vec3(.46,.49,.53),vec3(.56,.52,.47),h1);
rc*=mix(.44,1.,smoothstep(0.,.22,min(hp.x,1.-hp.x))*.5+.5)*mix(.56,1.,smoothstep(0.,.18,min(hp.y,1.-hp.y)))*mix(1.,.5,dz);
float bd=h3<.38?mix(.22,.72,fract(h3*7.3)):0.,ib=step(1.-bd,lu.y);
if(ib>.5)rc=mix(rc,mix(vec3(.64,.66,.68),vec3(.7,.67,.61),h2)*(.86+.14*sin(lu.y*95.)),.85);
float lp=mix(.2,.68,uNight),il=1.-smoothstep(lp-.08,lp+.08,h1);
vec3 lt=mix(vec3(1.,.82,.6),vec3(.84,.92,1.),step(.48,h2));
float om=1.-clamp(dot(N,-V),0.,1.),fr=om*om*om;
float pmd=pm*df;
diffuseColor.rgb=mix(diffuseColor.rgb,rc*mix(vec3(.34,.42,.50),vec3(.85,.9,.96),il*.5),pmd*(1.-fr*.72));
vec3 re=rc*lt*il*mix(.14,1.45,uNight)+lt*cl*il*mix(.10,1.1,uNight)*(1.-ib);
totalEmissiveRadiance=mix(totalEmissiveRadiance*pm,re,pmd*(1.-fr*.45));
}else{
totalEmissiveRadiance*=pm;
}
}
#endif
totalEmissiveRadiance = max(totalEmissiveRadiance, uFacadeFill * vec3(0.55, 0.72, 1.0));`);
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

const R01_VERT_DECL = /* glsl */`
attribute float surfaceDetail;
varying vec3 vR01W;
varying vec3 vR01N;
varying float vR01Detail;
`;
const R01_VERT_BODY = /* glsl */`
{
  vec4 r01p = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    r01p = instanceMatrix * r01p;
  #endif
  r01p = modelMatrix * r01p;
  vR01W = r01p.xyz;
  vR01N = normalize( mat3( modelMatrix ) * objectNormal );
  vR01Detail = surfaceDetail;
}
`;
const R01_FRAG_COMMON = /* glsl */`
varying vec3 vR01W;
varying vec3 vR01N;
varying float vR01Detail;
// 접선공간(nor_gl) 노멀 → 월드 TBN → 뷰공간
vec3 r01PerturbView( vec3 tn, vec3 T, vec3 B, vec3 N, float strength ) {
  tn = tn * 2.0 - 1.0;
  tn.xy *= strength;
  vec3 nw = normalize( T * tn.x + B * tn.y + N * tn.z );
  return normalize( ( viewMatrix * vec4( nw, 0.0 ) ).xyz );
}
`;

function r01InjectVertex(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${R01_VERT_DECL}`)
    .replace('#include <project_vertex>', `#include <project_vertex>\n${R01_VERT_BODY}`);
}

// ── Push 5: Foliage Backlit Translucency & Un-Flipped Radial Crown Normals (0 extra DC) ──
function installFoliageDetail(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = _pxShared.uNight;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
  #ifndef FLAT_SHADED
    normal = normalize( vNormal );
  #endif`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3( 0.09, 0.13, 0.06 ) * ( 1.0 - uNight * 0.85 );`);
  };
  mat.customProgramCacheKey = () => 'seoul-foliage-cards-v1';
}

// ── Push 5: Photorealistic Mountain, Park & Urban Terrain Detail (0 extra DC, 0 extra textures) ──
const TERRAIN_FRAG_COMMON = /* glsl */`
float trH( vec2 p ) { p = fract( p * vec2( 127.1, 311.7 ) ); p += dot( p, p + 34.23 ); return fract( p.x * p.y ); }
float trN( vec2 p ) {
  vec2 i = floor( p ), f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( trH( i ), trH( i + vec2( 1.0, 0.0 ) ), f.x ),
              mix( trH( i + vec2( 0.0, 1.0 ) ), trH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
float trFbm( vec2 p ) {
  return 0.55 * trN( p ) + 0.30 * trN( p * 2.13 + 7.1 ) + 0.15 * trN( p * 4.47 + 19.3 );
}
`;

const TERRAIN_COLOR_BODY = (wVar, nVar) => /* glsl */`
  vec3 trNw = normalize( ${nVar} );
  float trGreen = clamp( ( vColor.g - max( vColor.r, vColor.b ) ) * 9.0, 0.0, 1.0 );
  float trWater = clamp( ( vColor.b - vColor.g ) * 8.0, 0.0, 1.0 );
  float trUrban = ( 1.0 - trGreen ) * ( 1.0 - trWater );
  float trMac = trFbm( ${wVar}.xz * 0.032 );
  float trMes = trFbm( ${wVar}.xz * 0.18 + 31.7 );
  float trMic = trN( ${wVar}.xz * 1.45 ) * 0.62 + trN( ${wVar}.xz * 4.2 + 13.1 ) * 0.38;
  float trLawn = smoothstep( 0.37, 0.54, vColor.g );
  vec3 trHumus  = vec3( 0.048, 0.056, 0.028 );
  vec3 trMoss   = vec3( 0.072, 0.130, 0.040 );
  vec3 trGrass  = vec3( 0.138, 0.200, 0.062 );
  vec3 trLitter = vec3( 0.118, 0.088, 0.046 );
  vec3 trNatG = mix( trHumus, trMoss, clamp( trMac * 0.82 + trMes * 0.48, 0.0, 1.0 ) );
  trNatG = mix( trNatG, trGrass, smoothstep( 0.36, 0.76, trMac * 0.64 + trMes * 0.36 + trLawn * 0.34 ) );
  trNatG = mix( trNatG, trLitter, smoothstep( 0.60, 0.86, trMes ) * ( 1.0 - trLawn * 0.70 ) * 0.52 );
  trNatG *= 0.78 + 0.42 * trMic;
  vec3 trNatU = diffuseColor.rgb * ( 0.85 + 0.15 * trMac ) * ( 0.90 + 0.20 * trMic );
  vec3 trBase = mix( mix( diffuseColor.rgb, trNatG, trGreen ), trNatU, trUrban );
  // Slope-aware Korean Bukhansan/Namsan granite rock outcrops & crag striations
  float trRock = smoothstep( 0.90, 0.72, trNw.y + ( trMac - 0.5 ) * 0.07 ) * ( 1.0 - trWater );
  trRock = max( trRock, smoothstep( 0.945, 0.86, trNw.y ) * smoothstep( 0.58, 0.78, trMac ) * trGreen * 0.65 );
  float trStrata = 0.5 + 0.5 * sin( ${wVar}.y * 1.15 + trFbm( ${wVar}.xz * 0.09 ) * 5.2 );
  float trCrack = smoothstep( 0.04, 0.18, abs( trN( ${wVar}.xz * 0.28 + vec2( ${wVar}.y * 0.14, -${wVar}.y * 0.11 ) ) - 0.5 ) );
  vec3 trGran = mix( vec3( 0.14, 0.135, 0.128 ), vec3( 0.30, 0.29, 0.27 ), trStrata * 0.64 + trMic * 0.36 );
  trGran *= 0.66 + 0.34 * trCrack;
  diffuseColor.rgb = mix( trBase, trGran, trRock );
`;

const TERRAIN_ROUGH_BODY = /* glsl */`
  float trRoughVal = mix( 0.94 - 0.09 * trMic, 0.79 + 0.15 * ( 1.0 - trCrack ), trRock );
  roughnessFactor = mix( roughnessFactor, clamp( trRoughVal, 0.76, 0.98 ), 1.0 - trWater );
`;

const TERRAIN_NORM_BODY = (wVar) => /* glsl */`
  {
    vec3 trCamD = ${wVar} - cameraPosition;
    float trD2 = dot( trCamD, trCamD );
    if ( trD2 < 102400.0 && trWater < 0.5 ) {
      float trFade = ( 1.0 - smoothstep( 25600.0, 102400.0, trD2 ) ) * ( 1.0 - trWater );
      float trE = 0.35;
      float h0 = trN( ${wVar}.xz * 0.55 ) * 0.55 + trN( ${wVar}.xz * 1.75 ) * 0.45;
      float hx = trN( ( ${wVar}.xz + vec2( trE, 0.0 ) ) * 0.55 ) * 0.55 + trN( ( ${wVar}.xz + vec2( trE, 0.0 ) ) * 1.75 ) * 0.45;
      float hz = trN( ( ${wVar}.xz + vec2( 0.0, trE ) ) * 0.55 ) * 0.55 + trN( ( ${wVar}.xz + vec2( 0.0, trE ) ) * 1.75 ) * 0.45;
      float bumpAmp = mix( mix( 0.18, 0.32, trGreen ), 0.68, trRock ) * trFade;
      vec3 pertW = normalize( trNw + vec3( ( h0 - hx ) * bumpAmp, 0.0, ( h0 - hz ) * bumpAmp ) );
      normal = normalize( mix( normal, normalize( ( viewMatrix * vec4( pertW, 0.0 ) ).xyz ), trFade * 0.75 ) );
    }
  }
`;

function installTerrainDetail(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTrW, vTrN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvTrW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vTrN = normalize( mat3( modelMatrix ) * objectNormal );');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vTrW, vTrN;\n${TERRAIN_FRAG_COMMON}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${TERRAIN_COLOR_BODY('vTrW', 'vTrN')}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${TERRAIN_ROUGH_BODY}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${TERRAIN_NORM_BODY('vTrW')}`);
  };
  mat.customProgramCacheKey = () => 'seoul-natural-terrain-v1';
}

// The worker identifies giwa roofs and measures plinth height above the terrain.
// Push 5 + R01: Preserves R01 giwa/granite plinth hooks while adding architectural panel relief,
// vertical weathering, physically reflective Fresnel Sky-IBL window panes, and night light diversity.
function installWallDetail(mat, u) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.uniforms.uNight = _pxShared.uNight;
    shader.uniforms.uFacadeFill = _pxShared.uFacadeFill;
    r01InjectVertex(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
${R01_FRAG_COMMON}
uniform float uNight, uFacadeFill;
uniform float uR01Giwa;
uniform float uR01Granite;
uniform sampler2D tR01GiwaA;
uniform sampler2D tR01GiwaN;
uniform sampler2D tR01GranA;
uniform sampler2D tR01GranN;
float wHash( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec3 r01Nw = normalize( vR01N );
  float r01Roof = uR01Giwa * ( 1.0 - step( -5000.0, vR01Detail ) );
  float r01BandAA = clamp( fwidth( vR01Detail ), 1e-4, 0.25 );
  float r01Plinth = uR01Granite * ( 1.0 - step( 0.3, abs( r01Nw.y ) ) )
    * ( 1.0 - smoothstep( 1.0 - r01BandAA, 1.0 + r01BandAA, vR01Detail ) );
  vec2 r01RoofUv = vec2( vR01W.x, -vR01W.z ) / ${R01_SCALE.giwa.toFixed(2)};
  vec2 r01RoofDx = dFdx( r01RoofUv ), r01RoofDy = dFdy( r01RoofUv );
  vec3 r01WallT = normalize( cross( vec3( 0.0, 1.0, 0.0 ), r01Nw ) + vec3( 1e-5, 0.0, 0.0 ) );
  vec2 r01WallUv = vec2( dot( vR01W, r01WallT ), vR01W.y ) / ${R01_SCALE.granite.toFixed(2)};
  vec2 r01WallDx = dFdx( r01WallUv ), r01WallDy = dFdy( r01WallUv );
  float wFacade = ( 1.0 - step( 0.45, abs( r01Nw.y ) ) ) * ( 1.0 - max( r01Roof, r01Plinth ) );
  float wWinMask = 0.0, wWinSurf = 0.0, wRefuge = 0.0, wRoughW = 0.86, wMetalW = 0.03;
  float wWh1 = 0.5, wWh2 = 0.5, wOfficeBias = 0.34;
  int wArch = 1;
  vec2 wFu = vec2( 0.06, 0.5 );
  #ifdef USE_MAP
    if ( wFacade > 0.01 ) {
      wFu = fract( vMapUv );
      vec2 wCell = floor( vMapUv );
      vec2 wBld = floor( vR01W.xz * 0.065 );
      float wU = dot( vR01W, r01WallT );
      // Windowed facade quads have non-zero UV gradients; solid coping/piloti/balconies/sideWalls have constant UV (0.06)
      wWinSurf = step( 1e-5, fwidth( vMapUv.x ) ) * step( 1e-5, fwidth( vMapUv.y ) );
      wWh1 = wHash( wCell + wBld * 1.73 );
      wWh2 = wHash( wCell * 1.91 + wBld * 0.61 + 17.3 );
      if ( wWinSurf > 0.5 ) {
        vec3 baseC = vColor.rgb;
        float rb = ( baseC.r - baseC.b ) / max( baseC.r + baseC.g + baseC.b, 1e-4 );
        // 6 building-invariant Seoul architectural archetypes (zero mid-wall seams)
        wArch = rb < -0.055 ? 0 : rb < 0.018 ? 5 : rb < 0.048 ? 3 : rb < 0.088 ? 1 : rb < 0.125 ? 2 : 4;
        float aa = 1.0 - smoothstep( 0.10, 0.36, fwidth( vMapUv.x ) );
        float fl = wCell.y;
        float streak = 0.94 + 0.08 * wHash( vec2( floor( wU * 1.4 ), wBld.x ) );
        float micro = 0.96 + 0.08 * wHash( floor( vec2( wU, vR01W.y ) * 5.5 ) );
        float rK = wArch == 5 ? 4.0 : mod( float( wArch ) * 2.0 + 1.0, 5.0 );
        float rCad = 12.0 + rK, r0 = 10.0 + rK;
        float isRefuge = ( wArch != 3 && wArch != 4 )
          ? step( r0, fl ) * ( 1.0 - step( 0.5, mod( fl - r0, rCad ) ) )
          : 0.0;
        vec3 wallC = baseC * streak * micro;
        vec3 glBase = vec3( 0.04, 0.055, 0.075 ), skyTint = vec3( 0.34, 0.46, 0.60 );
        float glMask = 0.0, shd = 1.0;

        if ( isRefuge > 0.5 ) {
          // Tall tower mechanical refuge floor louver band (피난안전구역, staggered 12..16 floors)
          float slat = 0.70 + 0.30 * sin( wFu.y * 56.0 ) * aa;
          float trim = clamp( step( wFu.y, 0.10 ) + step( 0.90, wFu.y ) + step( wFu.x, 0.05 ) + step( 0.95, wFu.x ), 0.0, 1.0 );
          vec3 wVr = normalize( cameraPosition - vR01W );
          float wFrr = pow( 1.0 - clamp( dot( r01Nw, wVr ), 0.0, 1.0 ), 2.6 );
          wallC = mix( vec3( 0.145, 0.162, 0.186 ) * slat, vec3( 0.24, 0.26, 0.29 ), trim ) + vec3( 0.07, 0.095, 0.13 ) * wFrr * ( 1.0 - uNight * 0.76 ) * slat;
          wRoughW = mix( 0.35, 0.28, trim ); wMetalW = mix( 0.56, 0.44, trim ); glMask = 0.0; wRefuge = aa;
        } else if ( wArch == 0 ) {
          // Archetype 0: Teheran-ro / Yeouido Curtain-Wall Tower + vertical anodized fins
          float inG = step( 0.07, wFu.x ) * step( wFu.x, 0.93 ) * step( 0.16, wFu.y ) * step( wFu.y, 0.90 );
          float notFin = step( 0.024, abs( wFu.x - 0.5 ) );
          glMask = inG * mix( 1.0, notFin, aa );
          float isFin = step( wFu.x, 0.07 ) + step( 0.93, wFu.x );
          wallC = mix( vec3( 0.08, 0.10, 0.13 ), vec3( 0.17, 0.20, 0.24 ), clamp( isFin, 0.0, 1.0 ) ) * streak;
          glBase = vec3( 0.045, 0.085, 0.135 ); skyTint = vec3( 0.32, 0.48, 0.66 );
          wRoughW = 0.40; wMetalW = 0.42; wOfficeBias = 0.62;
        } else if ( wArch == 1 ) {
          // Archetype 1: Gwanghwamun / Euljiro Corporate Granite Pilaster HQ
          float inG = step( 0.21, wFu.x ) * step( wFu.x, 0.79 ) * step( 0.23, wFu.y ) * step( wFu.y, 0.80 );
          float notMul = mix( 1.0, step( 0.022, abs( wFu.x - 0.5 ) ) * step( 0.016, abs( wFu.y - 0.64 ) ), aa );
          glMask = inG * notMul;
          float ashlar = 1.0 - 0.12 * ( 1.0 - smoothstep( 0.02, 0.06, abs( fract( vR01W.y * 0.9 ) - 0.5 ) * 2.0 ) ) * aa;
          float reveal = 1.0 - 0.28 * smoothstep( 0.78, 0.84, wFu.y ) * step( 0.18, wFu.x ) * step( wFu.x, 0.82 );
          float spandrel = 0.92 + 0.10 * step( 0.82, wFu.y );
          wallC = baseC * vec3( 0.96, 0.94, 0.90 ) * ashlar * reveal * spandrel * micro;
          shd = 1.0 - 0.24 * smoothstep( 0.72, 0.80, wFu.y );
          wRoughW = 0.74; wMetalW = 0.04; wOfficeBias = 0.58;
        } else if ( wArch == 2 ) {
          // Archetype 2: Gangnam Horizontal Ribbon-Window Office Tower
          float inG = step( 0.24, wFu.y ) * step( wFu.y, 0.79 );
          float notJoint = mix( 1.0, step( 0.022, wFu.x ) * step( wFu.x, 0.978 ) * step( 0.016, abs( wFu.x - 0.5 ) ), aa );
          glMask = inG * notJoint;
          shd = 1.0 - 0.34 * smoothstep( 0.71, 0.79, wFu.y );
          float spHi = 0.94 + 0.10 * smoothstep( 0.0, 0.24, wFu.y );
          wallC = mix( baseC * 0.78, vec3( 0.40, 0.39, 0.37 ), 0.35 ) * spHi * streak;
          glBase = vec3( 0.04, 0.06, 0.08 ); skyTint = vec3( 0.36, 0.48, 0.60 );
          wRoughW = 0.46; wMetalW = 0.22; wOfficeBias = 0.65;
        } else if ( wArch == 3 ) {
          // Archetype 3: Korean High-Rise Branded Apartment (래미안/자이/힐스테이트)
          float inSlide = step( 0.12, wFu.x ) * step( wFu.x, 0.88 ) * step( 0.41, wFu.y ) * step( wFu.y, 0.82 );
          float rail = step( 0.12, wFu.x ) * step( wFu.x, 0.88 ) * step( 0.16, wFu.y ) * step( wFu.y, 0.41 );
          float notFrame = mix( 1.0, step( 0.018, abs( wFu.x - 0.37 ) ) * step( 0.018, abs( wFu.x - 0.63 ) ), aa );
          glMask = inSlide * notFrame;
          float cplxH = wHash( floor( vR01W.xz / 140.0 ) + 9.2 );
          vec3 accCol = cplxH < 0.34 ? vec3( 0.11, 0.145, 0.20 ) : cplxH < 0.68 ? vec3( 0.24, 0.135, 0.095 ) : vec3( 0.15, 0.17, 0.14 );
          float isBand = step( 3.0, vMapUv.y ) * ( 1.0 - step( 0.5, mod( fl, 5.0 ) ) ) * ( 1.0 - step( 0.16, wFu.y ) * step( wFu.y, 0.84 ) );
          wallC = mix( baseC * vec3( 0.98, 0.97, 0.94 ) * micro, accCol, isBand * 0.72 );
          if ( rail > 0.5 ) {
            float louver = 0.86 + 0.14 * sin( wFu.x * 52.0 ) * aa;
            wallC = mix( baseC * 0.64, vec3( 0.18, 0.21, 0.24 ), 0.38 ) * louver;
          }
          wRoughW = mix( 0.84, 0.44, rail ); wMetalW = mix( 0.02, 0.18, rail ); wOfficeBias = 0.12;
        } else if ( wArch == 4 ) {
          // Archetype 4: Modern Architectural Brick / Terracotta Mid-High-Rise
          float inG = step( 0.24, wFu.x ) * step( wFu.x, 0.76 ) * step( 0.23, wFu.y ) * step( wFu.y, 0.79 );
          float notMul = mix( 1.0, step( 0.022, abs( wFu.x - 0.5 ) ), aa );
          glMask = inG * notMul;
          float lintel = step( 0.20, wFu.x ) * step( wFu.x, 0.80 ) * step( 0.79, wFu.y ) * step( wFu.y, 0.87 );
          float bRow = floor( vR01W.y * 6.5 );
          vec2 bUv = vec2( wU * 2.2 + mod( bRow, 2.0 ) * 0.5, vR01W.y * 6.5 );
          vec2 bf = fract( bUv );
          float mortar = ( 1.0 - smoothstep( 0.04, 0.10, min( bf.x, 1.0 - bf.x ) ) * smoothstep( 0.06, 0.14, min( bf.y, 1.0 - bf.y ) ) ) * aa;
          float bVar = 0.86 + 0.24 * wHash( floor( bUv ) );
          vec3 brickC = mix( baseC * 0.82 * bVar, vec3( 0.24, 0.22, 0.20 ), mortar * 0.55 );
          wallC = mix( brickC, vec3( 0.06, 0.065, 0.072 ), lintel );
          wRoughW = mix( 0.90, 0.42, lintel ); wMetalW = mix( 0.02, 0.34, lintel ); wOfficeBias = 0.22;
        } else {
          // Archetype 5: Contemporary Silver-Steel Louver / Brise-Soleil Tower
          float inG = step( 0.09, wFu.x ) * step( wFu.x, 0.91 ) * step( 0.20, wFu.y ) * step( wFu.y, 0.84 );
          float fins = mix( 1.0, step( 0.14, fract( wFu.x * 3.0 ) ), aa * 0.85 );
          glMask = inG * fins;
          wallC = mix( vec3( 0.33, 0.35, 0.38 ), baseC * 0.75, 0.25 ) * ( 0.92 + 0.14 * smoothstep( 0.0, 0.22, wFu.y ) ) * streak;
          glBase = vec3( 0.04, 0.06, 0.085 ); skyTint = vec3( 0.40, 0.50, 0.62 );
          wRoughW = 0.40; wMetalW = 0.36; wOfficeBias = 0.55;
        }

        wWinMask = glMask * wFacade;
        if ( wWinMask > 0.5 ) {
          vec3 wV = normalize( cameraPosition - vR01W );
          float wFr = pow( 1.0 - clamp( dot( r01Nw, wV ), 0.0, 1.0 ), 3.0 );
          float blind = step( 0.64, wWh2 ) * smoothstep( 0.42, 0.75, wFu.y );
          vec3 interior = mix( glBase, vec3( 0.14, 0.15, 0.16 ), wWh1 * 0.55 + blind * 0.45 );
          vec3 skyRefl = mix( skyTint * 0.38, skyTint, wFr ) * ( 1.0 - uNight * 0.76 );
          diffuseColor.rgb = mix( interior, skyRefl, clamp( 0.28 + wFr * 0.66, 0.0, 0.92 ) ) * shd;
        } else {
          diffuseColor.rgb = wallC;
        }
      } else {
        // Windowless architectural surfaces (T38 piloti, T30 coping, T42 balconies, T32 sideWalls, penthouses)
        float bldVar = 0.95 + 0.10 * wHash( wBld + 3.1 );
        float micro = 0.96 + 0.08 * wHash( floor( vec2( wU, vR01W.y ) * 6.0 ) );
        diffuseColor.rgb *= bldVar * micro;
      }
    }
  #endif
  if ( r01Roof > 0.001 ) {
    float g = textureGrad( tR01GiwaA, r01RoofUv, r01RoofDx, r01RoofDy ).r / ${R01_MEAN.giwa};
    diffuseColor.rgb = mix( diffuseColor.rgb, vColor.rgb * g, r01Roof );
  }
  if ( r01Plinth > 0.001 ) {
    vec3 gr = textureGrad( tR01GranA, r01WallUv, r01WallDx, r01WallDy ).rgb / ${R01_MEAN.granite};
    vec3 stone = gr * mix( vec3( 0.23, 0.225, 0.22 ), vColor.rgb * 0.62, 0.25 );
    diffuseColor.rgb = mix( diffuseColor.rgb, stone, r01Plinth );
  }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix( roughnessFactor, mix( wRoughW, 0.11, wWinMask ), wFacade );
  roughnessFactor = mix( roughnessFactor, 0.80, r01Roof );
  roughnessFactor = mix( roughnessFactor, 0.58, r01Plinth );`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
  metalnessFactor = mix( metalnessFactor, mix( wMetalW, 0.42, wWinMask ), wFacade );`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if ( wFacade > 0.01 && wWinSurf > 0.5 && wWinMask < 0.5 ) {
    float nyBump = 0.0, nxBump = 0.0;
    nyBump += ( smoothstep( 0.80, 0.84, wFu.y ) - smoothstep( 0.84, 0.88, wFu.y ) ) * 0.26;
    nyBump -= ( smoothstep( 0.18, 0.22, wFu.y ) - smoothstep( 0.22, 0.26, wFu.y ) ) * 0.24;
    if ( wRefuge > 0.01 ) nyBump += cos( wFu.y * 56.0 ) * 0.24 * wRefuge;
    if ( wArch == 1 ) {
      nxBump += ( smoothstep( 0.18, 0.21, wFu.x ) - smoothstep( 0.79, 0.82, wFu.x ) ) * 0.28;
    } else if ( wArch == 0 || wArch == 5 ) {
      nxBump += ( smoothstep( 0.0, 0.05, wFu.x ) - smoothstep( 0.95, 1.0, wFu.x ) ) * 0.24;
    } else {
      nxBump += ( smoothstep( 0.0, 0.02, wFu.x ) - smoothstep( 0.02, 0.04, wFu.x ) ) * 0.16;
    }
    if ( abs( nxBump ) + abs( nyBump ) > 0.005 ) {
      vec3 wPert = normalize( r01Nw + r01WallT * nxBump + vec3( 0.0, 1.0, 0.0 ) * nyBump );
      normal = normalize( mix( normal, normalize( ( viewMatrix * vec4( wPert, 0.0 ) ).xyz ), 0.65 ) );
    }
  }
  if ( r01Roof > 0.001 ) {
    vec3 nv = r01PerturbView( textureGrad( tR01GiwaN, r01RoofUv, r01RoofDx, r01RoofDy ).xyz, vec3( 1.0, 0.0, 0.0 ), vec3( 0.0, 0.0, -1.0 ), vec3( 0.0, 1.0, 0.0 ), 1.0 );
    normal = normalize( mix( normal, nv, r01Roof ) );
  }
  if ( r01Plinth > 0.001 ) {
    vec3 nv = r01PerturbView( textureGrad( tR01GranN, r01WallUv, r01WallDx, r01WallDy ).xyz, r01WallT, vec3( 0.0, 1.0, 0.0 ), r01Nw, 1.0 );
    normal = normalize( mix( normal, nv, r01Plinth ) );
  }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  // Archetype-accurate window glow at dusk/night; exclude refuge floors, pilasters, piloti, roofs & plinths
  if ( wFacade > 0.01 && wWinSurf > 0.5 ) {
    float litProb = mix( 0.18, 0.58, uNight );
    float isLit = ( 1.0 - smoothstep( litProb - 0.06, litProb + 0.06, wWh1 ) ) * wWinMask;
    vec3 resWarm = mix( vec3( 1.0, 0.74, 0.42 ), vec3( 1.0, 0.90, 0.72 ), fract( wWh2 * 3.7 ) );
    vec3 offCool = vec3( 0.72, 0.88, 1.0 );
    vec3 wTint = mix( resWarm, offCool, step( 1.0 - wOfficeBias, wWh2 ) );
    totalEmissiveRadiance = emissive * wTint * isLit * ( 0.45 + 0.85 * fract( wWh1 * 5.3 ) );
  } else {
    totalEmissiveRadiance = vec3( 0.0 );
  }
  totalEmissiveRadiance *= 1.0 - max( r01Roof, r01Plinth );
  totalEmissiveRadiance = max(totalEmissiveRadiance, uFacadeFill * vec3(0.55, 0.72, 1.0));`);
  };
  mat.customProgramCacheKey = () => 'r01-wall-detail-v3';
}

// ── Push 5: Desaturated Real Seoul Storefronts + Reflective Display Glass (0 extra DC) ──
function installShopDetail(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = _pxShared.uNight;
    shader.uniforms.uFacadeFill = _pxShared.uFacadeFill;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vShW, vShN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvShW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vShN = normalize( mat3( modelMatrix ) * objectNormal );');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uNight, uFacadeFill;
varying vec3 vShW, vShN;
float shHash( vec2 p ) { p = fract( p * vec2( 127.1, 311.7 ) ); p += dot( p, p + 34.23 ); return fract( p.x * p.y ); }`)
      .replace('#include <color_fragment>', `
  float shGlass = 0.0, shFascia = 0.0, shKick = 0.0, shCove = 0.0;
  float shSeed = shHash( floor( vShW.xz * 0.24 ) );
  #ifdef USE_MAP
    {
      vec2 su = fract( vMapUv );
      shFascia = smoothstep( 0.71, 0.75, su.y );
      shKick = 1.0 - smoothstep( 0.075, 0.095, su.y );
      float mul = clamp( step( su.x, 0.036 ) + step( 0.964, su.x ) + step( abs( su.x - 0.648 ), 0.018 ), 0.0, 1.0 );
      shGlass = clamp( ( 1.0 - shFascia ) * ( 1.0 - shKick ) * ( 1.0 - mul ), 0.0, 1.0 );
      vec3 rawC = vec3( 0.20 );
      #if defined( USE_COLOR )
        rawC = vColor.rgb;
      #endif
      float lum = dot( rawC, vec3( 0.299, 0.587, 0.114 ) );
      vec3 mutedHint = mix( vec3( lum ), rawC, 0.24 );
      vec3 pal = shSeed < 0.22 ? vec3( 0.065, 0.068, 0.074 ) :
                 shSeed < 0.44 ? vec3( 0.115, 0.092, 0.072 ) :
                 shSeed < 0.64 ? vec3( 0.105, 0.120, 0.138 ) :
                 shSeed < 0.82 ? vec3( 0.300, 0.275, 0.238 ) :
                                 vec3( 0.185, 0.110, 0.088 );
      vec3 fasciaCol = diffuseColor.rgb * mix( pal, clamp( mutedHint * 0.42 + 0.04, 0.04, 0.34 ), 0.35 );
      vec3 shNw = normalize( vShN );
      vec3 shV = normalize( cameraPosition - vShW );
      float shFr = pow( 1.0 - clamp( dot( shNw, shV ), 0.0, 1.0 ), 2.6 );
      // Warm interior boutique depth + soft vertical plate-glass reflection streaks
      float shLit = 0.55 + 0.45 * shHash( floor( vShW.xz * 0.24 ) + 4.1 );
      shCove = smoothstep( 0.24, 0.68, su.y ) * ( 0.55 + 0.45 * sin( su.x * 12.566 + shSeed * 6.28 ) ) * shLit;
      vec3 intDepth = diffuseColor.rgb * 0.58 + mix( vec3( 0.030, 0.036, 0.046 ), vec3( 0.25, 0.18, 0.105 ), shCove * 0.72 );
      float shSw = ( vShW.x + vShW.z ) * 0.32 + dot( shV.xz, vec2( 1.4, -1.1 ) );
      float shStrk = smoothstep( 0.22, 0.90, sin( su.x * 9.42 + shSw ) * 0.55 + sin( su.x * 21.0 - su.y * 4.8 + shSw * 1.7 ) * 0.45 ) * smoothstep( 0.08, 0.55, su.y );
      vec3 skyRefl = mix( vec3( 0.11, 0.16, 0.23 ), vec3( 0.44, 0.56, 0.70 ), clamp( shFr + shStrk * 0.44, 0.0, 1.0 ) ) * ( 1.0 - uNight * 0.76 );
      vec3 glassCol = mix( intDepth, skyRefl, clamp( 0.20 + shFr * 0.64 + shStrk * 0.26, 0.0, 0.92 ) );
      vec3 frameCol = vec3( 0.042, 0.045, 0.050 );
      vec3 kickCol = vec3( 0.115, 0.110, 0.104 ) * ( 0.90 + 0.18 * shHash( floor( vShW.xz * 4.0 ) ) );
      vec3 col = mix( frameCol, glassCol, shGlass );
      col = mix( col, fasciaCol, shFascia );
      col = mix( col, kickCol, shKick );
      diffuseColor.rgb = col;
    }
  #endif`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix( mix( 0.52, 0.86, shKick ), 0.10, shGlass );`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
  metalnessFactor = mix( mix( 0.22, 0.04, shKick ), 0.38, shGlass );`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  vec3 warmRetail = vec3( 1.0, 0.80, 0.50 ) * mix( 0.14 + 0.10 * shCove, 1.35, uNight );
  vec3 signGlow = vec3( 0.88, 0.86, 0.82 ) * mix( 0.04, 0.68, uNight );
  totalEmissiveRadiance *= mix( signGlow, warmRetail, shGlass ) * ( 1.0 - shKick );
  totalEmissiveRadiance = max(totalEmissiveRadiance, uFacadeFill * vec3(0.55, 0.72, 1.0));`);
  };
  mat.customProgramCacheKey = () => 'seoul-shop-detail-v1';
}

// [SENTINEL-14c] 시가지·광장 지표 근거리 디테일: 정점색 groundMottle(40m+, 10m 격자)은 60m 안쪽에서 평탄해 보이므로
// installRoadDetail과 같은 onBeforeCompile 주입으로 세계좌표 절차 디테일(6m 얼룩 · 1.4m 보수 패치/습윤 · 2.2m 균열망 · 0.2m 골재)을
// 프래그먼트에서 곱한다. 저채도(시가지·바위/광장) 정점색에만 적용, 옥타브별 fwidth 페이드로 원거리 무변화 · 텍스처 0 · Draw Call 0.
function installGroundDetail(mat) {
  const prevHook = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevHook) prevHook.call(mat, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGdW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvGdW = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vGdW;
float gdH(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}
float gdN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(gdH(i),gdH(i+vec2(1.0,0.0)),f.x),mix(gdH(i+vec2(0.0,1.0)),gdH(i+vec2(1.0,1.0)),f.x),f.y);}
float gdFade(float fw,float s){return 1.0-smoothstep(s*0.12,s*0.45,fw);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec3 gdC = diffuseColor.rgb;
  float gdMx = max(gdC.r, max(gdC.g, gdC.b));
  float gdUrban = 1.0 - smoothstep(0.145, 0.165, (gdMx - min(gdC.r, min(gdC.g, gdC.b))) / max(gdMx, 1e-3));
  float gdPatch = 0.0;
  if (gdUrban > 0.01) {
    vec2 p = vGdW;
    float fw = length(fwidth(p));
    float k = mix(1.0, 0.86 + 0.24 * gdN(p / 6.0), gdFade(fw, 6.0));
    gdPatch = smoothstep(0.66, 0.72, gdN(p / 1.4 + 17.0)) * gdFade(fw, 1.4);
    k *= 1.0 - 0.13 * gdPatch;
    // 균열: 도메인 왜곡 등치선까지의 화면 거리(px)로 폭 ~3cm 고정 · 원거리는 픽셀 커버리지로 자연 소멸
    float cr = abs(gdN(p / 2.6 + 5.3 + (gdN(p * 1.3) - 0.5) * 0.35) - 0.5);
    float crPx = cr / max(length(vec2(dFdx(cr), dFdy(cr))), 1e-5);
    float crWpx = 0.03 / max(fw, 1e-4);
    k *= 1.0 - 0.28 * (1.0 - smoothstep(crWpx * 0.5, crWpx * 0.5 + 1.0, crPx)) * min(crWpx, 1.0) * step(0.6, gdN(p / 15.0 + 2.0));
    k *= mix(1.0, 0.95 + 0.1 * gdH(floor(p * 5.0)), gdFade(fw, 0.2));
    diffuseColor.rgb *= mix(1.0, k, gdUrban);
  }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix(roughnessFactor, 0.78, gdPatch * gdUrban);`);
  };
  mat.customProgramCacheKey = () => (prevKey ? prevKey.call(mat) + '+' : '') + 'sentinel14c-ground-detail-v1';
}

// [M5B-2 + R01] Photorealistic Korean road markings, Seoul blue bus/BRT lanes, crosswalk/arrow decals,
// granite curbs/viaduct concrete & acoustic sound barriers + R01 granite sidewalk PBR (0 extra Draw Calls).
function installRoadDetail(mat, u, plazaOrigin = null) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    r01InjectVertex(shader);
    if (plazaOrigin) {
      shader.uniforms.uPlazaOrigin = { value: plazaOrigin };
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
${R01_FRAG_COMMON}
${TERRAIN_FRAG_COMMON}
uniform float uR01Walk;
uniform vec2 uPlazaOrigin;
uniform sampler2D tR01WalkA;
uniform sampler2D tR01WalkN;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
${TERRAIN_COLOR_BODY('vR01W', 'vR01N')}
  vec2 plaza = vR01W.xz - uPlazaOrigin;
  // Culture Station 284 faces east. Fade the plaza paving before the surrounding streets.
  float plazaMask = smoothstep(38.0, 44.0, plaza.x)
    * (1.0 - smoothstep(100.0, 114.0, plaza.x))
    * (1.0 - smoothstep(33.0, 43.0, abs(plaza.y)));
  float r01Walk = uR01Walk * plazaMask;
  vec2 r01WalkUv = vec2( vR01W.x, -vR01W.z ) / ${R01_SCALE.walk.toFixed(2)};
  vec2 r01WalkDx = dFdx( r01WalkUv ), r01WalkDy = dFdy( r01WalkUv );
  if ( r01Walk > 0.001 ) {
    float w = textureGrad( tR01WalkA, r01WalkUv, r01WalkDx, r01WalkDy ).r / ${R01_MEAN.walk};
    diffuseColor.rgb = mix( diffuseColor.rgb, vColor.rgb * w, r01Walk );
  }`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
${TERRAIN_ROUGH_BODY}
  roughnessFactor = mix( roughnessFactor, 0.82, r01Walk );`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
${TERRAIN_NORM_BODY('vR01W')}
  if ( r01Walk > 0.001 ) {
    vec3 nv = r01PerturbView( textureGrad( tR01WalkN, r01WalkUv, r01WalkDx, r01WalkDy ).xyz, vec3( 1.0, 0.0, 0.0 ), vec3( 0.0, 0.0, -1.0 ), vec3( 0.0, 1.0, 0.0 ), 1.0 );
    normal = normalize( mix( normal, nv, r01Walk ) );
  }`);
      return;
    }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRdUv;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvRdUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
${R01_FRAG_COMMON}
varying vec2 vRdUv;
uniform float uR01Walk;
uniform sampler2D tR01WalkA;
uniform sampler2D tR01WalkN;
float rdH(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}
float rdN(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(rdH(i),rdH(i+vec2(1.,0.)),f.x),mix(rdH(i+vec2(0.,1.)),rdH(i+vec2(1.,1.)),f.x),f.y);}
float rdArr(vec2 p,float k){
  float m=0.0;
  float st=(abs(p.x)<0.14&&p.y>1.25&&p.y<4.5)?1.0:0.0;
  float hd=(p.y>=0.15&&p.y<=1.42&&abs(p.x)<(p.y-0.15)*0.44)?1.0:0.0;
  if(k<0.5){m=max(st,hd);}
  else if(k<1.5){
    float s2=(abs(p.x)<0.14&&p.y>1.6&&p.y<4.5)?1.0:0.0;
    float nk=(p.x<0.14&&p.x>-0.46&&abs(p.y-1.76)<0.14)?1.0:0.0;
    float lh=(p.x>=-0.94&&p.x<=-0.34&&abs(p.y-1.76)<(p.x+0.94)*0.68)?1.0:0.0;
    m=max(max(s2,nk),lh);
  }else{
    float rk=(p.x>-0.06&&p.x<0.46&&abs(p.y-2.32)<0.13)?1.0:0.0;
    float rh=(p.x>=0.36&&p.x<=0.92&&abs(p.y-2.32)<(0.92-p.x)*0.68)?1.0:0.0;
    m=max(max(st,hd),max(rk,rh));
  }
  return m;
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  float rdDet = vR01Detail;
  float rdRough = -1.0;
  float rdAsp = 0.0;
  float rdWt = 0.0;
  float rdAa = clamp(max(fwidth(vRdUv.x * 5.0), 0.015), 0.015, 0.16);
  float isWalk = step(0.5, rdDet) * (1.0 - step(1.5, rdDet));
  float r01Walk = uR01Walk * isWalk;
  vec2 r01WalkUv = vec2( vR01W.x, -vR01W.z ) / ${R01_SCALE.walk.toFixed(2)};
  vec2 r01WalkDx = dFdx( r01WalkUv ), r01WalkDy = dFdy( r01WalkUv );
  if ( r01Walk > 0.001 ) {
    float w = textureGrad( tR01WalkA, r01WalkUv, r01WalkDx, r01WalkDy ).r / ${R01_MEAN.walk};
    diffuseColor.rgb = mix( diffuseColor.rgb, vColor.rgb * w, r01Walk );
  } else if ( isWalk > 0.5 ) {
    vec2 pg = abs(fract(vR01W.xz * 2.0) - 0.5);
    float seam = smoothstep(0.45, 0.49, max(pg.x, pg.y));
    diffuseColor.rgb = vColor.rgb * (0.96 - 0.14 * seam);
    rdRough = 0.84;
  } else if ( rdDet < -1.5 ) {
    float post = 1.0 - smoothstep(0.05, 0.09, abs(fract(vRdUv.y * 0.4) - 0.5) * 2.5);
    float rib = 0.92 + 0.08 * sin(vR01W.y * 34.0);
    float frame = step(0.92, vRdUv.x) + step(vRdUv.x, 0.08);
    diffuseColor.rgb = mix(vColor.rgb * rib, vec3(0.16, 0.18, 0.20), clamp(post + frame, 0.0, 1.0));
    rdRough = mix(0.24, 0.52, clamp(post + frame, 0.0, 1.0));
  } else if ( rdDet < -0.5 ) {
    // Granite curbs (1m Korean curbstone blocks + chamfer lip contrast) & viaduct concrete
    float gr = 0.93 + 0.13 * rdN(vR01W.xz * 4.8 + vR01W.y * 6.5);
    float joint = 1.0 - 0.14 * (1.0 - smoothstep(0.012, 0.032, abs(fract(vRdUv.y) - 0.5) * 2.0));
    float ny = normalize(vR01N).y;
    float chamfer = 1.0 + 0.10 * smoothstep(0.7, 0.98, ny) * smoothstep(0.0, 0.35, vRdUv.x);
    float gutterAO = 1.0 - 0.16 * (1.0 - smoothstep(0.0, 0.35, vRdUv.x)) * (1.0 - abs(ny));
    float soffitLift = 1.0 + 0.65 * max(0.0, -ny);
    diffuseColor.rgb = vColor.rgb * gr * joint * chamfer * gutterAO * soffitLift;
    rdRough = mix(0.84, 0.72, smoothstep(0.7, 0.98, ny));
  } else if ( rdDet > 1.5 && rdDet < 2.5 ) {
    // Intersection marking decal: crisp anti-aliased zebra crosswalk + stop bar + directional arrows
    float ac = vRdUv.x, al = vRdUv.y;
    float hw = vColor.r * 30.0;
    float ow = step(0.5, vColor.g);
    float ha = step(0.5, vColor.b);
    float aa = clamp(max(fwidth(ac), 0.016), 0.016, 0.11);
    float pnt = 0.0;
    if ( al >= 0.0 && al <= 3.6 && abs(ac) < hw - 0.52 ) {
      float zf = abs(fract((ac + hw) / 0.96) - 0.5);
      float zEnd = smoothstep(0.0, 0.05, al) * smoothstep(3.6, 3.55, al);
      pnt = max(pnt, (1.0 - smoothstep(0.24 - aa, 0.24 + aa, zf)) * zEnd);
    }
    if ( ha > 0.5 && al >= 5.05 && al <= 5.52 ) {
      float inSb = ow > 0.5 ? (1.0 - smoothstep(hw - 0.45 - aa, hw - 0.45 + aa, abs(ac)))
                            : (smoothstep(0.24 - aa, 0.24 + aa, ac) * (1.0 - smoothstep(hw - 0.45 - aa, hw - 0.45 + aa, ac)));
      pnt = max(pnt, inSb);
    }
    if ( ha > 0.5 && al >= 7.0 && al <= 11.8 && hw >= 4.0 ) {
      float x0 = ow > 0.5 ? -(hw - 0.5) : 0.2;
      float x1 = hw - 0.5;
      float span = max(2.2, x1 - x0);
      if ( ac > x0 && ac < x1 ) {
        float nl = max(1.0, floor(span / 3.15 + 0.35));
        float lw = span / nl;
        float li = floor((ac - x0) / lw);
        float lx = (ac - x0) - (li + 0.5) * lw;
        float ly = al - 7.0;
        float ak = (nl >= 2.0 && li < 0.5) ? 1.0 : ((nl >= 3.0 && li > nl - 1.5) ? 2.0 : 0.0);
        pnt = max(pnt, rdArr(vec2(lx, ly), ak));
      }
    }
    if ( pnt < 0.48 ) discard;
    float wear = 0.84 + 0.12 * rdN(vR01W.xz * 1.3) + 0.06 * rdN(vR01W.xz * 6.5);
    diffuseColor.rgb = vec3(0.67, 0.66, 0.62) * wear;
    rdRough = 0.77 + 0.05 * (1.0 - wear);
  } else if ( rdDet >= 9.5 ) {
    // [Push6] Multi-lane Korean road surface with smooth per-vertex junction clearance (vColor.g)
    float code = floor(rdDet + 0.5);
    float flg = mod(code, 16.0);
    float ow = step(0.5, mod(flg, 2.0));
    float isBus = step(0.5, mod(floor(flg * 0.5), 2.0));
    float isRbt = step(0.5, mod(floor(flg * 0.25), 2.0));
    float isExp = step(0.5, floor(flg * 0.125));
    float hw = floor(code / 16.0) * 0.1;
    float ac = vRdUv.x * 5.0;
    float al = vRdUv.y * 5.0;
    float aa = rdAa;
    float absA = abs(ac);
    float jDist = vColor.g * 24.0 - 6.0;
    // Continuous multi-scale weathered Korean asphalt (zero grid aliasing at grazing angles)
    float gFade = 1.0 - smoothstep(0.06, 0.28, length(fwidth(vR01W.xz)));
    float mac = rdN(vR01W.xz * 0.14) * 0.65 + rdN(vR01W.xz * 0.52 + 7.1) * 0.35;
    float grit = rdN(vR01W.xz * 3.0) * 0.55 + mix(0.5, rdN(vR01W.xz * 13.5 + 3.7), gFade) * 0.45;
    float agg = (0.91 + 0.12 * mac) * (0.94 + 0.12 * grit);
    vec3 col = vec3(0.95, 0.97, 1.03) * (vColor.r * 0.72 * agg);
    float curbAO = 1.0 - 0.15 * smoothstep(hw - 0.55, hw, absA) * smoothstep(0.0, 2.0, jDist);
    col *= curbAO;
    float isOne = max(ow, isRbt);
    float sideW = max(2.2, hw - 0.5);
    float useW = max(2.8, 2.0 * hw - 1.0);
    float nL = isOne > 0.5 ? max(1.0, floor(useW / 3.2 + 0.35)) : max(1.0, floor(sideW / 3.15 + 0.35));
    float lw = (isOne > 0.5 ? useW : sideW) / nL;
    float xL = ac + hw - 0.5;
    float laneF = isOne > 0.5 ? (xL / lw) : (absA / lw);
    float laneU = fract(laneF);
    float inRoad = step(absA, hw - 0.45);
    float wt = inRoad * (exp(-pow((laneU - 0.27) * 6.8, 2.0)) + exp(-pow((laneU - 0.73) * 6.8, 2.0))) * smoothstep(-1.0, 2.0, jDist);
    float boxWear = (1.0 - smoothstep(0.0, 2.0, jDist)) * (0.35 + 0.35 * rdN(vR01W.xz * 0.45));
    col *= (1.0 - 0.10 * wt - 0.05 * boxWear);
    rdRough = clamp(0.92 - 0.20 * wt - 0.08 * boxWear + (grit - 0.5) * 0.06, 0.66, 0.95);
    rdAsp = 1.0;
    rdWt = max(wt, boxWear * 0.6);
    // Clean junction marking termination envelopes (zero lines or blue triangles inside intersections)
    float edgeF = isRbt > 0.5 ? 1.0 : smoothstep(0.6, 1.3, jDist);
    float yF = isRbt > 0.5 ? 1.0 : smoothstep(4.3, 4.75, jDist);
    float busF = isRbt > 0.5 ? 0.0 : smoothstep(4.6, 5.05, jDist);
    float dashF = isRbt > 0.5 ? 1.0 : smoothstep(5.5, 5.95, jDist);
    // Seoul BLUE bus-only / central BRT lane (weathered Korean cobalt thermoplastic)
    float busActive = isBus * (1.0 - isRbt) * (1.0 - isExp) * step(6.5, hw) * busF;
    float inBus = 0.0;
    float blueLine = 0.0;
    if ( busActive > 0.01 ) {
      float bRef = ow > 0.5 ? xL : absA;
      inBus = smoothstep(ow > 0.5 ? 0.14 : 0.30, ow > 0.5 ? 0.20 : 0.36, bRef) * (1.0 - smoothstep(lw - 0.20, lw - 0.14, bRef));
      float dB = abs(bRef - lw);
      blueLine = max(1.0 - smoothstep(0.065 - aa, 0.065 + aa, abs(dB - 0.12)), 1.0 - smoothstep(0.065 - aa, 0.065 + aa, abs(dB + 0.12))) * busF;
      col = mix(col, vec3(0.036, 0.105, 0.28) * agg * (1.0 - 0.10 * wt), inBus * 0.38 * busF);
    }
    // Yellow single/double centerlines & dual-carriageway median line
    float yMask = 0.0;
    if ( isOne < 0.5 ) {
      if ( nL >= 2.0 ) yMask = 1.0 - smoothstep(0.075 - aa, 0.075 + aa, abs(absA - 0.145));
      else if ( hw >= 3.2 ) yMask = 1.0 - smoothstep(0.08 - aa, 0.08 + aa, absA);
    } else if ( isRbt < 0.5 && hw >= 6.5 ) {
      yMask = 1.0 - smoothstep(0.085 - aa, 0.085 + aa, abs(ac + (hw - 0.52)));
    }
    yMask *= yF;
    // White solid outer edge lines
    float wMask = 0.0;
    if ( hw >= 3.0 ) {
      wMask = max(wMask, (1.0 - smoothstep(0.085 - aa, 0.085 + aa, abs(ac - (hw - 0.52)))) * edgeF);
      if ( isOne < 0.5 || isRbt > 0.5 || hw < 6.5 ) {
        wMask = max(wMask, (1.0 - smoothstep(0.085 - aa, 0.085 + aa, abs(ac + (hw - 0.52)))) * edgeF);
      }
    }
    // White dashed lane dividers (Korean 3m dash / 5m gap + solid no-lane-change line before stop bar)
    if ( nL >= 2.0 && inRoad > 0.5 ) {
      float nearest = floor(laneF + 0.5);
      float isInner = step(0.5, nearest) * step(nearest, nL - 0.5);
      float skipBusB = step(0.5, isBus * (1.0 - isRbt) * (1.0 - isExp) * step(6.5, hw)) * step(abs(nearest - 1.0), 0.1);
      float dLn = abs(laneF - nearest) * lw;
      float pitch = isRbt > 0.5 ? 4.4 : 8.0;
      float duty = isRbt > 0.5 ? 0.45 : 0.375;
      float dash = step(fract(al / pitch), duty);
      float appSolid = (1.0 - isRbt) * (1.0 - smoothstep(11.5, 13.5, jDist));
      wMask = max(wMask, isInner * (1.0 - skipBusB) * max(dash, appSolid) * dashF * (1.0 - smoothstep(0.075 - aa, 0.075 + aa, dLn)));
    }
    // Realistic paint wear & wheel-track patina
    float pChip = 0.86 + 0.14 * grit - 0.11 * wt;
    float pAlpha = 0.90 + 0.10 * smoothstep(0.25, 0.72, grit);
    col = mix(col, vec3(0.66, 0.65, 0.61) * pChip, wMask * pAlpha);
    col = mix(col, vec3(0.70, 0.44, 0.03) * pChip, yMask * pAlpha);
    col = mix(col, vec3(0.045, 0.165, 0.56) * pChip, blueLine * pAlpha);
    float anyP = clamp(max(max(wMask, yMask), blueLine), 0.0, 1.0);
    rdRough = mix(rdRough, 0.77 + 0.05 * (1.0 - grit), anyP);
    diffuseColor.rgb = col;
  } else if ( rdDet >= -0.5 && rdDet <= 0.5 ) {
    float gFade = 1.0 - smoothstep(0.06, 0.28, length(fwidth(vR01W.xz)));
    float mac = rdN(vR01W.xz * 0.16);
    float grit = rdN(vR01W.xz * 3.0) * 0.55 + mix(0.5, rdN(vR01W.xz * 12.0 + 3.7), gFade) * 0.45;
    diffuseColor.rgb *= (0.72 + 0.08 * mac) * (0.94 + 0.12 * grit);
    rdRough = 0.88 + 0.06 * (grit - 0.5);
    rdAsp = 0.7;
  }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  if ( rdRough >= 0.0 ) roughnessFactor = rdRough;
  roughnessFactor = mix( roughnessFactor, 0.82, r01Walk );`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if ( r01Walk > 0.001 ) {
    vec3 nv = r01PerturbView( textureGrad( tR01WalkN, r01WalkUv, r01WalkDx, r01WalkDy ).xyz, vec3( 1.0, 0.0, 0.0 ), vec3( 0.0, 0.0, -1.0 ), vec3( 0.0, 1.0, 0.0 ), 1.0 );
    normal = normalize( mix( normal, nv, r01Walk ) );
  } else if ( rdAsp > 0.1 ) {
    float rdFade = ( 1.0 - smoothstep( 0.05, 0.25, length( fwidth( vR01W.xz ) ) ) ) * rdAsp * ( 1.0 - 0.5 * rdWt );
    if ( rdFade > 0.01 ) {
      vec2 ep = vR01W.xz * 6.5;
      float h0 = rdN( ep );
      float gx = rdN( ep + vec2( 0.18, 0.0 ) ) - h0;
      float gz = rdN( ep + vec2( 0.0, 0.18 ) ) - h0;
      vec3 pw = normalize( vec3( gx * 0.32 * rdFade, 1.0, gz * 0.32 * rdFade ) );
      normal = normalize( mix( normal, normalize( ( viewMatrix * vec4( pw, 0.0 ) ).xyz ), 0.7 ) );
    }
  }`);
  };
  mat.customProgramCacheKey = () => plazaOrigin ? 'seoul-station-plaza' : 'push6-road-detail-v2';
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

// [ARCH-3] 아키타입 인스턴싱 (?arch=1): 정규화 모델(바닥 1×1 중심 원점·높이 0..1)을 MBR(w,d,yaw)·높이로 비균등 스케일.
// 모델 public/models/arch/<id>.glb(ARCH-2)가 없으면 절차적 플레이스홀더(박스 / 7·19는 박공 지붕). 창·층은 셰이더에서 월드 좌표로 타일링.
function archAttrs(G) {
  if (!G.attributes.normal) G.computeVertexNormals();
  const N = G.attributes.normal.array, n = N.length / 3, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.fill(N[i * 3 + 1] > 0.5 ? 0.8 : 1, i * 3, i * 3 + 3); // 지붕면 = 벽색 × 0.8 (추정)
  if (!G.attributes.color) G.setAttribute('color', new THREE.BufferAttribute(c, 3));
  G.setAttribute('surfaceDetail', new THREE.BufferAttribute(new Float32Array(n).fill(1e4), 1));
  return G;
}
function archPlaceholder(gable) {
  const p = [...new THREE.BoxGeometry(1, gable ? 0.8 : 1, 1).translate(0, gable ? 0.4 : 0.5, 0).toNonIndexed().attributes.position.array];
  if (gable) p.push(-.5, .8, .5, .5, .8, .5, .5, 1, 0, -.5, .8, .5, .5, 1, 0, -.5, 1, 0, .5, .8, -.5, -.5, .8, -.5, -.5, 1, 0, .5, .8, -.5, -.5, 1, 0, .5, 1, 0,
    .5, .8, .5, .5, .8, -.5, .5, 1, 0, -.5, .8, -.5, -.5, .8, .5, -.5, 1, 0);
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return archAttrs(G);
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

// ── 동적 청크 충돌기 (Near 청크 + 특화 구역) ──────────────
// 매 프레임 push() 경로 Zero-GC: 문자열 키·배열 할당 없이 숫자 키로 3×3 이웃 청크 조회
// 서울 청크 좌표 범위에서 충돌하지 않는 작은 정수 키.
const collNumKey = (tx, tz) => tx * 65536 + tz;
// [T49] 모임·박공지붕 충돌체: top=용마루 높이, ridge=[r1x,r1z,r2x,r2z,rise,halfW] → 용마루 선분 거리로 경사면 높이(처마=top-rise)
function slopeTop(b, x, z) {
  const r = b.ridge;
  if (!r) return b.top;
  const dx = r[2] - r[0], dz = r[3] - r[1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const qx = x - r[0], qz = z - r[1], a = qx * ux + qz * uz; // [T52] 용마루 축 좌표
  const perp = Math.abs(qx * uz - qz * ux) / r[5], end = r[6] ? Math.max(0, -a, a - L) / r[6] : 0;
  return b.top - r[4] * Math.min(1, Math.max(perp, end));
}

export class ChunkCollider {
  constructor() {
    this.byChunk = new Map();
    this._byNum = new Map();
    this._lists = [];
    this._hit = { nx: 0, nz: 0, b: null }; // 재사용 결과 객체 (호출 직후 소비 전제)
    this.extra = [];
    this.lastRoof = null;
  }
  setChunk(key, list) {
    const c = key.indexOf(',');
    const nk = collNumKey(+key.slice(0, c), +key.slice(c + 1));
    if (list && list.length) { this.byChunk.set(key, list); this._byNum.set(nk, list); }
    else { this.byChunk.delete(key); this._byNum.delete(nk); }
  }
  addExtra(list) { this.extra.push(...list); }
  push(p, r, y = -Infinity) {
    let hit = null;
    const tx = Math.floor(p.x / CHUNK_SIZE), tz = Math.floor(p.z / CHUNK_SIZE);
    const lists = this._lists;
    lists.push(this.extra);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const list = this._byNum.get(collNumKey(tx + dx, tz + dz));
      if (list) lists.push(list);
    }
    for (let it = 0; it < 3; it++) {
      let moved = false;
      for (let li = 0; li < lists.length; li++) {
        const list = lists[li];
        for (let bi = 0; bi < list.length; bi++) {
          const b = list[bi];
          if (p.x < b.x0 - r || p.x > b.x1 + r || p.z < b.z0 - r || p.z > b.z1 + r || y > b.top || b.ledge || (b.ridge && y > slopeTop(b, p.x, p.z))) continue;
          const P = b.pts, n = P.length / 2;
          let inside = false, best = Infinity, qx = 0, qz = 0;
          for (let i = 0, j = n - 1; i < n; j = i++) {
            const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
            if ((zi > p.z) !== (zj > p.z) && p.x < (xj - xi) * (p.z - zi) / (zj - zi) + xi) inside = !inside;
            const dx = xj - xi, dz = zj - zi, L = dx * dx + dz * dz;
            let t = L ? ((p.x - xi) * dx + (p.z - zi) * dz) / L : 0;
            t = Math.max(0, Math.min(1, t));
            const cx = xi + t * dx, cz = zi + t * dz, d = (p.x - cx) ** 2 + (p.z - cz) ** 2;
            if (d < best) { best = d; qx = cx; qz = cz; }
          }
          best = Math.sqrt(best);
          if (inside || best < r) {
            let nx = p.x - qx, nz = p.z - qz;
            const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
            if (inside) { nx = -nx; nz = -nz; }
            p.x = qx + nx * (r + 0.01); p.z = qz + nz * (r + 0.01);
            hit = this._hit; hit.nx = nx; hit.nz = nz; hit.b = b; moved = true;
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
    const tx = Math.floor(x / CHUNK_SIZE), tz = Math.floor(z / CHUNK_SIZE);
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
        const top = b.ledge ? Math.min(b.top, b.lb + Math.floor((y + step - b.lb) / b.ledge) * b.ledge) : slopeTop(b, x, z);
        if (top > y + step || top <= best) continue;
        const P = b.pts, n = P.length / 2;
        let inside = false;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
          if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
        }
        if (inside) { best = top; this.lastRoof = b; }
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
  let maskedCount = 0;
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
    for (let tx = Math.floor((b.cx - ex) / CHUNK_SIZE); tx <= Math.floor((b.cx + ex) / CHUNK_SIZE); tx++) {
      for (let tz = Math.floor((b.cz - ez) / CHUNK_SIZE); tz <= Math.floor((b.cz + ez) / CHUNK_SIZE); tz++) {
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
    let minIdx = blocks.length;
    let maxIdx = -1;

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
        maskedCount++;
      } else {
        for (let e = 0; e < 12; e++) arr[o + e] = baseMatrices[o + e];
        maskedCount--;
      }
      if (idx < minIdx) minIdx = idx;
      if (idx > maxIdx) maxIdx = idx;
    }

    if (maxIdx >= minIdx) {
      // [T36] 부분 updateRange 업로드는 일부 경로에서 GPU 갱신이 누락돼(원인 미확정), 숨긴 HLOD 박스가 Near 실건물
      //       (예: 금천 유리 커튼월 장변)을 덮어 '무창 단색 면'이 됐다 → 항상 전체 업로드. 버전 증가는 렌더당 1회만
      //       업로드되므로 비용은 마스킹이 바뀐 프레임에 1회(13k×64B ≈ 0.85MB bufferSubData).
      im.instanceMatrix.clearUpdateRanges();
      im.instanceMatrix.needsUpdate = true;
    }
    return maxIdx >= minIdx;
  }

  return {
    mesh: im,
    blocks,
    blockChunks,
    mat,
    masked,
    setChunkMasked,
    isChunkMasked: (tx, tz) => chunkMasked.has(ckOf(tx, tz)),
    get maskedCount() { return maskedCount; },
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
    }), { roomScale: [0.5, 1.0], depth: 0.72, cacheKey: 'seoul-parallax-glass-v2' }),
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
  const poolSize = Math.max(2, Math.min(4, (navigator.hardwareConcurrency || 2)));
  const workers = [];
  const pendingJobs = new Map();
  let nextJobId = 1;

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
    // 각 워커에 경량 지형 개요(~30~125 KB)만 1회 전달
    const ovCopy = overviewBuf ? overviewBuf.slice(0) : null;
    if (ovCopy) w.postMessage({ type: 'init', grid: manifest.grid, overviewBuf: ovCopy, hanBridges: HAN_BRIDGE_PACKED }, [ovCopy]);
    else w.postMessage({ type: 'init', grid: manifest.grid, hanBridges: HAN_BRIDGE_PACKED });
    workers.push(slot);
  }
  const workersReady = Promise.all(readyPromises);

  // 청크 & 타일형 DEM 상태 & 캐시
  const loaded = new Map();            // key -> { tx, tz, lod, group, roadSegs, lastUsed }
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
  const terrainLoaded = new Map();     // key -> { tx, tz, mesh, lastUsed }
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
  let lastCommitMs = 0, maxCommitMs = 0, overBudgetFrames = 0, lastCommitted = 0, totalCommitted = 0;
  let skippedFastSigns = 0;
  let lastPosX = 0, lastPosZ = 0, hasPos = false;
  let lastSpeed = 0, lastAltAbove = 0;
  let lastCamera = null;
  const _camDirScratch = new THREE.Vector3();

  const collider = new ChunkCollider();
  // [ARCH-3] 청크별 인스턴스(12f) → 아키타입(모델 미보유 시 플레이스홀더 종류)별 InstancedMesh 풀 1개 = DC 1
  const ARCH_ON = /[?&]arch=1/.test(globalThis.location?.search || '');
  const archChunks = new Map(), archPools = new Map(), archGlb = new Map(), archPh = {};
  let archDirty = false, archMat = null, archMapP = null;
  const archSlice = file => (archMapP ||= Promise.all(['data/arch-map/index.json', 'data/arch-map/assignments.bin'].map((u, i) => fetch(assetUrl(u)).then(r => (i ? r.arrayBuffer() : r.json()))))
    .catch(() => null)).then(m => { const e = m?.[0].chunks[file]; return e ? new Uint8Array(m[1], e.offset, e.count).slice() : null; });
  const archSet = (key, a) => { if (a ? archChunks.set(key, a) : archChunks.delete(key)) archDirty = true; };
  function archFlush() {
    archDirty = false;
    if (!archMat) {
      archMat = mats.wall.clone();
      const ob = archMat.onBeforeCompile;
      archMat.onBeforeCompile = (s, r) => {
        ob.call(archMat, s, r);
        s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
{ mat4 aM = modelMatrix * instanceMatrix; vec3 aN = normalize( mat3( aM ) * objectNormal ); vR01N = aN;
  vec3 aW = ( aM * vec4( transformed, 1.0 ) ).xyz;
  vec2 aUv = abs( aN.y ) > 0.5 ? vec2( 0.06 ) : vec2( dot( aW.xz, vec2( -aN.z, aN.x ) ) / 3.3, ( aW.y - aM[3].y - 1.2 ) / 3.0 );
  vMapUv = aUv;
  #ifdef USE_EMISSIVEMAP
  vEmissiveMapUv = aUv;
  #endif
  #ifdef USE_ROUGHNESSMAP
  vRoughnessMapUv = aUv;
  #endif
}`);
      };
      archMat.customProgramCacheKey = () => 'arch3-inst-v1';
    }
    const byKind = new Map();
    for (const a of archChunks.values()) for (let o = 0; o < a.length; o += 12) {
      const id = a[o + 8];
      if (!archGlb.has(id)) {
        archGlb.set(id, null);
        loadGlbGeometries(assetUrl(`models/arch/${id}.glb`)).then(gs => { const g = Object.values(gs)[0]; if (g) { archGlb.set(id, archAttrs(g)); archDirty = true; } }).catch(() => {});
      }
      const k = archGlb.get(id) ? id : id === 7 || id === 19 ? 'g' : 'b';
      (byKind.get(k) || byKind.set(k, []).get(k)).push(a, o);
    }
    for (const [k, im] of archPools) if (!byKind.has(k)) im.visible = false;
    for (const [k, list] of byKind) {
      const n = list.length / 2;
      let im = archPools.get(k);
      if (!im || im.instanceMatrix.count < n) {
        if (im) { root.remove(im); im.dispose(); }
        const cap = Math.ceil(n * 1.3) + 64;
        im = new THREE.InstancedMesh(typeof k === 'number' ? archGlb.get(k) : (archPh[k] ||= archPlaceholder(k === 'g')), archMat, cap);
        im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
        im.frustumCulled = false; im.castShadow = im.receiveShadow = shadowsEnabled;
        root.add(im); archPools.set(k, im);
      }
      const M = im.instanceMatrix.array, C = im.instanceColor.array;
      for (let i = 0; i < n; i++) {
        const a = list[i * 2], o = list[i * 2 + 1], m = i * 16, ux = a[o + 3], uz = a[o + 4], w = a[o + 5], d = a[o + 6];
        M.set([ux * w, 0, uz * w, 0, 0, a[o + 7], 0, 0, -uz * d, 0, ux * d, 0, a[o], a[o + 1], a[o + 2], 1], m);
        C.set(a.subarray(o + 9, o + 12), i * 3);
      }
      im.count = n; im.visible = n > 0;
      im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true;
    }
  }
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
      if (Math.hypot(cx - pin.x, cz - pin.z) <= radius) return true;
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
    pendingDisposals.push(target);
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
    if (!task) { entry.pendingSigns = null; return; }
    signQueue.set(key, { key, tx, tz, task });
  }

  function requestDeferredSigns(key, entry) {
    if (entry.signFetching || !entry.meta?.sFile) return;
    entry.signFetching = true;
    fetchSigns(key, entry.meta, true).then(signs => {
      entry.signFetching = false;
      const cur = loaded.get(key);
      if (!cur || cur !== entry || cur.lod !== 'near' || cur.signMesh) return;
      cur.pendingSigns = signs;
      if (signs?.length && lastSpeed <= FAST_SIGN_SPEED_MS && lastAltAbove <= FAST_SIGN_ALT_M) {
        const cx = cur.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        const cz = cur.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        if (!hasPos || Math.hypot(cx - lastPosX, cz - lastPosZ) <= 560) {
          enqueueSignTask(key, cur.tx, cur.tz, signs);
        }
      }
    }).catch(() => { entry.signFetching = false; });
  }

  function commitChunkPayload(entry) {
    const { key, meta, lod, built, signs, token } = entry;
    // 이미 다른 요청/언로드로 무효화된 경우 스킵 (immediate 요청은 중복 커밋만 회피)
    const current = isChunkFlightCurrent(key, lod, token);
    if (!entry.immediate && !current) return;
    if (entry.immediate && !current && loaded.get(key)?.lod === lod) return;
    clearChunkFlight(key, token);

    if (!entry.immediate) {
      const cx = meta.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      const cz = meta.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      if (lod === 'mid' && loaded.get(key)?.lod === 'near' && isPinned(cx, cz, lodCfg.evictR)) return;
      if (hasPos && Math.hypot(cx - lastPosX, cz - lastPosZ) > lodCfg.evictR && !isPinned(cx, cz, lodCfg.evictR)) return;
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
      key, tx: meta.tx, tz: meta.tz, meta, lod, group, signMesh, pendingSigns, signFetching: false,
      roadSegs: built.roadSegs || (prev?.roadSegs || null),
      lastUsed: performance.now(), wantedUpdate: 0,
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
        if (!hasPos || Math.hypot(cx - lastPosX, cz - lastPosZ) <= 560) {
          enqueueSignTask(key, meta.tx, meta.tz, pendingSigns);
        }
      }
    }
  }

  function commitTerrainPayload(entry) {
    const { key, tx, tz, built, token } = entry;
    const current = isTerrainFlightCurrent(key, token);
    if (!entry.immediate && !current) return;
    if (entry.immediate && !current && terrainLoaded.has(key)) return;
    clearTerrainFlight(key, token);
    if (built.empty) return;
    if (!entry.immediate && hasPos) {
      const cx = tx * TERRAIN_TILE_SIZE + TERRAIN_TILE_SIZE * 0.5;
      const cz = tz * TERRAIN_TILE_SIZE + TERRAIN_TILE_SIZE * 0.5;
      if (Math.hypot(cx - lastPosX, cz - lastPosZ) > lodCfg.evictR + 500 && !isPinned(cx, cz, lodCfg.evictR + 500)) return;
    }
    const prev = terrainLoaded.get(key);
    const geo = makeTerrainGeo(built);
    const plazaTile = tx === Math.floor(stationOrigin.x / TERRAIN_TILE_SIZE)
      && tz === Math.floor(stationOrigin.y / TERRAIN_TILE_SIZE);
    const mesh = new THREE.Mesh(geo, plazaTile ? plazaTerrainMat : terrainMat);
    mesh.receiveShadow = shadowsEnabled;
    mesh.castShadow = false;
    terrainGroup.add(mesh);
    if (prev) {
      terrainGroup.remove(prev.mesh);
      deferDispose(prev.mesh.geometry, entry.immediate);
    }
    terrainLoaded.set(key, { key, tx, tz, mesh, lastUsed: performance.now(), wantedUpdate: 0 });
  }

  function popNextCommitItem() {
    if (commitQueue.length === 1) return commitQueue.pop();
    let bestIdx = 0;
    let bestScore = Infinity;
    for (let i = 0; i < commitQueue.length; i++) {
      const it = commitQueue[i];
      const s = (it.score ?? 0) - (it.kind === 'terrain' ? 50 : 0);
      if (s < bestScore) { bestScore = s; bestIdx = i; }
    }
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
      const d = hasPos ? Math.hypot(cx - lastPosX, cz - lastPosZ) : 0;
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

    while (commitQueue.length) {
      if (committed > 0 && budgetMs > 0 && (nearCommitted || performance.now() - t0 >= budgetMs * 0.32)) break;
      const item = popNextCommitItem();
      if (item.kind === 'terrain') commitTerrainPayload(item);
      else {
        commitChunkPayload(item);
        if (item.lod === 'near') nearCommitted = true;
      }
      committed++;
      totalCommitted++;
      if (budgetMs > 0 && performance.now() - t0 >= budgetMs) break;
    }

    if (budgetMs <= 0) {
      while (pendingDisposals.length) {
        const d = pendingDisposals.pop();
        if (typeof d.dispose === 'function' && !d.isObject3D) d.dispose();
        else disposeGroup(d);
      }
    } else if (pendingDisposals.length && committed === 0) {
      while (pendingDisposals.length && performance.now() - t0 < budgetMs * 0.45) {
        const d = pendingDisposals.pop();
        if (typeof d.dispose === 'function' && !d.isObject3D) d.dispose();
        else disposeGroup(d);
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
        if (budgetMs <= 0) {
          if (job.pendingMesh) {
            const mesh = job.pendingMesh;
            job.pendingMesh = null;
            zeroHitch?.initTexture?.(mesh.material?.map);
            entry.group.add(mesh);
            entry.signMesh = mesh;
            entry.pendingSigns = null;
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
              entry.pendingSigns = null;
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
            entry.pendingSigns = null;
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
    lastCommitted = committed;
    if (budgetMs > 0 && budgetMs < 50 && (committed > 0 || signWorked)) {
      if (elapsed > maxCommitMs) maxCommitMs = lastCommitMs;
      if (elapsed > budgetMs * 1.5) overBudgetFrames++;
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
        if (Math.hypot(cx - lastPosX, cz - lastPosZ) > lodCfg.evictR + 500 && !isPinned(cx, cz, lodCfg.evictR + 500)) {
          clearTerrainFlight(key, token);
          return;
        }
      }
      const payload = { kind: 'terrain', key, tx, tz, built, immediate, token, score: item.score ?? item.dist ?? 0 };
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
      const ttx = Math.floor(meta.tx / 2), ttz = Math.floor(meta.tz / 2);
      const tKey = terrainTileKey(ttx, ttz);
      const skipSignFetch = !immediate && (lastSpeed > FAST_SIGN_SPEED_MS || lastAltAbove > FAST_SIGN_ALT_M);
      const [raw, demRaw, signs, archIds] = await Promise.all([
        fetchRaw(key, meta, !immediate),
        fetchTerrainRaw(ttx, ttz, !immediate),
        (lod === 'near' && !skipSignFetch) ? fetchSigns(key, meta, !immediate) : Promise.resolve(null),
        ARCH_ON && archSlice(meta.file),
      ]);
      // 10m DEM 타일이 존재하나 fetch가 중단(aborted)된 경우 저해상도 80m 개요 폴백 금지
      if (terrainTileSet.has(tKey) && !demRaw) {
        clearChunkFlight(key, token);
        return;
      }
      if (!immediate && !isChunkFlightCurrent(key, lod, token)) return;
      const slot = leastBusyWorker();
      slot.busy++;
      const id = nextJobId++;
      const copy = raw.slice(0);
      const demCopy = demRaw ? demRaw.slice(0) : null;
      const transfers = demCopy ? [copy, demCopy] : [copy];
      if (archIds) transfers.push(archIds.buffer);
      const built = await new Promise((resolve, reject) => {
        pendingJobs.set(id, { resolve, reject });
        slot.w.postMessage({ type: 'build', id, key, lod, buffer: copy, demBuf: demCopy, arch: archIds }, transfers);
      });
      if (!immediate && !isChunkFlightCurrent(key, lod, token)) return;
      if (!immediate && hasPos) {
        const cx = meta.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        const cz = meta.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        if (Math.hypot(cx - lastPosX, cz - lastPosZ) > lodCfg.evictR && !isPinned(cx, cz, lodCfg.evictR)) {
          clearChunkFlight(key, token);
          return;
        }
      }
      const payload = { kind: 'chunk', key, meta, lod, built, signs, immediate, token, score: item.score ?? item.dist ?? 0 };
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
      if (Math.hypot(entry.cx - x, entry.cz - z) > cutoff && !isPinned(entry.cx, entry.cz, cutoff + 500)) {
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
      if (Math.hypot(cx - x, cz - z) > cutoff + 500 && !isPinned(cx, cz, cutoff + 500)) {
        if (it.kind === 'terrain') clearTerrainFlight(it.key, it.token);
        else clearChunkFlight(it.key, it.token);
        commitQueue.splice(i, 1);
      }
    }
    for (const [k, job] of signQueue) {
      const cx = job.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      const cz = job.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      if (Math.hypot(cx - x, cz - z) > 580) {
        cancelSignTask(k);
      }
    }
    lastPosX = x; lastPosZ = z; hasPos = true;
  }

  function viewPriorityScore(dist, dNow, dx, dz, fwdX, fwdZ, hasFwd) {
    if (!hasFwd || dNow < 1) return dist;
    const dot = Math.max(0, Math.min(1, (dx * fwdX + dz * fwdZ) / Math.max(1, dNow))); // 0..1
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
    if (archDirty) archFlush();
    if (archMat) { // 공유 벽 재질(TOD 창 발광·투명화·PBR 거칠기) 상태를 인스턴스 재질에 동기화
      const w = mats.wall;
      archMat.emissiveIntensity = w.emissiveIntensity; archMat.opacity = w.opacity; archMat.transparent = w.transparent; archMat.depthWrite = w.depthWrite;
      if (archMat.roughnessMap !== w.roughnessMap) { archMat.roughnessMap = w.roughnessMap; archMat.needsUpdate = true; }
    }
    let forward = forwardOrCam;
    if (forwardOrCam?.isCamera) {
      lastCamera = forwardOrCam;
    }

    lastPosX = pos.x; lastPosZ = pos.z; hasPos = true;
    lastSpeed = vel ? Math.hypot(vel.x || 0, vel.y || 0, vel.z || 0) : 0;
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
        if (Math.hypot(cx - pos.x, cz - pos.z) > 540) continue;
        if (entry.pendingSigns?.length) enqueueSignTask(k, entry.tx, entry.tz, entry.pendingSigns);
        else if (entry.meta?.sFile && !entry.signFetching) requestDeferredSigns(k, entry);
      }
    }

    // 전방 시야 방향 + 이동 속도 벡터 결합
    let fwdX = 0, fwdZ = 0, hasFwd = false;
    if (forward) {
      const fl = Math.hypot(forward.x || 0, forward.z || 0);
      if (fl > 1e-3) { fwdX = forward.x / fl; fwdZ = forward.z / fl; hasFwd = true; }
    } else if (vel) {
      const vl = Math.hypot(vel.x || 0, vel.z || 0);
      if (vl > 1) { fwdX = vel.x / vl; fwdZ = vel.z / vl; hasFwd = true; }
    }

    const lx = pos.x + (vel ? vel.x * 2.5 : 0);
    const lz = pos.z + (vel ? vel.z * 2.5 : 0);

    // 1) 1000m 타일형 DEM 스케줄링 & LRU 회수
    const pttx = Math.floor(pos.x / TERRAIN_TILE_SIZE), pttz = Math.floor(pos.z / TERRAIN_TILE_SIZE);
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
        const dNow = Math.hypot(cx - pos.x, cz - pos.z);
        const dLook = Math.hypot(cx - lx, cz - lz);
        const dist = Math.min(dNow, dLook);
        if (dist > terrainLoadR) continue;
        const cur = terrainLoaded.get(key);
        if (cur) { cur.lastUsed = now; cur.wantedUpdate = wantedUpdate; continue; }
        if (terrainInFlight.has(key)) continue;
        const score = viewPriorityScore(dist, dNow, cx - pos.x, cz - pos.z, fwdX, fwdZ, hasFwd);
        terrainQueue.push({ key, tx, tz, score, dist });
      }
    }
    terrainQueue.sort((a, b) => a.score - b.score);

    for (const entry of terrainLoaded.values()) {
      if (entry.wantedUpdate === wantedUpdate) continue;
      const key = entry.key;
      const cx = entry.tx * TERRAIN_TILE_SIZE + TERRAIN_TILE_SIZE * 0.5;
      const cz = entry.tz * TERRAIN_TILE_SIZE + TERRAIN_TILE_SIZE * 0.5;
      if (Math.hypot(cx - pos.x, cz - pos.z) > terrainEvictR && !isPinned(cx, cz, terrainEvictR)) {
        terrainGroup.remove(entry.mesh);
        entry.mesh.geometry.dispose();
        terrainLoaded.delete(key);
        terrainInFlight.delete(key);
      }
    }

    // 2) 500m 도시 청크 스케줄링 & LRU 회수
    const ptx = Math.floor(pos.x / CHUNK_SIZE), ptz = Math.floor(pos.z / CHUNK_SIZE);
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
        const dNow = Math.hypot(cx - pos.x, cz - pos.z);
        const dLook = Math.hypot(cx - lx, cz - lz);
        const dist = Math.min(dNow, dLook);
        if (dist > lodCfg.midR) continue;

        const targetLod = dist <= lodCfg.nearR ? 'near' : 'mid';
        const cur = loaded.get(key);
        if (cur) {
          cur.lastUsed = now;
          cur.wantedUpdate = wantedUpdate;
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
      if (entry.wantedUpdate === wantedUpdate) continue;
      const key = entry.key;
      const cx = entry.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      const cz = entry.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      if (Math.hypot(cx - pos.x, cz - pos.z) > lodCfg.evictR && !isPinned(cx, cz, lodCfg.evictR)) {
        cancelSignTask(key);
        root.remove(entry.group);
        disposeGroup(entry.group);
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
      if (hasPos && Math.hypot(x - lastPosX, z - lastPosZ) > lodCfg.evictR) {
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
        const ttx = Math.floor(cx / 2), ttz = Math.floor(cz / 2);
        const tKey = terrainTileKey(ttx, ttz);
        if (terrainTileSet.has(tKey) && !seenT.has(tKey)) {
          seenT.add(tKey);
          if (!terrainLoaded.has(tKey)) {
            const token = nextFlightToken++;
            terrainInFlight.set(tKey, token);
            tJobs.push({ key: tKey, tx: ttx, tz: ttz, token, dist: Math.hypot(ttx * 1000 + 500 - x, ttz * 1000 + 500 - z) });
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
              const signs = cur.pendingSigns || await fetchSigns(key, meta, false);
              if (loaded.get(key) === cur && !cur.signMesh && signs?.length) {
                cancelSignTask(key);
                const sm = buildSignChunkMesh(signs, heightAt, signGlowIntensity);
                if (sm) {
                  zeroHitch?.initTexture?.(sm.material?.map);
                  cur.group.add(sm);
                  cur.signMesh = sm;
                  cur.pendingSigns = null;
                }
              }
            })());
          }
          continue;
        }
        const token = nextFlightToken++;
        inFlight.set(key, { lod: 'near', token, immediate: true });
        cJobs.push({ key, meta, lod: 'near', token, dist: Math.hypot(dx, dz) });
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
          if (Math.min(ax, bx) > x + bd || Math.max(ax, bx) < x - bd || Math.min(az, bz) > z + bd || Math.max(az, bz) < z - bd) continue;
          const dx2 = bx - ax, dz2 = bz - az, L = dx2 * dx2 + dz2 * dz2;
          let t = L ? ((x - ax) * dx2 + (z - az) * dz2) / L : 0;
          t = Math.max(0, Math.min(1, t));
          const d = Math.hypot(x - ax - t * dx2, z - az - t * dz2);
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
  }

  function stats() {
    let near = 0, mid = 0;
    for (const e of loaded.values()) { if (e.lod === 'near') near++; else mid++; }
    return {
      near, mid, totalLoaded: loaded.size,
      totalChunks: Object.keys(manifest.chunks).length,
      queued: chunkQueue.length + terrainQueue.length,
      inFlight: inFlight.size + terrainInFlight.size,
      activeJobs,
      maxActiveJobs: MAX_ACTIVE_JOBS,
      commitQueueLen: commitQueue.length,
      abortedFetches,
      workers: poolSize,
      bytesFetched: totalBytesFetched,
      hlodBlocks: hlod ? hlod.blocks.length : 0,
      hlodMasked: hlod ? hlod.maskedCount : 0,
      hlodVisible: hlod ? (hlod.blocks.length - hlod.maskedCount) : 0,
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
        if (Math.min(ax, bx) > x + maxR || Math.max(ax, bx) < x - maxR || Math.min(az, bz) > z + maxR || Math.max(az, bz) < z - maxR) continue;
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
    _pxShared.uFacadeFill.value = preset?.facadeFill ?? 0;
  }

  return {
    root, terrainGroup, mats, hlod, collider,
    arch: () => ({ on: ARCH_ON, chunks: archChunks.size, inst: [...archPools.values()].reduce((t, m) => t + (m.visible ? m.count : 0), 0), pools: [...archPools.values()].filter(m => m.visible).length }), // [ARCH-3] 진단
    isChunkLoaded: (tx, tz) => loaded.has(chunkKey(tx, tz)),
    hasTerrainAt: (x, z) => !!getCachedTerrainTile(x, z),
    get committedCount() { return totalCommitted; },
    update, ensureInitial, preempt, flushCommits, nearestRoad, roadSegsAround, roadWaysAround, setQuality, setSignGlow, setGroundFill, setTod,
    ensurePbrTextures, getPbrTextures, disposePbrTextures,
    resetPerfCounters, stats,
  };
}
