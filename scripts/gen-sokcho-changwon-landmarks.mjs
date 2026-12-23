// 속초아이 대관람차.
// 속초아이 대관람차: 강원 속초시 속초해수욕장, 높이 약 65m (탑승 데크, 쌍둥이 A형 흰 철골 지지대, 65m 원형 림과 스포크, 18개 캐빈, 야간 LED 조명).
// 휠 반경, 캐빈 수, 지붕 곡률, 야간 조명, 치수는 공개 건축 정보에 맞춘 추정(est, approxFacade, approxDims).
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
      .setRoughnessFactor(lit ? 0.30 : (matOpts.rough ?? 0.34))
      .setMetallicFactor(lit ? 0.08 : (matOpts.metal ?? 0.40))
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

// 1. 속초아이 대관람차 (65m, 해변 탑승 데크 + 쌍둥이 A형 철골 지지대 + 18개 캐빈 + 야간 LED 림/스포크)
async function buildSokchoEyeWheel() {
  const buckets = [[], []];
  const cy = 35.0; // 허브 중심 높이
  const rRim = 28.0; // 림 반경 (상단 캐빈 포함 65.0m)

  // 1) 해변 탑승 광장 데크 및 탑승장 캐노피 (0 ~ 5.2m)
  addBox(buckets, -16.0, 16.0, 0, 2.2, -8.0, 8.0, '#c8cfd6', 0);
  addBox(buckets, -10.0, 10.0, 2.2, 5.0, -5.5, 5.5, '#356a85', 0);
  addBox(buckets, -11.0, 11.0, 4.8, 5.4, -6.2, 6.2, '#e2e8ee', 0);
  buckets[1].push([[[-9.6, 2.6, 5.6], [-9.6, 4.6, 5.6], [9.6, 4.6, 5.6], [9.6, 2.6, 5.6]], null, new Color('#f4e0b8').toArray()]);
  buckets[1].push([[[9.6, 2.6, -5.6], [9.6, 4.6, -5.6], [-9.6, 4.6, -5.6], [-9.6, 2.6, -5.6]], null, new Color('#f4e0b8').toArray()]);

  // 2) 쌍둥이 흰 철골 A형 지지대 (앞 +Z, 뒤 -Z)
  for (const sz of [-1, 1]) {
    const hub = [0, cy, sz * 3.8];
    const footL = [-13.5, 2.0, sz * 7.2];
    const footR = [13.5, 2.0, sz * 7.2];
    addStrut(buckets, footL, hub, 0.65, '#e6ecf2', 0);
    addStrut(buckets, footR, hub, 0.65, '#e6ecf2', 0);
    // 중간 가로 브레이스
    addStrut(buckets, [-7.2, 17.5, sz * 5.6], [7.2, 17.5, sz * 5.6], 0.35, '#d2dae2', 0);
  }
  // 중앙 수평 허브 축과 발광 허브 링
  addStrut(buckets, [0, cy, -4.4], [0, cy, 4.4], 1.15, '#dce3ea', 0);
  addBox(buckets, -2.4, 2.4, cy - 2.4, cy + 2.4, -4.5, -4.0, '#7ee8fc', 1);
  addBox(buckets, -2.4, 2.4, cy - 2.4, cy + 2.4, 4.0, 4.5, '#7ee8fc', 1);

  // 3) 원형 외곽 림 (앞뒤 이중 림)과 야간 LED 발광 링 (24분할)
  const rimSeg = 24;
  for (let i = 0; i < rimSeg; i++) {
    const a0 = (i / rimSeg) * Math.PI * 2;
    const a1 = ((i + 1) / rimSeg) * Math.PI * 2;
    const x0 = Math.cos(a0) * rRim, y0 = cy + Math.sin(a0) * rRim;
    const x1 = Math.cos(a1) * rRim, y1 = cy + Math.sin(a1) * rRim;
    for (const sz of [-1.6, 1.6]) {
      addStrut(buckets, [x0, y0, sz], [x1, y1, sz], 0.36, '#e6ecf2', 0);
    }
    // 발광 LED 외곽 림 띠
    const ledHex = i % 4 < 2 ? '#84e6fc' : '#f7d894';
    const rLed = rRim + 0.42;
    buckets[1].push([
      [
        [Math.cos(a0) * rLed, cy + Math.sin(a0) * rLed, -1.7],
        [Math.cos(a1) * rLed, cy + Math.sin(a1) * rLed, -1.7],
        [Math.cos(a1) * rLed, cy + Math.sin(a1) * rLed, 1.7],
        [Math.cos(a0) * rLed, cy + Math.sin(a0) * rLed, 1.7],
      ],
      null,
      new Color(ledHex).toArray(),
    ]);
  }

  // 4) 12개 방사형 스포크 (짝수 스포크에 야간 발광 라인)
  const spokes = 12;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const tx = Math.cos(a) * rRim, ty = cy + Math.sin(a) * rRim;
    const isLit = i % 2 === 0 ? 1 : 0;
    addStrut(buckets, [0, cy, 0], [tx, ty, 0], isLit ? 0.24 : 0.20, isLit ? '#a4ecfc' : '#ced6de', isLit);
  }

  // 5) 18개 승객용 관람 캐빈 (최상단 캐빈 지붕 높이 65.0m)
  const cabins = 18;
  for (let i = 0; i < cabins; i++) {
    const a = (i / cabins) * Math.PI * 2;
    const cx = Math.cos(a) * rRim, topY = cy + Math.sin(a) * rRim + 2.0;
    const cw = 1.15, ch = 2.6, cd = 1.45;
    addBox(buckets, cx - cw, cx + cw, topY - ch, topY, -cd, cd, i % 3 === 0 ? '#e6edf2' : '#d2dce4', 0);
    // 캐빈 야간 창문 불빛
    const litHex = i % 2 === 0 ? '#f6e2b4' : '#cceefb';
    buckets[1].push([[[cx - cw * 0.75, topY - ch * 0.75, cd + 0.06], [cx - cw * 0.75, topY - ch * 0.2, cd + 0.06], [cx + cw * 0.75, topY - ch * 0.2, cd + 0.06], [cx + cw * 0.75, topY - ch * 0.75, cd + 0.06]], null, new Color(litHex).toArray()]);
    buckets[1].push([[[cx + cw * 0.75, topY - ch * 0.75, -cd - 0.06], [cx + cw * 0.75, topY - ch * 0.2, -cd - 0.06], [cx - cw * 0.75, topY - ch * 0.2, -cd - 0.06], [cx - cw * 0.75, topY - ch * 0.75, -cd - 0.06]], null, new Color(litHex).toArray()]);
  }

  await exportBuckets(
    buckets,
    ['SokchoEyeWheel_panel', 'SokchoEyeWheel_glow'],
    [0.62, 0.72, 0.76],
    'public/models/heroes/sokcho-eye-wheel.glb',
    { rough: 0.30, metal: 0.48 }
  );
  console.log('Generated public/models/heroes/sokcho-eye-wheel.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildSokchoEyeWheel();
