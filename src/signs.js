// 실제 소상공인 상가정보 기반 한글 간판 아틀라스 렌더러 (Zero-GC TypedArray + 청크당 1 Draw Call + 야간 네온 발광)
import * as THREE from './three-ns.js';

const PALETTES = [
  // 0: food (음식·카페)
  [['#b91c1c', '#fff'], ['#c2410c', '#fff'], ['#7c2d12', '#fef3c7'], ['#991b1b', '#fde68a']],
  // 1: retail (소매·편의점·마트)
  [['#0369a1', '#fff'], ['#0f766e', '#fff'], ['#1d4ed8', '#fff'], ['#15803d', '#fff']],
  // 2: medical (약국·병원)
  [['#f8fafc', '#047857'], ['#ecfdf5', '#065f46'], ['#047857', '#fff']],
  // 3: edu (학원·교육)
  [['#1e3a8a', '#fef08a'], ['#312e81', '#fff'], ['#1e40af', '#fff']],
  // 4: service (미용·생활·부동산)
  [['#334155', '#f8fafc'], ['#4c1d95', '#fff'], ['#1f2937', '#fcd34d']],
  // 5: etc
  [['#27272a', '#f4f4f5'], ['#3f3f46', '#fef3c7']],
];

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const COLS = 4;
const CW = 144;
const CH = 36;

function prepareSignItems(shops) {
  if (!shops || !shops.length) return null;
  const maxN = Math.min(32, shops.length);
  const items = [];
  for (let k = 0; k < maxN; k++) {
    const s = shops[k];
    const name = String(s[4] || '').slice(0, 11);
    if (!name) continue;
    items.push([s[0], s[1], s[2], s[3], name]);
  }
  if (!items.length) return null;
  const rows = Math.max(1, Math.ceil(items.length / COLS));
  return { items, W: COLS * CW, H: rows * CH };
}

function createSignCanvas(W, H) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  // alpha: false 는 기본적으로 불투명 #000 초기화; GPU 백킹 유지로 gl.texImage2D 0.1ms 달성 (willReadFrequently 금지)
  const g = canvas.getContext('2d', { alpha: false });
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 14px sans-serif';
  return { canvas, g };
}

function drawAndBakeSign(g, item, idx, W, H, heightAt, pos, norm, uv, indices) {
  const [x, z, yawInt, catId, name] = item;
  const col = idx % COLS, row = (idx / COLS) | 0;
  const ox = col * CW, oy = row * CH;
  const palGroup = PALETTES[catId] || PALETTES[5];
  const [bg, fg] = palGroup[hashStr(name) % palGroup.length];

  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.fillRect(ox + 2, oy + 2, CW - 4, CH - 4);
  g.fillStyle = bg;
  g.fillRect(ox + 4, oy + 4, CW - 8, CH - 8);

  let textX = ox + CW * 0.5;
  if (catId === 2) {
    g.fillStyle = '#10b981';
    g.fillRect(ox + 9, oy + 15, 12, 5);
    g.fillRect(ox + 13, oy + 11, 5, 12);
    textX = ox + CW * 0.56;
  }

  g.fillStyle = fg;
  g.fillText(name, textX, oy + CH * 0.52, CW - 16);

  const yaw = yawInt * 0.01;
  const hw = Math.min(2.4, Math.max(1.35, name.length * 0.22 + 0.6));
  const hh = 0.44;
  const y = heightAt(x, z) + 3.9;
  const nx = Math.sin(yaw), nz = Math.cos(yaw);
  const rx = Math.cos(yaw), rz = -Math.sin(yaw);

  const u0 = (ox + 2) / W, u1 = (ox + CW - 2) / W;
  const v0 = (oy + CH - 2) / H, v1 = (oy + 2) / H;

  // 간판 1개 = 정면 쿼드(+n) + 배면 쿼드(-n, U 좌우 반전·역와인딩) 8정점/12인덱스.
  // FrontSide 재질과 함께 도로 양쪽 어느 방향에서 보아도 정방향 글자가 보이며, 동일 지오메트리라 Draw Call 증가 0.
  const po = idx * 24, uo = idx * 16, io = idx * 12, bv = idx * 8;
  const ax = x - rx * hw, az = z - rz * hw;
  const bx = x + rx * hw, bz = z + rz * hw;
  const yLo = y - hh, yHi = y + hh;

  for (let side = 0; side < 2; side++) {
    const p = po + side * 12;
    pos[p] = ax; pos[p + 1] = yLo; pos[p + 2] = az;
    pos[p + 3] = bx; pos[p + 4] = yLo; pos[p + 5] = bz;
    pos[p + 6] = bx; pos[p + 7] = yHi; pos[p + 8] = bz;
    pos[p + 9] = ax; pos[p + 10] = yHi; pos[p + 11] = az;
    const sn = side ? -1 : 1;
    for (let q = 0; q < 12; q += 3) { norm[p + q] = nx * sn; norm[p + q + 1] = 0; norm[p + q + 2] = nz * sn; }
  }
  // 정면: a=u0, b=u1
  uv[uo] = u0; uv[uo + 1] = v0; uv[uo + 2] = u1; uv[uo + 3] = v0;
  uv[uo + 4] = u1; uv[uo + 5] = v1; uv[uo + 6] = u0; uv[uo + 7] = v1;
  // 배면: 뒤에서 보면 a가 오른쪽 → a=u1, b=u0 (거울 글자 방지)
  uv[uo + 8] = u1; uv[uo + 9] = v0; uv[uo + 10] = u0; uv[uo + 11] = v0;
  uv[uo + 12] = u0; uv[uo + 13] = v1; uv[uo + 14] = u1; uv[uo + 15] = v1;
  indices[io] = bv; indices[io + 1] = bv + 1; indices[io + 2] = bv + 2;
  indices[io + 3] = bv; indices[io + 4] = bv + 2; indices[io + 5] = bv + 3;
  const bb = bv + 4;
  indices[io + 6] = bb; indices[io + 7] = bb + 2; indices[io + 8] = bb + 1;
  indices[io + 9] = bb; indices[io + 10] = bb + 3; indices[io + 11] = bb + 2;
}

