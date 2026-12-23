// Lighthouse of Deungdaeseom, Somaemuldo: slim 16 m white tower with two galleries inside a small round parapet, keeper's house to the
// south-west. Positions, the round yard and the green roof follow aerial views; heights and fittings are estimated.
import { createLeveled, addBox, addStrut, addBlob, tube, lathe, slab, walls, windowGrid, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL } from './kit.mjs';

const WHITE = 0xdad8d1, SHADE = 0xc6c5bf, RED = 0xa8483c, STONE = 0xa7a195, TAU = Math.PI * 2, HOUSE = -6.1, GREY = 0x6c757a;

export function somaemuldoLighthouse() {
  const L = createLeveled({ seed: 4, emissive: [1, .9, .66] }), { b, d } = L, ring = (n, r, y) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU) * r, y, Math.sin(i / n * TAU) * r]);
  // Stepped round foot, shaft with a soft flare, two galleries.
  lathe(b, 0, 0, [[4.35, -5], [4.35, .3], [4, .3]], STONE, { sides: 32 }); slab(b, ring(32, 4.05, 0).map(p => [p[0], p[2]]), .3, 0xb9b4a8);
  const shaft = [[2.1, .3], [2.1, .8], [1.92, .95], [1.74, 2.4], [1.6, 4.2], [1.5, 6.4], [1.44, 8.6], [1.42, 9.7], [1.6, 10.0], [2.1, 10.35], [2.95, 10.62], [2.95, 10.9], [1.6, 10.9]];
  lathe(b, 0, 0, shaft, WHITE, { sides: 36 });
  for (const y of [3.4, 6.6, 9.4]) lathe(d, 0, 0, [[1.4, y], [1.78 - y * .028, y + .05], [1.78 - y * .028, y + .2], [1.4, y + .25]], SHADE, { sides: 36 });
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, c = Math.cos(a), s = Math.sin(a), q = o => [c * o, 0, s * o], t = [-s * .08, 0, c * .08]; // brackets under the main gallery
    const P = [[1.42, 9.55], [1.5, 10.2], [2.8, 10.6]].map(([o, y]) => [q(o)[0], y, q(o)[2]]); for (const k of [1, -1]) d.pushTri(0, ...P.map(p => [p[0] + t[0] * k, p[1], p[2] + t[2] * k]), SHADE); d.pushQuad(0, ...[[P[0], -1], [P[0], 1], [P[2], 1], [P[2], -1]].map(([p, k]) => [p[0] + t[0] * k, p[1], p[2] + t[2] * k]), SHADE); }
  // Watch room and upper gallery under the lantern.
  lathe(b, 0, 0, [[1.45, 10.9], [1.45, 12.5], [2.05, 12.72], [2.05, 12.9], [1.3, 12.9]], WHITE, { sides: 30 });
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
  for (const [a, y, r] of [[.4, 4.4, 1.58], [4.5, 5.6, 1.53], [5.6, 8.3, 1.45], [1.5, 8.2, 1.45]]) { const F = face(a, r); addBox(F.b, -.34, .34, y - .1, y + 1.25, -.2, .07, SHADE); F.b.pushQuad(GLASS, [-.22, y + .04, .08], [.22, y + .04, .08], [.22, y + 1.12, .08], [-.22, y + 1.12, .08], 0x3f5661); addBox(F.b, -.42, .42, y + 1.25, y + 1.36, -.2, .2, WHITE, 0, { bottom: true }); addBox(F.d, -.42, .42, y - .18, y - .1, -.2, .16, WHITE, 0, { bottom: true }); addBox(F.d, -.02, .02, y + .04, y + 1.12, .08, .11, WHITE); addBox(F.d, -.22, .22, y + .56, y + .6, .08, .11, WHITE); }
  { const F = face(-.3, 1.45); addBox(F.b, -.4, .4, 10.9, 12.3, -.2, .05, 0x7d8a8e); }
  const GATE = 2.42, D = face(GATE, 1.35);
  addBox(D.b, -.85, .85, -3, 2.8, -.6, .9, WHITE); addBox(D.b, -1.05, 1.05, 2.8, 2.98, -.6, 1.15, SHADE, 0, { bottom: true });
  addBox(D.b, -.48, .48, .35, 2.35, .9, .94, 0x5f7f8a); for (const x of [-.6, .48]) addBox(D.d, x, x + .12, .35, 2.47, .9, 1, SHADE); addBox(D.d, -.6, .6, 2.35, 2.47, .9, 1, SHADE); addBox(D.d, .32, .38, 1.2, 1.4, .94, 1, 0x2f3437); addBox(D.d, -.34, .34, 1.6, 2.15, .94, .955, 0x86a3ab); addBox(D.b, -.12, .12, 2.52, 2.7, .9, 1.05, 0xfff0c4, GLOW);
  // White round parapet, open on the south-west where two low walls lead the path in.
  const n = 26, gap = .24, pt = (i, r) => { const a = GATE + gap + i / n * (TAU - 2 * gap); return [Math.cos(a) * r, Math.sin(a) * r]; };
  const wall = (p, q, h0, h1, foot = -4) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l * .13, nz = (q[0] - p[0]) / l * .13; for (const s of [1, -1]) b.pushQuad(0, [p[0] + nx * s, foot, p[1] + nz * s], [p[0] + nx * s, h0, p[1] + nz * s], [q[0] + nx * s, h1, q[1] + nz * s], [q[0] + nx * s, foot, q[1] + nz * s], WHITE, [nx * s, 0, nz * s]); b.pushQuad(0, [p[0] - nx * 1.4, h0 + .01, p[1] - nz * 1.4], [p[0] + nx * 1.4, h0 + .01, p[1] + nz * 1.4], [q[0] + nx * 1.4, h1 + .01, q[1] + nz * 1.4], [q[0] - nx * 1.4, h1 + .01, q[1] - nz * 1.4], SHADE, [0, 1, 0]); };
  for (let i = 0; i < n; i++) wall(pt(i, 4.1), pt(i + 1, 4.1), 1.3, 1.3);
  for (const i of [0, n]) { const p = pt(i, 4.1), q = pt(i, 7.4), m = pt(i, 5.8); wall(p, m, 1.3, 1); wall(m, q, .7, .4); addBox(b, p[0] - .22, p[0] + .22, -3, 1.6, p[1] - .22, p[1] + .22, WHITE); addBox(b, p[0] - .28, p[0] + .28, 1.6, 1.7, p[1] - .28, p[1] + .28, SHADE); }
  const S = placedL(L, { x: Math.cos(GATE) * 4.2, y: .3, z: Math.sin(GATE) * 4.2, ry: Math.PI / 2 - GATE }); for (let k = 0; k < 9; k++) addBox(S.b, -.95, .95, -4, -k * .13, k * .4, (k + 1) * .4, k % 2 ? 0xb9b4a8 : 0xaea89b);
  for (let k = 0; k < 16; k++) { const a = GATE + gap + (k + .5) / 16 * (TAU - 2 * gap); addStrut(d, [Math.cos(a) * 2.2, .312, Math.sin(a) * 2.2], [Math.cos(a) * 3.95, .312, Math.sin(a) * 3.95], .012, 0x9c968a); }
  // Keeper's house on the slope below: white walls, green coated flat roof behind a white upstand.
  const M = placedL(L, { x: -38, y: HOUSE, z: 18, ry: .4 }), X = 5.4, Z = 4, box = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]];
  walls(box, (e, i) => { e.quad(M.b, 0, e.len, -5, .5, .05, STONE); windowGrid(M, e, { y0: .5, y1: 3.1, rows: 1, cols: e.len > 9 ? 4 : 3, wall: WHITE, spandrel: .3, pierW: .55, depth: .14, glass: 0x4b6470, glow: 0xffe9bb, lit: c => (c + i) % 3 === 0 }); e.quad(M.b, 0, e.len, 3.1, 3.3, 0, WHITE); e.bar(M.b, -.2, e.len + .2, 3.3, 3.55, 0, .24, SHADE); e.quad(M.b, 0, e.len, 3.55, 4.1, 0, WHITE); });
  slab(M.b, box, 3.7, 0x6b9170); walls(box.map(([x, z]) => [x * .96, z * .945]).reverse(), e => e.quad(M.b, 0, e.len, 3.7, 4.1, 0, SHADE)); for (const [a, c, e, f] of [[-X, X, -Z, -Z + .22], [-X, X, Z - .22, Z], [-X, -X + .22, -Z, Z], [X - .22, X, -Z, Z]]) addBox(M.b, a, c, 4.05, 4.12, e, f, WHITE);
  addBox(M.b, X, X + 1, -3, .4, -.9, .9, 0xb9b4a8); addBox(M.b, X + .01, X + .06, .4, 2.5, -.5, .5, 0x5f7f8a); addBox(M.b, -3.6, -2.2, 3.7, 4.9, 1.6, 2.8, 0xc9c7bf); tube(M.b, [[-4.6, 3.6, -3], [-4.6, 8.4, -3]], .045, WHITE, { sides: 6 });
  // Boulders where the grass breaks to bare rock on the seaward side.
  for (const [x, z, r, s] of [[7.5, 5.5, 1.1, 3], [-5, 8.5, .8, 5], [11, 2.5, .9, 7]]) addBlob(b, { x, y: -.6, z, rx: r * 1.4, ry: r * .6, rz: r, hex: 0xa1917a, shadeHex: 0x7d705f, sunHex: 0xb8a88f, jit: .2, sub: 1, seed: s });
  return L;
}
