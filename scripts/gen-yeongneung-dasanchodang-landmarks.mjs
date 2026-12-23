// 경기 여주 및 전남 강진 대표 문화유산 랜드마크 2종 (여주 세종대왕릉 영릉 정자각, 강진 다산초당).
// 여주 세종대왕릉 영릉 정자각: 경기 여주시, 사적 제195호, 유네스코 세계유산 조선왕릉, 폭 약 17m x 15m, 높이 약 9.4m (화강암 장대석 월대 기단과 동입서출 돌계단, 丁자형 붉은 기둥 목조 전각과 격자 창호, 단청 공포, 교차 맞배 기와지붕과 용두 및 잡상, 전면 홍살문과 경건한 야간 조명).
// 강진 다산초당: 전남 강진군, 사적 제107호, 다산 정약용 유배지 서실, 폭 약 13m x 8m, 높이 약 6.8m (자연석 계단식 축대 기단과 전면 돌계단, 소박한 정면 5칸 자연 소나무 기둥 목조 초당과 전면 툇마루, 백회벽과 한지 격자 창호, 다산초당 현판, 유려한 곡선의 팔작 기와지붕과 은은한 야간 서재 등불 조명).
// 치수, 외벽 비례, 공포, 창호, 홍살문 비례와 야간 조명은 공개 문화재 정보에 맞춘 추정(est, approxFacade, approxDims).
import { Document, NodeIO } from '@gltf-transform/core';
import { Color, Vector3 } from 'three';

function triNormal(a, b, c) {
  const ab = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const ac = new Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const n = ab.cross(ac);
  const len = n.length();
  return len > 1e-6 ? [n.x / len, n.y / len, n.z / len] : [0, 1, 0];
}