function finalizeSignMesh(canvas, pos, norm, uv, indices, emissiveIntensity) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeBoundingSphere();

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity,
    roughness: 0.45,
    metalness: 0.05,
    // DoubleSide 금지: 배면이 좌우 반전 텍스트로 보임 (SENTINEL-12) → 정·배면 쿼드 + FrontSide
    side: THREE.FrontSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.ownMat = true;
  mesh.userData.isSign = true;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

/**
 * shops: [[x, z, yawInt, catId, name], ...] (최대 32개)
 * 즉시 빌드 경로 (부팅 ensureInitial / shot() 전용)
 */
export function buildSignChunkMesh(shops, heightAt, emissiveIntensity = 0.08) {
  const prep = prepareSignItems(shops);
  if (!prep) return null;
  const { items, W, H } = prep;
  const n = items.length;
  const { canvas, g } = createSignCanvas(W, H);
  const pos = new Float32Array(n * 24);
  const norm = new Float32Array(n * 24);
  const uv = new Float32Array(n * 16);
  const indices = new Uint16Array(n * 12);

  for (let k = 0; k < n; k++) {
    drawAndBakeSign(g, items[k], k, W, H, heightAt, pos, norm, uv, indices);
  }
  return finalizeSignMesh(canvas, pos, norm, uv, indices, emissiveIntensity);
}

/**
 * 프레임 예산(<= 1.8ms) 내 분할 래스터화 태스크 (실시간 스트리밍 · 고속 비행 히치 제로용)
 */
export function createSignChunkTask(shops, heightAt, emissiveIntensity = 0.08) {
  const prep = prepareSignItems(shops);
  if (!prep) return null;
  const { items, W, H } = prep;
  const n = items.length;

  let canvas = null;
  let g = null;
  let pos = null;
  let norm = null;
  let uv = null;
  let indices = null;
  let cursor = 0;
  let mesh = null;
  let disposed = false;

  return {
    get total() { return n; },
    get cursor() { return cursor; },
    get done() { return !!mesh || disposed; },
    step(deadlineMs, maxPerStep = 3, getEmissive = null) {
      if (disposed || mesh) return mesh;
      if (!canvas) {
        ({ canvas, g } = createSignCanvas(W, H));
        pos = new Float32Array(n * 24);
        norm = new Float32Array(n * 24);
        uv = new Float32Array(n * 16);
        indices = new Uint16Array(n * 12);
        return null;
      }

      let drawn = 0;
      while (cursor < n && drawn < maxPerStep) {
        if (drawn > 0 && performance.now() >= deadlineMs) break;
        drawAndBakeSign(g, items[cursor], cursor, W, H, heightAt, pos, norm, uv, indices);
        cursor++;
        drawn++;
      }

      if (cursor >= n && !mesh) {
        // 간판 래스터화 프레임과 GPU 텍스처 생성·업로드 프레임을 분리해 1.8ms 예산 초과 방지
        if (drawn > 0) return null;
        const em = typeof getEmissive === 'function' ? getEmissive() : emissiveIntensity;
        mesh = finalizeSignMesh(canvas, pos, norm, uv, indices, em);
        canvas = null;
        g = null;
        return mesh;
      }
      return null;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (canvas && !mesh) {
        canvas.width = 0;
        canvas.height = 0;
      }
      canvas = null;
      g = null;
      pos = null;
      norm = null;
      uv = null;
      indices = null;
    },
  };
}
