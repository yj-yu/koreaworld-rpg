#!/usr/bin/env node
/**
 * gen-fountain-glb.mjs, 광장,공원 분수 두 종류(public/models/plaza-fountain-round.glb, plaza-fountain-rect.glb) 생성. 정점색, 텍스처 없음.
 *   둥근형: 수반 반지름 3 m(로컬), 테두리 높이 0.5 m, 물 0.3 m, 가운데 받침과 윗접시, 물줄기 기둥 2.6 m.
 *   네모형: 수반 6 x 4 m, 물줄기 3개. 바닥 치마 -0.6 m(경사 덮음). 배치는 scripts/bake-park-amenities.mjs(면 크기에 맞춰 늘이고 줄임).
 *   모양,색은 일반형 예시(estimated)이며 개별 분수 실측이 아니다. 위치,크기만 OSM(Overture) 실제 점,면.
 * 사용: node scripts/gen-fountain-glb.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const STONE = [0.70, 0.68, 0.64], RIM = [0.82, 0.80, 0.76], WATER = [0.20, 0.42, 0.56], JET = [0.80, 0.90, 0.96], DARKW = [0.14, 0.30, 0.42];
for (const KIND of ['round', 'rect']) {
const P = [], N = [], C = [], I = [];
const quad = (a, b, c, d, n, col) => { const o = P.length / 3; for (const v of [a, b, c, d]) { P.push(...v); N.push(...n); C.push(...col); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
const box = (x0, y0, z0, x1, y1, z1, col, skip = '') => {
  if (!skip.includes('t')) quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], col);
  if (!skip.includes('b')) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], col);
  quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], col);
  quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], col);
  quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], col);
  quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], col);
};
// 원통 옆면(바깥 out=1, 안쪽 out=-1), 고리 윗면, 원판
const SEG = 24, ang = i => i / SEG * Math.PI * 2;
const wall = (r, y0, y1, col, out = 1) => { for (let i = 0; i < SEG; i++) { const a = ang(i), b = ang(i + 1), [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)], m = (a + b) / 2;
  const v = [[r * ca, y0, r * sa], [r * cb, y0, r * sb], [r * cb, y1, r * sb], [r * ca, y1, r * sa]]; if (out < 0) v.reverse(); quad(...v, [Math.cos(m) * out, 0, Math.sin(m) * out], col); } };
const ring = (r0, r1, y, col) => { for (let i = 0; i < SEG; i++) { const a = ang(i), b = ang(i + 1); quad([r0 * Math.cos(a), y, r0 * Math.sin(a)], [r1 * Math.cos(a), y, r1 * Math.sin(a)], [r1 * Math.cos(b), y, r1 * Math.sin(b)], [r0 * Math.cos(b), y, r0 * Math.sin(b)], [0, 1, 0], col); } };
const disc = (r, y, col) => ring(0.0001, r, y, col);
// 윗면 감김 확인용: ring은 (r0,a)->(r1,a)->(r1,b)->(r0,b), a<b 반시계(위에서 볼 때 x->z), 법선 +Y와 맞도록 아래에서 한 번 뒤집는다
const jet = h => { wall(.12, .3, h, JET); disc(.12, h, JET); wall(.35, h - .25, h - .05, JET); ring(.12, .35, h - .05, JET); };
if (KIND === 'round') {
  wall(3, -.6, .5, STONE); ring(2.72, 3, .5, RIM); wall(2.72, .3, .5, STONE, -1); disc(2.72, .3, WATER);
  wall(.45, .3, .9, STONE); disc(.45, .9, STONE); wall(1.0, .9, 1.08, RIM); ring(.0001, 1.0, 1.08, DARKW); jet(2.6);
} else {
  box(-3, -.6, -2, 3, .5, 2, STONE, 'bt');
  box(-3, .42, -2, 3, .5, -1.75, RIM, 'b'); box(-3, .42, 1.75, 3, .5, 2, RIM, 'b'); box(-3, .42, -1.75, -2.75, .5, 1.75, RIM, 'b'); box(2.75, .42, -1.75, 3, .5, 1.75, RIM, 'b');
  quad([-2.75, .3, -1.75], [-2.75, .3, 1.75], [2.75, .3, 1.75], [2.75, .3, -1.75], [0, 1, 0], WATER);
  for (const x of [-1.6, 0, 1.6]) { const o = P.length / 3; jet(x === 0 ? 2.2 : 1.6); for (let k = o; k < P.length / 3; k++) P[k * 3] += x; }
}
// ring 감김 보정: 위를 보는 면(법선 y>0.5)의 삼각형 감김이 법선과 반대면 뒤집는다
for (let t = 0; t < I.length; t += 3) {
  const [a, b, c] = [I[t], I[t + 1], I[t + 2]], A = P.slice(a * 3, a * 3 + 3), B = P.slice(b * 3, b * 3 + 3), Cc = P.slice(c * 3, c * 3 + 3);
  const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const nn = N.slice(a * 3, a * 3 + 3); if (n[0] * nn[0] + n[1] * nn[1] + n[2] * nn[2] < 0) { I[t + 1] = c; I[t + 2] = b; }
}
const OUT = path.join(ROOT, `public/models/plaza-fountain-${KIND}.glb`);
// glTF 2.0 바이너리
const f32 = a => Buffer.from(new Float32Array(a).buffer), u16 = a => Buffer.from(new Uint16Array(a).buffer);
const pad4 = b => b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]) : b;
const bp = pad4(f32(P)), bn = pad4(f32(N)), bc = pad4(f32(C)), bi = pad4(u16(I)), bin = Buffer.concat([bp, bn, bc, bi]);
const mn = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))), mx = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
const vC = P.length / 3;
const json = {
  asset: { version: '2.0', generator: 'gen-fountain-glb.mjs' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'plaza-fountain-' + KIND }],
  meshes: [{ name: 'plaza-fountain-' + KIND, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
  materials: [{ name: 'fountain', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.6 } }],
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
console.log(`[fountain] ${OUT} ${vC} verts, ${I.length / 3} tris, ${fs.statSync(OUT).size} B`);
}
