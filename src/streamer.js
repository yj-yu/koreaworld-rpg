// 3-Tier LOD 바이너리 청크 스트리머 + Web Worker 풀 + 동적 충돌 + LRU 메모리 회수
import * as THREE from 'three';
import { CHUNK_SIZE, chunkCoords, chunkKey, decodeHLOD } from './chunk-format.js';
import { buildSignChunkMesh } from './signs.js';
import { disposeObject3D } from './zero-hitch.js';

const ASSET_BASE = (import.meta.env?.VITE_ASSET_BASE_URL || '').replace(/\/$/, '');
export const assetUrl = p => (ASSET_BASE ? ASSET_BASE + '/' + p : p);

let G = null, HT = null, CV = null;

export function initTerrainData(grid, heightBuf, coverBuf) {
  G = grid;
  const h16 = new Int16Array(heightBuf);
  HT = new Float32Array(h16.length);
  for (let i = 0; i < h16.length; i++) HT[i] = h16[i] / 10;
  CV = new Uint8Array(coverBuf);
}

export function heightAt(x, z) {
  let fx = (x - G.x0) / G.cell, fz = (z - G.z0) / G.cell;
  fx = Math.min(Math.max(fx, 0), G.nx - 1.0001);
  fz = Math.min(Math.max(fz, 0), G.nz - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = G.nx;
  const ha = HT[j * n + i], hb = HT[j * n + i + 1], hc = HT[(j + 1) * n + i], hd = HT[(j + 1) * n + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
}

export function coverAt(x, z) {
  const i = Math.round((x - G.x0) / G.cell), j = Math.round((z - G.z0) / G.cell);
  return i < 0 || j < 0 || i >= G.nx || j >= G.nz ? 0 : CV[j * G.nx + i];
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

// ── 지형 메쉬 ─────────────────────────────────────────
const COVER_COL = [
  [0.60, 0.59, 0.55], [0.25, 0.36, 0.20], [0.40, 0.55, 0.30], [0.30, 0.46, 0.58],
  [0.62, 0.48, 0.36], [0.50, 0.55, 0.45], [0.55, 0.53, 0.50], [0.50, 0.53, 0.44],
];

export function buildTerrain(scene) {
  const S = 128;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  const group = new THREE.Group();
  const n = G.nx;
  for (let cj = 0; cj < G.nz - 1; cj += S) for (let ci = 0; ci < G.nx - 1; ci += S) {
    const w = Math.min(S, G.nx - 1 - ci), h = Math.min(S, G.nz - 1 - cj);
    const pos = new Float32Array((w + 1) * (h + 1) * 3), col = new Float32Array((w + 1) * (h + 1) * 3);
    let k = 0;
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++, k++) {
      const gi = ci + i, gj = cj + j, y = HT[gj * n + gi];
      pos[k * 3] = G.x0 + gi * G.cell; pos[k * 3 + 1] = y; pos[k * 3 + 2] = G.z0 + gj * G.cell;
      const c = COVER_COL[CV[gj * n + gi]] || COVER_COL[0];
      const sx = HT[gj * n + Math.min(gi + 1, n - 1)] - HT[gj * n + Math.max(gi - 1, 0)];
      const sz = HT[Math.min(gj + 1, G.nz - 1) * n + gi] - HT[Math.max(gj - 1, 0) * n + gi];
      const slope = Math.hypot(sx, sz) / (2 * G.cell);
      const rock = CV[gj * n + gi] === 1 ? Math.max(0, Math.min(1, (slope - 0.55) * 2.2 + (y - 450) / 300)) : 0;
      const jit = 0.92 + rnd(gi, gj) * 0.16;
      for (let q = 0; q < 3; q++) col[k * 3 + q] = (c[q] * (1 - rock) + 0.58 * rock) * jit;
    }
    const idx = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const a = j * (w + 1) + i, b = a + 1, c = a + w + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    group.add(m);
  }
  scene.add(group);
  return { group, mat };
}

// ── 공유 프로시저럴 텍스처 & 야간 발광 맵 ───────────────────
function windowTexture(nightGlow = false) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  if (nightGlow) {
    g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#ffd996'; g.fillRect(24, 32, 36, 56);
    g.fillStyle = '#ffe8b8'; g.fillRect(68, 32, 36, 56);
  } else {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
    const grd = g.createLinearGradient(0, 30, 0, 96);
    grd.addColorStop(0, '#5d7286'); grd.addColorStop(1, '#3a4856');
    g.fillStyle = grd; g.fillRect(22, 30, 84, 62);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(22, 30, 84, 8);
    g.fillStyle = '#e6e6e6'; g.fillRect(62, 30, 4, 62);
    g.fillStyle = '#d0d0d0'; g.fillRect(16, 92, 96, 6);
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
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  if (nightGlow) {
    g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#ffffff'; g.fillRect(4, 3, 120, 28);
    g.fillStyle = '#ffe5b0'; g.fillRect(10, 44, 108, 74);
  } else {
    g.fillStyle = '#3b4148'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 34);
    g.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < 4; i++) g.fillRect(18 + i * 24, 10, 16, 14);
    const grd = g.createLinearGradient(0, 40, 0, 124);
    grd.addColorStop(0, '#2a3a48'); grd.addColorStop(1, '#55697a');
    g.fillStyle = grd; g.fillRect(6, 40, 116, 84);
    g.fillStyle = 'rgba(255,236,200,.35)'; g.fillRect(6, 40, 116, 30);
    g.fillStyle = '#3b4148'; g.fillRect(62, 40, 4, 84);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function makeGeo(pack) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pack.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(pack.norm, 3));
  g.setAttribute('color', new THREE.BufferAttribute(pack.col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(pack.uv, 2));
  g.setIndex(new THREE.BufferAttribute(pack.idx, 1));
  g.computeBoundingSphere();
  return g;
}

const disposeGroup = disposeObject3D;

// ── 동적 청크 충돌기 (Near 청크 + 특화 구역) ──────────────
export class ChunkCollider {
  constructor() {
    this.byChunk = new Map();
    this.extra = [];
  }
  setChunk(key, list) {
    if (list && list.length) this.byChunk.set(key, list);
    else this.byChunk.delete(key);
  }
  addExtra(list) { this.extra.push(...list); }
  push(p, r, y = -Infinity) {
    let hit = null;
    const [tx, tz] = chunkCoords(p.x, p.z);
    for (let it = 0; it < 3; it++) {
      let moved = false;
      const lists = [this.extra];
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const l = this.byChunk.get(chunkKey(tx + dx, tz + dz));
        if (l) lists.push(l);
      }
      for (const list of lists) {
        for (const b of list) {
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
            hit = { nx, nz, b }; moved = true;
          }
        }
      }
      if (!moved) break;
    }
    return hit;
  }
}

