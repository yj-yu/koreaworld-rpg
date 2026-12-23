// 충남 예산 수덕사 대웅전 (제주 삼성혈은 scripts/gen-jeju-samseonghyeol.mjs).
// 예산 수덕사 대웅전: 충남 예산군, 국보 제49호, 폭 약 14.5m x 10.5m, 높이 약 10.8m (높은 화강암 장대석 기단과 중앙 돌계단, 1308년 고려 정면 3칸 측면 4칸 주심포 목조 불전, 배흘림기둥, 측면 백회벽에 드러난 고려식 노출 가구 보와 대공, 주심포 공포, 전통 격자 분합문과 야간 은은한 불전 조명, 가파르고 시원한 맞배 기와지붕과 박공판).
// 치수, 외벽 비례, 창호 구성, 공포와 야간 조명은 공개 문화재 정보에 맞춘 추정(est, approxFacade, approxDims).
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
      .setRoughnessFactor(lit ? 0.30 : (matOpts.rough ?? 0.70))
      .setMetallicFactor(lit ? 0.05 : (matOpts.metal ?? 0.06))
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

// 고려식 배흘림기둥 (하부에서 1/3 지점까지 살짝 불룩해지다 상부로 좁아지는 목조 기둥)
function addEntasisPillar(buckets, cx, cz, y0, y1, rBase, rMid, rTop, hex) {
  const c = new Color(hex).toArray();
  const ym = y0 + (y1 - y0) * 0.34;
  const ring = (y, r) => [
    [cx - r, y, cz + r],
    [cx + r, y, cz + r],
    [cx + r, y, cz - r],
    [cx - r, y, cz - r],
  ];
  const r0 = ring(y0, rBase);
  const r1 = ring(ym, rMid);
  const r2 = ring(y1, rTop);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    buckets[0].push([[r0[i], r1[i], r1[j], r0[j]], null, c]);
    buckets[0].push([[r1[i], r2[i], r2[j], r1[j]], null, c]);
  }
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

