// 실제 소상공인 상가정보 기반 한글 간판 아틀라스 렌더러 (청크당 단일 Draw Call + 야간 네온 발광)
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
  const list = shops.slice(0, 32);
  const COLS = 4, ROWS = 8;
  const CW = 256, CH = 64;
  const canvas = document.createElement('canvas');
  canvas.width = COLS * CW;
  canvas.height = ROWS * CH;
  const g = canvas.getContext('2d');
  g.fillStyle = '#111';
  g.fillRect(0, 0, canvas.width, canvas.height);

  const pos = [], norm = [], uv = [], idx = [];

  for (let k = 0; k < list.length; k++) {
    const [x, z, yawInt, catId, rawName] = list[k];
    const name = String(rawName || '').slice(0, 11);
    if (!name) continue;

    const col = k % COLS, row = (k / COLS) | 0;
    const ox = col * CW, oy = row * CH;
    const palGroup = PALETTES[catId] || PALETTES[5];
    const [bg, fg] = palGroup[hashStr(name) % palGroup.length];

    // 간판 배경 + 테두리
    g.fillStyle = bg;
    g.fillRect(ox + 2, oy + 2, CW - 4, CH - 4);
    g.strokeStyle = 'rgba(255,255,255,0.28)';
    g.lineWidth = 3;
    g.strokeRect(ox + 5, oy + 5, CW - 10, CH - 10);

    // 약국/병원 십자 배지
    let textX = ox + CW * 0.5;
    if (catId === 2) {
      g.fillStyle = '#10b981';
      g.fillRect(ox + 16, oy + 25, 22, 8);
      g.fillRect(ox + 23, oy + 18, 8, 22);
      textX = ox + CW * 0.55;
    }

    // 한글 상호 렌더링
    const fontSize = name.length <= 5 ? 30 : name.length <= 8 ? 25 : 21;
    g.font = `800 ${fontSize}px Pretendard, "Noto Sans KR", sans-serif`;
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(name, textX, oy + CH * 0.52, CW - 28);

    // 3D 간판 쿼드 (도로를 마주보는 양면 패널)
    const yaw = yawInt * 0.01;
    const hw = Math.min(2.4, Math.max(1.35, name.length * 0.22 + 0.6));
    const hh = 0.44;
    const y = heightAt(x, z) + 3.9;
    const nx = Math.sin(yaw), nz = Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);

    const u0 = (ox + 2) / canvas.width;
    const u1 = (ox + CW - 2) / canvas.width;
    const v1 = 1 - (oy + 2) / canvas.height;
    const v0 = 1 - (oy + CH - 2) / canvas.height;

    const baseV = pos.length / 3;
    const ax = x - rx * hw, az = z - rz * hw;
    const bx = x + rx * hw, bz = z + rz * hw;
    pos.push(
      ax, y - hh, az,
      bx, y - hh, bz,
      bx, y + hh, bz,
      ax, y + hh, az,
    );
    norm.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    idx.push(baseV, baseV + 1, baseV + 2, baseV, baseV + 2, baseV + 3);
  }

  if (!idx.length) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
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
