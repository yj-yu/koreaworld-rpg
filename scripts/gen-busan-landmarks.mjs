// 부산 대표 초고층 랜드마크 외장 (부산국제금융센터 BIFC, 해운대 엘시티 랜드마크타워).
// 부산국제금융센터(BIFC): 부산 남구 문현금융로 40 (35.1476, 129.0653), 지상 63층, 높이 289m (2014년 준공, 돛단배 형상 테이퍼 유리 타워).
// 해운대 엘시티 랜드마크타워: 부산 해운대구 달맞이길 30 (35.1599114, 129.1697015), 지상 101층, 높이 411.6m (2019년 준공, 해운대 해변 초고층).
// 높이와 층수는 공개 건축 기록 기준이며, 평면 치수, 창 분할, 패널 색, 야간 조명은 추정(approxFacade, approxDims, est: 1).
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';

function chamferRing(hx, hz, ch) {
  // Clockwise in top-down (x right, z south) so outward normal is [v, 0, -u]
  return [
    [hx - ch, -hz],
    [hx, -hz + ch],
    [hx, hz - ch],
    [hx - ch, hz],
    [-hx + ch, hz],
    [-hx, hz - ch],
    [-hx, -hz + ch],
    [-hx + ch, -hz],
  ];
}

function addQuad(buckets, lit, p0, p1, p2, p3, hex) {
  const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  const e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
  let nx = e1[1] * e2[2] - e1[2] * e2[1];
  let ny = e1[2] * e2[0] - e1[0] * e2[2];
  let nz = e1[0] * e2[1] - e1[1] * e2[0];
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len; ny /= len; nz /= len;
  buckets[lit].push([p3 ? [p0, p1, p2, p3] : [p0, p1, p2], [nx, ny, nz], new Color(hex).toArray()]);
}

function addCap(buckets, ring, y, hex) {
  const n = ring.length;
  const cx = ring.reduce((s, p) => s + p[0], 0) / n;
  const cz = ring.reduce((s, p) => s + p[1], 0) / n;
  const rim = ring.map(([x, z], i) => [x, typeof y === 'function' ? y(i) : y, z]);
  const c = [cx, rim.reduce((s, p) => s + p[1], 0) / n, cz];
  for (let i = 0; i < n; i++) {
    addQuad(buckets, 0, rim[i], c, rim[(i + 1) % n], null, hex);
  }
}

function lerpRing(r0, r1, t) {
  return r0.map((p, i) => [p[0] + (r1[i][0] - p[0]) * t, p[1] + (r1[i][1] - p[1]) * t]);
}

function offsetRing(ring, d) {
  return ring.map(([x, z]) => {
    const l = Math.hypot(x, z) || 1;
    return [x + (x / l) * d, z + (z / l) * d];
  });
}

async function exportBuckets(buckets, names, emissive, outPath, prefix) {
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
      idx.push(k, k + 1, k + 2);
      if (pts.length === 4) idx.push(k, k + 2, k + 3);
    }
    const attr = (array, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.30 : 0.36).setMetallicFactor(lit ? 0.08 : 0.28);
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

