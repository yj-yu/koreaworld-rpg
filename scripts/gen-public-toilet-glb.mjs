#!/usr/bin/env node
/**
 * gen-public-toilet-glb.mjs, 공원,길가 공중화장실(public/models/public-toilet.glb) 생성. 정점색 한 primitive, 텍스처 없음(glb-lite 그대로 읽음).
 *   6 m(로컬 X) x 4 m(로컬 Z) 단층, 높이 3.1 m. 앞면 = 로컬 +Z: 남녀 출입구 두 개(어두운 개구부), 위에 파랑(남),빨강(여) 표시판, 가운데 흰 안내판.
 *   벽 연베이지 돌, 아래 화강석 띠, 평지붕 처마 0.3 m, 바닥 치마 -0.8 m(경사 덮음). 배치는 scripts/bake-street-furniture.mjs.
 *   모양,색은 서울 공원 화장실 일반형 예시(estimated)이며 개별 시설 실측이 아니다. 위치만 OSM(Overture) 실제 점.
 * 사용: node scripts/gen-public-toilet-glb.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/models/public-toilet.glb');
const P = [], N = [], C = [], I = [];
const quad = (a, b, c, d, n, col) => { const o = P.length / 3; for (const v of [a, b, c, d]) { P.push(...v); N.push(...n); C.push(...col); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
// 축 정렬 상자(6면, 바깥 법선)
const box = (x0, y0, z0, x1, y1, z1, col, skip = '') => {
  if (!skip.includes('t')) quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], col);
  if (!skip.includes('b')) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], col);
  quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], col);
  quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], col);
  quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], col);
  quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], col);
};
const WALL = [0.80, 0.74, 0.64], BASE = [0.52, 0.51, 0.50], ROOF = [0.30, 0.31, 0.33], DARK = [0.07, 0.08, 0.09], BLUE = [0.10, 0.32, 0.70], RED = [0.78, 0.16, 0.18], WHITE = [0.92, 0.92, 0.90], FRAME = [0.36, 0.37, 0.39];
const HX = 3, HZ = 2, H = 2.85;
box(-HX - .05, -.8, -HZ - .05, HX + .05, .45, HZ + .05, BASE, 'b');   // 화강석 띠 + 치마
box(-HX, .45, -HZ, HX, H, HZ, WALL, 'b');                                // 벽
box(-HX - .3, H, -HZ - .3, HX + .3, H + .22, HZ + .3, ROOF);             // 평지붕 처마
box(-HX - .1, H - .12, -HZ - .1, HX + .1, H, HZ + .1, FRAME, 't');       // 처마 아래 띠
// 앞면 출입구 두 개(남 왼쪽, 여 오른쪽), 표시판, 가운데 안내판
for (const [cx, col] of [[-1.55, BLUE], [1.55, RED]]) {
  box(cx - .6, .0, HZ, cx + .6, 2.2, HZ + .03, DARK, 'bt');
  box(cx - .7, 2.2, HZ, cx + .7, 2.28, HZ + .06, FRAME, 'b');
  box(cx - .32, 2.36, HZ, cx + .32, 2.72, HZ + .05, col, 'b');
  // 표시판 안 흰 사람 모양(머리 + 몸)
  box(cx - .04, 2.60, HZ + .05, cx + .04, 2.68, HZ + .065, WHITE, 'b');
  box(cx - .08, 2.42, HZ + .05, cx + .08, 2.58, HZ + .065, WHITE, 'b');
}
box(-.5, 1.1, HZ, .5, 2.0, HZ + .04, WHITE, 'b');                         // 가운데 안내판
box(-.42, 1.75, HZ + .04, .42, 1.9, HZ + .05, BLUE, 'b');                 // 안내판 머리띠
// 뒤 높은 환기창(어두운 띠)
for (const s of [-1]) box(-2.4, 2.25, s * HZ - (s > 0 ? 0 : .02), 2.4, 2.55, s * HZ + (s > 0 ? .02 : 0), DARK, 'bt');
// glTF 2.0 바이너리
const f32 = a => Buffer.from(new Float32Array(a).buffer), u16 = a => Buffer.from(new Uint16Array(a).buffer);
const pad4 = b => b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]) : b;
const bp = pad4(f32(P)), bn = pad4(f32(N)), bc = pad4(f32(C)), bi = pad4(u16(I)), bin = Buffer.concat([bp, bn, bc, bi]);
const mn = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))), mx = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
const vC = P.length / 3;
const json = {
  asset: { version: '2.0', generator: 'gen-public-toilet-glb.mjs' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'public-toilet' }],
  meshes: [{ name: 'public-toilet', primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
  materials: [{ name: 'toilet', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.9 } }],
  buffers: [{ byteLength: bin.length }],
  bufferViews: [
    { buffer: 0, byteOffset: 0, byteLength: bp.length, target: 34962 }, { buffer: 0, byteOffset: bp.length, byteLength: bn.length, target: 34962 },
    { buffer: 0, byteOffset: bp.length + bn.length, byteLength: bc.length, target: 34962 }, { buffer: 0, byteOffset: bp.length + bn.length + bc.length, byteLength: I.length * 2, target: 34963 },
  ],
  accessors: [
    { bufferView: 0, componentType: 5126, count: vC, type: 'VEC3', min: mn, max: mx }, { bufferView: 1, componentType: 5126, count: vC, type: 'VEC3' },
    { bufferView: 2, componentType: 5126, count: vC, type: 'VEC3' }, { bufferView: 3, componentType: 5123, count: I.length, type: 'SCALAR' },
  ],
};
const js = pad4(Buffer.from(JSON.stringify(json)).length % 4 ? Buffer.concat([Buffer.from(JSON.stringify(json)), Buffer.alloc(4 - Buffer.from(JSON.stringify(json)).length % 4, 0x20)]) : Buffer.from(JSON.stringify(json)));
const hdr = Buffer.alloc(12); hdr.writeUInt32LE(0x46546c67, 0); hdr.writeUInt32LE(2, 4); hdr.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
const ch = (t, b) => { const h = Buffer.alloc(8); h.writeUInt32LE(b.length, 0); h.writeUInt32LE(t, 4); return Buffer.concat([h, b]); };
fs.writeFileSync(OUT, Buffer.concat([hdr, ch(0x4e4f534a, js), ch(0x004e4942, bin)]));
console.log(`[public-toilet] ${OUT} ${vC} verts, ${I.length / 3} tris, ${fs.statSync(OUT).size} B`);
