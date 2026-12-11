#!/usr/bin/env node
/**
 * gen-gas-canopy-glb.mjs, 주유소 캐노피(public/models/gas-canopy-{sk,gs,soil,hd,etc}.glb) 생성. 정점색 한 primitive, 텍스처 없음, 로고 없음.
 *   16 m(로컬 X, 길과 나란히) x 10 m(로컬 Z, +Z = 길 쪽) 지붕, 밑면 5.0 m, 둘레 띠 0.9 m(정유사 계열 색 띠, 상표 아님), 기둥 4개, 주유 섬 2개(주유기 2대씩).
 *   치수,색은 일반형 예시(estimated). 배치는 scripts/bake-gas-stations.mjs.
 * 사용: node scripts/gen-gas-canopy-glb.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
// 띠 색(정유사 계열 대표색 근사, 상표 도안 아님)
const BRANDS = { sk: [0.86, 0.22, 0.12], gs: [0.10, 0.42, 0.62], soil: [0.95, 0.72, 0.10], hd: [0.08, 0.26, 0.58], etc: [0.20, 0.55, 0.32] };
for (const [brand, BAND] of Object.entries(BRANDS)) {
const NAME = 'gas-canopy-' + brand;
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
const WHITE = [0.93, 0.93, 0.92], UNDER = [0.85, 0.86, 0.87], LIGHT = [1, 0.98, 0.9], COL = [0.80, 0.81, 0.82], CONC = [0.62, 0.61, 0.59], PUMP = [0.92, 0.92, 0.92], SCREEN = [0.1, 0.12, 0.14];
const HX = 8, HZ = 5, Y0 = 5.0, Y1 = 5.9;
box(-HX, Y0, -HZ, HX, Y1, HZ, BAND);                                  // 지붕 둘레 띠(옆면), 윗면도 같은 색은 아래에서 덮음
box(-HX + .05, Y1 - .02, -HZ + .05, HX - .05, Y1 + .04, HZ - .05, WHITE, 'b'); // 지붕 윗면 흰색
box(-HX + .05, Y0 - .04, -HZ + .05, HX - .05, Y0, HZ - .05, UNDER, 't');      // 밑면
for (const x of [-5.5, -2, 2, 5.5]) for (const z of [-2.6, 0, 2.6]) box(x - .7, Y0 - .07, z - .25, x + .7, Y0 - .04, z + .25, LIGHT, 't'); // 조명판
for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sx * 4.5 - .25, -1.2, sz * 2.2 - .25, sx * 4.5 + .25, Y0, sz * 2.2 + .25, COL, 'bt'); // 기둥(경사 덮게 -1.2 m까지)
for (const sx of [-1, 1]) {                                            // 주유 섬 + 주유기
  box(sx * 4.5 - .6, -1.2, -3.2, sx * 4.5 + .6, .2, 3.2, CONC, 'b');
  for (const sz of [-1.4, 1.4]) {
    box(sx * 4.5 - .4, .2, sz - .3, sx * 4.5 + .4, 1.9, sz + .3, PUMP, 'b');
    box(sx * 4.5 - .42, 1.9, sz - .32, sx * 4.5 + .42, 2.15, sz + .32, BAND, 'b');
    box(sx * 4.5 - .2, 1.2, sz + .3, sx * 4.5 + .2, 1.55, sz + .31, SCREEN, 'b');
    box(sx * 4.5 - .2, 1.2, sz - .31, sx * 4.5 + .2, 1.55, sz - .3, SCREEN, 'b');
  }
}
// glTF 2.0 바이너리
const f32 = a => Buffer.from(new Float32Array(a).buffer), u16 = a => Buffer.from(new Uint16Array(a).buffer);
const pad4 = b => b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]) : b;
const bp = pad4(f32(P)), bn = pad4(f32(N)), bc = pad4(f32(C)), bi = pad4(u16(I)), bin = Buffer.concat([bp, bn, bc, bi]);
const mn = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))), mx = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
const vC = P.length / 3;
const json = {
  asset: { version: '2.0', generator: 'gen-gas-canopy-glb.mjs' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: NAME }],
  meshes: [{ name: NAME, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
  materials: [{ name: 'canopy', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.9 } }],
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
fs.writeFileSync(path.join(ROOT, `public/models/${NAME}.glb`), Buffer.concat([hdr, ch(0x4e4f534a, js), ch(0x004e4942, bin)]));
console.log(`[gas-canopy] ${NAME} ${vC} verts, ${I.length / 3} tris, ${fs.statSync(path.join(ROOT, `public/models/${NAME}.glb`)).size} B`);
}