async function exportBuckets(buckets, names, emissive, outPath, matOpts = {}) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  for (const [lit, faces] of buckets.entries()) {
    if (!faces.length) continue;
    const pos = [], norm = [], color = [], idx = [];
    for (const [pts, n, c] of faces) {
      const k = pos.length / 3;
      const fn = n || triNormal(pts[0], pts[1], pts[2]);
      for (const q of pts) {
        pos.push(...q);
        norm.push(...fn);
        color.push(...c);
      }
      if (pts.length === 3) {
        idx.push(k, k + 1, k + 2);
      } else {
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
      }
    }
    const attr = (array, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const mat = doc.createMaterial()
      .setRoughnessFactor(lit ? 0.30 : (matOpts.rough ?? 0.72))
      .setMetallicFactor(lit ? 0.05 : (matOpts.metal ?? 0.05))
      .setDoubleSided(true);
    if (lit) mat.setEmissiveFactor(emissive);
    const IndexArr = pos.length / 3 > 65535 ? Uint32Array : Uint16Array;
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(attr(new IndexArr(idx), 'SCALAR'));
    for (const [k, a] of Object.entries({ POSITION: pos, NORMAL: norm, COLOR_0: color })) {
      prim.setAttribute(k, attr(new Float32Array(a)));
    }
    scene.addChild(doc.createNode(names[lit]).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  await new NodeIO().write(outPath, doc);
}

function addBox(buckets, x0, x1, y0, y1, z0, z1, hex, lit = 0) {
  const c = new Color(hex).toArray();
  const q = (a, b, d, e) => buckets[lit].push([[a, b, d, e], null, c]);
  q([x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1]);
  q([x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z0]);
  q([x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0]);
  q([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]);
  q([x0, y1, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1]);
}

function addPillar(buckets, x0, x1, y0, y1, z0, z1, hex, lit = 0) {
  const c = new Color(hex).toArray();
  const q = (a, b, d, e) => buckets[lit].push([[a, b, d, e], null, c]);
  q([x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1]);
  q([x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z0]);
  q([x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0]);
  q([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]);
}

function addStrut(buckets, p0, p1, r, hex, lit = 0) {
  const c = new Color(hex).toArray();
  const dir = new Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
  const len = dir.length();
  if (len < 1e-4) return;
  dir.divideScalar(len);
  const up = Math.abs(dir.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  const u = new Vector3().crossVectors(dir, up).normalize().multiplyScalar(r);
  const v = new Vector3().crossVectors(dir, u).normalize().multiplyScalar(r);
  const ring = (p, s) => [
    [p[0] + u.x * s, p[1] + u.y * s, p[2] + u.z * s],
    [p[0] + v.x * s, p[1] + v.y * s, p[2] + v.z * s],
    [p[0] - u.x * s, p[1] - u.y * s, p[2] - u.z * s],
    [p[0] - v.x * s, p[1] - v.y * s, p[2] - v.z * s],
  ];
  const a = ring(p0, 1), b = ring(p1, 1);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    buckets[lit].push([[a[i], b[i], b[j], a[j]], null, c]);
  }
}

// 맞배 기와지붕 생성기 (정자각 丁자형 교차 맞배지붕용, X축 또는 Z축 용마루 방향 지원)
function addMatbaeRoof(buckets, {
  cx = 0, cz = 0, ridgeHalf, slopeHalf, eaveH, ridgeH, topH,
  axis = 'x', ridgeLift = 0.18, eaveLift = 0.24, rSegs = 4, sSegs = 3,
  glowHex = '#f5d48a', addGlow = true, gableHex = '#dfd9cb',
  capPos = true, capNeg = true, addJapsang = true,
}) {
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };
  const toWorld = (lr, ls, y) => (axis === 'x' ? [cx + lr, y, cz + ls] : [cx + ls, y, cz + lr]);
  const roofY = (lr, lsAbs) => {
    const ur = Math.min(1, Math.abs(lr) / Math.max(0.01, ridgeHalf));
    const us = Math.min(1, lsAbs / Math.max(0.01, slopeHalf));
    const rh = ridgeH + ridgeLift * ur * ur;
    const eh = eaveH + eaveLift * ur * ur;
    const slope = Math.pow(1 - us, 1.38);
    return eh + (rh - eh) * slope;
  };

  for (let is = 0; is < sSegs; is++) {
    const s0 = (is / sSegs) * slopeHalf;
    const s1 = ((is + 1) / sSegs) * slopeHalf;
    for (let ir = 0; ir < rSegs; ir++) {
      const r0 = -ridgeHalf + (ir / rSegs) * (ridgeHalf * 2);
      const r1 = -ridgeHalf + ((ir + 1) / rSegs) * (ridgeHalf * 2);
      const y00 = roofY(r0, s0), y10 = roofY(r1, s0);
      const y01 = roofY(r0, s1), y11 = roofY(r1, s1);
      const tileHex = (ir + is) % 2 === 0 ? '#323840' : '#3c434c';
      pushQuad(toWorld(r0, s1, y01), toWorld(r0, s0, y00), toWorld(r1, s0, y10), toWorld(r1, s1, y11), tileHex, 0);
      pushQuad(toWorld(r1, -s1, y11), toWorld(r1, -s0, y10), toWorld(r0, -s0, y00), toWorld(r0, -s1, y01), tileHex, 0);
    }
  }

  // 처마 막새 및 야간 처마 조명
  for (let ir = 0; ir < rSegs; ir++) {
    const r0 = -ridgeHalf + (ir / rSegs) * (ridgeHalf * 2);
    const r1 = -ridgeHalf + ((ir + 1) / rSegs) * (ridgeHalf * 2);
    const y0 = roofY(r0, slopeHalf), y1 = roofY(r1, slopeHalf);
    pushQuad(toWorld(r0, slopeHalf, y0 - 0.22), toWorld(r0, slopeHalf, y0), toWorld(r1, slopeHalf, y1), toWorld(r1, slopeHalf, y1 - 0.22), '#dad5ca', 0);
    pushQuad(toWorld(r1, -slopeHalf, y1 - 0.22), toWorld(r1, -slopeHalf, y1), toWorld(r0, -slopeHalf, y0), toWorld(r0, -slopeHalf, y0 - 0.22), '#cfc9be', 0);
    if (addGlow) {
      pushQuad(toWorld(r0, slopeHalf - 0.20, y0 - 0.36), toWorld(r0, slopeHalf - 0.20, y0 - 0.20), toWorld(r1, slopeHalf - 0.20, y1 - 0.20), toWorld(r1, slopeHalf - 0.20, y1 - 0.36), glowHex, 1);
      pushQuad(toWorld(r1, -slopeHalf + 0.20, y1 - 0.36), toWorld(r1, -slopeHalf + 0.20, y1 - 0.20), toWorld(r0, -slopeHalf + 0.20, y0 - 0.20), toWorld(r0, -slopeHalf + 0.20, y0 - 0.36), glowHex, 1);
    }
  }

  // 용마루
  addStrut(buckets, toWorld(-ridgeHalf, 0, roofY(-ridgeHalf, 0)), toWorld(ridgeHalf, 0, roofY(ridgeHalf, 0)), 0.16, '#252a31', 0);

  // 양측 박공 합각면, 내림마루, 용두 및 잡상
  for (const sr of [-1, 1]) {
    if (sr > 0 && !capPos) continue;
    if (sr < 0 && !capNeg) continue;
    const gr = sr * ridgeHalf;
    const yPeak = roofY(gr, 0);
    const yEave = roofY(gr, slopeHalf);
    const gablePts = sr > 0
      ? [toWorld(gr, -slopeHalf, yEave), toWorld(gr, 0, yPeak), toWorld(gr, slopeHalf, yEave)]
      : [toWorld(gr, slopeHalf, yEave), toWorld(gr, 0, yPeak), toWorld(gr, -slopeHalf, yEave)];
    buckets[0].push([gablePts, null, new Color(gableHex).toArray()]);
    // 박공판(방풍판) 및 내림마루
    addStrut(buckets, toWorld(gr, 0, yPeak), toWorld(gr, slopeHalf, yEave), 0.14, '#242930', 0);
    addStrut(buckets, toWorld(gr, 0, yPeak), toWorld(gr, -slopeHalf, yEave), 0.14, '#242930', 0);
    // 용두(치미) 장식
    const pTop = toWorld(gr - sr * 0.10, 0, yPeak);
    addBox(buckets, pTop[0] - 0.16, pTop[0] + 0.16, yPeak, topH, pTop[2] - 0.14, pTop[2] + 0.14, '#343a42', 0);
    // 내림마루 위 잡상 장식 (소형 기와상)
    if (addJapsang) {
      for (const side of [-1, 1]) {
        const js = side * slopeHalf * 0.68;
        const jy = roofY(gr, Math.abs(js));
        const jp = toWorld(gr, js, jy);
        addPillar(buckets, jp[0] - 0.10, jp[0] + 0.10, jy + 0.04, jy + 0.34, jp[2] - 0.10, jp[2] + 0.10, '#444b54', 0);
      }
    }
  }
}

// 팔작 기와지붕 생성기 (지붕 곡선, 합각면, 내림마루, 추녀마루, 용마루, 처마 막새 및 야간 처마 조명)
function addPaljakRoof(buckets, {
  cx = 0, cz = 0, eaveX, eaveZ, ridgeX, eaveH, ridgeH, topH,
  eaveLift = 0.50, ridgeLift = 0.18, xSegs = 4, zSegs = 3,
  gableSplit = 0.44, glowHex = '#f5d48a', addGlow = true,
  gableHex = '#dfd9cb',
}) {
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };
  const roofY = (lx, lzAbs) => {
    const uz = Math.min(1, lzAbs / eaveZ);
    const ux = Math.min(1, Math.abs(lx) / eaveX);
    const rh = ridgeH + ridgeLift * Math.pow(Math.min(1, Math.abs(lx) / ridgeX), 2);
    const eh = eaveH + eaveLift * ux * ux;
    const slope = Math.pow(1 - uz, 1.44);
    return eh + (rh - eh) * slope;
  };

  for (let iz = 0; iz < zSegs; iz++) {
    const t0 = iz / zSegs;
    const t1 = (iz + 1) / zSegs;
    const z0 = t0 * eaveZ;
    const z1 = t1 * eaveZ;
    const halfSpan = t => (t < gableSplit ? ridgeX : ridgeX + ((t - gableSplit) / (1 - gableSplit)) * (eaveX - ridgeX));
    const hs0 = halfSpan(t0);
    const hs1 = halfSpan(t1);
    for (let ix = 0; ix < xSegs; ix++) {
      const u0 = -1 + (ix / xSegs) * 2;
      const u1 = -1 + ((ix + 1) / xSegs) * 2;
      const x00 = u0 * hs0, x10 = u1 * hs0;
      const x01 = u0 * hs1, x11 = u1 * hs1;
      const y00 = roofY(x00, z0), y10 = roofY(x10, z0);
      const y01 = roofY(x01, z1), y11 = roofY(x11, z1);
      const tileHex = (ix + iz) % 2 === 0 ? '#343a42' : '#3e454e';
      pushQuad([cx + x01, y01, cz + z1], [cx + x00, y00, cz + z0], [cx + x10, y10, cz + z0], [cx + x11, y11, cz + z1], tileHex, 0);
      pushQuad([cx + x11, y11, cz - z1], [cx + x10, y10, cz - z0], [cx + x00, y00, cz - z0], [cx + x01, y01, cz - z1], tileHex, 0);
    }
  }

  const sideZ0 = gableSplit * eaveZ;
  for (const sx of [-1, 1]) {
    const x0 = sx * ridgeX;
    const x1 = sx * eaveX;
    for (let j = 0; j < 2; j++) {
      const v0 = -1 + (j / 2) * 2;
      const v1 = -1 + ((j + 1) / 2) * 2;
      const z00 = v0 * sideZ0, z10 = v1 * sideZ0;
      const z01 = v0 * eaveZ, z11 = v1 * eaveZ;
      const y0 = roofY(x0, sideZ0);
      const y1 = roofY(x1, eaveZ);
      const tileHex = j % 2 === 0 ? '#363c44' : '#404750';
      if (sx > 0) {
        pushQuad([cx + x1, y1, cz + z01], [cx + x0, y0, cz + z00], [cx + x0, y0, cz + z10], [cx + x1, y1, cz + z11], tileHex, 0);
      } else {
        pushQuad([cx + x1, y1, cz + z11], [cx + x0, y0, cz + z10], [cx + x0, y0, cz + z00], [cx + x1, y1, cz + z01], tileHex, 0);
      }
    }
    const gx = sx * ridgeX;
    const yPeak = roofY(gx, 0);
    const yShoulder = roofY(gx, sideZ0);
    const gablePts = sx > 0
      ? [[cx + gx, yShoulder, cz - sideZ0], [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz + sideZ0]]
      : [[cx + gx, yShoulder, cz + sideZ0], [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz - sideZ0]];
    buckets[0].push([gablePts, null, new Color(gableHex).toArray()]);
    addStrut(buckets, [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz + sideZ0], 0.11, '#272c33', 0);
    addStrut(buckets, [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz - sideZ0], 0.11, '#272c33', 0);
    addStrut(buckets, [cx + gx, yShoulder, cz + sideZ0], [cx + sx * eaveX, roofY(sx * eaveX, eaveZ), cz + eaveZ], 0.13, '#252a30', 0);
    addStrut(buckets, [cx + gx, yShoulder, cz - sideZ0], [cx + sx * eaveX, roofY(sx * eaveX, eaveZ), cz - eaveZ], 0.13, '#252a30', 0);
  }

  for (let ix = 0; ix < xSegs; ix++) {
    const lx0 = -eaveX + (ix / xSegs) * (eaveX * 2);
    const lx1 = -eaveX + ((ix + 1) / xSegs) * (eaveX * 2);
    const y0 = roofY(lx0, eaveZ), y1 = roofY(lx1, eaveZ);
    pushQuad([cx + lx0, y0 - 0.22, cz + eaveZ], [cx + lx0, y0, cz + eaveZ], [cx + lx1, y1, cz + eaveZ], [cx + lx1, y1 - 0.22, cz + eaveZ], '#dad5ca', 0);
    pushQuad([cx + lx1, y1 - 0.22, cz - eaveZ], [cx + lx1, y1, cz - eaveZ], [cx + lx0, y0, cz - eaveZ], [cx + lx0, y0 - 0.22, cz - eaveZ], '#cec9be', 0);
    if (addGlow) {
      pushQuad([cx + lx0, y0 - 0.36, cz + eaveZ - 0.22], [cx + lx0, y0 - 0.20, cz + eaveZ - 0.22], [cx + lx1, y1 - 0.20, cz + eaveZ - 0.22], [cx + lx1, y1 - 0.36, cz + eaveZ - 0.22], glowHex, 1);
      pushQuad([cx + lx1, y1 - 0.36, cz - eaveZ + 0.22], [cx + lx1, y1 - 0.20, cz - eaveZ + 0.22], [cx + lx0, y0 - 0.20, cz - eaveZ + 0.22], [cx + lx0, y0 - 0.36, cz - eaveZ + 0.22], glowHex, 1);
    }
  }
  for (const sx of [-1, 1]) {
    const ye = roofY(sx * eaveX, eaveZ);
    if (sx > 0) {
      pushQuad([cx + eaveX, ye - 0.22, cz + eaveZ], [cx + eaveX, ye, cz + eaveZ], [cx + eaveX, ye, cz - eaveZ], [cx + eaveX, ye - 0.22, cz - eaveZ], '#d4cfc4', 0);
      if (addGlow) pushQuad([cx + eaveX - 0.22, ye - 0.36, cz + eaveZ - 0.24], [cx + eaveX - 0.22, ye - 0.20, cz + eaveZ - 0.24], [cx + eaveX - 0.22, ye - 0.20, cz - eaveZ + 0.24], [cx + eaveX - 0.22, ye - 0.36, cz - eaveZ + 0.24], glowHex, 1);
    } else {
      pushQuad([cx - eaveX, ye - 0.22, cz - eaveZ], [cx - eaveX, ye, cz - eaveZ], [cx - eaveX, ye, cz + eaveZ], [cx - eaveX, ye - 0.22, cz + eaveZ], '#d4cfc4', 0);
      if (addGlow) pushQuad([cx - eaveX + 0.22, ye - 0.36, cz - eaveZ + 0.24], [cx - eaveX + 0.22, ye - 0.20, cz - eaveZ + 0.24], [cx - eaveX + 0.22, ye - 0.20, cz + eaveZ - 0.24], [cx - eaveX + 0.22, ye - 0.36, cz + eaveZ - 0.24], glowHex, 1);
    }
  }

  for (let i = 0; i < 2; i++) {
    const lx0 = -ridgeX + (i / 2) * (ridgeX * 2);
    const lx1 = -ridgeX + ((i + 1) / 2) * (ridgeX * 2);
    addStrut(buckets, [cx + lx0, roofY(lx0, 0), cz], [cx + lx1, roofY(lx1, 0), cz], 0.14, '#262b32', 0);
  }
  for (const sx of [-1, 1]) {
    const lx = sx * (ridgeX - 0.08);
    const base = roofY(lx, 0);
    addBox(buckets, cx + lx - 0.14, cx + lx + 0.14, base, topH, cz - 0.11, cz + 0.11, '#363b42', 0);
  }
}

