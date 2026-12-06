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

/**
 * shops: [[x, z, yawInt, catId, name], ...] (최대 32개)
 * 반환: 단일 THREE.Mesh (userData.ownMat = true, userData.isSign = true)
 */
export function buildSignChunkMesh(shops, heightAt, emissiveIntensity = 0.08) {
  if (!shops || !shops.length) return null;
  const maxN = Math.min(32, shops.length);
  const COLS = 4;
  const ROWS = Math.max(1, Math.ceil(maxN / COLS));
  const CW = 256, CH = 64;
  const W = COLS * CW, H = ROWS * CH;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  // alpha: false 로 불투명 2D 래스터화 가속
  const g = canvas.getContext('2d', { alpha: false });
  g.fillStyle = '#111';
  g.fillRect(0, 0, W, H);

  const pos = new Float32Array(maxN * 12);
  const norm = new Float32Array(maxN * 12);
  const uv = new Float32Array(maxN * 8);
  const idx = new Uint16Array(maxN * 6);
  let valid = 0;

  for (let k = 0; k < maxN; k++) {
    const [x, z, yawInt, catId, rawName] = shops[k];
    const name = String(rawName || '').slice(0, 11);
    if (!name) continue;

    const col = valid % COLS, row = (valid / COLS) | 0;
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
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(name, textX, oy + CH * 0.52, CW - 28);

    const yaw = yawInt * 0.01;
    const hw = Math.min(2.4, Math.max(1.35, name.length * 0.22 + 0.6));
    const hh = 0.44;
    const y = heightAt(x, z) + 3.9;
    const nx = Math.sin(yaw), nz = Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);

    const u0 = (ox + 2) / W, u1 = (ox + CW - 2) / W;
    const v1 = 1 - (oy + 2) / H, v0 = 1 - (oy + CH - 2) / H;

    const po = valid * 12, uo = valid * 8, io = valid * 6, bv = valid * 4;
    const ax = x - rx * hw, az = z - rz * hw;
    const bx = x + rx * hw, bz = z + rz * hw;

    pos[po] = ax; pos[po + 1] = y - hh; pos[po + 2] = az;
    pos[po + 3] = bx; pos[po + 4] = y - hh; pos[po + 5] = bz;
    pos[po + 6] = bx; pos[po + 7] = y + hh; pos[po + 8] = bz;
    pos[po + 9] = ax; pos[po + 10] = y + hh; pos[po + 11] = az;

    for (let q = 0; q < 12; q += 3) { norm[po + q] = nx; norm[po + q + 1] = 0; norm[po + q + 2] = nz; }
    uv[uo] = u0; uv[uo + 1] = v0; uv[uo + 2] = u1; uv[uo + 3] = v0;
    uv[uo + 4] = u1; uv[uo + 5] = v1; uv[uo + 6] = u0; uv[uo + 7] = v1;
    idx[io] = bv; idx[io + 1] = bv + 1; idx[io + 2] = bv + 2;
    idx[io + 3] = bv; idx[io + 4] = bv + 2; idx[io + 5] = bv + 3;
    valid++;
  }

  if (!valid) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(valid === maxN ? pos : pos.subarray(0, valid * 12), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(valid === maxN ? norm : norm.subarray(0, valid * 12), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(valid === maxN ? uv : uv.subarray(0, valid * 8), 2));
  geo.setIndex(new THREE.BufferAttribute(valid === maxN ? idx : idx.subarray(0, valid * 6), 1));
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
