// 더플라자호텔, 시청역 6번 출구. 건물 높이와 24개 모서리는 c_0_0 청크를 사용한다.
// 서울광장 쪽의 접힌 창틀 16단, 띠창, 모서리와 저층 격자는 아래 사진을 눈으로 대조했다.
// https://commons.wikimedia.org/wiki/File:Seoul_Plaza_under_renovation_in_April_2025.jpg
// 층별 높이, 창 깊이와 색, 후면, 점등은 추정이다. 상가 입구와 충돌 처리는 기존 건물에 둔다.
import { readFileSync } from 'node:fs';
import { quantize } from '@gltf-transform/functions';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Document, NodeIO, VertexLayout } from '@gltf-transform/core';
import { Color, Vector3 } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const output = 'public/models/heroes/the-plaza-seoul.glb';
const { buildings } = decodeChunk(new Uint8Array(readFileSync('public/chunks/c_0_0.bin')).buffer);
const fp = buildings.find(b => b.pts.length === 48 && Math.abs(b.h - 77) < 0.1 &&
  Math.hypot(b.pts[36] + 11.8, b.pts[37] - 190.2) < 0.05);
if (!fp) throw Error('The Plaza Seoul footprint changed');

const n = fp.pts.length / 2;
const ring = Array.from({length: n}, (_, i) => new Vector3(fp.pts[2*i], 0, fp.pts[2*i + 1]));
const origin = ring.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(n);
const walls = ring.map((p, i) => {
  const dir = ring[(i + 1) % n].clone().sub(p);
  const w = dir.length();
  dir.normalize();
  return { start: p.clone().sub(origin), dir, w, out: new Vector3(dir.z, 0, -dir.x) };
});

// gen-hapjeong-station과 같은 두 재질 묶음. 안쪽 창과 비스듬한 네 면 모두 실제 법선을 쓴다.
const buckets = [0, 1].map(() => ({ pos: [], norm: [], col: [], idx: [] }));
function quad(a, b, c, d, color, lit = false) {
  const { pos, norm, col, idx } = buckets[+lit];
  const normal = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
  const rgb = new Color(color).toArray();
  const k = pos.length / 3;
  for (const p of [a, b, c, d]) {
    pos.push(p.x, p.y, p.z);
    norm.push(normal.x, normal.y, normal.z);
    col.push(...rgb);
  }
  idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
}

