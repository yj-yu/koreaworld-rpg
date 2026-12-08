// 3-Tier LOD 바이너리 청크 + 2-Tier 타일형 DEM 스트리머 + Web Worker 풀 + 프레임 예산 GPU 커밋 큐 + AbortController 선점
import * as THREE from './three-ns.js';
import {
  CHUNK_SIZE, chunkCoords, chunkKey, decodeHLOD,
  TERRAIN_TILE_SIZE, terrainTileCoords, terrainTileKey,
  decodeTerrainTile, decodeTerrainOverview,
} from './chunk-format.js';
import { buildSignChunkMesh, createSignChunkTask } from './signs.js';
import { SEOUL_HERO_LANDMARKS, SEOUL_ORIGIN } from './districts.js';
import { disposeObject3D } from './zero-hitch.js';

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

// chunk-worker 와 동일한 격자 해시(R05 공원 소품이 Near 절차 수목 위치 재현에 재사용)
export function rnd(a, b) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663), 2654435761);
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// ── 원거리 개요 지형 스커트 (단일 1 Draw Call, -1.5m 하강해 고해상도 타일과 Z-fighting 방지) ──
const COVER_COL = [
  [0.60, 0.59, 0.55], [0.25, 0.36, 0.20], [0.40, 0.55, 0.30], [0.30, 0.46, 0.58],
  [0.62, 0.48, 0.36], [0.50, 0.55, 0.45], [0.55, 0.53, 0.50], [0.50, 0.53, 0.44],
];

