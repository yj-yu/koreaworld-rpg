#!/usr/bin/env node
/**
 * gen-church-cross-glb.mjs, 교회 옥상 십자가탑(public/models/church-cross.glb) 생성. 정점색 한 primitive, 텍스처 없음.
 *   옥상 위 격자 받침(0~3 m, 1.2 m 사각) 위에 십자가(세로 3~9.2 m, 가로 2.8 m, 높이 7.2 m). 십자가 앞뒤(로컬 +Z, -Z) 면에 빨간 네온관.
 *   몸은 회색(흰색이면 meta.frag가 6.2 m 위 흰 간판으로 보고 밤에 하얗게 켬). 빨간 정점색은 rooftop-props 셰이더(meta.frag)가 밤에 빛나게 한다(로컬 y 0.8 m 위, 빨강이 초록,파랑보다 0.6 넘게 큼).
 *   모양,크기는 서울 개신교 교회 옥상 십자가 일반형 예시(estimated). 배치는 scripts/bake-church-crosses.mjs.
 * 사용: node scripts/gen-church-cross-glb.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/models/church-cross.glb');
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
const STEEL = [0.62, 0.63, 0.65], DARK = [0.30, 0.31, 0.33], NEON = [1, 0.06, 0.05];
// 받침: 네 기둥 + 가로대(3 m)
for (const [x, z] of [[-.6, -.6], [.6, -.6], [.6, .6], [-.6, .6]]) box(x - .06, -.3, z - .06, x + .06, 3, z + .06, DARK);
for (const y of [.9, 1.9, 2.95]) { box(-.66, y, -.66, .66, y + .08, -.54, DARK); box(-.66, y, .54, .66, y + .08, .66, DARK); box(-.66, y, -.66, -.54, y + .08, .66, DARK); box(.54, y, -.66, .66, y + .08, .66, DARK); }
box(-.7, 3, -.7, .7, 3.1, .7, DARK);
// 십자가 몸(흰 철판 상자)
const VW = .2, D = .14, HY = 7.2, HW = 1.4;
box(-VW, 3.1, -D, VW, 9.2, D, STEEL);
box(-HW, HY - VW, -D, HW, HY + VW, D, STEEL);
// 앞뒤 네온관(가운데 줄 0.1 m 폭)
for (const s of [1, -1]) {
  const z0 = s > 0 ? D : -D - .03, z1 = s > 0 ? D + .03 : -D;
  box(-.05, 3.3, z0, .05, 9.0, z1, NEON, 'b');
  box(-HW + .2, HY - .05, z0, HW - .2, HY + .05, z1, NEON, 'b');
}
// glTF 2.0 바이너리
const f32 = a => Buffer.from(new Float32Array(a).buffer), u16 = a => Buffer.from(new Uint16Array(a).buffer);
const pad4 = b => b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]) : b;
const bp = pad4(f32(P)), bn = pad4(f32(N)), bc = pad4(f32(C)), bi = pad4(u16(I)), bin = Buffer.concat([bp, bn, bc, bi]);
const mn = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))), mx = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
const vC = P.length / 3;
const json = {
  asset: { version: '2.0', generator: 'gen-church-cross-glb.mjs' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'church-cross' }],
  meshes: [{ name: 'church-cross', primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
  materials: [{ name: 'cross', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.5 } }],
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
console.log(`[church-cross] ${OUT} ${vC} verts, ${I.length / 3} tris, ${fs.statSync(OUT).size} B`);
