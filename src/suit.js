// 오리지널 파워 슈트 '스카이 슈트': 남색 장갑 + 은색 판 + 가로 바이저 + 등 제트팩 (Draw Call 배치 최적화)
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function bakeColorGeo(geo, colorHex, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  geo.dispose();
  if (rx) g.rotateX(rx);
  if (sx !== 1 || sy !== 1 || sz !== 1) g.scale(sx, sy, sz);
  if (x || y || z) g.translate(x, y, z);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color(colorHex);
  for (let i = 0; i < pos.count; i++) {
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  return g;
}

function mergeDispose(geos, mat, castShadow = true) {
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  merged.computeBoundingSphere();
  const m = new THREE.Mesh(merged, mat);
  m.castShadow = castShadow;
  return m;
}

export function capsuleGeo(r, len, cs = 4, rs = 10) {
  const g = new THREE.SphereGeometry(r, rs, cs * 2 + 1), p = g.attributes.position, h = len * 0.5;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (p.getY(i) > 0 ? h : -h));
  p.needsUpdate = true;
  return g;
}

export function makeSuit() {
  const g = new THREE.Group();

  const armorMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.72 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0x5ff3ff, emissive: 0x38e8ff, emissiveIntensity: 2.2 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x9ff8ff, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending });

  const NAVY = 0x1d2b4a, SILVER = 0xb9c2cc, DARK = 0x14161b;

  // 몸통 · 머리 · 어깨 · 제트팩 -> 단일 vertex-colored 메쉬 (Draw Call 대폭 절감)
  const bodyGeos = [
    bakeColorGeo(capsuleGeo(0.27, 0.48, 4, 12), NAVY, 0, 1.15, 0),
    bakeColorGeo(new THREE.CylinderGeometry(0.25, 0.2, 0.34, 6), SILVER, 0, 1.3, 0.06, 1, 1, 0.75),
    bakeColorGeo(new THREE.TorusGeometry(0.26, 0.04, 6, 16), DARK, 0, 0.92, 0, 1, 1, 1, Math.PI / 2),
    bakeColorGeo(new THREE.SphereGeometry(0.19, 18, 14), NAVY, 0, 1.7, 0),
    bakeColorGeo(new THREE.BoxGeometry(0.04, 0.08, 0.3), SILVER, 0, 1.87, -0.02),
    bakeColorGeo(new THREE.BoxGeometry(0.42, 0.48, 0.14), DARK, 0, 1.2, -0.3),
  ];
  for (const s of [-1, 1]) {
    bodyGeos.push(
      bakeColorGeo(new THREE.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), SILVER, s * 0.33, 1.44, 0, 1.1, 0.8, 1.1),
      bakeColorGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.5, 12), SILVER, s * 0.14, 1.15, -0.4),
    );
  }
  g.add(mergeDispose(bodyGeos, armorMat, true));

  // 몸통 발광 부품 통합 (가슴 빛줄 + 바이저 + 노즐 링 -> 1 Draw Call)
  const glowGeos = [
    bakeColorGeo(new THREE.BoxGeometry(0.22, 0.04, 0.02), 0xffffff, 0, 1.36, 0.27),
    bakeColorGeo(new THREE.BoxGeometry(0.16, 0.03, 0.02), 0xffffff, 0, 1.28, 0.25),
    bakeColorGeo(new THREE.CylinderGeometry(0.192, 0.192, 0.07, 20, 1, true, -1.1, 2.2), 0xffffff, 0, 1.72, 0),
    bakeColorGeo(new THREE.TorusGeometry(0.085, 0.02, 6, 12), 0xffffff, -0.14, 0.9, -0.4, 1, 1, 1, Math.PI / 2),
    bakeColorGeo(new THREE.TorusGeometry(0.085, 0.02, 6, 12), 0xffffff, 0.14, 0.9, -0.4, 1, 1, 1, Math.PI / 2),
  ];
  for (const gg of glowGeos) gg.deleteAttribute('color');
  g.add(mergeDispose(glowGeos, glowMat, false));

  // 제트팩 불꽃 + 포인트 라이트
  const flames = [];
  const flameGeo = new THREE.CylinderGeometry(0, 0.08, 1, 10, 1, true);
  flameGeo.rotateX(Math.PI);
  flameGeo.translate(0, -0.5, 0);
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(flameGeo, flameMat);
    f.position.set(s * 0.14, 0.88, -0.4);
    g.add(f);
    flames.push(f);
  }
  const light = new THREE.PointLight(0x5ff3ff, 0, 12);
  light.position.set(0, 0.6, -0.4);
  g.add(light);

  // 팔다리 (어깨·엉덩이 피벗 유지 + 각 팔다리 1 Draw Call + 발광 띠)
  const limb = (len, rad, guard) => {
    const p = new THREE.Group();
    const lg = [
      bakeColorGeo(capsuleGeo(rad, len, 3, 10), NAVY, 0, -len / 2 - rad, 0),
      bakeColorGeo(new THREE.CylinderGeometry(rad * 1.25, rad * 1.1, len * 0.45, 10), SILVER, 0, -len * 0.75, 0),
    ];
    if (guard) lg.push(bakeColorGeo(new THREE.BoxGeometry(rad * 2.4, 0.1, rad * 3.2), DARK, 0, -len - rad * 2 + 0.03, 0.04));
    p.add(mergeDispose(lg, armorMat, true));
    const ringGeo = new THREE.TorusGeometry(rad * 1.15, 0.015, 6, 12);
    ringGeo.rotateX(Math.PI / 2);
    ringGeo.translate(0, -len - rad * 0.4, 0);
    const ring = new THREE.Mesh(ringGeo, glowMat);
    ring.castShadow = false;
    p.add(ring);
    return p;
  };
  const la = limb(0.48, 0.08, false), ra = limb(0.48, 0.08, false), ll = limb(0.6, 0.105, true), rl = limb(0.6, 0.105, true);
  la.position.set(-0.36, 1.42, 0);
  ra.position.set(0.36, 1.42, 0);
  ll.position.set(-0.14, 0.86, 0);
  rl.position.set(0.14, 0.86, 0);
  g.add(la, ra, ll, rl);
  g.userData = { la, ra, ll, rl, flames, light, suit: true };
  setThrust(g, 0);
  return g;
}

// 0 = 꺼짐, 1 = 최대. 날 때 등 불꽃 길이·빛
export function setThrust(g, k, t = 0) {
  const u = g.userData;
  if (!u?.flames) return;
  for (let i = 0; i < u.flames.length; i++) {
    const f = u.flames[i];
    f.visible = k > 0.02;
    const L = (0.25 + k * 1.3) * (0.9 + 0.1 * Math.sin(t * 40 + f.position.x * 50));
    f.scale.set(0.8 + k * 0.6, L, 0.8 + k * 0.6);
  }
  u.light.intensity = k * 6;
}