// 1. 부산국제금융센터 (BIFC, 63층, 289m, 돛단배 형상 테이퍼 은청색 커튼월)
async function buildBifc() {
  const buckets = [[], []];
  const baseRing = chamferRing(23.5, 21.5, 5.0);
  const topRing = chamferRing(17.0, 15.0, 4.2);

  const glass = ['#3c6d88', '#487d99', '#325f78', '#5288a6'];
  const silver = '#d4dce3';
  const mechDark = '#23323f';
  const podiumDark = '#253847';

  // 1) 저층부 포디엄 (0 ~ 20m)
  const podRing = chamferRing(25.0, 23.0, 4.5);
  for (let i = 0; i < podRing.length; i++) {
    const a = podRing[i], b = podRing[(i + 1) % podRing.length];
    addQuad(buckets, 0, [a[0], 0, a[1]], [a[0], 20, a[1]], [b[0], 20, b[1]], [b[0], 0, b[1]], podiumDark);
    addQuad(buckets, 0, [a[0] * 1.01, 18.8, a[1] * 1.01], [a[0] * 1.01, 20.2, a[1] * 1.01], [b[0] * 1.01, 20.2, b[1] * 1.01], [b[0] * 1.01, 18.8, b[1] * 1.01], silver);
  }
  addCap(buckets, podRing, 20, '#626f7a');

  // 2) 본체 테이퍼 유리 샤프트 (20 ~ 274m, 6구간 + 2개 피난/기계층 띠)
  const tiers = [
    { y0: 20, y1: 102, mech: false },
    { y0: 102, y1: 110, mech: true },
    { y0: 110, y1: 192, mech: false },
    { y0: 192, y1: 200, mech: true },
    { y0: 200, y1: 274, mech: false },
  ];
  const ringAt = y => lerpRing(baseRing, topRing, Math.max(0, Math.min(1, (y - 20) / 254)));

  for (const t of tiers) {
    const r0 = ringAt(t.y0), r1 = ringAt(t.y1);
    for (let i = 0; i < r0.length; i++) {
      const j = (i + 1) % r0.length;
      const a0 = r0[i], b0 = r0[j], a1 = r1[i], b1 = r1[j];
      const col = t.mech ? mechDark : glass[i % glass.length];
      addQuad(buckets, 0, [a0[0], t.y0, a0[1]], [a1[0], t.y1, a1[1]], [b1[0], t.y1, b1[1]], [b0[0], t.y0, b0[1]], col);
    }
  }

  // 수평 은색 스팬드럴 띠와 야간 사무실 창 불빛 (20 ~ 274m, 30개 대표 대역)
  const bands = 30;
  for (let f = 0; f < bands; f++) {
    const y0 = 20 + f * (254 / bands);
    const y1 = y0 + 1.1;
    if ((y0 > 100 && y0 < 111) || (y0 > 190 && y0 < 201)) continue;
    const r0 = offsetRing(ringAt(y0), 0.16);
    const r1 = offsetRing(ringAt(y1), 0.16);
    for (let i = 0; i < r0.length; i++) {
      const j = (i + 1) % r0.length;
      addQuad(buckets, 0, [r0[i][0], y0, r0[i][1]], [r1[i][0], y1, r1[i][1]], [r1[j][0], y1, r1[j][1]], [r0[j][0], y0, r0[j][1]], silver);
      // 주요 4면(홀수 인덱스)에 야간 사무실 불빛
      if (i % 2 === 1 && (f * 7 + i * 5) % 9 < 3) {
        const wy0 = y0 + 2.0, wy1 = y0 + 6.4;
        const wr0 = offsetRing(ringAt(wy0), 0.18), wr1 = offsetRing(ringAt(wy1), 0.18);
        const seg = (f + i) % 3;
        const t0 = 0.08 + seg * 0.28, t1 = t0 + 0.26;
        const p0 = [wr0[i][0] + (wr0[j][0] - wr0[i][0]) * t0, wy0, wr0[i][1] + (wr0[j][1] - wr0[i][1]) * t0];
        const p1 = [wr1[i][0] + (wr1[j][0] - wr1[i][0]) * t0, wy1, wr1[i][1] + (wr1[j][1] - wr1[i][1]) * t0];
        const p2 = [wr1[i][0] + (wr1[j][0] - wr1[i][0]) * t1, wy1, wr1[i][1] + (wr1[j][1] - wr1[i][1]) * t1];
        const p3 = [wr0[i][0] + (wr0[j][0] - wr0[i][0]) * t1, wy0, wr0[i][1] + (wr0[j][1] - wr0[i][1]) * t1];
        addQuad(buckets, 1, p0, p1, p2, p3, (f + i) % 4 === 0 ? '#d8e9f7' : '#f0deb6');
      }
    }
  }

  // 모서리 은색 수직 리브 (돛단배 형상 강조)
  const rib0 = offsetRing(ringAt(20), 0.28), rib1 = offsetRing(ringAt(274), 0.28);
  for (let i = 0; i < rib0.length; i += 2) {
    const j = (i + 1) % rib0.length;
    addQuad(buckets, 0, [rib0[i][0], 20, rib0[i][1]], [rib1[i][0], 274, rib1[i][1]], [rib1[j][0], 274, rib1[j][1]], [rib0[j][0], 20, rib0[j][1]], '#c9d4de');
  }

  // 3) 최상부 돛단배 크라운 (274 ~ 289m) + 야간 조명 띠
  const cr0 = ringAt(274);
  const cr1 = chamferRing(13.5, 11.5, 3.2);
  const roof = i => (i === 0 || i === 1 || i === 7) ? 289 : 284;
  for (let i = 0; i < cr0.length; i++) {
    const j = (i + 1) % cr0.length;
    const hTop = roof(i), hNext = roof(j);
    addQuad(buckets, 0, [cr0[i][0], 274, cr0[i][1]], [cr1[i][0], hTop, cr1[i][1]], [cr1[j][0], hNext, cr1[j][1]], [cr0[j][0], 274, cr0[j][1]], '#9bb4c7');
    const g0 = offsetRing(cr0, 0.22);
    addQuad(buckets, 1, [g0[i][0], 274.2, g0[i][1]], [g0[i][0], 276.6, g0[i][1]], [g0[j][0], 276.6, g0[j][1]], [g0[j][0], 274.2, g0[j][1]], '#cfe8ff');
  }
  addCap(buckets, cr1, roof, '#788996');

  await exportBuckets(buckets, ['BusanBIFC_panel', 'BusanBIFC_glow'], [0.68, 0.72, 0.78], 'public/models/heroes/busan-bifc.glb', 'busan-bifc-');
  console.log('Generated public/models/heroes/busan-bifc.glb', buckets[0].reduce((n, [p]) => n + p.length - 2, 0), '+', buckets[1].length * 2, 'tris');
}