// 맞배 기와지붕 생성기 (가파른 전면/후면 곡선 지붕, 양측 박공판과 내림마루, 용마루, 처마 막새 및 야간 처마 조명)
function addMatbaeRoof(buckets, {
  cx = 0, cz = 0, eaveX, eaveZ, eaveH, ridgeH, topH,
  eaveLift = 0.24, ridgeLift = 0.16, xSegs = 4, zSegs = 4,
  glowHex = '#f4d186', addGlow = true,
}) {
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };
  const roofY = (lx, lzAbs) => {
    const uz = Math.min(1, lzAbs / eaveZ);
    const ux = Math.min(1, Math.abs(lx) / eaveX);
    const rh = ridgeH + ridgeLift * ux * ux;
    const eh = eaveH + eaveLift * ux * ux;
    const slope = Math.pow(1 - uz, 1.38);
    return eh + (rh - eh) * slope;
  };

  // 전면(+Z) 및 후면(-Z) 경사 기와지붕
  for (let iz = 0; iz < zSegs; iz++) {
    const z0 = (iz / zSegs) * eaveZ;
    const z1 = ((iz + 1) / zSegs) * eaveZ;
    for (let ix = 0; ix < xSegs; ix++) {
      const x0 = -eaveX + (ix / xSegs) * (eaveX * 2);
      const x1 = -eaveX + ((ix + 1) / xSegs) * (eaveX * 2);
      const y00 = roofY(x0, z0), y10 = roofY(x1, z0);
      const y01 = roofY(x0, z1), y11 = roofY(x1, z1);
      const tileHex = (ix + iz) % 2 === 0 ? '#333941' : '#3d444d';
      pushQuad([cx + x0, y01, cz + z1], [cx + x0, y00, cz + z0], [cx + x1, y10, cz + z0], [cx + x1, y11, cz + z1], tileHex, 0);
      pushQuad([cx + x1, y11, cz - z1], [cx + x1, y10, cz - z0], [cx + x0, y00, cz - z0], [cx + x0, y01, cz - z1], tileHex, 0);
    }
  }

  // 양측 박공판(windboards)과 내림마루 (X = +-eaveX)
  for (const sx of [-1, 1]) {
    const gx = cx + sx * eaveX;
    for (let iz = 0; iz < zSegs; iz++) {
      const z0 = (iz / zSegs) * eaveZ;
      const z1 = ((iz + 1) / zSegs) * eaveZ;
      const y0 = roofY(sx * eaveX, z0);
      const y1 = roofY(sx * eaveX, z1);
      const boardH = 0.46;
      if (sx > 0) {
        pushQuad([gx, y1 - boardH, cz + z1], [gx, y1 + 0.04, cz + z1], [gx, y0 + 0.04, cz + z0], [gx, y0 - boardH, cz + z0], '#5a3b28', 0);
        pushQuad([gx, y0 - boardH, cz - z0], [gx, y0 + 0.04, cz - z0], [gx, y1 + 0.04, cz - z1], [gx, y1 - boardH, cz - z1], '#5a3b28', 0);
      } else {
        pushQuad([gx, y0 - boardH, cz + z0], [gx, y0 + 0.04, cz + z0], [gx, y1 + 0.04, cz + z1], [gx, y1 - boardH, cz + z1], '#5a3b28', 0);
        pushQuad([gx, y1 - boardH, cz - z1], [gx, y1 + 0.04, cz - z1], [gx, y0 + 0.04, cz - z0], [gx, y0 - boardH, cz - z0], '#5a3b28', 0);
      }
      // 내림마루 기와 띠
      addStrut(buckets, [gx, y0 + 0.08, cz + z0], [gx, y1 + 0.08, cz + z1], 0.13, '#262b31', 0);
      addStrut(buckets, [gx, y0 + 0.08, cz - z0], [gx, y1 + 0.08, cz - z1], 0.13, '#262b31', 0);
    }
  }

  // 전면/후면 처마 막새 및 야간 은은한 처마 조명
  for (let ix = 0; ix < xSegs; ix++) {
    const lx0 = -eaveX + (ix / xSegs) * (eaveX * 2);
    const lx1 = -eaveX + ((ix + 1) / xSegs) * (eaveX * 2);
    const y0 = roofY(lx0, eaveZ), y1 = roofY(lx1, eaveZ);
    pushQuad([cx + lx0, y0 - 0.26, cz + eaveZ], [cx + lx0, y0, cz + eaveZ], [cx + lx1, y1, cz + eaveZ], [cx + lx1, y1 - 0.26, cz + eaveZ], '#dad5ca', 0);
    pushQuad([cx + lx1, y1 - 0.26, cz - eaveZ], [cx + lx1, y1, cz - eaveZ], [cx + lx0, y0, cz - eaveZ], [cx + lx0, y0 - 0.26, cz - eaveZ], '#cec9be', 0);
    if (addGlow) {
      pushQuad([cx + lx0, y0 - 0.44, cz + eaveZ - 0.30], [cx + lx0, y0 - 0.24, cz + eaveZ - 0.30], [cx + lx1, y1 - 0.24, cz + eaveZ - 0.30], [cx + lx1, y1 - 0.44, cz + eaveZ - 0.30], glowHex, 1);
      pushQuad([cx + lx1, y1 - 0.44, cz - eaveZ + 0.30], [cx + lx1, y1 - 0.24, cz - eaveZ + 0.30], [cx + lx0, y0 - 0.24, cz - eaveZ + 0.30], [cx + lx0, y0 - 0.44, cz - eaveZ + 0.30], glowHex, 1);
    }
  }

  // 용마루 및 양끝 취두/망와 장식 (topH 도달)
  for (let i = 0; i < 2; i++) {
    const lx0 = -eaveX + (i / 2) * (eaveX * 2);
    const lx1 = -eaveX + ((i + 1) / 2) * (eaveX * 2);
    addStrut(buckets, [cx + lx0, roofY(lx0, 0) + 0.08, cz], [cx + lx1, roofY(lx1, 0) + 0.08, cz], 0.19, '#252a30', 0);
  }
  for (const sx of [-1, 1]) {
    const lx = sx * (eaveX - 0.12);
    const base = roofY(lx, 0);
    addBox(buckets, cx + lx - 0.18, cx + lx + 0.18, base, topH, cz - 0.15, cz + 0.15, '#343940', 0);
  }
}

