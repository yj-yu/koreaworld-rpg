// 순천과 원주 지역 랜드마크 2종 (순천만국가정원 꿈의다리, 원주 소금산 출렁다리).
// 순천만국가정원 꿈의다리: 전남 순천시 동천, 높이 약 14m (분절형 다채로운 기하학 모자이크 컨테이너 갤러리 모듈, 매립형 조망창, 하천 교각, 야간 실내 갤러리 조명).
// 원주 소금산 출렁다리: 강원 원주시 소금산, 높이 약 32m (쌍둥이 적색,은색 A형 철골 주탑, 현수 주케이블과 수직 행거, 스카이워크 데크와 난간, 야간 케이블 LED 조명).
// 경간, 모듈 비례, 주탑 규격, 케이블 처짐, 야간 조명, 치수는 공개 건축 정보에 맞춘 추정(est, approxFacade, approxDims).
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
      .setRoughnessFactor(lit ? 0.30 : (matOpts.rough ?? 0.38))
      .setMetallicFactor(lit ? 0.08 : (matOpts.metal ?? 0.36))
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


// The Suncheon container bridge now comes from scripts/gen-suncheon-dream-bridge.mjs.

// 2. 원주 소금산 출렁다리 (32m, 쌍둥이 적색,은색 A형 주탑 + 현수 주케이블과 수직 행거 + 스카이워크 데크와 난간 + 야간 LED 케이블 조명)
async function buildWonjuSogeumsanBridge() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  const towerX = 46.0;
  const anchorX = 72.0;
  const towerTopY = 30.8;
  const deckY = x => {
    const u = Math.min(1, Math.abs(x) / anchorX);
    return 10.6 - 1.4 * u * u; // 중앙 10.6m, 양단 9.2m 완만한 아치
  };
  const cableY = x => {
    const ax = Math.abs(x);
    if (ax <= towerX) {
      const u = ax / towerX; // 0 .. 1
      return 12.8 + (towerTopY - 12.8) * u * u; // 현수선 포물선
    }
    const u = Math.min(1, (ax - towerX) / (anchorX - towerX));
    return towerTopY - (towerTopY - 4.4) * u; // 앵커 블록으로 하강
  };

  // 1) 양단 암반 교대 및 케이블 정착 블록 (X = ±72m)
  for (const sx of [-1, 1]) {
    const ax = sx * anchorX;
    addBox(buckets, ax - 2.2, ax + 2.2, 0, 9.2, -3.4, 3.4, '#9ea6ae', 0);
    addBox(buckets, ax - 1.6, ax + 1.6, 0, 4.8, -4.2, 4.2, '#868f98', 0);
    // 진입 전망 게이트
    addBox(buckets, ax - 0.5, ax + 0.5, 9.2, 12.8, -2.4, -1.9, '#c8382e', 0);
    addBox(buckets, ax - 0.5, ax + 0.5, 9.2, 12.8, 1.9, 2.4, '#c8382e', 0);
    addBox(buckets, ax - 0.6, ax + 0.6, 12.4, 13.0, -2.6, 2.6, '#dce3ea', 0);
  }

  // 2) 쌍둥이 적색,은색 A형 철골 케이블 주탑 (X = ±46m, Y: 0 ~ 32.0m)
  for (const sx of [-1, 1]) {
    const tx = sx * towerX;
    // 콘크리트 주탑 기초
    addBox(buckets, tx - 2.2, tx + 2.2, 0, 3.6, -5.8, 5.8, '#a6aeb6', 0);
    // 경사진 적색 A형 주탑 다리 2쌍
    addStrut(buckets, [tx, 3.4, -5.0], [tx, towerTopY, -1.6], 0.62, '#c8382e', 0);
    addStrut(buckets, [tx, 3.4, 5.0], [tx, towerTopY, 1.6], 0.62, '#c8382e', 0);
    // 주탑 은색 수평 보 및 상부 X 브레이스
    addStrut(buckets, [tx, 9.6, -4.3], [tx, 9.6, 4.3], 0.42, '#dce3ea', 0);
    addStrut(buckets, [tx, 18.2, -3.2], [tx, 18.2, 3.2], 0.38, '#dce3ea', 0);
    addStrut(buckets, [tx, 25.2, -2.3], [tx, 25.2, 2.3], 0.36, '#dce3ea', 0);
    addStrut(buckets, [tx, 18.4, -3.0], [tx, 25.0, 2.1], 0.20, '#cfd7df', 0);
    addStrut(buckets, [tx, 18.4, 3.0], [tx, 25.0, -2.1], 0.20, '#cfd7df', 0);
    // 주탑 꼭대기 케이블 새들 및 비콘 캡 (32.0m)
    addBox(buckets, tx - 1.1, tx + 1.1, towerTopY - 0.5, towerTopY + 0.5, -2.4, 2.4, '#e2e8ee', 0);
    addBox(buckets, tx - 0.6, tx + 0.6, towerTopY + 0.5, 32.0, -1.8, 1.8, '#c8382e', 0);
    // 주탑 상부 야간 발광 강조 띠
    addBox(buckets, tx - 0.8, tx + 0.8, 25.6, 26.2, -2.2, 2.2, '#ffe09a', 1);
    addBox(buckets, tx - 0.7, tx + 0.7, 30.8, 31.4, -1.9, 1.9, '#ffe4a6', 1);
  }

  // 3) 현수 주케이블 (Z = ±2.1m) 및 야간 황금빛 LED 케이블 조명 + 수직 행거
  const segs = 24;
  const xStep = (anchorX * 2) / segs;
  for (let i = 0; i < segs; i++) {
    const x0 = -anchorX + i * xStep;
    const x1 = x0 + xStep;
    const cy0 = cableY(x0), cy1 = cableY(x1);
    const dy0 = deckY(x0), dy1 = deckY(x1);

    for (const sz of [-1, 1]) {
      const cz = sz * 2.1;
      // 강철 주케이블
      addStrut(buckets, [x0, cy0, cz], [x1, cy1, cz], 0.16, '#d4dce4', 0);
      // 야간 LED 케이블 조명선
      addStrut(buckets, [x0, cy0 - 0.24, cz], [x1, cy1 - 0.24, cz], 0.09, '#ffdf92', 1);

      // 스카이워크 데크 양측 보강 트러스 및 난간 상단 레일
      const dz = sz * 1.45;
      addStrut(buckets, [x0, dy0, dz], [x1, dy1, dz], 0.14, '#c8382e', 0);
      addStrut(buckets, [x0, dy0 + 1.35, dz], [x1, dy1 + 1.35, dz], 0.09, '#dce3ea', 0);
      // 데크 난간 야간 LED 조명 띠
      const lz = sz * 1.56;
      if (sz > 0) {
        pushQuad([x0, dy0 + 0.15, lz], [x0, dy0 + 0.42, lz], [x1, dy1 + 0.42, lz], [x1, dy1 + 0.15, lz], '#ffd984', 1);
      } else {
        pushQuad([x1, dy1 + 0.15, lz], [x1, dy1 + 0.42, lz], [x0, dy0 + 0.42, lz], [x0, dy0 + 0.15, lz], '#ffd984', 1);
      }
    }

    // 스카이워크 보행 데크 상판
    pushQuad([x0, dy0, 1.45], [x0, dy0, -1.45], [x1, dy1, -1.45], [x1, dy1, 1.45], i % 2 === 0 ? '#7c8690' : '#6f7983', 0);
    pushQuad([x0, dy0 - 0.35, 1.45], [x0, dy0, 1.45], [x1, dy1, 1.45], [x1, dy1 - 0.35, 1.45], '#b83228', 0);
    pushQuad([x1, dy1 - 0.35, -1.45], [x1, dy1, -1.45], [x0, dy0, -1.45], [x0, dy0 - 0.35, -1.45], '#b83228', 0);

    // 수직 행거 와이어 (주탑과 앵커 제외, 중앙 경간 및 측경간)
    if (i > 1 && i < segs - 1 && Math.abs(x0) > 2 && Math.abs(Math.abs(x0) - towerX) > 3) {
      if (cy0 > dy0 + 1.5) {
        for (const sz of [-1, 1]) {
          addStrut(buckets, [x0, dy0 + 0.1, sz * 1.55], [x0, cy0, sz * 2.1], 0.065, '#c4cdd6', 0);
        }
      }
    }
  }

  await exportBuckets(
    buckets,
    ['WonjuSogeumsanBridge_panel', 'WonjuSogeumsanBridge_glow'],
    [0.72, 0.58, 0.30],
    'public/models/heroes/wonju-sogeumsan-bridge.glb',
    { rough: 0.34, metal: 0.44 }
  );
  console.log('Generated public/models/heroes/wonju-sogeumsan-bridge.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildWonjuSogeumsanBridge();
