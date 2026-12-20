// 삼보사찰 대표 문화유산 랜드마크 2종 (불보사찰 양산 통도사 대웅전 및 금강계단, 승보사찰 순천 송광사 대웅보전).
import {buildSansaHall} from './lib/sansa-halls.mjs';
// 순천 송광사 대웅보전: 전남 순천시, 폭 약 24m x 16m, 높이 약 13.2m (화강암 석축 기단과 중앙 및 좌우 돌계단, 네 모서리가 안으로 들어간 아자형(亞字形) 평면 목조 불전, 붉은 기둥과 다포 단청 공포, 꽃살 분합문과 야간 불전 조명, 웅장하게 치켜올린 대형 팔작 기와지붕과 전후면 교차 합각).
// 치수, 외벽 비례, 기단, 공포, 창호와 야간 조명은 공개 문화재 정보에 맞춘 추정(est, approxFacade, approxDims).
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
      .setRoughnessFactor(lit ? 0.30 : (matOpts.rough ?? 0.68))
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

function addTaperedBox(buckets, bx0, bx1, bz0, bz1, tx0, tx1, tz0, tz1, y0, y1, hex, topCap = true) {
  const c = new Color(hex).toArray();
  const q = (a, b, d, e) => buckets[0].push([[a, b, d, e], null, c]);
  q([bx0, y0, bz1], [tx0, y1, tz1], [tx1, y1, tz1], [bx1, y0, bz1]);
  q([bx1, y0, bz0], [tx1, y1, tz0], [tx0, y1, tz0], [bx0, y0, bz0]);
  q([bx1, y0, bz1], [tx1, y1, tz1], [tx1, y1, tz0], [bx1, y0, bz0]);
  q([bx0, y0, bz0], [tx0, y1, tz0], [tx0, y1, tz1], [bx0, y0, bz1]);
  if (topCap) q([tx0, y1, tz1], [tx0, y1, tz0], [tx1, y1, tz0], [tx1, y1, tz1]);
}

function addOctPrism(buckets, cx, cz, rBot, rTop, y0, y1, hex, topCap = true) {
  const c = new Color(hex).toArray();
  const segs = 8;
  const bot = [], top = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2 + Math.PI / segs;
    bot.push([cx + Math.cos(a) * rBot, y0, cz + Math.sin(a) * rBot]);
    top.push([cx + Math.cos(a) * rTop, y1, cz + Math.sin(a) * rTop]);
  }
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs;
    buckets[0].push([[bot[i], top[i], top[j], bot[j]], null, c]);
  }
  if (topCap && rTop > 1e-4) {
    const center = [cx, y1, cz];
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      buckets[0].push([[top[i], center, top[j]], [0, 1, 0], c]);
    }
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

function addPilaster(buckets, cx, cz, xSide, zSide, py0, py1, hw, hex) {
  const c = new Color(hex).toArray();
  const q = (a, b, d, e) => buckets[0].push([[a, b, d, e], null, c]);
  const x0 = cx - hw, x1 = cx + hw, z0 = cz - hw, z1 = cz + hw;
  if (zSide >= 0) q([x0, py0, z1], [x0, py1, z1], [x1, py1, z1], [x1, py0, z1]);
  if (zSide <= 0) q([x1, py0, z0], [x1, py1, z0], [x0, py1, z0], [x0, py0, z0]);
  if (xSide >= 0) q([x1, py0, z1], [x1, py1, z1], [x1, py1, z0], [x1, py0, z0]);
  if (xSide <= 0) q([x0, py0, z0], [x0, py1, z0], [x0, py1, z1], [x0, py0, z1]);
}

