// 인천, 강원 지역 대표 문화유산 랜드마크 2종 (강화 전등사 대웅보전, 평창 월정사 팔각구층석탑).
// 강화 전등사 대웅보전: 인천 강화군, 보물 제178호, 폭 약 13m x 11m, 높이 약 10.2m (화강암 기단과 전면 중앙 돌계단, 초석 위 붉은 기둥 정면 3칸 측면 3칸 조선 초중기 목조 불전, 주심포와 주간포가 촘촘한 다포 공포와 네 모서리 조각 귀포, 전면 꽃살문과 야간 은은한 불전 조명, 처마가 유려하게 들린 팔작 기와지붕).
// 평창 월정사 팔각구층석탑: 강원 평창군, 국보 제48호, 기단 지름 약 7.2m, 높이 약 15.2m (연꽃무늬 이중 팔각 화강암 기단, 전면 석조보살좌상, 위로 갈수록 우아하게 체감하는 팔각 9층 탑신과 치켜올린 팔각 옥개석, 모서리 풍탁 장식, 금동 상륜부, 야간 문화재 은은한 경관 조명).
// 치수, 외벽 비례, 공포, 창호, 상륜부와 야간 조명은 공개 문화재 정보에 맞춘 추정(est, approxFacade, approxDims).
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

// 팔작 기와지붕 생성기 (지붕 곡선, 합각면, 내림마루, 추녀마루, 용마루, 처마 막새 및 야간 처마 조명)
function addPaljakRoof(buckets, {
  cx = 0, cz = 0, eaveX, eaveZ, ridgeX, eaveH, ridgeH, topH,
  eaveLift = 0.62, ridgeLift = 0.24, xSegs = 4, zSegs = 3,
  gableSplit = 0.44, glowHex = '#f6d486', addGlow = true,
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
    buckets[0].push([gablePts, null, new Color('#dfd9cb').toArray()]);
    addStrut(buckets, [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz + sideZ0], 0.13, '#272c33', 0);
    addStrut(buckets, [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz - sideZ0], 0.13, '#272c33', 0);
    addStrut(buckets, [cx + gx, yShoulder, cz + sideZ0], [cx + sx * eaveX, roofY(sx * eaveX, eaveZ), cz + eaveZ], 0.15, '#252a30', 0);
    addStrut(buckets, [cx + gx, yShoulder, cz - sideZ0], [cx + sx * eaveX, roofY(sx * eaveX, eaveZ), cz - eaveZ], 0.15, '#252a30', 0);
  }

  for (let ix = 0; ix < xSegs; ix++) {
    const lx0 = -eaveX + (ix / xSegs) * (eaveX * 2);
    const lx1 = -eaveX + ((ix + 1) / xSegs) * (eaveX * 2);
    const y0 = roofY(lx0, eaveZ), y1 = roofY(lx1, eaveZ);
    pushQuad([cx + lx0, y0 - 0.25, cz + eaveZ], [cx + lx0, y0, cz + eaveZ], [cx + lx1, y1, cz + eaveZ], [cx + lx1, y1 - 0.25, cz + eaveZ], '#dad5ca', 0);
    pushQuad([cx + lx1, y1 - 0.25, cz - eaveZ], [cx + lx1, y1, cz - eaveZ], [cx + lx0, y0, cz - eaveZ], [cx + lx0, y0 - 0.25, cz - eaveZ], '#cec9be', 0);
    if (addGlow) {
      pushQuad([cx + lx0, y0 - 0.42, cz + eaveZ - 0.26], [cx + lx0, y0 - 0.23, cz + eaveZ - 0.26], [cx + lx1, y1 - 0.23, cz + eaveZ - 0.26], [cx + lx1, y1 - 0.42, cz + eaveZ - 0.26], glowHex, 1);
      pushQuad([cx + lx1, y1 - 0.42, cz - eaveZ + 0.26], [cx + lx1, y1 - 0.23, cz - eaveZ + 0.26], [cx + lx0, y0 - 0.23, cz - eaveZ + 0.26], [cx + lx0, y0 - 0.42, cz - eaveZ + 0.26], glowHex, 1);
    }
  }
  for (const sx of [-1, 1]) {
    const ye = roofY(sx * eaveX, eaveZ);
    if (sx > 0) {
      pushQuad([cx + eaveX, ye - 0.25, cz + eaveZ], [cx + eaveX, ye, cz + eaveZ], [cx + eaveX, ye, cz - eaveZ], [cx + eaveX, ye - 0.25, cz - eaveZ], '#d4cfc4', 0);
      if (addGlow) pushQuad([cx + eaveX - 0.26, ye - 0.42, cz + eaveZ - 0.28], [cx + eaveX - 0.26, ye - 0.23, cz + eaveZ - 0.28], [cx + eaveX - 0.26, ye - 0.23, cz - eaveZ + 0.28], [cx + eaveX - 0.26, ye - 0.42, cz - eaveZ + 0.28], glowHex, 1);
    } else {
      pushQuad([cx - eaveX, ye - 0.25, cz - eaveZ], [cx - eaveX, ye, cz - eaveZ], [cx - eaveX, ye, cz + eaveZ], [cx - eaveX, ye - 0.25, cz + eaveZ], '#d4cfc4', 0);
      if (addGlow) pushQuad([cx - eaveX + 0.26, ye - 0.42, cz - eaveZ + 0.28], [cx - eaveX + 0.26, ye - 0.23, cz - eaveZ + 0.28], [cx - eaveX + 0.26, ye - 0.23, cz + eaveZ - 0.28], [cx - eaveX + 0.26, ye - 0.42, cz + eaveZ - 0.28], glowHex, 1);
    }
  }

  for (let i = 0; i < 2; i++) {
    const lx0 = -ridgeX + (i / 2) * (ridgeX * 2);
    const lx1 = -ridgeX + ((i + 1) / 2) * (ridgeX * 2);
    addStrut(buckets, [cx + lx0, roofY(lx0, 0), cz], [cx + lx1, roofY(lx1, 0), cz], 0.18, '#262b32', 0);
  }
  for (const sx of [-1, 1]) {
    const lx = sx * (ridgeX - 0.08);
    const base = roofY(lx, 0);
    addBox(buckets, cx + lx - 0.18, cx + lx + 0.18, base, topH, cz - 0.14, cz + 0.14, '#363b42', 0);
  }
}

