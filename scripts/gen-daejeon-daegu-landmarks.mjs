// 대전 한빛탑 외장.
// 대전 한빛탑: 대전 유성구 대덕대로 480 (36.3766, 127.3881), 높이 93m (1993년 대전엑스포 상징탑, 원뿔형 석재 몸체와 원형 고리 전망대).
// 높이는 공개 기록 기준이며, 평면 치수, 창 분할, 패널 색, 야간 조명은 추정(approxFacade, approxDims, est: 1).
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';

function polyRing(sides, radius, rot = 0) {
  // Clockwise in top-down (x right, z south) so quad (a0, a1, b1, b0) has outward normal
  const pts = [];
  for (let i = 0; i < sides; i++) {
    const a = rot + (i / sides) * Math.PI * 2;
    pts.push([Math.cos(a) * radius, Math.sin(a) * radius]);
  }
  return pts;
}

function addQuad(buckets, lit, p0, p1, p2, p3, hex) {
  const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  const e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
  let nx = e1[1] * e2[2] - e1[2] * e2[1];
  let ny = e1[2] * e2[0] - e1[0] * e2[2];
  let nz = e1[0] * e2[1] - e1[1] * e2[0];
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len; ny /= len; nz /= len;
  buckets[lit].push([[p0, p1, p2, p3], [nx, ny, nz], new Color(hex).toArray()]);
}

function addFrustum(buckets, lit, sides, r0, r1, y0, y1, hex, rot = 0) {
  const p0 = polyRing(sides, r0, rot);
  const p1 = polyRing(sides, r1, rot);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const col = Array.isArray(hex) ? hex[i % hex.length] : hex;
    addQuad(buckets, lit,
      [p0[i][0], y0, p0[i][1]],
      [p1[i][0], y1, p1[i][1]],
      [p1[j][0], y1, p1[j][1]],
      [p0[j][0], y0, p0[j][1]],
      col
    );
  }
}

function addCap(buckets, sides, radius, y, hex, up = true, rot = 0) {
  const ring = polyRing(sides, radius, rot);
  const col = new Color(hex).toArray();
  const norm = up ? [0, 1, 0] : [0, -1, 0];
  for (let i = 0; i < sides; i++) {
    const a = ring[i], b = ring[(i + 1) % sides];
    if (up) {
      buckets[0].push([[[a[0], y, a[1]], [0, y, 0], [b[0], y, b[1]], [b[0], y, b[1]]], norm, col]);
    } else {
      buckets[0].push([[[b[0], y, b[1]], [0, y, 0], [a[0], y, a[1]], [a[0], y, a[1]]], norm, col]);
    }
  }
}

function addAnnulus(buckets, sides, rIn, rOut, y, hex, up = true, rot = 0) {
  const pIn = polyRing(sides, rIn, rot);
  const pOut = polyRing(sides, rOut, rot);
  const col = new Color(hex).toArray();
  const norm = up ? [0, 1, 0] : [0, -1, 0];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    if (up) {
      buckets[0].push([[[pOut[i][0], y, pOut[i][1]], [pIn[i][0], y, pIn[i][1]], [pIn[j][0], y, pIn[j][1]], [pOut[j][0], y, pOut[j][1]]], norm, col]);
    } else {
      buckets[0].push([[[pIn[i][0], y, pIn[i][1]], [pOut[i][0], y, pOut[i][1]], [pOut[j][0], y, pOut[j][1]], [pIn[j][0], y, pIn[j][1]]], norm, col]);
    }
  }
}

async function exportBuckets(buckets, names, emissive, outPath) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  for (const [lit, faces] of buckets.entries()) {
    if (!faces.length) continue;
    const pos = [], norm = [], color = [], idx = [];
    for (const [pts, n, c] of faces) {
      const k = pos.length / 3;
      for (const q of pts) {
        pos.push(...q);
        norm.push(...n);
        color.push(...c);
      }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const attr = (array, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.30 : 0.44).setMetallicFactor(lit ? 0.08 : 0.24);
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

// 1. 대전 한빛탑 (93.0m, 화강석 원뿔 몸체 + 공중 원형 전망 고리 + 은빛 첨탑)
async function buildHanbitTower() {
  const buckets = [[], []];
  const S = 16;
  const graniteA = '#b6b0a6', graniteB = '#a7a197';
  const silver = '#d4dbe2', darkGlass = '#294d63', metalDark = '#3a4652';

  // 1) 하부 기단부 (첨성대 모티프 석재 단, 0 ~ 12m)
  addFrustum(buckets, 0, S, 11.5, 10.2, 0, 5.5, [graniteA, graniteB]);
  addAnnulus(buckets, S, 8.2, 10.2, 5.5, '#9e988e', true);
  addFrustum(buckets, 0, S, 8.8, 8.0, 5.5, 12.0, [graniteB, graniteA]);

  // 2) 중앙 원뿔형 석재/은빛 본체 (12 ~ 68m)
  addFrustum(buckets, 0, S, 8.0, 3.8, 12.0, 68.0, [graniteA, '#c1bcb3', graniteB, '#bab5ac']);
  for (let y = 18; y <= 62; y += 8) {
    if (y >= 34 && y <= 43) continue;
    const r = 8.0 + (3.8 - 8.0) * ((y - 12) / 56);
    addFrustum(buckets, 0, S, r + 0.22, r + 0.20, y, y + 0.75, silver);
  }

  // 3) 한빛탑 상징 공중 원형 전망 고리 (35 ~ 42m, 반지름 13.5m)
  const rShaftLow = 8.0 + (3.8 - 8.0) * ((35 - 12) / 56);
  const rShaftHigh = 8.0 + (3.8 - 8.0) * ((42 - 12) / 56);
  addAnnulus(buckets, S, rShaftLow, 12.6, 35.0, '#788490', false);
  addFrustum(buckets, 0, S, 12.6, 13.5, 35.0, 36.6, silver);
  addFrustum(buckets, 0, S, 13.5, 13.5, 36.6, 40.4, darkGlass);
  addFrustum(buckets, 1, S, 13.56, 13.56, 37.2, 39.8, '#d9ecff');
  addFrustum(buckets, 0, S, 13.5, 12.4, 40.4, 42.0, silver);
  addAnnulus(buckets, S, rShaftHigh, 12.4, 42.0, '#9aa5b0', true);
  addFrustum(buckets, 1, S, 13.62, 13.62, 35.8, 36.3, '#88d2ff');
  addFrustum(buckets, 1, S, 13.62, 13.62, 40.7, 41.2, '#88d2ff');

  // 4) 상층 전망대와 첨탑 (68 ~ 93.0m)
  addFrustum(buckets, 0, S, 3.8, 4.9, 68.0, 71.0, silver);
  addFrustum(buckets, 0, S, 4.9, 4.9, 71.0, 75.5, darkGlass);
  addFrustum(buckets, 1, S, 4.96, 4.96, 71.8, 74.8, '#eef5fc');
  addFrustum(buckets, 0, S, 4.9, 2.2, 75.5, 79.5, silver);
  addFrustum(buckets, 0, S, 2.2, 0.55, 79.5, 93.0, [silver, metalDark]);
  addFrustum(buckets, 1, S, 1.55, 0.65, 84.0, 92.6, '#cce8ff');
  addCap(buckets, S, 0.55, 93.0, '#e6eef5', true);

  await exportBuckets(buckets, ['HanbitTower_panel', 'HanbitTower_glow'], [0.72, 0.78, 0.85], 'public/models/heroes/daejeon-hanbit-tower.glb');
  console.log('Generated public/models/heroes/daejeon-hanbit-tower.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildHanbitTower();