// 팔작 기와지붕 생성기 (회전 각도 rot90 지원: false면 동서 용마루, true면 남북 교차 용마루)
function addPaljakRoof(buckets, {
  cx = 0, cz = 0, eaveX, eaveZ, ridgeX, eaveH, ridgeH, topH,
  eaveLift = 0.56, ridgeLift = 0.24, xSegs = 4, zSegs = 2,
  gableSplit = 0.44, glowHex = '#f6d486', addGlow = true,
  gableHex = '#dfd9cb', rot90 = false,
}) {
  const xf = p => (rot90 ? [cx + p[2], p[1], cz - p[0]] : [cx + p[0], p[1], cz + p[2]]);
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[xf(a), xf(b), xf(c), xf(d)], null, new Color(hex).toArray()]);
  };
  const pushTri = (a, b, c, hex, lit = 0) => {
    buckets[lit].push([[xf(a), xf(b), xf(c)], null, new Color(hex).toArray()]);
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
      pushQuad([x01, y01, z1], [x00, y00, z0], [x10, y10, z0], [x11, y11, z1], tileHex, 0);
      pushQuad([x11, y11, -z1], [x10, y10, -z0], [x00, y00, -z0], [x01, y01, -z1], tileHex, 0);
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
        pushQuad([x1, y1, z01], [x0, y0, z00], [x0, y0, z10], [x1, y1, z11], tileHex, 0);
      } else {
        pushQuad([x1, y1, z11], [x0, y0, z10], [x0, y0, z00], [x1, y1, z01], tileHex, 0);
      }
    }
    const gx = sx * ridgeX;
    const yPeak = roofY(gx, 0);
    const yShoulder = roofY(gx, sideZ0);
    if (sx > 0) {
      pushTri([gx, yShoulder, -sideZ0], [gx, yPeak, 0], [gx, yShoulder, sideZ0], gableHex, 0);
    } else {
      pushTri([gx, yShoulder, sideZ0], [gx, yPeak, 0], [gx, yShoulder, -sideZ0], gableHex, 0);
    }
    addStrut(buckets, xf([gx, yPeak, 0]), xf([gx, yShoulder, sideZ0]), 0.13, '#272c33', 0);
    addStrut(buckets, xf([gx, yPeak, 0]), xf([gx, yShoulder, -sideZ0]), 0.13, '#272c33', 0);
    addStrut(buckets, xf([gx, yShoulder, sideZ0]), xf([sx * eaveX, roofY(sx * eaveX, eaveZ), eaveZ]), 0.15, '#252a30', 0);
    addStrut(buckets, xf([gx, yShoulder, -sideZ0]), xf([sx * eaveX, roofY(sx * eaveX, eaveZ), -eaveZ]), 0.15, '#252a30', 0);
  }

  for (let ix = 0; ix < xSegs; ix++) {
    const lx0 = -eaveX + (ix / xSegs) * (eaveX * 2);
    const lx1 = -eaveX + ((ix + 1) / xSegs) * (eaveX * 2);
    const y0 = roofY(lx0, eaveZ), y1 = roofY(lx1, eaveZ);
    pushQuad([lx0, y0 - 0.24, eaveZ], [lx0, y0, eaveZ], [lx1, y1, eaveZ], [lx1, y1 - 0.24, eaveZ], '#dad5ca', 0);
    pushQuad([lx1, y1 - 0.24, -eaveZ], [lx1, y1, -eaveZ], [lx0, y0, -eaveZ], [lx0, y0 - 0.24, -eaveZ], '#cec9be', 0);
    if (addGlow) {
      pushQuad([lx0, y0 - 0.40, eaveZ - 0.28], [lx0, y0 - 0.22, eaveZ - 0.28], [lx1, y1 - 0.22, eaveZ - 0.28], [lx1, y1 - 0.40, eaveZ - 0.28], glowHex, 1);
      pushQuad([lx1, y1 - 0.40, -eaveZ + 0.28], [lx1, y1 - 0.22, -eaveZ + 0.28], [lx0, y0 - 0.22, -eaveZ + 0.28], [lx0, y0 - 0.40, -eaveZ + 0.28], glowHex, 1);
    }
  }
  for (const sx of [-1, 1]) {
    const ye = roofY(sx * eaveX, eaveZ);
    if (sx > 0) {
      pushQuad([eaveX, ye - 0.24, eaveZ], [eaveX, ye, eaveZ], [eaveX, ye, -eaveZ], [eaveX, ye - 0.24, -eaveZ], '#d4cfc4', 0);
      if (addGlow) pushQuad([eaveX - 0.28, ye - 0.40, eaveZ - 0.28], [eaveX - 0.28, ye - 0.22, eaveZ - 0.28], [eaveX - 0.28, ye - 0.22, -eaveZ + 0.28], [eaveX - 0.28, ye - 0.40, -eaveZ + 0.28], glowHex, 1);
    } else {
      pushQuad([-eaveX, ye - 0.24, -eaveZ], [-eaveX, ye, -eaveZ], [-eaveX, ye, eaveZ], [-eaveX, ye - 0.24, eaveZ], '#d4cfc4', 0);
      if (addGlow) pushQuad([-eaveX + 0.28, ye - 0.40, -eaveZ + 0.28], [-eaveX + 0.28, ye - 0.22, -eaveZ + 0.28], [-eaveX + 0.28, ye - 0.22, eaveZ - 0.28], [-eaveX + 0.28, ye - 0.40, eaveZ - 0.28], glowHex, 1);
    }
  }

  for (let i = 0; i < 2; i++) {
    const lx0 = -ridgeX + (i / 2) * (ridgeX * 2);
    const lx1 = -ridgeX + ((i + 1) / 2) * (ridgeX * 2);
    addStrut(buckets, xf([lx0, roofY(lx0, 0), 0]), xf([lx1, roofY(lx1, 0), 0]), 0.18, '#262b32', 0);
  }
  for (const sx of [-1, 1]) {
    const lx = sx * (ridgeX - 0.08);
    const base = roofY(lx, 0);
    const p = xf([lx, base, 0]);
    const dx = rot90 ? 0.14 : 0.18;
    const dz = rot90 ? 0.18 : 0.14;
    addBox(buckets, p[0] - dx, p[0] + dx, base, topH, p[2] - dz, p[2] + dz, '#363b42', 0);
  }
}

