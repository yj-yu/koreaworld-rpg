// 실제 소상공인 상가정보 기반 한글 간판 아틀라스 렌더러 (Zero-GC TypedArray + 청크당 1 Draw Call + 야간 네온 발광)
import * as THREE from 'three';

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
const CW = 256;
const CH = 64;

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
  // alpha: false 로 불투명 2D 래스터화 가속
  const g = canvas.getContext('2d', { alpha: false });
  g.fillStyle = '#111';
  g.fillRect(0, 0, W, H);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  return { canvas, g };
}

function drawAndBakeSign(g, item, idx, W, H, heightAt, pos, norm, uv, indices) {
  const [x, z, yawInt, catId, name] = item;
  const col = idx % COLS, row = (idx / COLS) | 0;
  const ox = col * CW, oy = row * CH;
  const palGroup = PALETTES[catId] || PALETTES[5];
  const [bg, fg] = palGroup[hashStr(name) % palGroup.length];

  g.fillStyle = bg;
  g.fillRect(ox + 2, oy + 2, CW - 4, CH - 4);
  g.strokeStyle = 'rgba(255,255,255,0.28)';
  g.lineWidth = 3;
  g.strokeRect(ox + 5, oy + 5, CW - 10, CH - 10);

  let textX = ox + CW * 0.5;
  if (catId === 2) {
    g.fillStyle = '#10b981';
    g.fillRect(ox + 16, oy + 25, 22, 8);
    g.fillRect(ox + 23, oy + 18, 8, 22);
    textX = ox + CW * 0.55;
  }

  const fontSize = name.length <= 5 ? 30 : name.length <= 8 ? 25 : 21;
  g.font = `800 ${fontSize}px Pretendard, "Noto Sans KR", sans-serif`;
  g.fillStyle = fg;
  g.fillText(name, textX, oy + CH * 0.52, CW - 28);

  const yaw = yawInt * 0.01;
  const hw = Math.min(2.4, Math.max(1.35, name.length * 0.22 + 0.6));
  const hh = 0.44;
  const y = heightAt(x, z) + 3.9;
  const nx = Math.sin(yaw), nz = Math.cos(yaw);
  const rx = Math.cos(yaw), rz = -Math.sin(yaw);

  const u0 = (ox + 2) / W, u1 = (ox + CW - 2) / W;
  const v1 = 1 - (oy + 2) / H, v0 = 1 - (oy + CH - 2) / H;

  const po = idx * 12, uo = idx * 8, io = idx * 6, bv = idx * 4;
  const ax = x - rx * hw, az = z - rz * hw;
  const bx = x + rx * hw, bz = z + rz * hw;

  pos[po] = ax; pos[po + 1] = y - hh; pos[po + 2] = az;
  pos[po + 3] = bx; pos[po + 4] = y - hh; pos[po + 5] = bz;
  pos[po + 6] = bx; pos[po + 7] = y + hh; pos[po + 8] = bz;
  pos[po + 9] = ax; pos[po + 10] = y + hh; pos[po + 11] = az;

  for (let q = 0; q < 12; q += 3) { norm[po + q] = nx; norm[po + q + 1] = 0; norm[po + q + 2] = nz; }
  uv[uo] = u0; uv[uo + 1] = v0; uv[uo + 2] = u1; uv[uo + 3] = v0;
  uv[uo + 4] = u1; uv[uo + 5] = v1; uv[uo + 6] = u0; uv[uo + 7] = v1;
  indices[io] = bv; indices[io + 1] = bv + 1; indices[io + 2] = bv + 2;
  indices[io + 3] = bv; indices[io + 4] = bv + 2; indices[io + 5] = bv + 3;
}

function finalizeSignMesh(canvas, pos, norm, uv, indices, emissiveIntensity) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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
    side: THREE.DoubleSide,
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
  const pos = new Float32Array(n * 12);
  const norm = new Float32Array(n * 12);
  const uv = new Float32Array(n * 8);
  const indices = new Uint16Array(n * 6);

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
        pos = new Float32Array(n * 12);
        norm = new Float32Array(n * 12);
        uv = new Float32Array(n * 8);
        indices = new Uint16Array(n * 6);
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