// 1. 여주 세종대왕릉 영릉 정자각 (사적 제195호, 유네스코 세계유산 조선왕릉, 폭 17m x 15m, 높이 9.4m)
async function buildYeongneungJeongjagak() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 화강암 장대석 월대 기단 (y: 0.0 ~ 1.48m)
  // 하단 지대석 및 기단 본체 (정전부 + 배위청부 일체형 월대)
  addBox(buckets, -7.85, 7.85, 0.0, 0.56, -5.65, 4.75, '#9d978c', 0);
  addBox(buckets, -7.50, 7.50, 0.56, 1.32, -5.30, 4.42, '#b4aea2', 0);
  addBox(buckets, -7.65, 7.65, 1.32, 1.48, -5.44, 4.56, '#cac4b8', 0);

  // 동입서출(東入西出) 왕릉 제향 돌계단: 전면 동/서 계단 2조 + 신도(신향로) 중앙 박석
  const stairCenters = [-4.20, 4.20];
  for (const sx of stairCenters) {
    for (let s = 0; s < 3; s++) {
      const y0 = (s / 3) * 1.44;
      const y1 = ((s + 1) / 3) * 1.44;
      const z0 = 4.46 + (2 - s) * 0.48;
      const z1 = 4.46 + (3 - s) * 0.48;
      addBox(buckets, sx - 1.05, sx + 1.05, y0, y1, z0, z1, s % 2 === 0 ? '#c3bdb1' : '#b2aca0', 0);
    }
    for (const side of [-1, 1]) {
      const x0 = sx + side * 1.05;
      const x1 = sx + side * 1.29;
      addBox(buckets, Math.min(x0, x1), Math.max(x0, x1), 0.0, 1.36, 4.46, 5.90, '#a49e92', 0);
    }
  }
  // 전면 중앙 신도(참도) 화강암 박석 포장 (배위청 앞 ~ 홍살문 진입로)
  addBox(buckets, -1.35, 1.35, 0.0, 0.14, 4.56, 7.45, '#b8b2a6', 0);
  addBox(buckets, -0.58, 0.58, 0.14, 0.22, 4.56, 7.45, '#cbc5b9', 0);

  // 후면(-Z) 중앙 왕릉 능침 방향 돌계단
  for (let s = 0; s < 3; s++) {
    const y0 = (s / 3) * 1.44;
    const y1 = ((s + 1) / 3) * 1.44;
    const z1 = -5.34 - (2 - s) * 0.46;
    const z0 = -5.34 - (3 - s) * 0.46;
    addBox(buckets, -1.15, 1.15, y0, y1, z0, z1, s % 2 === 0 ? '#c1bbb0' : '#b0aaa0', 0);
  }

  // 월대 전면 경건한 야간 문화재 조명 띠
  pushQuad([-7.1, 0.96, 4.48], [-7.1, 1.12, 4.48], [-5.5, 1.12, 4.48], [-5.5, 0.96, 4.48], '#f3d184', 1);
  pushQuad([5.5, 0.96, 4.48], [5.5, 1.12, 4.48], [7.1, 1.12, 4.48], [7.1, 0.96, 4.48], '#f3d184', 1);

  // 2) 丁자형(T자형) 붉은 기둥 목조 전각: 정전(후면 횡방향 3칸) + 배위청(전면 종방향 돌출 2칸)
  // 정전 본체 (x: -6.10..6.10, z: -4.25..-0.15, y: 1.48..4.82m)
  addBox(buckets, -5.92, 5.92, 1.48, 4.78, -4.10, -0.32, '#e8e2d5', 0);
  // 배위청(전퇴) 돌출 본체 (x: -2.35..2.35, z: -0.32..3.72, y: 1.48..4.54m)
  addBox(buckets, -2.22, 2.22, 1.48, 1.88, -0.32, 3.82, '#7d5a3e', 0);
  addBox(buckets, -2.14, 2.14, 1.88, 4.50, -0.32, 3.45, '#e6e0d2', 0);

  // 정전 외곽 화강암 초석 및 붉은 기둥
  const mainXs = [-6.02, -2.25, 2.25, 6.02];
  const mainZs = [-4.16, -2.20, -0.24];
  for (let ix = 0; ix < mainXs.length; ix++) {
    for (let iz = 0; iz < mainZs.length; iz++) {
      const isPerimeter = ix === 0 || ix === mainXs.length - 1 || iz === 0 || iz === mainZs.length - 1;
      if (!isPerimeter) continue;
      const cx = mainXs[ix], cz = mainZs[iz];
      addPillar(buckets, cx - 0.25, cx + 0.25, 1.48, 1.78, cz - 0.25, cz + 0.25, '#c2bcb0', 0);
      addPillar(buckets, cx - 0.17, cx + 0.17, 1.76, 4.78, cz - 0.17, cz + 0.17, '#8e3226');
    }
  }

  // 배위청(전면 돌출 T자 날개) 화강암 초석 및 붉은 기둥
  const wingXs = [-2.25, 2.25];
  const wingZs = [1.70, 3.64];
  for (const cx of wingXs) {
    for (const cz of wingZs) {
      addPillar(buckets, cx - 0.24, cx + 0.24, 1.48, 1.78, cz - 0.24, cz + 0.24, '#c2bcb0', 0);
      addPillar(buckets, cx - 0.16, cx + 0.16, 1.76, 4.52, cz - 0.16, cz + 0.16, '#8e3226');
    }
  }

  // 3) 전통 목조 격자 창호문 및 경건한 제향 전각 야간 조명
  // 배위청 전면 중앙 격자 출입문 (z: 3.49)
  pushQuad([-1.68, 1.94, 3.49], [-1.68, 4.18, 3.49], [1.68, 4.18, 3.49], [1.68, 1.94, 3.49], '#f7dc98', 1);
  for (const vx of [-0.56, 0.0, 0.56]) {
    pushQuad([vx - 0.04, 1.92, 3.53], [vx - 0.04, 4.20, 3.53], [vx + 0.04, 4.20, 3.53], [vx + 0.04, 1.92, 3.53], '#583424', 0);
  }
  for (const hy of [2.56, 3.12, 3.66]) {
    pushQuad([-1.70, hy - 0.035, 3.53], [-1.70, hy + 0.035, 3.53], [1.70, hy + 0.035, 3.53], [1.70, hy - 0.035, 3.53], '#753326', 0);
  }
  // 배위청 좌우 측면 격자창
  pushQuad([2.18, 2.22, 3.15], [2.18, 3.96, 3.15], [2.18, 3.96, 0.40], [2.18, 2.22, 0.40], '#efd08a', 1);
  pushQuad([2.21, 2.22, 1.81], [2.21, 3.96, 1.81], [2.21, 3.96, 1.73], [2.21, 2.22, 1.73], '#583424', 0);
  pushQuad([-2.18, 2.22, 0.40], [-2.18, 3.96, 0.40], [-2.18, 3.96, 3.15], [-2.18, 2.22, 3.15], '#efd08a', 1);
  pushQuad([-2.21, 2.22, 1.73], [-2.21, 3.96, 1.73], [-2.21, 3.96, 1.81], [-2.21, 2.22, 1.81], '#583424', 0);

  // 정전 좌우 전면 창호 (배위청 양옆)
  for (const [x0, x1] of [[-5.55, -2.72], [2.72, 5.55]]) {
    const xm = (x0 + x1) * 0.5;
    pushQuad([x0, 2.15, -0.28], [x0, 4.18, -0.28], [x1, 4.18, -0.28], [x1, 2.15, -0.28], '#f1d38c', 1);
    pushQuad([xm - 0.04, 2.13, -0.24], [xm - 0.04, 4.20, -0.24], [xm + 0.04, 4.20, -0.24], [xm + 0.04, 2.13, -0.24], '#583424', 0);
    pushQuad([x0, 3.12, -0.24], [x0, 3.20, -0.24], [x1, 3.20, -0.24], [x1, 3.12, -0.24], '#753326', 0);
  }
  // 정전 후면 중앙 영좌 격자문
  pushQuad([1.75, 2.08, -4.14], [1.75, 4.12, -4.14], [-1.75, 4.12, -4.14], [-1.75, 2.08, -4.14], '#eccb82', 1);
  pushQuad([0.04, 2.08, -4.18], [0.04, 4.12, -4.18], [-0.04, 4.12, -4.18], [-0.04, 2.08, -4.18], '#583424', 0);

  // 4) 단청 공포 띠 (정전 + 배위청 창방, 청록 평방, 익공 공포, 도리)
  // 정전 단청 공포
  addBox(buckets, -6.28, 6.28, 4.66, 4.86, -4.38, -0.02, '#8b3226', 0);
  addBox(buckets, -6.48, 6.48, 4.86, 5.04, -4.56, 0.14, '#3d6d59', 0);
  for (const bx of [-6.02, -2.25, 2.25, 6.02]) {
    addPillar(buckets, bx - 0.18, bx + 0.18, 5.02, 5.26, -4.64, -4.22, '#497761');
    addPillar(buckets, bx - 0.18, bx + 0.18, 5.02, 5.26, -0.18, 0.24, '#9b3c2d');
  }
  addBox(buckets, -6.68, 6.68, 5.22, 5.38, -4.72, 0.30, '#5a3927', 0);

  // 배위청 단청 공포
  addBox(buckets, -2.48, 2.48, 4.40, 4.58, -0.10, 3.92, '#8b3226', 0);
  addBox(buckets, -2.66, 2.66, 4.58, 4.74, -0.10, 4.08, '#3d6d59', 0);
  addBox(buckets, -2.82, 2.82, 4.74, 4.90, -0.10, 4.24, '#5a3927', 0);

  // 5) 교차 맞배 기와지붕 (丁자형 정전 주지붕 + 배위청 교차 지붕, 높이 9.40m)
  // 정전 주 맞배지붕 (X축 용마루, 폭 15.8m x 깊이 6.4m)
  addMatbaeRoof(buckets, {
    cx: 0,
    cz: -2.20,
    ridgeHalf: 7.90,
    slopeHalf: 3.20,
    eaveH: 5.30,
    ridgeH: 8.84,
    topH: 9.40,
    axis: 'x',
    ridgeLift: 0.18,
    eaveLift: 0.24,
    rSegs: 3,
    sSegs: 2,
    glowHex: '#f5d488',
    gableHex: '#e2dcd0',
    capPos: true,
    capNeg: true,
    addJapsang: true,
  });

  // 배위청 교차 맞배지붕 (Z축 용마루, 폭 7.3m x 길이 6.6m, 정전 지붕에 직교 결합)
  addMatbaeRoof(buckets, {
    cx: 0,
    cz: 1.65,
    ridgeHalf: 3.30,
    slopeHalf: 3.65,
    eaveH: 4.86,
    ridgeH: 7.72,
    topH: 8.16,
    axis: 'z',
    ridgeLift: 0.12,
    eaveLift: 0.18,
    rSegs: 2,
    sSegs: 2,
    glowHex: '#f5d488',
    gableHex: '#e2dcd0',
    capPos: true,
    capNeg: false,
    addJapsang: true,
  });

  // 6) 전면 진입로 홍살문 (z = 6.95m, 왕릉 신성 영역을 알리는 붉은 살문)
  const hsmZ = 6.95;
  for (const sx of [-1, 1]) {
    const px = sx * 2.25;
    // 화강암 지주석
    addBox(buckets, px - 0.30, px + 0.30, 0.0, 0.72, hsmZ - 0.30, hsmZ + 0.30, '#bab4a8', 0);
    // 붉은 주 기둥
    addPillar(buckets, px - 0.16, px + 0.16, 0.70, 5.55, hsmZ - 0.16, hsmZ + 0.16, '#a32e24');
  }
  // 상단 2단 붉은 가로장(방목)
  addBox(buckets, -2.85, 2.85, 4.45, 4.68, hsmZ - 0.13, hsmZ + 0.13, '#a32e24', 0);
  addBox(buckets, -2.95, 2.95, 5.22, 5.44, hsmZ - 0.14, hsmZ + 0.14, '#a32e24', 0);
  // 붉은 수직 화살살(살) 5개
  for (let i = 0; i < 5; i++) {
    const sx = -1.60 + (i / 4) * 3.20;
    addPillar(buckets, sx - 0.06, sx + 0.06, 4.66, 5.88, hsmZ - 0.06, hsmZ + 0.06, '#b03328');
  }
  // 중앙 태극 문양 원판 (삼태극 액센트)
  addBox(buckets, -0.34, 0.34, 4.64, 5.24, hsmZ - 0.18, hsmZ + 0.18, '#c89e4c', 0);
  pushQuad([-0.22, 4.74, hsmZ + 0.20], [-0.22, 5.14, hsmZ + 0.20], [0.22, 5.14, hsmZ + 0.20], [0.22, 4.74, hsmZ + 0.20], '#30578a', 0);
  pushQuad([-0.22, 4.74, hsmZ + 0.22], [-0.22, 4.94, hsmZ + 0.22], [0.22, 4.94, hsmZ + 0.22], [0.22, 4.74, hsmZ + 0.22], '#b6342a', 0);

  await exportBuckets(
    buckets,
    ['YeojuYeongneungJeongjagak_panel', 'YeojuYeongneungJeongjagak_glow'],
    [0.72, 0.56, 0.28],
    'public/models/heroes/yeoju-yeongneung-jeongjagak.glb',
    { rough: 0.72, metal: 0.05 }
  );
  console.log('Generated public/models/heroes/yeoju-yeongneung-jeongjagak.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// Dasan Chodang has its own generator: scripts/gen-gangjin-dasanchodang.mjs

await buildYeongneungJeongjagak();