// ── 원거리 HLOD 스카이라인 (2.5km~15km 단일 InstancedMesh) ──
function buildHLODMesh(scene, blocks) {
  if (!blocks.length) return null;
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.04 });
  const im = new THREE.InstancedMesh(geo, mat, blocks.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const y = heightAt(b.cx, b.cz) - 1.5;
    p.set(b.cx, y, b.cz); s.set(b.w, b.h + 1.5, b.d);
    m4.compose(p, q, s);
    im.setMatrixAt(i, m4);
    c.setRGB(b.r / 255, b.g / 255, b.b / 255, THREE.SRGBColorSpace);
    im.setColorAt(i, c);
  }
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.frustumCulled = false;
  im.receiveShadow = false;
  im.castShadow = false;
  scene.add(im);
  return { mesh: im, blocks, mat };
}

// ── 메인 스트리머 ─────────────────────────────────────────
export function createChunkStreamer(scene, manifest, heightBuf, coverBuf, hlodBuf, zeroHitch = null) {
  const root = new THREE.Group();
  root.name = 'chunk-streamer';
  scene.add(root);

  // 공유 재질 (야경 점등 · S-Map 건물 투명화 일괄 제어용)
  const mats = {
    wall: new THREE.MeshStandardMaterial({
      map: windowTexture(false), emissiveMap: windowTexture(true),
      emissive: new THREE.Color(0xffd28c), emissiveIntensity: 0,
      vertexColors: true, roughness: 0.88, metalness: 0.02,
    }),
    glass: new THREE.MeshStandardMaterial({
      map: glassTexture(false), emissiveMap: glassTexture(true),
      emissive: new THREE.Color(0x6da8e6), emissiveIntensity: 0.08,
      vertexColors: true, roughness: 0.3, metalness: 0.08,
    }),
    shop: new THREE.MeshStandardMaterial({
      map: shopTexture(false), emissiveMap: shopTexture(true),
      emissive: new THREE.Color(0xffdfa8), emissiveIntensity: 0.06,
      vertexColors: true, roughness: 0.6, metalness: 0.05,
    }),
    road: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
    water: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.12, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    line: new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }),
    tree0: new THREE.MeshStandardMaterial({ color: 0x2f4a26, roughness: 1, flatShading: true }),
    tree1: new THREE.MeshStandardMaterial({ color: 0x3f5f2c, roughness: 1, flatShading: true }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 1 }),
  };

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
      if (msg.type === 'built' || msg.type === 'error') {
        slot.busy = Math.max(0, slot.busy - 1);
        const job = pendingJobs.get(msg.id);
        if (job) {
          pendingJobs.delete(msg.id);
          if (msg.type === 'built') job.resolve(msg);
          else job.reject(new Error(msg.message));
        }
        pumpQueue();
      }
    });
    // 각 워커에 지형 격자 복사 전달 (초기 1회)
    const hCopy = heightBuf.slice(0), cCopy = coverBuf.slice(0);
    w.postMessage({ type: 'init', grid: manifest.grid, heightBuf: hCopy, coverBuf: cCopy }, [hCopy, cCopy]);
    workers.push(slot);
  }
  const workersReady = Promise.all(readyPromises);

  // 청크 상태 & 캐시
  const loaded = new Map();       // key -> { tx, tz, lod, group, roadSegs, lastUsed }
  const rawCache = new Map();     // key -> ArrayBuffer (LRU, 네트워크 재요청 방지)
  const inFlight = new Map();     // key -> targetLod
  const inFlightAbort = new Map();// key -> AbortController
  const queue = [];               // [{ key, meta, lod, dist }]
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

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  function makeTreesInstanced(arr0, arr1) {
    const out = [];
    const n0 = arr0 ? arr0.length / 6 : 0;
    const n1 = arr1 ? arr1.length / 6 : 0;
    const total = n0 + n1;
    if (!total) return out;
    const it = new THREE.InstancedMesh(treeGeos.trunk, mats.trunk, total);
    it.userData.sharedGeo = true;
    let ti = 0;
    const addKind = (arr, kind) => {
      if (!arr || !arr.length) return;
      const n = arr.length / 6;
      const im = new THREE.InstancedMesh(kind ? treeGeos.blob : treeGeos.cone, kind ? mats.tree1 : mats.tree0, n);
      im.userData.sharedGeo = true;
      for (let k = 0; k < n; k++) {
        const o = k * 6;
        const x = arr[o], y = arr[o + 1], z = arr[o + 2], h = arr[o + 3], rad = arr[o + 4], rot = arr[o + 5];
        q.setFromAxisAngle(up, rot);
        p.set(x, y + h * 0.25, z); s.set(rad, kind ? h * 0.42 : h * 0.8, rad); m4.compose(p, q, s); im.setMatrixAt(k, m4);
        p.set(x, y, z); s.set(1.6, h * 0.35, 1.6); m4.compose(p, q, s); it.setMatrixAt(ti++, m4);
      }
      im.computeBoundingSphere();
      im.receiveShadow = shadowsEnabled;
      out.push(im);
    };
    addKind(arr0, 0);
    addKind(arr1, 1);
    it.computeBoundingSphere();
    out.push(it);
    return out;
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
      g.add(new THREE.Mesh(makeGeo(built.line), mats.line));
    }
    if (built.trees0 || built.trees1) g.add(...makeTreesInstanced(built.trees0, built.trees1));
    return g;
  }

  async function fetchRaw(key, meta, signal) {
    const cached = rawCache.get(key);
    if (cached) {
      rawCache.delete(key); rawCache.set(key, cached); // LRU 갱신
      return cached;
    }
    const res = await fetch(assetUrl('chunks/' + meta.file), signal ? { signal } : undefined);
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

  function pickWorker() {
    let best = workers[0];
    for (const w of workers) if (w.busy < best.busy) best = w;
    return best.busy < 2 ? best : null;
  }

  const signCache = new Map();
  let signGlowIntensity = 0.08;

  async function fetchSigns(key, meta, signal) {
    if (!meta.sFile) return null;
    if (signCache.has(key)) return signCache.get(key);
    try {
      const res = await fetch(assetUrl('chunks/' + meta.sFile), signal ? { signal } : undefined);
      if (!res.ok) return null;
      const data = await res.json();
      signCache.set(key, data);
      while (signCache.size > lodCfg.maxRawCache) {
        signCache.delete(signCache.keys().next().value);
      }
      return data;
    } catch (e) {
      if (e?.name === 'AbortError') throw e;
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

  const wanted = new Set();

  function commitChunk(payload) {
    const { key, meta, lod, built, signs } = payload;
    const prev = loaded.get(key);
    const group = assembleGroup(built);
    let signMesh = null;
    if (lod === 'near' && signs?.length) {
      signMesh = buildSignChunkMesh(signs, heightAt, signGlowIntensity);
      if (signMesh) group.add(signMesh);
    }
    root.add(group);
    if (prev) {
      root.remove(prev.group);
      disposeGroup(prev.group);
    }
    loaded.set(key, {
      tx: meta.tx, tz: meta.tz, lod, group, signMesh,
      roadSegs: built.roadSegs || (prev?.roadSegs || null),
      lastUsed: performance.now(),
    });
    if (lod === 'near') collider.setChunk(key, built.coll || []);
    else collider.setChunk(key, null);
  }

  const commitScheduler = zeroHitch
    ? zeroHitch.createCommitScheduler(commitChunk, 1.8)
    : (() => {
        const pending = new Map();
        return {
          enqueue(item) { pending.set(item.key, item); },
          cancel(key) { pending.delete(key); },
          clear() { pending.clear(); },
          flush(budgetMs = 1.8) {
            const t0 = performance.now();
            let count = 0;
            for (const [k, item] of pending) {
              pending.delete(k);
              commitChunk(item);
              count++;
              if (performance.now() - t0 >= budgetMs) break;
            }
            return count;
          },
          stats() { return { commitQueue: pending.size, lastCommitMs: 0, lastCommitted: 0, totalCommitted: 0, overBudgetFrames: 0 }; },
        };
      })();

  async function runJob(item) {
    const { key, meta, lod, pin = false } = item;
    inFlightAbort.get(key)?.ac?.abort();
    const ac = new AbortController();
    inFlightAbort.set(key, { ac, pin });
    try {
      await workersReady;
      if (ac.signal.aborted) return;
      const [raw, signs] = await Promise.all([
        fetchRaw(key, meta, ac.signal),
        lod === 'near' ? fetchSigns(key, meta, ac.signal) : Promise.resolve(null),
      ]);
      if (ac.signal.aborted || inFlight.get(key) !== lod) return;
      const slot = pickWorker() || workers[0];
      slot.busy++;
      const id = nextJobId++;
      const copy = raw.slice(0);
      const built = await new Promise((resolve, reject) => {
        pendingJobs.set(id, { resolve, reject });
        slot.w.postMessage({ type: 'build', id, key, lod, buffer: copy }, [copy]);
      });
      // 최신 요청과 다르면(이미 언로드/프리엠션 대상 등) 버린다
      if (ac.signal.aborted || inFlightAbort.get(key)?.ac !== ac || inFlight.get(key) !== lod) return;
      inFlight.delete(key);

      commitScheduler.enqueue({
        key, meta, lod, built, signs,
        priority: item.priority ?? item.dist,
      });
    } catch (e) {
      if (inFlightAbort.get(key)?.ac === ac && inFlight.get(key) === lod) inFlight.delete(key);
      if (e?.name !== 'AbortError') console.warn('chunk build err', key, e);
    } finally {
      if (inFlightAbort.get(key)?.ac === ac) inFlightAbort.delete(key);
    }
  }

  function pumpQueue() {
    while (queue.length && pickWorker()) {
      const item = queue.shift();
      runJob(item);
    }
  }

  let lastUpdateT = -1;
  let lastCamera = null;
  function update(pos, vel = null, force = false, camera = null) {
    if (camera) lastCamera = camera;
    const now = performance.now();
    if (!force && now - lastUpdateT < 160) return;
    lastUpdateT = now;

    if (zeroHitch && lastCamera) {
      zeroHitch.updateFrustum(lastCamera);
      zeroHitch.cullChunkDetails(loaded, lastCamera, 520);
    }

    // 이동 속도 예측 지점 (비행·고속주행 시 전방 선행 로딩)
    const lx = pos.x + (vel ? vel.x * 2.5 : 0);
    const lz = pos.z + (vel ? vel.z * 2.5 : 0);
    const [ptx, ptz] = chunkCoords(pos.x, pos.z);
    const span = Math.ceil(lodCfg.midR / CHUNK_SIZE) + 1;

    for (const stale of queue) {
      if (!inFlightAbort.has(stale.key)) inFlight.delete(stale.key);
    }
    queue.length = 0;
    wanted.clear();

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
        const scored = zeroHitch
          ? zeroHitch.scoreChunk(tx, tz, pos, vel, dNow, dLook)
          : { dist: dNow < dLook ? dNow : dLook, priority: dNow < dLook ? dNow : dLook };
        const dist = scored.dist;
        if (dist > lodCfg.midR) continue;

        const targetLod = dist <= lodCfg.nearR ? 'near' : 'mid';
        wanted.add(key);

        const cur = loaded.get(key);
        if (cur) {
          cur.lastUsed = now;
          if (cur.lod === targetLod) continue;
        }
        if (inFlight.get(key) === targetLod) continue;
        inFlight.set(key, targetLod);
        queue.push({ key, meta, lod: targetLod, dist, priority: scored.priority });
      }
    }

    // 프러스텀 + 속도 + 거리순 정렬
    queue.sort((a, b) => a.priority - b.priority);
    pumpQueue();

    // 시야 밖으로 벗어난 대기/수신 중 청크 즉시 프리엠션 (고속 비행 · 텔레포트 헛대기 방지)
    for (const [key, rec] of inFlightAbort) {
      if (!rec.pin && !wanted.has(key)) {
        rec.ac.abort();
        inFlightAbort.delete(key);
        inFlight.delete(key);
        commitScheduler.cancel(key);
      }
    }
    for (const key of inFlight.keys()) {
      if (!wanted.has(key) && !inFlightAbort.get(key)?.pin) {
        inFlight.delete(key);
        commitScheduler.cancel(key);
      }
    }

    // 시야 반경 밖 청크 LRU 해제 (VRAM / 힙 누수 방지)
    for (const [key, entry] of loaded) {
      if (wanted.has(key) || inFlightAbort.get(key)?.pin) continue;
      const cx = entry.tx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      const cz = entry.tz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      if (Math.hypot(cx - pos.x, cz - pos.z) > lodCfg.evictR) {
        commitScheduler.cancel(key);
        inFlightAbort.get(key)?.ac?.abort();
        inFlightAbort.delete(key);
        root.remove(entry.group);
        disposeGroup(entry.group);
        loaded.delete(key);
        collider.setChunk(key, null);
        inFlight.delete(key);
      }
    }
    if (force) flushCommits(Infinity);
  }

  function flushCommits(budgetMs = 1.8) {
    const n = commitScheduler.flush(budgetMs);
    if (n > 0 && zeroHitch && lastCamera) {
      zeroHitch.cullChunkDetails(loaded, lastCamera, 520);
    }
    return n;
  }

  // 초기 스폰 주변 3×3 청크 즉시 로드 (빠른 첫 화면 진입)
  async function ensureInitial(x, z, onProgress) {
    await workersReady;
    const [stx, stz] = chunkCoords(x, z);
    const jobs = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const key = chunkKey(stx + dx, stz + dz);
      const meta = manifest.chunks[key];
      if (!meta || loaded.get(key)?.lod === 'near') continue;
      inFlight.set(key, 'near');
      const d = Math.hypot(dx, dz);
      jobs.push({ key, meta, lod: 'near', dist: d, priority: d, pin: true });
    }
    jobs.sort((a, b) => a.priority - b.priority);
    let done = 0;
    await Promise.all(jobs.map(j => runJob(j).then(() => onProgress?.(++done / Math.max(1, jobs.length)))));
    flushCommits(Infinity);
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
  }

  function stats() {
    let near = 0, mid = 0;
    for (const e of loaded.values()) { if (e.lod === 'near') near++; else mid++; }
    return {
      near, mid, totalLoaded: loaded.size,
      totalChunks: Object.keys(manifest.chunks).length,
      queued: queue.length,
      inFlight: inFlight.size,
      workers: poolSize,
      bytesFetched: totalBytesFetched,
      hlodBlocks: hlod ? hlod.blocks.length : 0,
      zeroHitch: commitScheduler.stats(),
    };
  }

  return {
    root, mats, hlod, collider,
    update, flushCommits, ensureInitial, nearestRoad, setQuality, setSignGlow, stats,
  };
}
