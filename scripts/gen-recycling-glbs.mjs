#!/usr/bin/env node
/**
 * gen-recycling-glbs.mjs, 길가 의류수거함(public/models/clothes-bin.glb)과 분리수거함 묶음(public/models/recycling-bins.glb) 생성. 정점색, 텍스처 없음.
 *   의류수거함: 1.2 x 0.75 x 1.8 m 철제 상자(초록), 앞면(로컬 +Z) 투입구 손잡이,흰 안내판.
 *   분리수거함: 콘크리트 판 3.4 x 1.2 m 위 통 4개(플라스틱 파랑, 캔 노랑, 유리 초록, 종이 회색), 뒤 기둥 둘과 얇은 지붕(2.2 m).
 *   모양,색은 일반형 예시(estimated). 배치는 scripts/bake-park-amenities.mjs(OSM recycling container 점).
 * 사용: node scripts/gen-recycling-glbs.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const GREEN = [0.18, 0.42, 0.26], DGREEN = [0.12, 0.28, 0.18], WHITE = [0.86, 0.87, 0.85], DARK = [0.10, 0.11, 0.12], PAD = [0.58, 0.57, 0.55],
  BLUE = [0.12, 0.30, 0.62], YEL = [0.80, 0.62, 0.10], GLS = [0.16, 0.48, 0.30], GREY = [0.45, 0.46, 0.48], POST = [0.40, 0.41, 0.43], ROOF = [0.55, 0.60, 0.64];
for (const KIND of ['clothes-bin', 'recycling-bins']) {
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
if (KIND === 'clothes-bin') {
  box(-.6, -.2, -.375, .6, 1.62, .375, GREEN, 'b');
  box(-.63, 1.62, -.4, .63, 1.8, .4, DGREEN);                       // 지붕 덮개
  box(-.4, 1.1, .375, .4, 1.38, .43, DARK, 'b');                    // 투입구
  box(-.35, 1.4, .375, .35, 1.46, .42, POST, 'b');                  // 손잡이
  box(-.42, .35, .375, .42, .95, .39, WHITE, 'b');                  // 안내판
} else {
  box(-1.7, -.3, -.6, 1.7, .08, .6, PAD, 'b');
  [[-1.2, BLUE], [-.4, YEL], [.4, GLS], [1.2, GREY]].forEach(([x, col]) => {
    box(x - .34, .08, -.38, x + .34, 1.05, .32, col, 'b');
    box(x - .36, 1.05, -.42, x + .36, 1.12, .36, col);                // 뚜껑
    box(x - .2, .72, .32, x + .2, .84, .35, WHITE, 'b');              // 분류 표시
  });
  for (const x of [-1.6, 1.6]) box(x - .05, .08, -.55, x + .05, 2.2, -.45, POST);
  box(-1.75, 2.2, -.65, 1.75, 2.26, .55, ROOF);
}
// glTF 2.0 바이너리
const f32 = a => Buffer.from(new Float32Array(a).buffer), u16 = a => Buffer.from(new Uint16Array(a).buffer);
const pad4 = b => b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]) : b;
const bp = pad4(f32(P)), bn = pad4(f32(N)), bc = pad4(f32(C)), bi = pad4(u16(I)), bin = Buffer.concat([bp, bn, bc, bi]);
const mn = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))), mx = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
const vC = P.length / 3;
const json = {
  asset: { version: '2.0', generator: 'gen-recycling-glbs.mjs' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: KIND }],
  meshes: [{ name: KIND, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
  materials: [{ name: KIND, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.7 } }],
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
const OUT = path.join(ROOT, `public/models/${KIND}.glb`);
fs.writeFileSync(OUT, Buffer.concat([hdr, ch(0x4e4f534a, js), ch(0x004e4942, bin)]));
console.log(`[recycling] ${OUT} ${vC} verts, ${I.length / 3} tris, ${fs.statSync(OUT).size} B`);
}