const frontBays = new Map([[16, 3], [17, 1], [18, 16], [19, 2]]);
const sill = 15.0, lintel = 65.0, crest = 76.2;
for (const [i, { start, dir, w, out }] of walls.entries()) {
  // 꺾인 벽끼리 같은 깊이에서 만나도록 두 벽 법선의 이등분선을 모서리에 사용한다.
  const join = other => other.dot(dir) / (1 + other.dot(out));
  const m0 = join(walls[(i + n - 1) % n].out), m1 = join(walls[(i + 1) % n].out);
  const pt = (u, y, d) => {
    const p = start.clone().addScaledVector(dir, u + d * (m0 + (m1 - m0) * u / w));
    p.y = y;
    return p.addScaledVector(out, d);
  };
  const rect = (l, r, b, t, d, color, lit) =>
    quad(pt(l,b,d), pt(l,t,d), pt(r,t,d), pt(r,b,d), color, lit);
  const band = (b, t, d, color, lit) => rect(0, w, b, t, d, color, lit);
  const bays = frontBays.get(i);

  // 기존 상가와 간판은 열어 두고, 위쪽에 어두운 유리와 밝은 타공 무늬를 두른다.
  band(4.8, sill, 0.17, '#25353b');
  if (bays) {
    band(5.08, 7.35, 0.24, '#bdb59e');
    quad(pt(0,4.8,0), pt(0,4.8,0.32), pt(w,4.8,0.32), pt(w,4.8,0), '#796856');
    quad(pt(0,14.38,0.17), pt(0,14.38,0.61), pt(w,14.38,0.61), pt(w,14.38,0.17), '#847869');
  }
  if (w > 2.8) {
    const count = Math.ceil(w / 4.6), pitch = w / count;
    for (let k = 0; k < count; k++) {
      const x = (k + 0.5) * pitch;
      rect(x - 0.11, x + 0.11, 7.45, 14.4, 0.22, '#43515a');
      if (!bays) continue;
      // 밝은 패널 속 비대칭 개구부 두 개를 위아래가 좁아지는 육각형으로 표현한다.
      for (const side of [-1, 1]) {
        const half = pitch * 0.22, cx = x + side * pitch * 0.25;
        const p = (u, y) => pt(cx + u * half, 6.215 + y, 0.29);
        const slant = k % 2 ? 0.26 : -0.26, mid = 0.28 * side;
        const a = p(-1, mid), b = p(1, mid);
        quad(p(-0.52 + slant, -0.96), a, b, p(0.52 + slant, -0.96), '#182529');
        quad(a, p(-0.54 - slant, 0.96), p(0.54 - slant, 0.96), b, '#182529');
      }
    }
  }
  band(4.8, 5.08, 0.32, '#a89985');
  band(7.35, 7.65, 0.32, '#86796a');
  band(10.1, 10.33, 0.26, '#49585b');
  band(13.3, 14.38, 0.26, '#192730');
  band(14.38, sill, 0.61, '#c9bdab');

  if (bays) {
    // 한 칸은 사다리꼴 네 면과 안쪽 유리 한 장. 정면 20칸과 동쪽 돌아가는 2칸.
    const dw = w / bays, dy = (lintel - sill) / 16;
    const glass = ['#465568', '#7c909f', '#a3b1be', '#6b8297', '#94a9b2'];
    // 같은 방향의 면을 연속 배치하면 압축된 법선, 색상 데이터 크기가 줄어든다.
    const sides = Array.from({ length: 5 }, () => []);
    for (let row = 0; row < 16; row++) {
      for (let col = 0; col < bays; col++) {
        const x = col * dw, y = sill + row * dy;
        const a = pt(x, y, 0.61), b = pt(x, y + dy, 0.61);
        const c = pt(x + dw, y + dy, 0.61), d = pt(x + dw, y, 0.61);
        const l = x + dw * 0.26, r = x + dw * 0.74, lo = y + dy * 0.22, hi = y + dy * 0.76;
        const e = pt(l, lo, 0.17), f = pt(l, hi, 0.17), g = pt(r, hi, 0.17), h = pt(r, lo, 0.17);
        sides[0].push([a, b, f, e, '#c1b7aa']);
        sides[1].push([b, c, g, f, '#9f9587']);
        sides[2].push([c, d, h, g, '#b7ab9e']);
        sides[3].push([d, a, e, h, '#d4ccbf']);
        const shade = ((i + 1) * 137 + row * 47 + col * 29 + row * col * 7) % 101;
        sides[4].push([e, f, g, h, row === 15 ? '#34404d' : glass[shade % glass.length], row < 15 && shade < 23]);
      }
    }
    for (const side of sides) for (const face of side) quad(...face);
  } else if (i < 8 && w >= 4.0) {
    // 후면의 반복 창은 얕은 창대와 세로 기둥으로 단순화한다.
    band(sill, lintel, 0.17, '#495664');
    const cols = Math.max(1, Math.round(w / 3.6));
    for (let k = 0; k <= cols; k++) {
      const u = k * w / cols;
      rect(Math.max(0, u - 0.86), Math.min(w, u + 0.86), sill, lintel, 0.25, '#b9ad99');
    }
    for (let k = 0; k <= 16; k++) {
      const y = sill + (lintel - sill) * k / 16;
      band(Math.max(sill, y - 0.61), Math.min(lintel, y + 0.61), 0.32, '#ccbea7');
    }
  } else {
    // 양 끝 검은 금속 코어와 수직 이음매.
    band(sill, crest, 0.17, '#343137');
    for (let u = 0.3; u < w - 0.1; u += 0.86) rect(u, u + 0.09, sill, crest, 0.26, '#514a46');
    continue;
  }

  // 꼭대기의 연속 유리 띠와 얇은 석재 마감. 옥상 표지 위치는 비워 둔다.
  band(lintel, lintel + 1.1, 0.61, '#d4ccbf');
  band(lintel + 1.1, 69.1, 0.19, '#273342');
  band(69.1, crest, 0.34, '#c4baaf');
  for (let u = 1.6; u < w; u += 3.1) {
    rect(u - 0.07, Math.min(w, u + 0.07), lintel + 1.1, 69.1, 0.26, '#897f72');
    rect(u - 0.04, Math.min(w, u + 0.04), 69.1, crest, 0.39, '#a89c8b');
  }
  band(72.6, 72.7, 0.43, '#b1a38f');
  band(crest - 0.25, crest, 0.46, '#635a53');
}

const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
const attr = (arr, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(arr);
for (const [lit, { pos, norm, col, idx }] of buckets.entries()) {
  const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.34 : 0.64).setMetallicFactor(0.08);
  if (lit) mat.setEmissiveFactor([0.66, 0.46, 0.24]);
  const prim = doc.createPrimitive().setMaterial(mat).setIndices(attr(new Uint16Array(idx), 'SCALAR'));
  for (const [key, value] of Object.entries({ POSITION: pos, NORMAL: norm, COLOR_0: col })) {
    prim.setAttribute(key, attr(new Float32Array(value)));
  }
  scene.addChild(doc.createNode(lit ? 'Plaza_glow' : 'Plaza_panel').setMesh(doc.createMesh().addPrimitive(prim)));
}
await doc.transform(quantize({ pattern: /^(NORMAL|COLOR_0)$/, quantizeNormal: 8, quantizeColor: 8 }));
await new NodeIO().setVertexLayout(VertexLayout.SEPARATE).registerExtensions([KHRMeshQuantization]).write(output, doc);
console.log(output, buckets.map(b => b.idx.length / 3), 'triangles', readFileSync(output).length, 'bytes');
