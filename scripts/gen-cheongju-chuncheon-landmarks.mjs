// 청주국제공항 여객터미널. 춘천역 역사는 scripts/gen-chuncheon-station.mjs가 만든다.
// 청주국제공항 여객터미널: 충북 청주시 청원구, 높이 약 20m (120m 광폭 유리 대합실, 쌍날개 유선형 흰 지붕, 도로변 캐노피, 야간 조명).
// 외벽 패널 분할, 지붕 곡률, 야간 조명, 치수는 공개 건축 정보에 맞춘 추정(est, approxFacade, approxDims).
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
      .setRoughnessFactor(lit ? 0.34 : (matOpts.rough ?? 0.36))
      .setMetallicFactor(lit ? 0.08 : (matOpts.metal ?? 0.30))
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

// 1. 청주국제공항 여객터미널 (120m 광폭 유리 대합실 + 쌍날개 유선형 흰 지붕 + 도로변 캐노피)
async function buildCheongjuAirportTerminal() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  const halfX = 60.0; // 총 폭 120m
  const halfZ = 18.0; // 총 깊이 36m
  const wallH = 14.2;
  const wingY = x => {
    const u = Math.abs(x) / halfX; // 0 .. 1
    // 중앙 20.0m에서 양 날개로 유선형 활강 곡선 (15.0m ~ 20.0m)
    return 15.2 + 4.8 * Math.cos(u * Math.PI * 0.5) + 0.9 * Math.sin(u * Math.PI);
  };

  // 1) 본체 기단 및 출입국 유리 대합실
  addBox(buckets, -halfX, halfX, 0, 3.4, -halfZ, halfZ, '#c6ccd2', 0);
  addBox(buckets, -halfX + 0.4, halfX - 0.4, 3.4, wallH, -halfZ + 0.4, halfZ - 0.4, '#356a85', 0);

  // 도로변(+Z)과 주기장 쪽(-Z) 수직 철골 기둥 및 따뜻한 야간 터미널 창
  const bays = 16;
  const dx = (halfX * 2) / bays;
  for (let i = 0; i <= bays; i++) {
    const x = -halfX + i * dx;
    const h = wingY(x);
    addBox(buckets, x - 0.32, x + 0.32, 0, h - 0.4, halfZ - 0.34, halfZ + 0.34, '#e2e8ee', 0);
    addBox(buckets, x - 0.32, x + 0.32, 0, h - 0.4, -halfZ - 0.34, -halfZ + 0.34, '#cdd5dd', 0);

    if (i < bays) {
      const x0 = x + 0.48, x1 = x + dx - 0.48;
      const hm = wingY((x0 + x1) * 0.5);
      const litFront = i >= 2 && i <= 13;
      pushQuad([x0, 4.2, halfZ + 0.1], [x0, 12.6, halfZ + 0.1], [x1, 12.6, halfZ + 0.1], [x1, 4.2, halfZ + 0.1], litFront ? '#f3e1ba' : '#3d7490', litFront ? 1 : 0);
      pushQuad([x1, 4.2, -halfZ - 0.1], [x1, 12.0, -halfZ - 0.1], [x0, 12.0, -halfZ - 0.1], [x0, 4.2, -halfZ - 0.1], (i % 2 === 0) ? '#ecd9b2' : '#326079', (i % 2 === 0) ? 1 : 0);
      pushQuad([x0, 13.0, halfZ + 0.05], [x0, hm - 1.0, halfZ + 0.05], [x1, hm - 1.0, halfZ + 0.05], [x1, 13.0, halfZ + 0.05], '#47809e', 0);
    }
  }

  // 2) 쌍날개 유선형 흰 철골 지붕 (대칭 돌출로 원점 중앙 유지)
  const rHalfZ = halfZ + 5.0;
  const segs = 16;
  const rDx = ((halfX + 3.5) * 2) / segs;
  for (let i = 0; i < segs; i++) {
    const x0 = -(halfX + 3.5) + i * rDx;
    const x1 = x0 + rDx;
    const y0 = wingY(Math.max(-halfX, Math.min(halfX, x0)));
    const y1 = wingY(Math.max(-halfX, Math.min(halfX, x1)));
    const shade = i % 2 === 0 ? '#ebeff2' : '#dde3e9';
    pushQuad([x0, y0, rHalfZ], [x0, y0, -rHalfZ], [x1, y1, -rHalfZ], [x1, y1, rHalfZ], shade, 0);
    // 도로변(+Z) 전면 처마 및 야간 라인 조명
    pushQuad([x0, y0 - 0.95, rHalfZ], [x0, y0, rHalfZ], [x1, y1, rHalfZ], [x1, y1 - 0.95, rHalfZ], '#c8d2dc', 0);
    pushQuad([x0, y0 - 0.80, rHalfZ + 0.08], [x0, y0 - 0.40, rHalfZ + 0.08], [x1, y1 - 0.40, rHalfZ + 0.08], [x1, y1 - 0.80, rHalfZ + 0.08], '#e0f2fc', 1);
    // 주기장 쪽(-Z) 처마
    pushQuad([x1, y1 - 0.95, -rHalfZ], [x1, y1, -rHalfZ], [x0, y0, -rHalfZ], [x0, y0 - 0.95, -rHalfZ], '#bcc7d1', 0);
  }

  // 3) 도로변 승하차 캐노피 (+Z) 및 에어사이드 처마 (-Z)
  addBox(buckets, -48.0, 48.0, 5.2, 6.4, halfZ, halfZ + 6.0, '#dfe5ec', 0);
  pushQuad([-47.5, 5.4, halfZ + 6.1], [-47.5, 6.0, halfZ + 6.1], [47.5, 6.0, halfZ + 6.1], [47.5, 5.4, halfZ + 6.1], '#f5e2ba', 1);
  addBox(buckets, -44.0, 44.0, 5.2, 6.2, -halfZ - 5.5, -halfZ, '#cfd6de', 0);
  for (let k = -3; k <= 3; k++) {
    const cx = k * 15.0;
    addBox(buckets, cx - 0.45, cx + 0.45, 0, 5.2, halfZ + 4.5, halfZ + 5.4, '#b2bcc6', 0);
  }

  await exportBuckets(
    buckets,
    ['CheongjuAirportTerminal_panel', 'CheongjuAirportTerminal_glow'],
    [0.64, 0.62, 0.54],
    'public/models/heroes/cheongju-airport-terminal.glb',
    { rough: 0.35, metal: 0.30 }
  );
  console.log('Generated public/models/heroes/cheongju-airport-terminal.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildCheongjuAirportTerminal();
