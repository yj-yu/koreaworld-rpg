// 인천국제공항 제1여객터미널 외장. 대통령기록관은 scripts/regional-landmarks/chungcheong/sejong.mjs가 만든다.
// 인천국제공항 제1여객터미널: 인천 중구 공항로 272 (37.4493, 126.4514), 높이 약 32m (전통 처마 곡선의 대형 아치 날개 지붕과 유리 출국장).
// 위치와 대표 높이는 공개 기록 기준이며, 평면 치수, 창 분할, 패널 색, 야간 조명은 추정(approxFacade, approxDims, est: 1).
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';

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

function addBox(buckets, lit, x0, x1, y0, y1, z0, z1, hex, topHex = hex) {
  addQuad(buckets, lit, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex);
  addQuad(buckets, lit, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex);
  addQuad(buckets, lit, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex);
  addQuad(buckets, lit, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex);
  addQuad(buckets, lit, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], topHex);
  addQuad(buckets, lit, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex);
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
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.30 : 0.40).setMetallicFactor(lit ? 0.06 : 0.28);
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

// 1. 인천국제공항 제1여객터미널 (32.0m, 148m 날개형 아치 지붕 + 출국장 유리 파사드 + 야간 콘코스 조명)
async function buildIncheonAirportT1() {
  const buckets = [[], []];
  const silverRoof = '#cfd7df', silverRib = '#dde4ec', roofEdge = '#9aa6b2';
  const glass = '#2a5269', steelPier = '#44505c', canopy = '#b8c3ce';

  // 1) 출국장 본체 하부 매스 (x = -70..+70, z = -22..+22, y = 0..17.5m)
  addBox(buckets, 0, -70, 70, 0, 17.5, -22, 22, glass, '#5a6875');
  // 수직 철골 기둥 (15개 베이)
  for (let i = -7; i <= 7; i++) {
    const cx = i * 9.8;
    addBox(buckets, 0, cx - 0.55, cx + 0.55, 0, 18.0, 21.6, 22.6, steelPier);
    addBox(buckets, 0, cx - 0.55, cx + 0.55, 0, 18.0, -22.6, -21.6, steelPier);
  }
  // 출국장 야간 내부 발광 유리 띠 (남/북 양면)
  addQuad(buckets, 1, [-66, 2.2, 22.12], [66, 2.2, 22.12], [66, 15.8, 22.12], [-66, 15.8, 22.12], '#f2e0ba');
  addQuad(buckets, 1, [66, 2.2, -22.12], [-66, 2.2, -22.12], [-66, 15.8, -22.12], [66, 15.8, -22.12], '#e6eff8');

  // 2) 전면 커브사이드 출입 캐노피 (z = 22..29m, y = 9.5..11.2m)
  addBox(buckets, 0, -68, 68, 9.6, 11.1, 22, 29, canopy, silverRoof);
  addQuad(buckets, 1, [-66, 9.8, 29.08], [66, 9.8, 29.08], [66, 10.5, 29.08], [-66, 10.5, 29.08], '#dceeff');

  // 3) 상징적 곡선 날개 아치 지붕 (x = -74..+74, 중앙 높이 32.0m, 양끝 19.5m)
  const segs = 12;
  const roofY = x => 19.5 + 12.5 * Math.cos((x / 74) * (Math.PI / 2));
  const thick = 2.6;
  const zHalf = 27.5;

  for (let i = 0; i < segs; i++) {
    const x0 = -74 + (148 * i) / segs;
    const x1 = -74 + (148 * (i + 1)) / segs;
    const y0 = roofY(x0), y1 = roofY(x1);
    const yb0 = y0 - thick, yb1 = y1 - thick;
    // 지붕 윗면 (+Y)
    addQuad(buckets, 0, [x0, y0, zHalf], [x1, y1, zHalf], [x1, y1, -zHalf], [x0, y0, -zHalf], i % 2 ? silverRoof : '#c4cdd6');
    // 지붕 아랫면 (-Y)
    addQuad(buckets, 0, [x0, yb0, -zHalf], [x1, yb1, -zHalf], [x1, yb1, zHalf], [x0, yb0, zHalf], '#8a96a3');
    // 남측/북측 처마 단면
    addQuad(buckets, 0, [x0, yb0, zHalf], [x1, yb1, zHalf], [x1, y1, zHalf], [x0, y0, zHalf], silverRib);
    addQuad(buckets, 0, [x1, yb1, -zHalf], [x0, yb0, -zHalf], [x0, y0, -zHalf], [x1, y1, -zHalf], silverRib);
    // 처마 아래 야간 선형 조명
    addQuad(buckets, 1, [x0, yb0 + 0.4, zHalf + 0.12], [x1, yb1 + 0.4, zHalf + 0.12], [x1, yb1 + 1.0, zHalf + 0.12], [x0, yb0 + 1.0, zHalf + 0.12], '#cfe8ff');
    // 지붕 아래 클리어스토리 유리벽 (17.5m ~ 아치 하단)
    if (yb0 > 17.6 || yb1 > 17.6) {
      const c0 = Math.max(17.5, yb0), c1 = Math.max(17.5, yb1);
      addQuad(buckets, 0, [x0, 17.5, 22.0], [x1, 17.5, 22.0], [x1, c1, 22.0], [x0, c0, 22.0], glass);
      addQuad(buckets, 0, [x1, 17.5, -22.0], [x0, 17.5, -22.0], [x0, c0, -22.0], [x1, c1, -22.0], glass);
    }
  }
  // 동/서 양끝 지붕 마구리
  const yEnd = roofY(74);
  addQuad(buckets, 0, [74, yEnd - thick, zHalf], [74, yEnd - thick, -zHalf], [74, yEnd, -zHalf], [74, yEnd, zHalf], roofEdge);
  addQuad(buckets, 0, [-74, yEnd - thick, -zHalf], [-74, yEnd - thick, zHalf], [-74, yEnd, zHalf], [-74, yEnd, -zHalf], roofEdge);

  await exportBuckets(buckets, ['IncheonT1_panel', 'IncheonT1_glow'], [0.74, 0.72, 0.78], 'public/models/heroes/incheon-airport-t1.glb');
  console.log('Generated public/models/heroes/incheon-airport-t1.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildIncheonAirportT1();