export function buildTerrainOverview(scene) {
  if (!OV) return null;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  const { nx, nz, x0, z0, cell, heights: H, cover: CV } = OV;
  const pos = new Float32Array(nx * nz * 3);
  const col = new Float32Array(nx * nz * 3);
  const DEPRESS = 1.5;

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
      col[k * 3] = (c[0] * (1 - rock) + 0.58 * rock) * jit;
      col[k * 3 + 1] = (c[1] * (1 - rock) + 0.58 * rock) * jit;
      col[k * 3 + 2] = (c[2] * (1 - rock) + 0.58 * rock) * jit;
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
// R07: 야간 발광 맵은 무채색(창유리 마스크 겸 PBR 거칠기 마스크) — 색온도·점등률은 셰이더(R07_*)에서 창 단위로 결정.
// 각 명령: [fillStyle, x, y, w, h] 또는 [[y0, c0, y1, c1, x1?, c2?], x, y, w, h](그라디언트, c2 있으면 c1은 중간 색)
function canvasTexture(ops) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  for (const [f, x, y, w, h] of ops) {
    if (Array.isArray(f)) {
      const grd = g.createLinearGradient(0, f[0], f[4] ?? 0, f[2]);
      grd.addColorStop(0, f[1]); grd.addColorStop(f[5] ? 0.5 : 1, f[3]);
      if (f[5]) grd.addColorStop(1, f[5]);
      g.fillStyle = grd;
    } else g.fillStyle = f;
    g.fillRect(x, y, w, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const BLACK = ['#000', 0, 0, 128, 128];
const TEX_OPS = {
  window: [
    ['#fff', 0, 0, 128, 128], [[30, '#5d7286', 96, '#3a4856'], 22, 30, 84, 62],
    ['rgba(255,255,255,.18)', 22, 30, 84, 8], ['#e6e6e6', 62, 30, 4, 62], ['#d0d0d0', 16, 92, 96, 6],
  ],
  windowN: [BLACK, ['#fff4e4', 24, 32, 36, 56], ['#fff', 68, 32, 36, 56]],
  glass: [
    [[0, '#c9dbe8', 128, '#8fa9bf', 128, '#b4c8d8'], 0, 0, 128, 128], ['rgba(255,255,255,.25)', 0, 0, 128, 10],
    ['#e8edf0', 0, 0, 3, 128], ['#e8edf0', 125, 0, 3, 128], ['#6d7f8e', 0, 108, 128, 20], ['#dfe5ea', 0, 106, 128, 3],
  ],
  glassN: [BLACK, ['#fff', 8, 12, 112, 86]],
  shop: [
    ['#3b4148', 0, 0, 128, 128], ['#fff', 0, 0, 128, 34],
    ...[0, 1, 2, 3].map(i => ['rgba(0,0,0,.55)', 18 + i * 24, 10, 16, 14]),
    [[40, '#2a3a48', 124, '#55697a'], 6, 40, 116, 84], ['rgba(255,236,200,.35)', 6, 40, 116, 30], ['#3b4148', 62, 40, 4, 84],
  ],
  shopN: [BLACK, ['#fff', 4, 3, 120, 28], ['#fff', 10, 44, 108, 74]],
};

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

// ── R01 Poly Haven CC0 실사 디테일 팩 (한옥 먹기와 · 화강석 기단 · 보도 화강판석) ──
// 기존 공유 재질(mats.wall / mats.road)에 onBeforeCompile 1회 주입 → 추가 Mesh · Draw Call 0.
// Show the original material while detail images load.
// 각 알베도의 선형 평균 휘도(오프라인 측정)로 나눠 detail 배율로 쓰므로 청크 정점색(데이터 팔레트) 톤은 보존된다.
const R01_MEAN = { giwa: 0.1128, granite: 0.1091, walk: 0.0764 };
// Mean red channel of road_albedo.webp after sRGB decoding.
const ROAD_ALBEDO_MEAN = 0.6515;
const R01_SCALE = { giwa: 3.0, granite: 1.8, walk: 2.3 }; // Poly Haven 원본 실측 타일 크기(m)

const R01_VERT_DECL = /* glsl */`
attribute float surfaceDetail;
varying vec3 vR01W;
varying vec3 vR01N;
varying float vR01Detail;
`;
const R01_VERT_BODY = /* glsl */`
{
vec4 r01p=vec4(transformed,1.);
#ifdef USE_INSTANCING
r01p=instanceMatrix*r01p;
#endif
r01p=modelMatrix*r01p;
vR01W=r01p.xyz;
vR01N=normalize(mat3(modelMatrix)*objectNormal);
vR01Detail=surfaceDetail;
}
`;
// r01PerturbView: 접선공간(nor_gl) 노멀 → 월드 TBN → 뷰공간 (GLSL 주석은 번들에 남으므로 JS 주석으로)
const R01_FRAG_COMMON = /* glsl */`
varying vec3 vR01W;
varying vec3 vR01N;
varying float vR01Detail;
vec3 r01PerturbView(vec3 tn,vec3 T,vec3 B,vec3 N,float strength){
tn=tn*2.-1.;
tn.xy*=strength;
vec3 nw=normalize(T*tn.x+B*tn.y+N*tn.z);
return normalize((viewMatrix*vec4(nw,0.)).xyz);
}
`;

function r01InjectVertex(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
${R01_VERT_DECL}`)
    .replace('#include <project_vertex>', `#include <project_vertex>
${R01_VERT_BODY}`);
}

// ── R07 건물 외벽·창문 PBR & 야간 조명 다변화 (기존 wall/glass/shop 공유 재질 훅 → 추가 Mesh·Draw Call 0) ──
// 워커 UV는 창 1칸 = 1 UV(가로 bay · 세로 층)이므로 floor(uv)가 창 ID. 같은 bay 번호가 이웃 건물에 반복되지 않도록
// 입면 평면 거리의 7m 구간을 시드로 섞는다.
// 발광 맵 텍셀(무채색 창유리 마스크)은 PBR 유리 거칠기 마스크로도 재사용(추가 텍스처 0).
// Three.js의 emissive 균일값에는 TOD가 갱신하는 emissiveIntensity가 반영된다.
const R07_FRAG = /* glsl */`
float r07H(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float r07Seed(){return floor(dot(normalize(vR01N).xz,vR01W.xz)/7.+.5);}
`;
// 주거·일반 외벽: 창별 색온도와 시간대에 따른 점등률
const R07_WALL = /* glsl */`{
float h=r07H(vec3(floor(vEmissiveMapUv),r07Seed()));
vec3 tint=mix(vec3(1.,.68,.36),vec3(.62,.78,1.),step(.8,fract(h*13.7)));
totalEmissiveRadiance*=tint*step(h,mix(.18,.6,smoothstep(.2,.9,emissive.b)));
}`;

// R07 공통 설치(wall/glass/shop): R01 버텍스 varying 재사용(유리·상가 지오메트리엔 surfaceDetail이 없어 상수 0으로 읽힘 — 미사용).
// m = 창유리 마스크 비중. gr은 유리 거칠기, fr은 기본 거칠기 GLSL 표현식.
// extra = 재질별 선행 셰이더 패치(외벽 R01 기와·석재).
function installFacadeLights(mat, u, body, m, gr, fr, key, extra = (f) => f) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    r01InjectVertex(shader);
    shader.fragmentShader = extra(shader.fragmentShader)
      .replace('#include <common>', `#include <common>
${R01_FRAG_COMMON}${R07_FRAG}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
vec3 r07Emissive=texture2D(emissiveMap,vEmissiveMapUv).rgb;
roughnessFactor=mix(${fr},${gr},r07Emissive.g*${m});`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance*=r07Emissive;
${body}`);
  };
  mat.customProgramCacheKey = () => key;
}

// The worker identifies giwa roofs and measures plinth height above the terrain.
function installWallDetail(mat, u) {
  // R07: 외벽 창유리 광택(기와·석재 기단 제외) + 주거 창 점등 다변화
  installFacadeLights(mat, u, R07_WALL, '(1.-max(r01Roof,r01Plinth))', 0.14, 'roughnessFactor', 'r07-wall-v1', (f) => f
      .replace('#include <common>', `#include <common>
uniform float uR01Giwa;
uniform float uR01Granite;
uniform sampler2D tR01GiwaA;
uniform sampler2D tR01GiwaN;
uniform sampler2D tR01GranA;
uniform sampler2D tR01GranN;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 r01Nw=normalize(vR01N);
float r01Roof=uR01Giwa*(1.-step(-5000.,vR01Detail));
float r01BandAA=clamp(fwidth(vR01Detail),1e-4,.25);
float r01Plinth=uR01Granite*(1.-step(.3,abs(r01Nw.y)))
*(1.-smoothstep(1.-r01BandAA,1.+r01BandAA,vR01Detail));
vec2 r01RoofUv=vec2(vR01W.x,-vR01W.z)/${R01_SCALE.giwa.toFixed(2)};
vec2 r01RoofDx=dFdx(r01RoofUv),r01RoofDy=dFdy(r01RoofUv);
vec3 r01WallT=normalize(cross(vec3(0.,1.,0.),r01Nw)+vec3(1e-5,0.,0.));
vec2 r01WallUv=vec2(dot(vR01W,r01WallT),vR01W.y)/${R01_SCALE.granite.toFixed(2)};
vec2 r01WallDx=dFdx(r01WallUv),r01WallDy=dFdy(r01WallUv);
if(r01Roof>.001){
float g=textureGrad(tR01GiwaA,r01RoofUv,r01RoofDx,r01RoofDy).r/${R01_MEAN.giwa};
diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*g,r01Roof);
}
if(r01Plinth>.001){
vec3 gr=textureGrad(tR01GranA,r01WallUv,r01WallDx,r01WallDy).rgb/${R01_MEAN.granite};
vec3 stone=gr*mix(vec3(.23,.225,.22),vColor.rgb*.62,.25);
diffuseColor.rgb=mix(diffuseColor.rgb,stone,r01Plinth);
}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,.80,r01Roof);
roughnessFactor=mix(roughnessFactor,.58,r01Plinth);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if(r01Roof>.001){
vec3 nv=r01PerturbView(textureGrad(tR01GiwaN,r01RoofUv,r01RoofDx,r01RoofDy).xyz,vec3(1.,0.,0.),vec3(0.,0.,-1.),vec3(0.,1.,0.),1.);
normal=normalize(mix(normal,nv,r01Roof));
}
if(r01Plinth>.001){
vec3 nv=r01PerturbView(textureGrad(tR01GranN,r01WallUv,r01WallDx,r01WallDy).xyz,r01WallT,vec3(0.,1.,0.),r01Nw,1.);
normal=normalize(mix(normal,nv,r01Plinth));
}`)
      // 석재 기단·기와는 야간 창문 발광 제외 (TOD applyTod 연동 유지)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance*=1.-max(r01Roof,r01Plinth);`));
}

// Plaza (Culture Station 284 faces east): fade the plaza paving before the surrounding streets.
// Apply granite only to sidewalk ribbons marked by the worker.
function installRoadDetail(mat, u, plazaOrigin = null) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    r01InjectVertex(shader);
    if (plazaOrigin) shader.uniforms.uPlazaOrigin = { value: plazaOrigin };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
${R01_FRAG_COMMON}
uniform float uR01Walk,uR08N;
uniform vec2 uPlazaOrigin;
uniform sampler2D tR08N;
uniform sampler2D tR01WalkA;
uniform sampler2D tR01WalkN;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
${plazaOrigin ? `vec2 plaza=vR01W.xz-uPlazaOrigin;
float plazaMask=smoothstep(38.,44.,plaza.x)
*(1.-smoothstep(100.,114.,plaza.x))
*(1.-smoothstep(33.,43.,abs(plaza.y)));
float r01Walk=uR01Walk*plazaMask;` : 'float r01Walk=uR01Walk*max(0.,vR01Detail);'}
vec2 r01WalkUv=vec2(vR01W.x,-vR01W.z)/${R01_SCALE.walk.toFixed(2)};
vec2 r01WalkDx=dFdx(r01WalkUv),r01WalkDy=dFdy(r01WalkUv);
if(r01Walk>.001){
float w=textureGrad(tR01WalkA,r01WalkUv,r01WalkDx,r01WalkDy).r/${R01_MEAN.walk};
diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*w,r01Walk);
}
${plazaOrigin ? '' : `
#ifdef USE_MAP
vec2 r08MacroUv=vR01W.xz*.031;
vec2 r08MacroDx=dFdx(r08MacroUv),r08MacroDy=dFdy(r08MacroUv);
if(abs(vR01Detail)<.5){
float r08M=textureGrad(map,r08MacroUv,r08MacroDx,r08MacroDy).r/${ROAD_ALBEDO_MEAN};
diffuseColor.rgb*=clamp(r08M*r08M,.72,1.25);
}
#endif
vec2 r08NormalUv=vR01W.xz*.2;
vec2 r08NormalDx=dFdx(r08NormalUv),r08NormalDy=dFdy(r08NormalUv);`}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,.82,r01Walk);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if(r01Walk>.001){
vec3 nv=r01PerturbView(textureGrad(tR01WalkN,r01WalkUv,r01WalkDx,r01WalkDy).xyz,vec3(1.,0.,0.),vec3(0.,0.,-1.),vec3(0.,1.,0.),1.);
normal=normalize(mix(normal,nv,r01Walk));
}${plazaOrigin ? '' : `
vec3 r08Surface=cross(dFdx(vR01W),dFdy(vR01W));
if(uR08N>0.&&abs(vR01Detail)<.5&&r08Surface.y!=0.){
vec3 n=normalize(r08Surface*sign(r08Surface.y));
vec3 t=normalize(vec3(n.y,-n.x,0.));
normal=r01PerturbView(textureGrad(tR08N,r08NormalUv,r08NormalDx,r08NormalDy).xyz,t,cross(t,n),n,1.4);
}`}`);
  };
  mat.customProgramCacheKey = () => plazaOrigin ? 'seoul-station-plaza' : 'r08-road-detail-v1';
}

// ── R08 노면 표시(횡단보도·정지선·차선·버스전용차로) 공유 mats.line 훅 → 추가 Mesh·Draw Call 0 ──
// 워커 lineB는 청크당 1 Mesh. 정점색으로 종류 판별(버스 BUSRED g≈.04, 황색·백색 g>.6).
// 마모: 차도와 같은 월드 UV(x·0.2)로 아스팔트 알베도를 읽어 골재가 드러나는 도막 박리 + 저주파 마모 얼룩.
// 버스전용차로: 적색 미끄럼방지 포장 골재 질감·고거칠기(마모 적음). 차선 도료: 유리알 재귀반사(야간 TOD, 카메라 근거리 감쇠).
function installLineDetail(mat, u) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    r01InjectVertex(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vR01W;
uniform sampler2D tR08A;
uniform float uR08Wear,uR08Glow;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float r8b=1.-step(.2,vColor.g),r8w=0.;
if(uR08Wear>0.){
float r8f=texture2D(tR08A,vR01W.xz*.2).r/${ROAD_ALBEDO_MEAN};
float r8m=texture2D(tR08A,vR01W.xz*.037).r/${ROAD_ALBEDO_MEAN};
r8w=(1.-.7*r8b)*smoothstep(1.02,1.3,r8m*.6+r8f*.4);
diffuseColor.rgb=mix(diffuseColor.rgb*mix(.9+.1*r8f,.6+.4*r8f,r8b),vec3(.12)*r8f,r8w*.85);
}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor=mix(mix(.5,.88,r8b),.93,r8w);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(uR08Glow>0.&&r8b<.5){
totalEmissiveRadiance+=diffuseColor.rgb*uR08Glow*(1.-r8w)*exp(-length(vR01W-cameraPosition)/30.);
}`);
  };
  mat.customProgramCacheKey = () => 'r08-line-v1';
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