// 1. 예산 수덕사 대웅전 (국보 제49호, 폭 14.5m x 10.5m, 높이 10.8m, 1308년 고려 정면 3칸 측면 4칸 주심포 맞배지붕 불전)
async function buildSudeoksaDaeungjeon() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 높은 화강암 장대석 기단과 전면 중앙 돌계단 (y: 0 ~ 1.85m)
  addBox(buckets, -6.65, 6.65, 0.0, 0.78, -4.45, 4.45, '#9d978c', 0);
  addBox(buckets, -6.22, 6.22, 0.78, 1.66, -4.02, 4.02, '#b3ada1', 0);
  addBox(buckets, -6.38, 6.38, 1.66, 1.85, -4.18, 4.18, '#c7c1b5', 0);

  // 전면(+Z) 중앙 돌계단(4단)과 소맷돌
  const stairHW = 1.45;
  for (let s = 0; s < 4; s++) {
    const y0 = (s / 4) * 1.84;
    const y1 = ((s + 1) / 4) * 1.84;
    const z0 = 4.02 + (3 - s) * 0.30;
    const z1 = 4.02 + (4 - s) * 0.30;
    addBox(buckets, -stairHW, stairHW, y0, y1, z0, z1, s % 2 === 0 ? '#c3bdb1' : '#b2aca0', 0);
  }
  for (const sx of [-1, 1]) {
    const x0 = sx * stairHW;
    const x1 = sx * (stairHW + 0.28);
    addBox(buckets, Math.min(x0, x1), Math.max(x0, x1), 0.0, 1.56, 4.02, 5.24, '#a6a094', 0);
  }

  // 기단 전면/측면 야간 은은한 상향 조명 띠
  pushQuad([-5.4, 1.44, 4.08], [-5.4, 1.62, 4.08], [-2.1, 1.62, 4.08], [-2.1, 1.44, 4.08], '#f3cf82', 1);
  pushQuad([2.1, 1.44, 4.08], [2.1, 1.62, 4.08], [5.4, 1.62, 4.08], [5.4, 1.44, 4.08], '#f3cf82', 1);
  pushQuad([6.28, 1.44, 3.2], [6.28, 1.62, 3.2], [6.28, 1.62, -3.2], [6.28, 1.44, -3.2], '#ecc87c', 1);
  pushQuad([-6.28, 1.44, -3.2], [-6.28, 1.62, -3.2], [-6.28, 1.62, 3.2], [-6.28, 1.44, 3.2], '#ecc87c', 1);

  // 2) 정면 3칸 측면 4칸 고려 목조 불전: 배흘림기둥, 백회벽, 주심포 공포 (y: 1.85 ~ 6.12m)
  const colXs = [-5.1, -1.7, 1.7, 5.1];
  const colZs = [-3.4, -1.7, 0.0, 1.7, 3.4];

  // 초석띠 및 본체 백회벽
  addBox(buckets, -5.32, 5.32, 1.85, 2.08, -3.62, 3.62, '#c5bfb3', 0);
  addBox(buckets, -4.98, 4.98, 1.85, 5.64, -3.28, 3.28, '#e6e0d4', 0);

  // 외곽 배흘림기둥 및 기둥 상단 주심포 공포 (기둥 위에만 놓이는 고려 주심포 특징)
  for (let ix = 0; ix < colXs.length; ix++) {
    for (let iz = 0; iz < colZs.length; iz++) {
      const isPerimeter = ix === 0 || ix === colXs.length - 1 || iz === 0 || iz === colZs.length - 1;
      if (!isPerimeter) continue;
      const cx = colXs[ix], cz = colZs[iz];
      addEntasisPillar(buckets, cx, cz, 2.05, 5.54, 0.20, 0.25, 0.18, '#6f4c36');
      // 주심포 공포 묶음 (주두, 첨차, 소로)
      addPillar(buckets, cx - 0.36, cx + 0.36, 5.54, 5.96, cz - 0.36, cz + 0.36, '#5a6a57');
    }
  }

  // 창방 및 처마 도리 띠
  addBox(buckets, -5.36, 5.36, 5.42, 5.66, -3.66, 3.66, '#7c4532', 0);
  addBox(buckets, -5.58, 5.58, 5.94, 6.16, -3.88, 3.88, '#5b3d2a', 0);

  // 3) 수덕사 대웅전의 상징: 양측 박공벽 백회면과 노출된 기하학적 고려 목조 가구 (대들보, 중보, 종보, 우미량, 대공)
  const addGableBeam = (sx, x, z0, y0, z1, y1, halfW, hex) => {
    const dz = z1 - z0, dy = y1 - y0;
    const len = Math.hypot(dz, dy);
    if (len < 1e-4) return;
    const nz = (-dy / len) * halfW, ny = (dz / len) * halfW;
    const a = [x, y0 - ny, z0 - nz];
    const b = [x, y0 + ny, z0 + nz];
    const c = [x, y1 + ny, z1 + nz];
    const d = [x, y1 - ny, z1 - nz];
    if (sx > 0) pushQuad(a, b, c, d, hex, 0);
    else pushQuad(d, c, b, a, hex, 0);
  };
  for (const sx of [-1, 1]) {
    const wx = sx * 4.98;
    const tx = sx * 5.03;
    // 삼각형 백회 박공벽 (y: 5.64 ~ 10.22, z: -3.45 ~ 3.45)
    const gablePts = sx > 0
      ? [[wx, 5.64, -3.45], [wx, 10.22, 0], [wx, 5.64, 3.45]]
      : [[wx, 5.64, 3.45], [wx, 10.22, 0], [wx, 5.64, -3.45]];
    buckets[0].push([gablePts, null, new Color('#e6e0d4').toArray()]);

    // 수평 노출 보 (창방, 대들보, 중보, 종보)
    addGableBeam(sx, tx, -3.45, 5.68, 3.45, 5.68, 0.13, '#583b28');
    addGableBeam(sx, tx, -2.55, 6.96, 2.55, 6.96, 0.12, '#583b28');
    addGableBeam(sx, tx, -1.60, 8.20, 1.60, 8.20, 0.11, '#583b28');
    addGableBeam(sx, tx, -0.78, 9.25, 0.78, 9.25, 0.10, '#583b28');

    // 수직 노출 대공(포대공) 및 우미량 사선 가구
    addGableBeam(sx, tx, -1.70, 5.66, -1.70, 6.96, 0.11, '#5e3f2b');
    addGableBeam(sx, tx, 1.70, 5.66, 1.70, 6.96, 0.11, '#5e3f2b');
    addGableBeam(sx, tx, -1.15, 6.96, -1.15, 8.20, 0.10, '#5e3f2b');
    addGableBeam(sx, tx, 1.15, 6.96, 1.15, 8.20, 0.10, '#5e3f2b');
    addGableBeam(sx, tx, 0.0, 8.20, 0.0, 10.12, 0.11, '#5e3f2b');
    // 대각선 우미량(곡선 보조보 표현)
    addGableBeam(sx, tx, -3.30, 5.72, -1.75, 6.94, 0.09, '#6a4731');
    addGableBeam(sx, tx, 3.30, 5.72, 1.75, 6.94, 0.09, '#6a4731');
    addGableBeam(sx, tx, -2.40, 7.00, -1.20, 8.18, 0.08, '#6a4731');
    addGableBeam(sx, tx, 2.40, 7.00, 1.20, 8.18, 0.08, '#6a4731');
  }

  // 4) 전면(+Z) 3칸 전통 격자 분합문과 야간 은은한 불전 발광, 후면 중앙 문
  for (let i = 0; i < 3; i++) {
    const x0 = colXs[i] + 0.30;
    const x1 = colXs[i + 1] - 0.30;
    const xm = (x0 + x1) * 0.5;
    const yLo = 2.24;
    const yHi = 5.06;
    const ym = (yLo + yHi) * 0.5;
    pushQuad([x0, yLo, 3.33], [x0, yHi, 3.33], [x1, yHi, 3.33], [x1, yLo, 3.33], i === 1 ? '#f7d88f' : '#ecc980', 1);
    // 목조 문틀 및 격자 살대
    pushQuad([xm - 0.05, yLo - 0.02, 3.37], [xm - 0.05, yHi + 0.02, 3.37], [xm + 0.05, yHi + 0.02, 3.37], [xm + 0.05, yLo - 0.02, 3.37], '#4b3020', 0);
    pushQuad([x0, ym - 0.05, 3.37], [x0, ym + 0.05, 3.37], [x1, ym + 0.05, 3.37], [x1, ym - 0.05, 3.37], '#4b3020', 0);
    pushQuad([x0, yLo + 0.56, 3.37], [x0, yLo + 0.66, 3.37], [x1, yLo + 0.66, 3.37], [x1, yLo + 0.56, 3.37], '#4b3020', 0);
    if (i === 1) {
      pushQuad([x1, 2.28, -3.33], [x1, 4.98, -3.33], [x0, 4.98, -3.33], [x0, 2.28, -3.33], '#e8c47a', 1);
      pushQuad([xm + 0.05, 2.26, -3.37], [xm + 0.05, 5.00, -3.37], [xm - 0.05, 5.00, -3.37], [xm - 0.05, 2.26, -3.37], '#4b3020', 0);
    }
  }

  // 5) 가파르고 시원한 맞배 기와지붕과 박공판 (폭 14.5m x 10.5m, 높이 10.80m)
  addMatbaeRoof(buckets, {
    eaveX: 7.25,
    eaveZ: 5.25,
    eaveH: 6.08,
    ridgeH: 10.32,
    topH: 10.80,
    eaveLift: 0.24,
    ridgeLift: 0.16,
    xSegs: 4,
    zSegs: 3,
    glowHex: '#f5d287',
  });

  await exportBuckets(
    buckets,
    ['YesanSudeoksaDaeungjeon_panel', 'YesanSudeoksaDaeungjeon_glow'],
    [0.72, 0.56, 0.28],
    'public/models/heroes/yesan-sudeoksa-daeungjeon.glb',
    { rough: 0.68, metal: 0.05 }
  );
  console.log('Generated public/models/heroes/yesan-sudeoksa-daeungjeon.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 제주 삼성혈: scripts/gen-jeju-samseonghyeol.mjs

await buildSudeoksaDaeungjeon();
