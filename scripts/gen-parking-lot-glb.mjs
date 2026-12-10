#!/usr/bin/env node
/**
 * gen-parking-lot-glb.mjs, 노면 주차장 판(public/models/parking-lot.glb) 생성. 정점색 한 primitive, 텍스처 없음(glb-lite 그대로 읽음).
 *   모듈 20 m(로컬 X) x 16 m(로컬 Z): 아스팔트 판(윗면 y 0.05, 가장자리 치마 -0.6 m) + 흰 주차구획선(폭 0.12 m, 높이 y 0.06).
 *   구획 2.5 x 5 m(주차장법 시행규칙 일반형) 8칸 x 2열, 가운데 통로 6 m. 배치는 scripts/bake-parking-lots.mjs.
 *   치수는 일반 규격 예시값이며 개별 주차장 실측이 아니다(estimated).
 * 사용: node scripts/gen-parking-lot-glb.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/models/parking-lot.glb');
const P = [], N = [], C = [], I = [];
const ASP = [0.15, 0.155, 0.16], LINE = [0.86, 0.86, 0.84];
const quad = (a, b, c, d, n, col) => { const o = P.length / 3; for (const v of [a, b, c, d]) { P.push(...v); N.push(...n); C.push(...col); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
const HX = 10, HZ = 8, Y = 0.05, YL = 0.06, SK = -0.6;
// 윗면(+Y가 앞면: 반시계)
quad([-HX, Y, -HZ], [-HX, Y, HZ], [HX, Y, HZ], [HX, Y, -HZ], [0, 1, 0], ASP);
// 치마 4면
quad([-HX, SK, HZ], [HX, SK, HZ], [HX, Y, HZ], [-HX, Y, HZ], [0, 0, 1], ASP);
quad([HX, SK, -HZ], [-HX, SK, -HZ], [-HX, Y, -HZ], [HX, Y, -HZ], [0, 0, -1], ASP);
quad([HX, SK, HZ], [HX, SK, -HZ], [HX, Y, -HZ], [HX, Y, HZ], [1, 0, 0], ASP);
quad([-HX, SK, -HZ], [-HX, SK, HZ], [-HX, Y, HZ], [-HX, Y, -HZ], [-1, 0, 0], ASP);
const line = (x0, z0, x1, z1) => quad([x0, YL, z0], [x0, YL, z1], [x1, YL, z1], [x1, YL, z0], [0, 1, 0], LINE);
const w = 0.06;
for (const s of [-1, 1]) {
  for (let i = 0; i <= 8; i++) { const x = -HX + i * 2.5; line(Math.max(-HX, x - w), s > 0 ? 3 : -HZ + .25, Math.min(HX, x + w), s > 0 ? HZ - .25 : -3); }
  line(-HX, s > 0 ? HZ - .25 - 2 * w : -HZ + .25, HX, s > 0 ? HZ - .25 : -HZ + .25 + 2 * w);
}
// glTF 2.0 바이너리
const f32 = a => Buffer.from(new Float32Array(a).buffer), u16 = a => Buffer.from(new Uint16Array(a).buffer);
const pad4 = b => b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]) : b;
const bp = pad4(f32(P)), bn = pad4(f32(N)), bc = pad4(f32(C)), bi = pad4(u16(I)), bin = Buffer.concat([bp, bn, bc, bi]);
const mn = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))), mx = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
const vC = P.length / 3;
const json = {
  asset: { version: '2.0', generator: 'gen-parking-lot-glb.mjs' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'parking-lot' }],
  meshes: [{ name: 'parking-lot', primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
  materials: [{ name: 'parking', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.9 } }],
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
console.log(`[parking-lot] ${OUT} ${vC} verts, ${I.length / 3} tris, ${fs.statSync(OUT).size} B`);