// 정다각형(기본 8각형) 기둥/절두체 생성기
function addPolyFrustum(buckets, {
  cx = 0, cz = 0, y0, y1, r0, r1, sides = 8,
  hex, altHex = null, lit = 0, capTop = true, capBot = false,
  angleOff = Math.PI / 8,
}) {
  const c0 = new Color(hex).toArray();
  const c1 = altHex ? new Color(altHex).toArray() : c0;
  const ring = (y, r) => {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = angleOff + (i / sides) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]);
    }
    return pts;
  };
  const bot = ring(y0, r0);
  const top = ring(y1, r1);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const col = i % 2 === 0 ? c0 : c1;
    buckets[lit].push([[bot[i], top[i], top[j], bot[j]], null, col]);
  }
  if (capTop && r1 > 1e-4) {
    const center = [cx, y1, cz];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      buckets[lit].push([[center, top[j], top[i]], [0, 1, 0], c0]);
    }
  }
  if (capBot && r0 > 1e-4) {
    const center = [cx, y0, cz];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      buckets[lit].push([[center, bot[i], bot[j]], [0, -1, 0], c0]);
    }
  }
}

// 팔각 석탑 옥개석(지붕돌) 생성기: 계단식 받침, 모서리가 치켜올려진 팔각 처마, 상부 낙수면
function addOctagonPagodaRoof(buckets, {
  cx = 0, cz = 0, yBase, corbelH, eaveH, roofH,
  rInner, rEave, rTop, eaveLift = 0.08,
  hexUnderside = '#a5a095', hexRoof = '#bcb7ac', hexEdge = '#cfc9be',
  capTop = false, withFascia = true,
}) {
  const sides = 8;
  const angleOff = Math.PI / 8;
  const cUnder = new Color(hexUnderside).toArray();
  const cRoof = new Color(hexRoof).toArray();
  const cRoofAlt = new Color('#b1aca1').toArray();
  const cEdge = new Color(hexEdge).toArray();

  const yEaveBot = yBase + corbelH;
  const yEaveTop = yEaveBot + eaveH;
  const yRoofTop = yEaveTop + roofH;

  const ring = (y, r, lift = 0) => {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = angleOff + (i / sides) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * r, y + lift, cz + Math.sin(a) * r]);
    }
    return pts;
  };
  const baseRing = ring(yBase, rInner, 0);
  const eaveBot = ring(yEaveBot + eaveLift * 0.35, rEave, eaveLift * 0.35);
  const eaveTop = withFascia ? ring(yEaveTop + eaveLift * 0.45, rEave * 1.02, eaveLift * 0.55) : eaveBot;
  const roofTop = ring(yRoofTop, rTop, 0);

  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    // 옥개받침과 처마 밑면
    buckets[0].push([[baseRing[i], eaveBot[i], eaveBot[j], baseRing[j]], null, cUnder]);
    // 하층부 처마 마구리(외곽 테두리)
    if (withFascia) {
      buckets[0].push([[eaveBot[i], eaveTop[i], eaveTop[j], eaveBot[j]], null, cEdge]);
    }
    // 상부 낙수면
    buckets[0].push([[eaveTop[i], roofTop[i], roofTop[j], eaveTop[j]], null, i % 2 === 0 ? cRoof : cRoofAlt]);
  }
  if (capTop) {
    const centerTop = [cx, yRoofTop, cz];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      buckets[0].push([[centerTop, roofTop[j], roofTop[i]], [0, 1, 0], cRoof]);
    }
  }
}