// 2. 순천 송광사 대웅보전 (폭 24.0m x 16.0m, 높이 13.2m, 아자형(亞字形) 평면 다포 팔작지붕 목조 불전)
async function buildSonggwangsaDaeungbojeon() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 웅장한 화강암 석축 기단 (y: 0.0 ~ 1.72m)
  addBox(buckets, -10.85, 10.85, 0.0, 0.56, -6.55, 6.55, '#989388', 0);
  addBox(buckets, -10.40, 10.40, 0.56, 1.52, -6.15, 6.15, '#b2aca0', 0);
  addBox(buckets, -10.58, 10.58, 1.52, 1.72, -6.32, 6.32, '#c8c2b6', 0);

  // 전면(+Z) 중앙 대형 돌계단 및 좌우 보조 돌계단 (5단)
  const addFrontStair = (cx, halfW) => {
    for (let s = 0; s < 5; s++) {
      const y0 = (s / 5) * 1.70;
      const y1 = ((s + 1) / 5) * 1.70;
      const z0 = 6.15 + (4 - s) * 0.28;
      const z1 = 6.15 + (5 - s) * 0.28;
      addBox(buckets, cx - halfW, cx + halfW, y0, y1, z0, z1, s % 2 === 0 ? '#c4beb2' : '#b1aba0', 0);
    }
    for (const sx of [-1, 1]) {
      const x0 = cx + sx * halfW;
      const x1 = cx + sx * (halfW + 0.28);
      addBox(buckets, Math.min(x0, x1), Math.max(x0, x1), 0.0, 1.58, 6.15, 7.55, '#a39d91', 0);
    }
  };
  addFrontStair(0, 1.95);
  addFrontStair(-6.40, 1.10);
  addFrontStair(6.40, 1.10);

  // 기단 전면/측면 야간 상향 조명 띠
  pushQuad([-4.9, 1.24, 6.20], [-4.9, 1.44, 6.20], [-2.5, 1.44, 6.20], [-2.5, 1.24, 6.20], '#f3cf82', 1);
  pushQuad([2.5, 1.24, 6.20], [2.5, 1.44, 6.20], [4.9, 1.44, 6.20], [4.9, 1.24, 6.20], '#f3cf82', 1);
  pushQuad([10.45, 1.24, 4.6], [10.45, 1.44, 4.6], [10.45, 1.44, -4.6], [10.45, 1.24, -4.6], '#ecc87c', 1);
  pushQuad([-10.45, 1.24, -4.6], [-10.45, 1.44, -4.6], [-10.45, 1.44, 4.6], [-10.45, 1.24, 4.6], '#ecc87c', 1);

  // 2) 아자형(亞字形) 평면 목조 불전 본체 (네 모서리가 안으로 들어간 십자형 확장 평면, y: 1.72 ~ 6.38m)
  const y0 = 1.72;
  const y1 = 6.38;
  const wingX = 9.20;
  const wingZ = 3.85;
  const coreX = 5.10;
  const coreZ = 5.35;

  // 주 익부(동서 장방형) + 중앙 돌출부(남북 확장부) 회벽과 초석띠
  addPillar(buckets, -wingX, wingX, y0, y1, -wingZ, wingZ, '#e6dfd2', 0);
  addPillar(buckets, -coreX, coreX, y0, y1, -coreZ, coreZ, '#eae3d6', 0);
  addPillar(buckets, -wingX - 0.24, wingX + 0.24, y0, y0 + 0.28, -wingZ - 0.24, wingZ + 0.24, '#c2bcb0', 0);
  addPillar(buckets, -coreX - 0.24, coreX + 0.24, y0, y0 + 0.28, -coreZ - 0.24, coreZ + 0.24, '#c2bcb0', 0);

  // 아자형 외곽 붉은 기둥 배치
  // 중앙 돌출부 전후면 (3칸: x = -5.10, -1.70, 1.70, 5.10, z = +-5.35)
  const coreColXs = [-5.10, -1.70, 1.70, 5.10];
  for (const cx of coreColXs) {
    const xSide = cx === -5.10 ? -1 : cx === 5.10 ? 1 : 0;
    addPilaster(buckets, cx, coreZ, xSide, 1, y0 + 0.26, y1 - 0.08, 0.20, '#8d3629');
    addPilaster(buckets, cx, -coreZ, xSide, -1, y0 + 0.26, y1 - 0.08, 0.20, '#8d3629');
  }
  // 좌우 익부 전후면 (x = +-9.20, +-7.15, z = +-3.85) 및 측면(x = +-9.20, z = -3.85, 0, 3.85)
  for (const sx of [-1, 1]) {
    addPilaster(buckets, sx * 7.15, wingZ, 0, 1, y0 + 0.26, y1 - 0.08, 0.20, '#8d3629');
    addPilaster(buckets, sx * 7.15, -wingZ, 0, -1, y0 + 0.26, y1 - 0.08, 0.20, '#8d3629');
    addPilaster(buckets, sx * wingX, wingZ, sx, 1, y0 + 0.26, y1 - 0.08, 0.20, '#8d3629');
    addPilaster(buckets, sx * wingX, 0.0, sx, 0, y0 + 0.26, y1 - 0.08, 0.20, '#8d3629');
    addPilaster(buckets, sx * wingX, -wingZ, sx, -1, y0 + 0.26, y1 - 0.08, 0.20, '#8d3629');
  }

  // 중앙 돌출부 전면/후면 3칸 대형 꽃살 분합문과 야간 은은한 불전 조명
  for (let i = 0; i < coreColXs.length - 1; i++) {
    const x0 = coreColXs[i] + 0.26;
    const x1 = coreColXs[i + 1] - 0.26;
    const xm = (x0 + x1) * 0.5;
    const isCenter = i === 1;
    pushQuad([x0, 2.28, coreZ + 0.05], [x0, 5.78, coreZ + 0.05], [x1, 5.78, coreZ + 0.05], [x1, 2.28, coreZ + 0.05], isCenter ? '#fae09a' : '#f0ce82', 1);
    pushQuad([xm - 0.05, 2.28, coreZ + 0.09], [xm - 0.05, 5.78, coreZ + 0.09], [xm + 0.05, 5.78, coreZ + 0.09], [xm + 0.05, 2.28, coreZ + 0.09], '#523020', 0);
    if (isCenter) {
      pushQuad([x1, 2.38, -coreZ - 0.05], [x1, 5.65, -coreZ - 0.05], [x0, 5.65, -coreZ - 0.05], [x0, 2.38, -coreZ - 0.05], '#e8c47a', 1);
    }
  }

  // 좌우 익부 전면 분합문 및 측면 창호
  for (const sx of [-1, 1]) {
    const wx0 = sx > 0 ? 5.45 : -8.85;
    const wx1 = sx > 0 ? 8.85 : -5.45;
    const wxm = (wx0 + wx1) * 0.5;
    pushQuad([wx0, 2.34, wingZ + 0.05], [wx0, 5.65, wingZ + 0.05], [wx1, 5.65, wingZ + 0.05], [wx1, 2.34, wingZ + 0.05], '#ecc97e', 1);
    pushQuad([wxm - 0.05, 2.34, wingZ + 0.09], [wxm - 0.05, 5.65, wingZ + 0.09], [wxm + 0.05, 5.65, wingZ + 0.09], [wxm + 0.05, 2.34, wingZ + 0.09], '#523020', 0);
    // 측면(+X / -X) 2칸 창호
    if (sx > 0) {
      pushQuad([wingX + 0.05, 2.42, 3.30], [wingX + 0.05, 5.52, 3.30], [wingX + 0.05, 5.52, -3.30], [wingX + 0.05, 2.42, -3.30], '#e8c47a', 1);
    } else {
      pushQuad([-wingX - 0.05, 2.42, -3.30], [-wingX - 0.05, 5.52, -3.30], [-wingX - 0.05, 5.52, 3.30], [-wingX - 0.05, 2.42, 3.30], '#e8c47a', 1);
    }
  }

  // 3) 다포(多包) 단청 공포 띠 (주 익부와 중앙 돌출부 모두 감싸는 웅장한 공포대, y: 6.22 ~ 7.34m)
  const cY = 6.22;
  addPillar(buckets, -wingX - 0.30, wingX + 0.30, cY, cY + 0.24, -wingZ - 0.30, wingZ + 0.30, '#8b3528', 0);
  addPillar(buckets, -coreX - 0.30, coreX + 0.30, cY, cY + 0.24, -coreZ - 0.30, coreZ + 0.30, '#8b3528', 0);
  addPillar(buckets, -wingX - 0.52, wingX + 0.52, cY + 0.24, cY + 0.46, -wingZ - 0.52, wingZ + 0.52, '#3e6d5a', 0);
  addPillar(buckets, -coreX - 0.52, coreX + 0.52, cY + 0.24, cY + 0.46, -coreZ - 0.52, coreZ + 0.52, '#3e6d5a', 0);

  // 중앙 돌출부 전후면 다포 공포 블록
  for (let i = 0; i < 6; i++) {
    const bx = -coreX + (i / 5) * (coreX * 2);
    const hex = i % 2 === 0 ? '#48755f' : '#9c3e2e';
    pushQuad([bx - 0.28, cY + 0.44, coreZ + 0.68], [bx - 0.28, cY + 0.86, coreZ + 0.68], [bx + 0.28, cY + 0.86, coreZ + 0.68], [bx + 0.28, cY + 0.44, coreZ + 0.68], hex, 0);
    pushQuad([bx + 0.28, cY + 0.44, -coreZ - 0.68], [bx + 0.28, cY + 0.86, -coreZ - 0.68], [bx - 0.28, cY + 0.86, -coreZ - 0.68], [bx - 0.28, cY + 0.44, -coreZ - 0.68], hex, 0);
  }
  // 좌우 익부 전후면 및 측면 다포 공포 블록
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const bx = sx * (5.95 + i * 1.55);
      const hex = i % 2 === 0 ? '#9c3e2e' : '#48755f';
      pushQuad([bx - 0.26, cY + 0.44, wingZ + 0.68], [bx - 0.26, cY + 0.86, wingZ + 0.68], [bx + 0.26, cY + 0.86, wingZ + 0.68], [bx + 0.26, cY + 0.44, wingZ + 0.68], hex, 0);
      pushQuad([bx + 0.26, cY + 0.44, -wingZ - 0.68], [bx + 0.26, cY + 0.86, -wingZ - 0.68], [bx - 0.26, cY + 0.86, -wingZ - 0.68], [bx - 0.26, cY + 0.44, -wingZ - 0.68], hex, 0);
    }
    for (let j = 0; j < 4; j++) {
      const bz = -wingZ + (j / 3) * (wingZ * 2);
      const hex = j % 2 === 0 ? '#48755f' : '#9c3e2e';
      if (sx > 0) {
        pushQuad([wingX + 0.68, cY + 0.44, bz + 0.26], [wingX + 0.68, cY + 0.86, bz + 0.26], [wingX + 0.68, cY + 0.86, bz - 0.26], [wingX + 0.68, cY + 0.44, bz - 0.26], hex, 0);
      } else {
        pushQuad([-wingX - 0.68, cY + 0.44, bz - 0.26], [-wingX - 0.68, cY + 0.86, bz - 0.26], [-wingX - 0.68, cY + 0.86, bz + 0.26], [-wingX - 0.68, cY + 0.44, bz + 0.26], hex, 0);
      }
    }
  }
  addPillar(buckets, -wingX - 0.82, wingX + 0.82, cY + 0.84, cY + 1.08, -wingZ - 0.82, wingZ + 0.82, '#5e3c28', 0);
  addPillar(buckets, -coreX - 0.82, coreX + 0.82, cY + 0.84, cY + 1.08, -coreZ - 0.82, coreZ + 0.82, '#5e3c28', 0);

  // 대웅보전 대형 현판 (중앙 전면 처마 아래)
  const pW = 1.48;
  pushQuad([-pW, 5.95, coreZ + 0.60], [-pW, 6.72, coreZ + 0.60], [pW, 6.72, coreZ + 0.60], [pW, 5.95, coreZ + 0.60], '#23201d', 0);
  pushQuad([-pW + 0.14, 6.05, coreZ + 0.64], [-pW + 0.14, 6.62, coreZ + 0.64], [pW - 0.14, 6.62, coreZ + 0.64], [pW - 0.14, 6.05, coreZ + 0.64], '#f7e0a0', 1);

  // 4) 웅장한 대형 팔작 기와지붕 + 중앙 전후면 교차 지붕 (폭 약 24m x 16m, 높이 13.20m)
  addPaljakRoof(buckets, {
    cx: 0,
    cz: 0,
    eaveX: 11.95,
    eaveZ: 6.40,
    ridgeX: 7.45,
    eaveH: 7.26,
    ridgeH: 12.60,
    topH: 13.20,
    eaveLift: 0.72,
    ridgeLift: 0.28,
    xSegs: 4,
    zSegs: 2,
    gableSplit: 0.44,
    glowHex: '#f6d486',
    rot90: false,
  });
  addPaljakRoof(buckets, {
    cx: 0,
    cz: 0,
    eaveX: 7.95,
    eaveZ: 6.65,
    ridgeX: 4.55,
    eaveH: 7.34,
    ridgeH: 12.24,
    topH: 12.78,
    eaveLift: 0.62,
    ridgeLift: 0.22,
    xSegs: 2,
    zSegs: 2,
    gableSplit: 0.46,
    glowHex: '#f6d486',
    rot90: true,
  });

  await exportBuckets(
    buckets,
    ['SuncheonSonggwangsaDaeungbojeon_panel', 'SuncheonSonggwangsaDaeungbojeon_glow'],
    [0.72, 0.56, 0.28],
    'public/models/heroes/suncheon-songgwangsa-daeungbojeon.glb',
    { rough: 0.68, metal: 0.05 }
  );
  console.log('Generated public/models/heroes/suncheon-songgwangsa-daeungbojeon.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildSansaHall('yangsan-tongdosa-daeungjeon');
await buildSonggwangsaDaeungbojeon();