// 2. 해운대 엘시티 랜드마크타워 (101층, 411.6m, 해운대 해변 초고층 은빛 유리 타워 + 전망대 크라운)
async function buildHaeundaeLct() {
  const buckets = [[], []];
  const baseRing = chamferRing(23.0, 20.5, 4.5);
  const topRing = chamferRing(16.0, 14.0, 3.6);

  const glass = ['#46758f', '#5284a0', '#3a667f', '#5d91ad'];
  const silver = '#dce3ea';
  const mechDark = '#243442';
  const podiumDark = '#283947';

  // 1) 저층부 호텔/상업 포디엄 (0 ~ 26m)
  const podRing = chamferRing(26.5, 24.0, 4.5);
  for (let i = 0; i < podRing.length; i++) {
    const a = podRing[i], b = podRing[(i + 1) % podRing.length];
    addQuad(buckets, 0, [a[0], 0, a[1]], [a[0], 26, a[1]], [b[0], 26, b[1]], [b[0], 0, b[1]], podiumDark);
    addQuad(buckets, 0, [a[0] * 1.01, 24.6, a[1] * 1.01], [a[0] * 1.01, 26.2, a[1] * 1.01], [b[0] * 1.01, 26.2, b[1] * 1.01], [b[0] * 1.01, 24.6, b[1] * 1.01], silver);
  }
  addCap(buckets, podRing, 26, '#6a7884');
  // Break up the deep podium with recessed shop windows and a steel grid.
  for (const i of [1,3,5,7]) {
    const a=podRing[i], b=podRing[(i+1)%8];
    const point=(t,y,d)=>[(a[0]+t*(b[0]-a[0]))*d,y,(a[1]+t*(b[1]-a[1]))*d];
    for(let j=0;j<8;j++){
      const f=j/8,r=(j+1)/8;
      addQuad(buckets,0,point(f,0,1.017),point(f,24.6,1.017),point(f+.014,24.6,1.017),point(f+.014,0,1.017),silver);
      for(const y of [1,9,17]){
        addQuad(buckets,y===1&&(j===3||j===4)?1:0,
          point(f+.015,y,1.012),point(f+.015,y+5.8,1.012),point(r-.005,y+5.8,1.012),point(r-.005,y,1.012),
          y===1&&(j===3||j===4)?'#efd9ac':glass[(j+y)%4]);
      }
    }
  }

  // 2) 101층 초고층 테이퍼 유리 샤프트 (26 ~ 390m, 3개 피난/기계층 루버 대역)
  const tiers = [
    { y0: 26, y1: 112, mech: false },
    { y0: 112, y1: 120, mech: true },
    { y0: 120, y1: 206, mech: false },
    { y0: 206, y1: 214, mech: true },
    { y0: 214, y1: 300, mech: false },
    { y0: 300, y1: 308, mech: true },
    { y0: 308, y1: 390, mech: false },
  ];
  const ringAt = y => lerpRing(baseRing, topRing, Math.max(0, Math.min(1, (y - 26) / 364)));

  for (const t of tiers) {
    const r0 = ringAt(t.y0), r1 = ringAt(t.y1);
    for (let i = 0; i < r0.length; i++) {
      const j = (i + 1) % r0.length;
      const col = t.mech ? mechDark : glass[i % glass.length];
      addQuad(buckets, 0, [r0[i][0], t.y0, r0[i][1]], [r1[i][0], t.y1, r1[i][1]], [r1[j][0], t.y1, r1[j][1]], [r0[j][0], t.y0, r0[j][1]], col);
    }
  }

  // 수평 은색 스팬드럴과 야간 호텔/레지던스 창 불빛 (26 ~ 390m, 42개 대표 대역)
  const bands = 42;
  for (let f = 0; f < bands; f++) {
    const y0 = 26 + f * (364 / bands);
    const y1 = y0 + 1.15;
    if ((y0 > 110 && y0 < 121) || (y0 > 204 && y0 < 215) || (y0 > 298 && y0 < 309)) continue;
    const r0 = offsetRing(ringAt(y0), 0.16);
    const r1 = offsetRing(ringAt(y1), 0.16);
    for (let i = 0; i < r0.length; i++) {
      const j = (i + 1) % r0.length;
      addQuad(buckets, 0, [r0[i][0], y0, r0[i][1]], [r1[i][0], y1, r1[i][1]], [r1[j][0], y1, r1[j][1]], [r0[j][0], y0, r0[j][1]], silver);
      if (i % 2 === 1 && (f * 11 + i * 7) % 10 < 3) {
        const wy0 = y0 + 1.9, wy1 = y0 + 6.5;
        const wr0 = offsetRing(ringAt(wy0), 0.18), wr1 = offsetRing(ringAt(wy1), 0.18);
        const seg = (f + i) % 3;
        const t0 = 0.08 + seg * 0.28, t1 = t0 + 0.26;
        const p0 = [wr0[i][0] + (wr0[j][0] - wr0[i][0]) * t0, wy0, wr0[i][1] + (wr0[j][1] - wr0[i][1]) * t0];
        const p1 = [wr1[i][0] + (wr1[j][0] - wr1[i][0]) * t0, wy1, wr1[i][1] + (wr1[j][1] - wr1[i][1]) * t0];
        const p2 = [wr1[i][0] + (wr1[j][0] - wr1[i][0]) * t1, wy1, wr1[i][1] + (wr1[j][1] - wr1[i][1]) * t1];
        const p3 = [wr0[i][0] + (wr0[j][0] - wr0[i][0]) * t1, wy0, wr0[i][1] + (wr0[j][1] - wr0[i][1]) * t1];
        addQuad(buckets, 1, p0, p1, p2, p3, (f + i) % 5 === 0 ? '#dceaf7' : '#f2dfba');
      }
    }
  }

  // 모서리 은색 수직 리브
  const rib0 = offsetRing(ringAt(26), 0.28), rib1 = offsetRing(ringAt(390), 0.28);
  for (let i = 0; i < rib0.length; i += 2) {
    const j = (i + 1) % rib0.length;
    addQuad(buckets, 0, [rib0[i][0], 26, rib0[i][1]], [rib1[i][0], 390, rib1[i][1]], [rib1[j][0], 390, rib1[j][1]], [rib0[j][0], 26, rib0[j][1]], '#d1dbe4');
  }

  // 3) 최상층 전망대(98~100층)와 크라운 (390 ~ 411.6m)
  const cr0 = ringAt(390);
  const cr1 = chamferRing(14.2, 12.2, 3.2);
  for (let i = 0; i < cr0.length; i++) {
    const j = (i + 1) % cr0.length;
    addQuad(buckets, 0, [cr0[i][0], 390, cr0[i][1]], [cr1[i][0], 411.6, cr1[i][1]], [cr1[j][0], 411.6, cr1[j][1]], [cr0[j][0], 390, cr0[j][1]], '#8da8bc');
    const g0 = offsetRing(cr0, 0.22);
    const g1 = offsetRing(lerpRing(cr0, cr1, 0.45), 0.22);
    // 98~100층 전망대 야간 유리 띠 + 최상단 야간 테두리 빛
    addQuad(buckets, 1, [g0[i][0], 391.5, g0[i][1]], [g1[i][0], 399.5, g1[i][1]], [g1[j][0], 399.5, g1[j][1]], [g0[j][0], 391.5, g0[j][1]], '#e8f1fa');
    const topGlow = offsetRing(cr1, 0.22);
    addQuad(buckets, 1, [topGlow[i][0], 409.2, topGlow[i][1]], [topGlow[i][0], 411.4, topGlow[i][1]], [topGlow[j][0], 411.4, topGlow[j][1]], [topGlow[j][0], 409.2, topGlow[j][1]], '#f5e6c8');
  }
  addCap(buckets, cr1, 411.6, '#7a8c99');

  await exportBuckets(buckets, ['HaeundaeLCT_panel', 'HaeundaeLCT_glow'], [0.70, 0.72, 0.76], 'public/models/heroes/haeundae-lct.glb', 'haeundae-lct-');
  console.log('Generated public/models/heroes/haeundae-lct.glb', buckets[0].reduce((n, [p]) => n + p.length - 2, 0), '+', buckets[1].length * 2, 'tris');
}

await buildBifc();
await buildHaeundaeLct();