// 2. 평창 월정사 팔각구층석탑 (국보 제48호, 기단 지름 7.2m, 높이 15.2m, 고려 팔각 9층 석탑, 이중 연화 기단, 전면 석조보살좌상, 금동 상륜부)
async function buildWoljeongsaPagoda() {
  const buckets = [[], []];

  // 1) 넓은 팔각 이중 연화 기단 (지름 7.2m = 반지름 3.6m, y: 0 ~ 2.45m)
  // 지대석
  addPolyFrustum(buckets, { y0: 0.0, y1: 0.38, r0: 3.60, r1: 3.55, hex: '#989388', altHex: '#918c81', capTop: true });
  // 하층 기단 면석
  addPolyFrustum(buckets, { y0: 0.38, y1: 1.12, r0: 3.06, r1: 3.02, hex: '#aba69b', altHex: '#a39e93', capTop: false });
  // 하층 기단 복련(연꽃무늬 갑석)
  addPolyFrustum(buckets, { y0: 1.12, y1: 1.38, r0: 3.26, r1: 2.86, hex: '#c5c0b5', altHex: '#bdb8ad', capTop: true });
  // 상층 기단 면석
  addPolyFrustum(buckets, { y0: 1.38, y1: 2.12, r0: 2.46, r1: 2.42, hex: '#b6b1a6', altHex: '#aeaaa0', capTop: false });
  // 상층 기단 앙련(위로 핀 연꽃받침)
  addPolyFrustum(buckets, { y0: 2.12, y1: 2.45, r0: 2.66, r1: 2.34, hex: '#ccc7bc', altHex: '#c3beb3', capTop: true });

  // 기단 하부 야간 문화재 경관 조명 띠 (4방향)
  const glowBand = (ang, r, y0, y1, halfW, hex) => {
    const cx = Math.cos(ang) * r;
    const cz = Math.sin(ang) * r;
    const tx = -Math.sin(ang) * halfW;
    const tz = Math.cos(ang) * halfW;
    buckets[1].push([[
      [cx - tx, y0, cz - tz],
      [cx - tx, y1, cz - tz],
      [cx + tx, y1, cz + tz],
      [cx + tx, y0, cz + tz],
    ], null, new Color(hex).toArray()]);
  };
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    glowBand(ang, 3.08, 0.48, 0.66, 0.72, '#f5d285');
  }

  // 2) 전면(+Z) 석조보살좌상 (약왕보살상, 탑을 향해 무릎 꿇고 공양하는 고려 석조상)
  const bz = 2.98;
  addPolyFrustum(buckets, { cx: 0, cz: bz, y0: 0.38, y1: 0.74, r0: 0.76, r1: 0.66, sides: 6, hex: '#b4afa3', capTop: false });
  addPolyFrustum(buckets, { cx: 0, cz: bz, y0: 0.74, y1: 0.96, r0: 0.74, r1: 0.58, sides: 6, hex: '#c8c3b7', capTop: true });
  // 무릎과 상체, 어깨, 보관 쓴 두상
  addBox(buckets, -0.46, 0.46, 0.96, 1.30, bz - 0.38, bz + 0.38, '#c2bdb1', 0);
  addBox(buckets, -0.34, 0.34, 1.30, 1.82, bz - 0.24, bz + 0.24, '#c7c2b6', 0);
  addPolyFrustum(buckets, { cx: 0, cz: bz, y0: 1.82, y1: 2.16, r0: 0.20, r1: 0.16, sides: 6, hex: '#cfc9be', capTop: false });
  addPolyFrustum(buckets, { cx: 0, cz: bz, y0: 2.16, y1: 2.42, r0: 0.23, r1: 0.12, sides: 6, hex: '#d7d1c6', capTop: true });
  // 보살좌상 앞 은은한 야간 공양 조명 띠
  buckets[1].push([[
    [-0.36, 0.48, bz + 0.78],
    [-0.36, 0.64, bz + 0.78],
    [0.36, 0.64, bz + 0.78],
    [0.36, 0.48, bz + 0.78],
  ], null, new Color('#f8da92').toArray()]);

  // 3) 우아하게 체감하는 팔각 9층 탑신 및 팔각 옥개석 + 모서리 풍탁 (y: 2.45 ~ 12.15m)
  const stories = [
    { bodyH: 1.26, bodyR: 1.72, corbelH: 0.16, eaveH: 0.14, roofH: 0.34, eaveR: 2.60, lift: 0.12 },
    { bodyH: 0.78, bodyR: 1.54, corbelH: 0.14, eaveH: 0.13, roofH: 0.31, eaveR: 2.38, lift: 0.11 },
    { bodyH: 0.70, bodyR: 1.39, corbelH: 0.13, eaveH: 0.12, roofH: 0.29, eaveR: 2.18, lift: 0.10 },
    { bodyH: 0.62, bodyR: 1.26, corbelH: 0.12, eaveH: 0.11, roofH: 0.27, eaveR: 2.00, lift: 0.09 },
    { bodyH: 0.56, bodyR: 1.14, corbelH: 0.11, eaveH: 0.10, roofH: 0.25, eaveR: 1.83, lift: 0.08 },
    { bodyH: 0.50, bodyR: 1.03, corbelH: 0.10, eaveH: 0.10, roofH: 0.23, eaveR: 1.67, lift: 0.08 },
    { bodyH: 0.45, bodyR: 0.92, corbelH: 0.10, eaveH: 0.09, roofH: 0.21, eaveR: 1.52, lift: 0.07 },
    { bodyH: 0.40, bodyR: 0.82, corbelH: 0.09, eaveH: 0.09, roofH: 0.19, eaveR: 1.38, lift: 0.07 },
    { bodyH: 0.36, bodyR: 0.72, corbelH: 0.09, eaveH: 0.08, roofH: 0.18, eaveR: 1.24, lift: 0.06 },
  ];

  let curY = 2.45;
  for (let s = 0; s < stories.length; s++) {
    const st = stories[s];
    const nextBodyR = s + 1 < stories.length ? stories[s + 1].bodyR : 0.62;
    // 팔각 탑신석
    addPolyFrustum(buckets, {
      y0: curY,
      y1: curY + st.bodyH,
      r0: st.bodyR,
      r1: st.bodyR * 0.96,
      hex: s % 2 === 0 ? '#c1bcb1' : '#b8b3a8',
      altHex: s % 2 === 0 ? '#b7b2a7' : '#afa99e',
      capTop: false,
    });
    // 1층 탑신 전면 감실(문비) 부조 표현
    if (s === 0) {
      addBox(buckets, -0.44, 0.44, curY + 0.16, curY + 1.08, st.bodyR * 0.90, st.bodyR * 0.97, '#8e887d', 0);
    }

    const roofBase = curY + st.bodyH;
    addOctagonPagodaRoof(buckets, {
      yBase: roofBase,
      corbelH: st.corbelH,
      eaveH: st.eaveH,
      roofH: st.roofH,
      rInner: st.bodyR * 0.96,
      rEave: st.eaveR,
      rTop: nextBodyR * 1.04,
      eaveLift: st.lift,
      capTop: s === stories.length - 1,
      withFascia: s < 3,
    });

    // 모서리 풍탁(청동 바람종) 장식: 1, 4, 7, 9층 4개 대각 모서리에 교차 판형으로 경량 표현
    if (s === 0 || s === 3 || s === 6 || s === 8) {
      const bellY = roofBase + st.corbelH + st.lift * 0.35;
      const bc = new Color('#596b5c').toArray();
      for (let k = 0; k < 4; k++) {
        const ang = Math.PI / 8 + (k * Math.PI) / 2;
        const bx = Math.cos(ang) * (st.eaveR * 0.95);
        const bz2 = Math.sin(ang) * (st.eaveR * 0.95);
        const r = 0.06;
        buckets[0].push([[[bx - r, bellY - 0.22, bz2], [bx - r, bellY, bz2], [bx + r, bellY, bz2], [bx + r, bellY - 0.22, bz2]], null, bc]);
        buckets[0].push([[[bx, bellY - 0.22, bz2 - r], [bx, bellY, bz2 - r], [bx, bellY, bz2 + r], [bx, bellY - 0.22, bz2 + r]], null, bc]);
      }
    }

    // 1, 4, 7층 옥개석 하부 은은한 야간 문화재 상향 조명
    if (s === 0 || s === 3 || s === 6) {
      const gy = roofBase + 0.02;
      for (let k = 0; k < 4; k++) {
        const ang = (k * Math.PI) / 2;
        glowBand(ang, st.bodyR * 1.02, gy, gy + 0.11, st.bodyR * 0.32, '#f4d182');
      }
    }

    curY = roofBase + st.corbelH + st.eaveH + st.roofH;
  }

  // 4) 높고 화려한 금동 상륜부 (노반, 복발, 앙화, 보륜, 보개, 수연, 보주, y: curY ~ 15.20m)
  const f0 = curY;
  // 노반 (석조/청동 받침)
  addPolyFrustum(buckets, { y0: f0, y1: f0 + 0.30, r0: 0.62, r1: 0.56, sides: 6, hex: '#948f84', capTop: false });
  // 복발 (청동 엎어놓은 그릇 형태)
  addPolyFrustum(buckets, { y0: f0 + 0.30, y1: f0 + 0.64, r0: 0.52, r1: 0.30, sides: 6, hex: '#637867', altHex: '#596e5d', capTop: false });
  // 앙화 (위로 퍼지는 금동 연꽃 장식)
  addPolyFrustum(buckets, { y0: f0 + 0.64, y1: f0 + 0.88, r0: 0.26, r1: 0.44, sides: 6, hex: '#a98c4a', capTop: false });
  // 찰주 (중심 금동 기둥, topH = 15.20m까지)
  const topH = 15.20;
  addPolyFrustum(buckets, { y0: f0 + 0.88, y1: topH - 0.22, r0: 0.09, r1: 0.06, sides: 4, hex: '#7a683a', capTop: false });
  // 3단 보륜 (금동 고리 장식)
  for (let i = 0; i < 3; i++) {
    const ry = f0 + 1.08 + i * 0.40;
    const rr = 0.34 - i * 0.04;
    addPolyFrustum(buckets, { y0: ry, y1: ry + 0.14, r0: rr, r1: rr * 0.92, sides: 6, hex: '#b99950', altHex: '#a58744', capTop: false });
  }
  // 보개 및 수연 (상부 금동 천개)
  const canopyY = topH - 0.78;
  addPolyFrustum(buckets, { y0: canopyY, y1: canopyY + 0.20, r0: 0.40, r1: 0.24, sides: 6, hex: '#c8a656', capTop: false });
  // 정상 보주 (불꽃 모양 금동 보주 + 야간 미세 발광)
  addPolyFrustum(buckets, { y0: topH - 0.44, y1: topH - 0.18, r0: 0.15, r1: 0.21, sides: 6, hex: '#d8b662', capTop: false });
  addPolyFrustum(buckets, { y0: topH - 0.18, y1: topH, r0: 0.21, r1: 0.02, sides: 6, hex: '#e2c16c', capTop: false });
  addPolyFrustum(buckets, { y0: topH - 0.34, y1: topH - 0.22, r0: 0.22, r1: 0.22, sides: 6, hex: '#f8dc92', lit: 1, capTop: false });

  await exportBuckets(
    buckets,
    ['PyeongchangWoljeongsaPagoda_panel', 'PyeongchangWoljeongsaPagoda_glow'],
    [0.72, 0.56, 0.28],
    'public/models/heroes/pyeongchang-woljeongsa-pagoda.glb',
    { rough: 0.72, metal: 0.08 }
  );
  console.log('Generated public/models/heroes/pyeongchang-woljeongsa-pagoda.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildWoljeongsaPagoda();