// ── 동적 청크 충돌기 (Near 청크 + 특화 구역) ──────────────
// 매 프레임 push() 경로 Zero-GC: 문자열 키·배열 할당 없이 숫자 키로 3×3 이웃 청크 조회
// 서울 청크 좌표 범위에서 충돌하지 않는 작은 정수 키.
const collNumKey = (tx, tz) => tx * 65536 + tz;
export class ChunkCollider {
  constructor() {
    this.byChunk = new Map();
    this._byNum = new Map();
    this._lists = [];
    this._hit = { nx: 0, nz: 0, b: null }; // 재사용 결과 객체 (호출 직후 소비 전제)
    this.extra = [];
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
          if (p.x < b.x0 - r || p.x > b.x1 + r || p.z < b.z0 - r || p.z > b.z1 + r || y > b.top) continue;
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
}

// ── 원거리 HLOD 스카이라인 (2.5km~15km 단일 InstancedMesh + 활성 Near/Mid 청크 마스킹) ──
// [SENTINEL-11] ① 블록은 회전 최소 외접 사각형(yaw)으로 배치(축정렬 AABB 대비 체적 ~2.1배 과대 → 실건물 감싸는 회색 프리즘 제거)
//               ② 블록이 걸치는 모든 청크에 등록, 그중 하나라도 로드되면 숨김(참조 카운트) → 미로드 이웃 청크 블록이
//                  로드된 청크 경계로 삐져나와 실건물을 덮던 잔류(창문 미표시 회색 박스 + 모서리 1열 창문) 제거
function buildHLODMesh(scene, blocks) {
  if (!blocks.length) return null;
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.04 });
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
      if (im.instanceMatrix.version > 0 && maxIdx - minIdx < 128 && im.instanceMatrix.updateRanges.length < 32) {
        im.instanceMatrix.addUpdateRange(minIdx * 16, (maxIdx - minIdx + 1) * 16);
      } else if (im.instanceMatrix.updateRanges.length >= 32) {
        im.instanceMatrix.clearUpdateRanges();
      }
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
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  const station = SEOUL_HERO_LANDMARKS.find(lm => lm.id === 'seoul-station');
  const stationOrigin = new THREE.Vector2(
    (station.lon - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx,
    (SEOUL_ORIGIN.lat - station.lat) * SEOUL_ORIGIN.kz,
  );
  const plazaTerrainMat = terrainMat.clone();

  // 공유 재질 (Poly Haven CC0 PBR 노멀/거칠기 + 프로시저럴 야간창문 · S-Map 투명화 일괄 제어, 0 추가 Draw Calls)
  const mats = {
    wall: new THREE.MeshStandardMaterial({
      map: canvasTexture(TEX_OPS.window), emissiveMap: canvasTexture(TEX_OPS.windowN),
      emissive: new THREE.Color(0xffffff), emissiveIntensity: 0,
      vertexColors: true, roughness: 0.95, metalness: 0.03,
      normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 0.75,
    }),
    glass: new THREE.MeshStandardMaterial({
      map: canvasTexture(TEX_OPS.glass), emissiveMap: canvasTexture(TEX_OPS.glassN),
      emissive: new THREE.Color(0x6da8e6), emissiveIntensity: 0.08,
      vertexColors: true, roughness: 0.26, metalness: 0.24,
      normalScale: new THREE.Vector2(0.28, 0.28), envMapIntensity: 1.15,
    }),
    shop: new THREE.MeshStandardMaterial({
      map: canvasTexture(TEX_OPS.shop), emissiveMap: canvasTexture(TEX_OPS.shopN),
      emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.06,
      vertexColors: true, roughness: 0.78, metalness: 0.06,
      normalScale: new THREE.Vector2(0.65, 0.65), envMapIntensity: 0.85,
    }),
    road: new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.94, metalness: 0.02,
      normalScale: new THREE.Vector2(0.6, 0.6), envMapIntensity: 0.65,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    }),
    water: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.12, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    // R08: 무광 Basic → PBR(그림자 수신·야간 소등, 유리알 재귀반사는 installLineDetail)
    line: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }),
    tree0: new THREE.MeshStandardMaterial({ color: 0x3b6334, roughness: 1, flatShading: true }),
    tree1: new THREE.MeshStandardMaterial({ color: 0x4e7a3d, roughness: 1, flatShading: true }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x5c4734, roughness: 1 }),
  };

  // Three.js binds its shared empty texture for null sampler uniforms.
  const r01Wall = {
    uR01Giwa: { value: 0 }, uR01Granite: { value: 0 },
    tR01GiwaA: { value: null }, tR01GiwaN: { value: null },
    tR01GranA: { value: null }, tR01GranN: { value: null },
  };
  const r01Road = {
    uR01Walk: { value: 0 }, uR08N: { value: 0 }, tR08N: { value: null },
    tR01WalkA: { value: null }, tR01WalkN: { value: null },
  };
  installWallDetail(mats.wall, r01Wall);
  installRoadDetail(mats.road, r01Road);
  installRoadDetail(plazaTerrainMat, r01Road, stationOrigin);
  const r08Line = { tR08A: { value: null }, uR08Wear: { value: 0 }, uR08Glow: { value: 0 } };
  installLineDetail(mats.line, r08Line);
  // R07 거칠기: 커튼월 유리 0.06, 멀리언·스팬드럴은 기본 거칠기의 1.8배, 쇼윈도 0.08.
  installFacadeLights(mats.glass, {},
    'totalEmissiveRadiance*=mix(1.,step(.5,r07H(vec3(floor(vEmissiveMapUv.y),r07Seed(),5.))),smoothstep(.12,.48,emissive.b));',
    '1.', 0.06, 'roughnessFactor*1.8', 'r07-glass-v1');
  installFacadeLights(mats.shop, {}, 'totalEmissiveRadiance*=mix(vec3(1.,.76,.5),vColor.rgb,step(.72,fract(vEmissiveMapUv.y)));',
    'step(fract(vEmissiveMapUv.y),.7)', 0.08, 'roughnessFactor', 'r07-shop-v1');
  for (const m of [mats.wall, mats.road, mats.glass, mats.shop, mats.line]) r01KeepHookOnClone(m);
  const trunkBaseColor = mats.trunk.color.clone();

  // Poly Haven CC0 PBR 아틀라스 백그라운드 로드 (실패 시 무에러 프로시저럴 폴백 유지)
  const pbrTextures = [];
  const pbrBindings = [];
  const r01UniformBindings = [];
  let pbrDisposed = false;
  const pbrReadyPromise = Promise.all([
    loadPbrTexture('textures/wall_rough.webp', { repeatX: 1, repeatY: 1 }),
    loadPbrTexture('textures/glass_rough.webp', { repeatX: 1, repeatY: 1 }),
    loadPbrTexture('textures/shop_rough.webp', { repeatX: 1, repeatY: 1 }),
    loadPbrTexture('textures/road_albedo.webp', { srgb: true, repeatX: 1, repeatY: 1 }),
    loadPbrTexture('textures/road_rough.webp', { repeatX: 1, repeatY: 1 }),
    loadPbrTexture('textures/road_normal.webp'),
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
    const [wr, gr, sr, ra, rr, rn, giA, giN, grA, grN, wkA, wkN, bkA, bkN] = loaded;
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
      // 느티나무 수피: 수피 알베도(선형 평균 0.25)를 곱해도 기존 0x5c4734 수간 톤이 유지되도록 선형 틴트 보정
      mats.trunk.color.setRGB(0.30, 0.27, 0.24); // 작업 색공간(선형) 기준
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
    // R08 노면 표시 마모 샘플러(차도 알베도 공유 — 추가 텍스처 0)
    r08Line.tR08A.value = ra;
    r08Line.uR08Wear.value = ra ? 1 : 0;
    // R08 아스팔트 노멀: 월드 UV 그라디언트와 고정 TBN으로 1회 샘플.
    if (rn) {
      r01Road.tR08N.value = rn; r01Road.uR08N.value = 1;
      pbrTextures.push(rn);
      r01UniformBindings.push({ u: r01Road, flag: 'uR08N', aKey: 'tR08N', nKey: 'tR08N' });
    }
    if (bkA && bkN) {
      bind(mats.trunk, 'map', bkA);
      bind(mats.trunk, 'normalMap', bkN);
    }
    // Track every loaded texture before prewarming can fail.
    for (const tex of pbrTextures) zeroHitch?.initTexture?.(tex);
    return pbrTextures;
  }).catch(() => pbrTextures);

  function ensurePbrTextures() {
    return pbrReadyPromise;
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
    r08Line.uR08Wear.value = 0;
    r08Line.tR08A.value = null;
    mats.trunk.color.copy(trunkBaseColor);
    mats.trunk.normalScale.set(1, 1);
    for (const tex of pbrTextures) tex.dispose();
    pbrTextures.length = 0;
  }

  // 나무 공용 지오메트리 (청크 언로드 시 dispose 방지용 sharedGeo)
  const treeGeos = {
    cone: new THREE.ConeGeometry(1, 1, 7, 1).translate(0, 0.5, 0),
    blob: new THREE.IcosahedronGeometry(1, 0).translate(0, 0.9, 0),
    trunk: new THREE.CylinderGeometry(0.12, 0.16, 1, 5).translate(0, 0.5, 0),
  };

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
    if (ovCopy) w.postMessage({ type: 'init', grid: manifest.grid, overviewBuf: ovCopy }, [ovCopy]);
    else w.postMessage({ type: 'init', grid: manifest.grid });
    workers.push(slot);
  }
  const workersReady = Promise.all(readyPromises);

  // 청크 & 타일형 DEM 상태 & 캐시
  const loaded = new Map();            // key -> { tx, tz, lod, group, roadSegs, lastUsed }
  const rawCache = new Map();          // key -> ArrayBuffer (LRU)
  const inFlight = new Map();          // key -> { lod, token }
  const chunkQueue = [];               // [{ key, meta, lod, score, dist }]

  const terrainTileSet = new Set(manifest.terrain?.tiles || []);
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
    const { trees0Mats, trees1Mats, trunkMats, treeBs } = built;
    if (!trunkMats || !trunkMats.length) return;
    const setTreeBounds = im => {
      if (treeBs) im.boundingSphere = new THREE.Sphere(new THREE.Vector3(treeBs[0], treeBs[1], treeBs[2]), treeBs[3]);
      else im.computeBoundingSphere();
    };
    const addMesh = (geo, mat, matsArr, recvShadow) => {
      if (!matsArr || !matsArr.length) return;
      const count = matsArr.length >> 4;
      const im = new THREE.InstancedMesh(geo, mat, count);
      im.userData.sharedGeo = true;
      im.instanceMatrix.array.set(matsArr);
      im.instanceMatrix.needsUpdate = true;
      im.receiveShadow = recvShadow;
      setTreeBounds(im);
      g.add(im);
    };
    addMesh(treeGeos.cone, mats.tree0, trees0Mats, shadowsEnabled);
    addMesh(treeGeos.blob, mats.tree1, trees1Mats, shadowsEnabled);
    addMesh(treeGeos.trunk, mats.trunk, trunkMats, false);
  }

  function assembleGroup(built) {
    const g = new THREE.Group();
    const isNear = built.lod === 'near';
    if (built.wall) {
      const m = new THREE.Mesh(makeGeo(built.wall), mats.wall);
      m.castShadow = m.receiveShadow = shadowsEnabled && isNear;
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
      const m = new THREE.Mesh(makeGeo(built.line), mats.line);
      m.receiveShadow = shadowsEnabled && isNear;
      g.add(m);
    }
    if (built.trunkMats) attachTreesInstanced(g, built);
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

  let terrainRevision = 0;
  function cacheDecodedTerrainTile(key, buf) {
    let decoded = terrainDataCache.get(key);
    if (decoded) {
      terrainDataCache.delete(key);
      terrainDataCache.set(key, decoded);
      if (decoded._numKey !== undefined) terrainDataByNum.set(decoded._numKey, decoded);
      return decoded;
    }
    decoded = decodeTerrainTile(buf);
    terrainRevision++;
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
    // R08: TOD 노을·야간에만 노면 도료 재귀반사 (정오 0)
    r08Line.uR08Glow.value = Math.max(0, v - 0.3) * 0.25;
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
      // Mid keeps road centerlines for snapping, so drop the Near mesh buffer views.
      if (prev.lod === 'near' && lod !== 'near') {
        for (const road of prev.roadSegs || []) road.sidewalkSurfaces = undefined;
      }
    }
    loaded.set(key, {
      tx: meta.tx, tz: meta.tz, meta, lod, group, signMesh, pendingSigns, signFetching: false,
      roadSegs: built.roadSegs || (prev?.roadSegs || null),
      lastUsed: performance.now(),
    });
    if (hlod) hlod.setChunkMasked(meta.tx, meta.tz, true);
    if (lod === 'near') collider.setChunk(key, built.coll || []);
    else collider.setChunk(key, null);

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
    terrainLoaded.set(key, { tx, tz, mesh, lastUsed: performance.now() });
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
      const [raw, demRaw, signs] = await Promise.all([
        fetchRaw(key, meta, !immediate),
        fetchTerrainRaw(ttx, ttz, !immediate),
        (lod === 'near' && !skipSignFetch) ? fetchSigns(key, meta, !immediate) : Promise.resolve(null),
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
      const built = await new Promise((resolve, reject) => {
        pendingJobs.set(id, { resolve, reject });
        slot.w.postMessage({ type: 'build', id, key, lod, buffer: copy, demBuf: demCopy }, transfers);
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
  function update(pos, vel = null, force = false, forwardOrCam = null) {
    // 3번째 인자로 forward/camera 객체가 직접 전달되는 호출 규약도 호환 지원
    if (typeof force === 'object' && force !== null) {
      forwardOrCam = force;
      force = false;
    }
    let forward = forwardOrCam;
    if (forwardOrCam?.isCamera) {
      lastCamera = forwardOrCam;
      forwardOrCam.getWorldDirection(_camDirScratch);
      forward = _camDirScratch;
    }

    lastPosX = pos.x; lastPosZ = pos.z; hasPos = true;
    lastSpeed = vel ? Math.hypot(vel.x || 0, vel.y || 0, vel.z || 0) : 0;
    lastAltAbove = pos.y - heightAt(pos.x, pos.z);

    // 매 프레임 1.8ms 예산 내로 완료된 워커 지오메트리를 점진적으로 GPU 커밋 (히치 제로)
    flushCommits(1.8);

    const now = performance.now();
    if (!force && now - lastUpdateT < 160) return;
    lastUpdateT = now;

    if (zeroHitch && lastCamera) {
      zeroHitch.updateFrustum(lastCamera);
      zeroHitch.cullChunkDetails(loaded, lastCamera, SIGN_MAX_DIST);
    }

    // 저속/보행 시 근접 청크의 지연 상가 간판 큐 복구
    if (lastSpeed <= FAST_SIGN_SPEED_MS && lastAltAbove <= FAST_SIGN_ALT_M) {
      for (const [k, entry] of loaded) {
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
    const [pttx, pttz] = terrainTileCoords(pos.x, pos.z);
    const terrainLoadR = lodCfg.midR + 500;
    const terrainEvictR = lodCfg.evictR + 500;
    const tSpan = Math.ceil(terrainLoadR / TERRAIN_TILE_SIZE) + 1;

    terrainQueue.length = 0;
    const wantedTerrain = new Set();

    for (let dz = -tSpan; dz <= tSpan; dz++) {
      for (let dx = -tSpan; dx <= tSpan; dx++) {
        const tx = pttx + dx, tz = pttz + dz;
        const key = terrainTileKey(tx, tz);
        if (!terrainTileSet.has(key)) continue;
        const cx = tx * TERRAIN_TILE_SIZE + TERRAIN_TILE_SIZE * 0.5;
        const cz = tz * TERRAIN_TILE_SIZE + TERRAIN_TILE_SIZE * 0.5;
        const dNow = Math.hypot(cx - pos.x, cz - pos.z);
        const dLook = Math.hypot(cx - lx, cz - lz);
        const dist = Math.min(dNow, dLook);
        if (dist > terrainLoadR) continue;
        wantedTerrain.add(key);

        const cur = terrainLoaded.get(key);
        if (cur) { cur.lastUsed = now; continue; }
        if (terrainInFlight.has(key)) continue;
        const score = viewPriorityScore(dist, dNow, cx - pos.x, cz - pos.z, fwdX, fwdZ, hasFwd);
        terrainQueue.push({ key, tx, tz, score, dist });
      }
    }
    terrainQueue.sort((a, b) => a.score - b.score);

    for (const [key, entry] of terrainLoaded) {
      if (wantedTerrain.has(key)) continue;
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
    const [ptx, ptz] = chunkCoords(pos.x, pos.z);
    const span = Math.ceil(lodCfg.midR / CHUNK_SIZE) + 1;

    chunkQueue.length = 0;
    const wanted = new Set();

    for (let dz = -span; dz <= span; dz++) {
      for (let dx = -span; dx <= span; dx++) {
        const tx = ptx + dx, tz = ptz + dz;
        const key = chunkKey(tx, tz);
        const meta = manifest.chunks[key];
        if (!meta) continue;
        const cx = tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        const cz = tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        const dNow = Math.hypot(cx - pos.x, cz - pos.z);
        const dLook = Math.hypot(cx - lx, cz - lz);
        const dist = Math.min(dNow, dLook);
        if (dist > lodCfg.midR) continue;

        const targetLod = dist <= lodCfg.nearR ? 'near' : 'mid';
        wanted.add(key);

        const cur = loaded.get(key);
        if (cur) {
          cur.lastUsed = now;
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
    for (const [key, entry] of loaded) {
      if (wanted.has(key)) continue;
      const cx = entry.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      const cz = entry.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      if (Math.hypot(cx - pos.x, cz - pos.z) > lodCfg.evictR && !isPinned(cx, cz, lodCfg.evictR)) {
        cancelSignTask(key);
        root.remove(entry.group);
        disposeGroup(entry.group);
        loaded.delete(key);
        if (hlod) hlod.setChunkMasked(entry.tx, entry.tz, false);
        collider.setChunk(key, null);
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
    for (const entry of loaded.values()) {
      for (const child of entry.group.children) {
        if (child.material === mats.line) child.receiveShadow = shadowsEnabled && entry.lod === 'near';
      }
    }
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

  return {
    root, terrainGroup, mats, hlod, collider,
    isChunkLoaded: (tx, tz) => loaded.has(chunkKey(tx, tz)),
    hasTerrainAt: (x, z) => !!getCachedTerrainTile(x, z),
    get committedCount() { return totalCommitted; },
    get terrainRevision() { return terrainRevision; },
    update, ensureInitial, preempt, flushCommits, nearestRoad, roadSegsAround, roadWaysAround, setQuality, setSignGlow,
    ensurePbrTextures, getPbrTextures, disposePbrTextures,
    resetPerfCounters, stats,
  };
}
