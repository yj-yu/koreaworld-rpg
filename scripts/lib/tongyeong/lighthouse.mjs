// Lighthouse of Deungdaeseom, Somaemuldo: 16 m white round tower with two galleries on the island top.
import { createLeveled, addBox, addStrut, addBlob, tube, lathe, slab, walls, edge, railing, windowGrid, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, placed, plate, steps } from './kit.mjs';

const WHITE = 0xdad8d1, SHADE = 0xc6c5bf, RED = 0xa8483c, STONE = 0xa7a195, TAU = Math.PI * 2, GREY = 0x6c757a;

export function somaemuldoLighthouse() {
  const L = createLeveled({ seed: 4, emissive: [1, .9, .66] }), { b, d } = L, ring = (n, r, y) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU) * r, y, Math.sin(i / n * TAU) * r]);
  // Stepped round foot, shaft with a soft flare, two galleries.
  lathe(b, 0, 0, [[5.2, -5], [5.2, .3], [4.9, .3]], STONE, { sides: 32 }); slab(b, ring(32, 4.95, 0).map(p => [p[0], p[2]]), .3, 0xb9b4a8);
  const shaft = [[3.0, .3], [3.0, 1.0], [2.72, 1.15], [2.42, 2.4], [2.22, 4.2], [2.1, 6.4], [2.02, 8.6], [2.0, 9.9], [2.15, 10.15], [2.45, 10.4], [2.95, 10.62], [2.95, 10.9], [2.0, 10.9]];
  lathe(b, 0, 0, shaft, WHITE, { sides: 36 });
  for (const y of [3.4, 6.6, 9.4]) lathe(d, 0, 0, [[y < 4 ? 2.30 : y < 7 ? 2.09 : 2.0, y], [y < 4 ? 2.38 : y < 7 ? 2.17 : 2.08, y + .05], [y < 4 ? 2.38 : y < 7 ? 2.16 : 2.08, y + .2], [y < 4 ? 2.27 : y < 7 ? 2.08 : 2.0, y + .25]], SHADE, { sides: 36 });
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, c = Math.cos(a), s = Math.sin(a), q = o => [c * o, 0, s * o], t = [-s * .08, 0, c * .08]; // brackets under the main gallery
    const P = [[2.0, 9.75], [2.0, 10.35], [2.8, 10.6]].map(([o, y]) => [q(o)[0], y, q(o)[2]]); for (const k of [1, -1]) d.pushTri(0, ...P.map(p => [p[0] + t[0] * k, p[1], p[2] + t[2] * k]), SHADE); d.pushQuad(0, ...[[P[0], -1], [P[0], 1], [P[2], 1], [P[2], -1]].map(([p, k]) => [p[0] + t[0] * k, p[1], p[2] + t[2] * k]), SHADE); }
  // Watch room and upper gallery under the lantern.
  lathe(b, 0, 0, [[1.62, 10.9], [1.62, 12.5], [2.05, 12.72], [2.05, 12.9], [1.3, 12.9]], WHITE, { sides: 30 });
  lathe(b, 0, 0, [[1.34, 12.9], [1.34, 13.35], [1.28, 13.35]], RED, { sides: 20 });
  lathe(b, 0, 0, [[1.24, 13.35], [1.24, 14.85]], 0x8fb0b8, { sides: 12, hard: true, bucket: GLASS });
  lathe(b, 0, 0, [[1.52, 14.8], [1.52, 14.95], [1.18, 15.25], [.62, 15.6], [.2, 15.75], [.2, 15.95], [0, 16.05]], RED, { sides: 20 });
  // The lens glows inside: it stands a little proud so the light shows through the closed glass.
  lathe(b, 0, 0, [[1.262, 13.75], [1.262, 14.4]], 0xfff0c4, { sides: 12, hard: true, bucket: GLOW });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; addStrut(b, [Math.cos(a) * 1.29, 13.3, Math.sin(a) * 1.29], [Math.cos(a) * 1.29, 14.9, Math.sin(a) * 1.29], .035, RED); }
  for (const y of [13.72, 14.42]) tube(d, ring(12, 1.29, y), .025, RED, { sides: 4, closed: true });
  tube(b, [[0, 16, 0], [0, 17.3, 0]], .03, GREY, { sides: 5 }); addBox(d, -.4, .3, 16.78, 16.84, -.015, .015, GREY); d.pushTri(0, [-.4, 16.65, 0], [-.4, 16.97, 0], [-.72, 16.81, 0], GREY);
  const rail = (r, y, h, n) => { for (const [k, w, B] of [[1, .035, b], [.66, .02, d], [.33, .02, d]]) tube(B, ring(28, r, y + h * k), w, WHITE, { sides: 4, closed: true }); for (let i = 0; i < n; i++) { const a = i / n * TAU; addStrut(i % 2 ? d : b, [Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a) * r, y + h, Math.sin(a) * r], .028, WHITE); } };
  rail(2.86, 10.9, 1.1, 24); rail(1.98, 12.9, .95, 18);
  // Things fixed to the shaft: hooded slit windows, gallery door, main door with a porch (north side, toward the path).
  const face = (a, r) => placedL(L, { x: Math.cos(a) * r, z: Math.sin(a) * r, ry: Math.PI / 2 - a });
  for (const [a, y, r] of [[.4, 4.4, 2.2], [2.5, 6.9, 2.07], [4.5, 5.6, 2.12], [5.6, 8.3, 2.02], [1.5, 8.2, 2.02]]) { const F = face(a, r); addBox(F.b, -.34, .34, y - .1, y + 1.25, -.2, .07, SHADE); F.b.pushQuad(GLASS, [-.22, y + .04, .08], [.22, y + .04, .08], [.22, y + 1.12, .08], [-.22, y + 1.12, .08], 0x3f5661); addBox(F.b, -.42, .42, y + 1.25, y + 1.36, -.2, .2, WHITE, 0, { bottom: true }); addBox(F.d, -.42, .42, y - .18, y - .1, -.2, .16, WHITE, 0, { bottom: true }); addBox(F.d, -.02, .02, y + .04, y + 1.12, .08, .11, WHITE); addBox(F.d, -.22, .22, y + .56, y + .6, .08, .11, WHITE); }
  { const F = face(-.3, 1.62); addBox(F.b, -.4, .4, 10.9, 12.3, -.2, .05, 0x7d8a8e); }
  const D = face(-Math.PI / 2, 2.4);
  addBox(D.b, -1.1, 1.1, -3, 3.0, -.6, 1.3, WHITE); addBox(D.b, -1.35, 1.35, 3.0, 3.2, -.6, 1.6, SHADE, 0, { bottom: true }); addBox(D.b, -.95, .95, 3.2, 3.55, -.6, 1.2, WHITE);
  addBox(D.b, -.55, .55, .45, 2.5, 1.3, 1.34, 0x5f7f8a); addBox(D.d, -.66, -.55, .45, 2.6, 1.3, 1.4, SHADE); addBox(D.d, .55, .66, .45, 2.6, 1.3, 1.4, SHADE); addBox(D.d, -.66, .66, 2.5, 2.62, 1.3, 1.4, SHADE); addBox(D.d, .36, .42, 1.3, 1.5, 1.34, 1.4, 0x2f3437); addBox(D.d, -.4, .4, 1.7, 2.3, 1.34, 1.355, 0x86a3ab); addBox(D.b, -.12, .12, 2.68, 2.86, 1.3, 1.45, 0xfff0c4, GLOW);
  steps(D.b, { z: 1.3 + 1.24 + 1.4, y: -.15, n: 4, rise: .15, run: .31, w: 2.2, foot: -3, hex: 0xb9b4a8 }); addBox(D.b, -1.1, 1.1, -3, .45, 1.3, 2.7, 0xb9b4a8);
  for (const s of [1, -1]) { tube(d, [[s * 1.02, 1.4, 1.5], [s * 1.02, 1.4, 2.7], [s * 1.02, .85, 3.95], [s * 1.02, -.1, 3.95]].map(p => D.b.at(p)), .03, 0xb6bdc1, { sides: 5 }); }
  // Machine house beside the tower: white, flat roof, joined by a short passage.
  const M = placedL(L, { x: 9.4, z: 1.2, ry: -.12 }), box = [[-4.6, -2.9], [4.6, -2.9], [4.6, 2.9], [-4.6, 2.9]];
  walls(box, (e, i) => { e.quad(M.b, 0, e.len, -5, .5, .05, STONE); const n = e.len > 7 ? 4 : 2; windowGrid(M, e, { y0: .5, y1: 3.1, rows: 1, cols: n, wall: WHITE, spandrel: .3, pierW: .5, depth: .14, glass: 0x4b6470, glow: 0xffe9bb, lit: c => (c + i) % 3 === 0 }); e.quad(M.b, 0, e.len, 3.1, 3.3, 0, WHITE); e.bar(M.b, -.25, e.len + .25, 3.3, 3.6, 0, .28, SHADE); e.quad(M.b, 0, e.len, 3.6, 4.0, 0, WHITE); });
  slab(M.b, box, 3.62, 0x9fa39c); walls(box.map(([x, z]) => [x * .965, z * .945]).reverse(), e => e.quad(M.b, 0, e.len, 3.62, 4, 0, SHADE)); for (const [a, c, e, f] of [[-4.6, 4.6, -2.9, -2.74], [-4.6, 4.6, 2.74, 2.9], [-4.6, -4.44, -2.74, 2.74], [4.44, 4.6, -2.74, 2.74]]) addBox(M.b, a, c, 3.95, 4.02, e, f, WHITE);
  addBox(b, 2.0, 5.2, -4, 2.7, -.75, 1.15, WHITE); addBox(b, 1.9, 5.3, 2.7, 2.88, -.95, 1.35, SHADE);
  for (let k = 0; k < 3; k++) { const x = -2.7 + k * 2.4; M.b.pushQuad(GLASS, [x - 1, 3.85, 1.6], [x + 1, 3.85, 1.6], [x + 1, 4.95, -.3], [x - 1, 4.95, -.3], 0x2c4257); M.b.pushQuad(0, [x - 1, 3.8, 1.6], [x + 1, 3.8, 1.6], [x + 1, 4.9, -.3], [x - 1, 4.9, -.3], 0x9aa2a4, [0, -1, -.5]); for (const s of [.9, -.9]) addStrut(M.b, [x + s, 3.62, -.3], [x + s, 4.92, -.3], .04, 0xb6bdc1); for (let q = 1; q < 4; q++) addStrut(M.d, [x - 1 + q * .5, 3.87, 1.6], [x - 1 + q * .5, 4.97, -.3], .012, 0xb6bdc1); }
  tube(M.b, [[4, 3.6, -2.2], [4, 9.2, -2.2]], .05, WHITE, { sides: 6 }); for (const s of [0, 1, 2]) addStrut(M.d, [4, 9 - s * .15, -2.2], [4 + Math.cos(s * 2.1) * .5, 9 - s * .15, -2.2 + Math.sin(s * 2.1) * .5], .025, GREY); lathe(M.d, 4, -2.2, [[.16, 8], [.2, 8.3], [.06, 8.5]], WHITE, { sides: 8 });
  // White parapet wall round the yard, open to the north where the long stairs arrive.
  const yard = Array.from({ length: 22 }, (_, i) => { const a = -Math.PI / 2 + .22 + i / 21 * (TAU - .44); return [4.2 + Math.cos(a) * 12.4, Math.sin(a) * 8.4 + .3]; });
  for (let i = 0; i + 1 < yard.length; i++) { const e = edge(yard[i], yard[i + 1], 1), f = edge(yard[i + 1], yard[i], 1); e.quad(b, 0, e.len, -4, 1.0, .12, WHITE); f.quad(b, 0, f.len, -.2, 1.0, .12, WHITE); const p = e.p; b.pushQuad(0, p(0, 1.02, -.24), p(0, 1.02, .24), p(e.len, 1.02, .24), p(e.len, 1.02, -.24), SHADE, [0, 1, 0]); for (const o of [.24, -.24]) d.pushQuad(0, p(0, .9, o), p(0, 1.02, o), p(e.len, 1.02, o), p(e.len, .9, o), SHADE); }
  for (const p of [yard[0], yard.at(-1)]) { addBox(b, p[0] - .35, p[0] + .35, -4, 1.6, p[1] - .35, p[1] + .35, WHITE); addBox(b, p[0] - .45, p[0] + .45, 1.6, 1.75, p[1] - .45, p[1] + .45, SHADE); lathe(b, p[0], p[1], [[.3, 1.75], [.22, 2.0], [0, 2.1]], WHITE, { sides: 10 }); }
  // Paved court and the start of the stairs down the slope.
  slab(b, [...yard.map(([x, z]) => [4.2 + (x - 4.2) * .97, z * .97])], .08, 0xbcb6a8);
  for (let k = 0; k < 7; k++) { addBox(d, 2.0, 6.4, .085, .1, -7.2 + k * 2.2 - .02, -7.2 + k * 2.2 + .02, 0x9c968a); }
  const S = placedL(L, { x: 4.2, y: .08, z: -8.2, ry: Math.PI });
  for (let k = 0; k < 14; k++) addBox(S.b, -1.6, 1.6, -4.5 - k * .1, -k * .3, k * .62, (k + 1) * .62, k % 2 ? 0xb9b4a8 : 0xaea89b);
  for (const s of [1, -1]) railing(d, [[0, 0], [14 * .62, -4.2 + .3]].map(([z, y]) => S.b.at([s * 1.7, y, z])), { h: 1.0, gap: 1.7, hex: WHITE, bars: 2, r: .035 });
  for (const [x, z, r, s] of [[-10, 6, 1.5, 3], [-11.5, 3.6, .9, 5], [15.5, 9, 1.4, 7], [-7, -8.6, 1.1, 9]]) addBlob(b, { x, y: -.2, z, rx: r * 1.3, ry: r * .7, rz: r, hex: 0x8f897c, shadeHex: 0x6d685e, sunHex: 0xa8a294, jit: .2, sub: 1, seed: s });
  return L;
}
