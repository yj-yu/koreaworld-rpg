#!/usr/bin/env node
/**
 * gen-pitch-glbs.mjs, 공원,동네 운동장 판(public/models/pitch-{tennis,basketball,badminton,soccer}.glb) 생성. 정점색 한 primitive, 텍스처 없음.
 *   판 윗면 y 0.04, 선 y 0.05(폭 0.05~0.1 m), 가장자리 치마 -1.6 m. 로컬 X = 긴 축.
 *   테니스 36 x 18 m(복식 23.77 x 10.97 m 코트 + 여유, 네트), 농구 32 x 19 m(28 x 15 m 코트, 골대 2), 배드민턴 16 x 9 m(13.4 x 6.1 m, 네트),
 *   축구 100 x 64 m(인조잔디, 골대 2, 배치 때 실제 면 크기로 늘이고 줄임). 규격은 경기 규칙 치수, 색은 서울 공공 체육시설 흔한 색 근사(estimated).
 *   배치는 scripts/bake-pitches.mjs.
 * 사용: node scripts/gen-pitch-glbs.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const WHITE = [0.93, 0.93, 0.92], POST = [0.82, 0.83, 0.84], NET = [0.15, 0.16, 0.17], BOARD = [0.94, 0.94, 0.94], RIM = [0.9, 0.35, 0.12];
const SPEC = {
  tennis: { hx: 18, hz: 9, out: [0.20, 0.42, 0.30], inn: [0.17, 0.33, 0.52] },
  basketball: { hx: 16, hz: 9.5, out: [0.30, 0.40, 0.48], inn: [0.20, 0.44, 0.36] },
  badminton: { hx: 8, hz: 4.5, out: [0.30, 0.42, 0.34], inn: [0.22, 0.48, 0.36] },
  soccer: { hx: 50, hz: 32, out: [0.24, 0.48, 0.22], inn: [0.27, 0.53, 0.25] },
};
for (const [kind, S] of Object.entries(SPEC)) {
const NAME = 'pitch-' + kind;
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
const Y = 0.04, YL = 0.05, SK = -1.6, { hx: HX, hz: HZ } = S;
// 판 + 치마
quad([-HX, Y, -HZ], [-HX, Y, HZ], [HX, Y, HZ], [HX, Y, -HZ], [0, 1, 0], S.out);
quad([-HX, SK, HZ], [HX, SK, HZ], [HX, Y, HZ], [-HX, Y, HZ], [0, 0, 1], S.out);
quad([HX, SK, -HZ], [-HX, SK, -HZ], [-HX, Y, -HZ], [HX, Y, -HZ], [0, 0, -1], S.out);
quad([HX, SK, HZ], [HX, SK, -HZ], [HX, Y, -HZ], [HX, Y, HZ], [1, 0, 0], S.out);
quad([-HX, SK, -HZ], [-HX, SK, HZ], [-HX, Y, HZ], [-HX, Y, -HZ], [-1, 0, 0], S.out);
const fill = (x0, z0, x1, z1, col, y = Y + .005) => quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], [0, 1, 0], col);
const ln = (x0, z0, x1, z1, w = .05) => { const L = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / L * w, nz = (x1 - x0) / L * w; quad([x0 - nx, YL, z0 - nz], [x0 + nx, YL, z0 + nz], [x1 + nx, YL, z1 + nz], [x1 - nx, YL, z1 - nz], [0, 1, 0], WHITE); };
const rect = (a, b, w) => { ln(-a, -b, a, -b, w); ln(a, -b, a, b, w); ln(a, b, -a, b, w); ln(-a, b, -a, -b, w); };
const arc = (cx, cz, r, a0, a1, w, n = 24) => { for (let i = 0; i < n; i++) { const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n; ln(cx + Math.cos(t0) * r, cz + Math.sin(t0) * r, cx + Math.cos(t1) * r, cz + Math.sin(t1) * r, w); } };
const netAcross = (hz, h, post = .05) => { for (const s of [-1, 1]) box(-post, Y, s * hz - post, post, h + .05, s * hz + post, POST); box(-.02, h * .45, -hz, .02, h, hz, NET); };
if (kind === 'tennis') {
  fill(-11.885, -5.485, 11.885, 5.485, S.inn);
  rect(11.885, 5.485); ln(-11.885, -4.115, 11.885, -4.115); ln(-11.885, 4.115, 11.885, 4.115);
  ln(-6.4, -4.115, -6.4, 4.115); ln(6.4, -4.115, 6.4, 4.115); ln(-6.4, 0, 6.4, 0); ln(-11.885, 0, -11.7, 0); ln(11.7, 0, 11.885, 0);
  netAcross(6.4, 1.07);
} else if (kind === 'basketball') {
  fill(-14, -7.5, 14, 7.5, S.inn);
  rect(14, 7.5); ln(0, -7.5, 0, 7.5); arc(0, 0, 1.8, 0, Math.PI * 2);
  for (const s of [-1, 1]) {
    const bx = s * 14; ln(bx, -2.45, bx - s * 5.8, -2.45); ln(bx, 2.45, bx - s * 5.8, 2.45); ln(bx - s * 5.8, -2.45, bx - s * 5.8, 2.45);
    arc(bx - s * 5.8, 0, 1.8, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2);
    const hx = bx - s * 1.575; arc(hx, 0, 6.75, s > 0 ? Math.PI * .58 : -Math.PI * .42, s > 0 ? Math.PI * 1.42 : Math.PI * .42, .05, 32);
    // 골대: 기둥(코트 밖), 팔, 백보드, 림
    const px = s * 15.2; box(px - .09, Y, -.09, px + .09, 3.35, .09, POST);
    box(Math.min(px, s * 14.1) - .05, 3.2, -.06, Math.max(px, s * 14.1) + .05, 3.32, .06, POST);
    box(s * 14 - (s > 0 ? .03 : -.03) - .03, 2.9, -.9, s * 14 - (s > 0 ? .03 : -.03) + .03, 3.95, .9, BOARD);
    box(hx - .23, 3.03, -.23, hx + .23, 3.06, .23, RIM);
  }
} else if (kind === 'badminton') {
  fill(-6.7, -3.05, 6.7, 3.05, S.inn);
  rect(6.7, 3.05, .02); ln(-6.7, -2.59, 6.7, -2.59, .02); ln(-6.7, 2.59, 6.7, 2.59, .02);
  ln(-1.98, -3.05, -1.98, 3.05, .02); ln(1.98, -3.05, 1.98, 3.05, .02); ln(-5.94, -3.05, -5.94, 3.05, .02); ln(5.94, -3.05, 5.94, 3.05, .02);
  ln(-6.7, 0, -1.98, 0, .02); ln(1.98, 0, 6.7, 0, .02);
  netAcross(3.05, 1.55, .03);
} else {
  // 축구: 바깥 줄무늬 잔디, 선, 골대
  for (let i = 0; i < 10; i++) if (i & 1) fill(-HX + i * 10, -HZ, -HX + (i + 1) * 10, HZ, S.inn);
  rect(HX - 2, HZ - 2, .06); ln(0, -HZ + 2, 0, HZ - 2, .06); arc(0, 0, 9.15, 0, Math.PI * 2, .06, 40);
  for (const s of [-1, 1]) {
    const gx = s * (HX - 2);
    ln(gx, -20.15, gx - s * 16.5, -20.15, .06); ln(gx, 20.15, gx - s * 16.5, 20.15, .06); ln(gx - s * 16.5, -20.15, gx - s * 16.5, 20.15, .06);
    ln(gx, -9.16, gx - s * 5.5, -9.16, .06); ln(gx, 9.16, gx - s * 5.5, 9.16, .06); ln(gx - s * 5.5, -9.16, gx - s * 5.5, 9.16, .06);
    const ox = gx + s * 1.2; for (const z of [-3.66, 3.66]) box(gx - .06, Y, z - .06, gx + .06, 2.44, z + .06, WHITE);
    box(gx - .06, 2.38, -3.66, gx + .06, 2.5, 3.66, WHITE);
    box(Math.min(gx, ox) - .02, Y, -3.66, Math.max(gx, ox) + .02, 2.44, -3.62, NET); box(Math.min(gx, ox) - .02, Y, 3.62, Math.max(gx, ox) + .02, 2.44, 3.66, NET);
    box(ox - .02, Y, -3.66, ox + .02, 2.44, 3.66, NET);
  }
}
// glTF 2.0 바이너리
const f32 = a => Buffer.from(new Float32Array(a).buffer), u16 = a => Buffer.from(new Uint16Array(a).buffer);
const pad4 = b => b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]) : b;
const bp = pad4(f32(P)), bn = pad4(f32(N)), bc = pad4(f32(C)), bi = pad4(u16(I)), bin = Buffer.concat([bp, bn, bc, bi]);
const mn = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))), mx = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
const vC = P.length / 3;
const json = {
  asset: { version: '2.0', generator: 'gen-pitch-glbs.mjs' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: NAME }],
  meshes: [{ name: NAME, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
  materials: [{ name: 'pitch', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.85 } }],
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
console.log(`[pitch] ${NAME} ${vC} verts, ${I.length / 3} tris, ${fs.statSync(path.join(ROOT, `public/models/${NAME}.glb`)).size} B`);
}
