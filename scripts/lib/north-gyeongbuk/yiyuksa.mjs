// Yi Yuksa Literature Museum, Woncheon-ri, Dosan-myeon, Andong. Outline and place of every roof, the long
// white wall that cuts through the group, the open lattice court and the two tiled houses were read from
// an aerial view. Published (dh.aks.ac.kr Edu wiki, Yi Yuksa Literature Museum): opened July 2004, two
// exhibition floors, a viewing deck on the upper one, and outdoors the statue of the poet, the Jeoljeong
// poem stone and the rebuilt house Yugudang. Estimated: heights, facings, openings, levels, places and
// shapes of the statue and the stone. World axes: x east, z south; y = 0 at 180.6 m.
import { createLeveled, addBox, addPolyFrustum, slab, walls, lathe } from '../leveled-kit.mjs';
import { C, place, giwaRoof, body, steps, terrace, tone } from './hanok.mjs';
import { face, edge, GLASS, ribbon } from './facade.mjs';

const CONC = 0xb9b4a8, WHITE = 0xe0dcd0, ROOF = 0xa39f94, ZINC = 0x4d5756, BASE = 0x9b958a;
export const NORTH = [[-20.2, -19.5], [-12.1, -22.6], [-6.1, -9.2], [-13.6, -6.1]], HALL = [[-13.6, -6.1], [-1.1, -7.6], [1.4, -2.5], [-7.4, -.4], [-3.1, 9.3], [-5.9, 9.9]];
export const WEDGE = [[1.4, -2.5], [11.8, 1.7], [5.4, 5.7]], SOUTH = [[-3.1, 9.3], [5.4, 6.6], [9.9, 17.6]], EAST = [[5.4, 5.7], [12.2, 2.2], [16.9, 5.7], [19.7, 18], [10.8, 20.1]];
export const WALL = [[-21.5, 5.2], [10.6, 20]], LINK = [[-6, 11.6], [-3.6, 12.5], [-5.9, 21.4], [-8.6, 20.3]], RAMP = [[18, -1], [26.4, 4.4]];
export const TOP = { north: 6.6, hall: 6.1, wedge: 5.4, south: 5.8, wall: 6.6, link: -.4 }, eastTop = z => 10 - .15 * (z - 2.2);
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: .02 }, emissive: [.95, .74, .45], seed: 4 }), { b, d } = L;
  /** Flat roofed block: panelled walls, a plain foot down the slope, a low kerb and the roof deck. */
  const block = (ring, top, foot, open = {}, hex = CONC, roof = ROOF) => {
    walls(ring, (e, i) => { face(L, e, foot, top, hex, open[i] ?? [], { jx: 2.4, jy: 1.6 }); e.quad(b, 0, e.len, foot - 4, foot, 0, BASE); e.bar(b, 0, e.len, top, top + .28, -.3, .05, tone(hex, 1.08)); });
    slab(b, ring, top + .06, roof);
  };
  const row = (len, n, y0, y1, w = 1.6, lit = 1) => Array.from({ length: n }, (_, k) => { const m = len * (k + .5) / n; return { s0: m - w / 2, s1: m + w / 2, y0, y1, n: 2, lit: k % 3 === lit }; });
  block(NORTH, TOP.north, 1.9, { 0: row(8.6, 2, 3.2, 5.4), 1: row(14.6, 4, 3.2, 5.4), 3: row(15.3, 5, 3.4, 5.2, 1.3) });
  block(HALL, TOP.hall, -.6, { 0: row(12.6, 4, 1, 4.6), 2: [{ s0: .6, s1: 8.4, y0: .2, y1: 4.6, n: 6, lit: [1, 4] }], 3: [{ s0: .8, s1: 9.7, y0: .2, y1: 4.6, n: 7, lit: [2] }], 5: row(17.7, 5, 1.2, 4.4, 1.2) });
  block(WEDGE, TOP.wedge, -.6, { 2: [{ s0: .5, s1: 8.5, y0: .2, y1: 4.4, n: 6, lit: [3] }] });
  block(SOUTH, TOP.south, -3.6, { 0: [{ s0: .6, s1: 8.2, y0: .2, y1: 4.6, n: 6, lit: [2, 3] }] });
  // White kerb wall along the north edge of the wedge and on to the east hall.
  { const e = edge([1.4, -2.6], [17.2, 4.8], 1), o = e.p(0, 0, 1)[2] < -2.6 ? 1 : -1, f = o > 0 ? e : edge([1.4, -2.6], [17.2, 4.8], -1); f.bar(b, 0, f.len, -6, 6.4, -.1, .25, WHITE); f.quad(b, 0, f.len, 6.4, 6.41, .25, WHITE); for (let k = 1; k < 8; k++) f.quad(d, f.len * k / 8 - .012, f.len * k / 8 + .012, -2, 6.4, .262, 0x8f8b80); }
  // Lattice court: beams over an open yard between the halls.
  { const [p, q, r, s] = [[-7.4, -.4], [1.4, -2.5], [5.4, 6], [-3.1, 9.3]], at = (u, v) => [p[0] + (q[0] - p[0]) * u + (s[0] - p[0]) * v + (p[0] - q[0] + r[0] - s[0]) * u * v, p[1] + (q[1] - p[1]) * u + (s[1] - p[1]) * v + (p[1] - q[1] + r[1] - s[1]) * u * v];
    slab(b, [p, q, r, s], -.3, 0x8a8375); const bar = (k, a, c, y, w, h, hex) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = [(c[1] - a[1]) / l * w, -(c[0] - a[0]) / l * w]; for (const t of [-1, 1]) k.pushQuad(0, [a[0] + n[0] * t, y - h, a[1] + n[1] * t], [c[0] + n[0] * t, y - h, c[1] + n[1] * t], [c[0] + n[0] * t, y, c[1] + n[1] * t], [a[0] + n[0] * t, y, a[1] + n[1] * t], hex, [n[0] * t, 0, n[1] * t]); k.pushQuad(0, [a[0] - n[0], y, a[1] - n[1]], [a[0] + n[0], y, a[1] + n[1]], [c[0] + n[0], y, c[1] + n[1]], [c[0] - n[0], y, c[1] - n[1]], hex, [0, 1, 0]); };
    for (let i = 1; i < 8; i++) bar(b, at(i / 8, 0), at(i / 8, 1), 5.6, .09, .35, 0xb9b4a8); for (const v of [.3, .62]) bar(b, at(0, v), at(1, v), 5.3, .14, .4, 0xa7a297); for (let i = 1; i < 16; i += 2) bar(d, at(i / 16, 0), at(i / 16, 1), 5.6, .05, .25, 0xb9b4a8);
    const c = at(.36, .12); addBox(b, c[0] - 1.1, c[0] + 1.1, 5.6, 7, c[1] - .7, c[1] + .7, WHITE, 0, { bottom: true }); }
  // East hall: two floors under one dark metal plane that falls to the south, glass toward the forecourt.
  walls(EAST, (e, i) => {
    const o = { 1: row(5.6, 2, 1.2, 4.2), 2: [{ s0: 1, s1: 6, y0: -4.9, y1: -1.6, n: 4, lit: [1, 2], door: true }, { s0: 7.4, s1: 11.6, y0: 1, y1: 5.2, n: 4, lit: [2] }], 3: [{ s0: .9, s1: 8.2, y0: .6, y1: 5, n: 6, lit: [1, 4], fins: 12 }], 4: row(15.3, 3, 1.2, 4.2, 1.8) }[i] ?? [];
    face(L, e, -5.4, 6.9, i === 3 || i === 2 ? WHITE : CONC, o, { jx: 2.2, jy: 1.6 }); e.quad(b, 0, e.len, -9, -5.4, 0, BASE);
    const p = e.p(0, 0, 0), q = e.p(e.len, 0, 0), n = e.p(0, 0, 1).map((v, k) => v - p[k]); b.pushQuad(0, [p[0], 6.9, p[2]], [q[0], 6.9, q[2]], [q[0], eastTop(q[2]), q[2]], [p[0], eastTop(p[2]), p[2]], ZINC, n);
  });
  { const c = [12.9, 11]; EAST.forEach((p, i) => { const q = EAST[(i + 1) % 5], g = ([x, z]) => [c[0] + (x - c[0]) * 1.045, eastTop(z) + .08, c[1] + (z - c[1]) * 1.045], P = g(p), Q = g(q); b.pushTri(0, [c[0], eastTop(c[1]) + .08, c[1]], Q, P, ZINC, [0, 1, .15]); b.pushQuad(0, [P[0], P[1] - .3, P[2]], [Q[0], Q[1] - .3, Q[2]], Q, P, 0x3b4342, [P[0] + Q[0] - 2 * c[0], 0, P[2] + Q[2] - 2 * c[1]]); });
    for (let i = 0; i < 12; i++) { const x = 6.6 + i * 1.05, z0 = x < 12.2 ? 5.1 - (x - 5.4) * .5 + .4 : 2.6 + (x - 12.2) * .75, z1 = x < 10.8 ? 5.9 + (x - 5.4) * 2.62 : 19.8 - (x - 10.8) * .24; if (z1 - z0 > 1) d.pushQuad(0, [x - .03, eastTop(z0) + .11, z0], [x + .03, eastTop(z0) + .11, z0], [x + .03, eastTop(z1) + .11, z1], [x - .03, eastTop(z1) + .11, z1], 0x68726f, [0, 1, 0]); } }
  // Viewing deck on the wedge, glass rail on its court side.
  { const e = edge([11, 1.9], [5.6, 5.3], -1); e.quad(b, 0, e.len, 5.7, 6.6, -.25, 0x9fb2b6, GLASS); e.bar(b, 0, e.len, 6.6, 6.68, -.3, -.2, 0x5b5f60); }
  // The long white wall, free at its west end, with a few deep slots.
  { const [p, q] = WALL, l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-u[1], u[0]], ring = [p, q, [q[0] + n[0] * .5, q[1] + n[1] * .5], [p[0] + n[0] * .5, p[1] + n[1] * .5]];
    walls(ring, (e, i) => { face(L, e, -3.4, TOP.wall, WHITE, i === 2 ? [{ s0: 1.6, s1: 2.4, y0: -2, y1: 4.8, n: 1, lit: true }, { s0: 6, s1: 9.6, y0: .8, y1: 2, n: 3 }, { s0: 14.4, s1: 16.4, y0: -2.4, y1: .2, n: 2, door: true }] : [], { jx: 2.5, jy: 2 }); e.quad(b, 0, e.len, -9, -3.4, 0, tone(WHITE, .9)); }); slab(b, ring, TOP.wall, tone(WHITE, 1.04)); }
  block(LINK, TOP.link, -3.4, { 0: [], 1: row(9.2, 3, -2.6, -.9, 1.3) }, CONC);
  { const e = edge(RAMP[0], RAMP[1], 1); for (const t of [0, 1.5]) e.bar(b, 0, e.len, -7, -.6 - t * .5, t, t + .3, WHITE); for (let k = 0; k < 9; k++) e.bar(b, k * e.len / 9, (k + 1) * e.len / 9, -7, -1.7 - k * .16, .3, 1.5, k % 2 ? 0xb9b4a8 : 0xc6c1b5); }
  // Statue of the poet on a low plinth, and the poem stone.
  place(L, { x: 24.6, y: -4.7, z: 13.6, ry: .7 }, () => {
    addBox(b, -.95, .95, -2.5, .45, -.8, .8, 0xaaa499); addBox(d, -.6, .6, .12, .34, .8, .83, 0x54524d); const M = 0x5a4c3a; addBox(b, -.6, .6, .45, .95, -.55, .1, 0x8f897d); // seated on a stone
    place(L, { y: .45 }, () => { for (const s of [-1, 1]) { addPolyFrustum(b, { cx: s * .15, cz: .42, y0: .05, y1: .56, r0: .1, r1: .12, sides: 6, hex: M, capTop: false }); addBox(b, s * .15 - .08, s * .15 + .08, 0, .1, .34, .66, 0x463b2d); addBox(b, s * .15 - .12, s * .15 + .12, .5, .7, -.2, .53, M); }
      lathe(b, 0, -.08, [[.3, .55], [.27, .85], [.33, 1.15], [.3, 1.32], [.1, 1.4], [.09, 1.47]], M, { sides: 10 }); lathe(b, 0, -.05, [[.02, 1.44], [.12, 1.5], [.145, 1.62], [.13, 1.75], [.02, 1.82]], tone(M, 1.08), { sides: 10 });
      for (const s of [-1, 1]) { ribbon(b, [[s * .32, 1.25, -.08], [s * .42, .92, 0], [s * .18, .74, .32]], .14, M); ribbon(b, [[s * .32, 1.25, -.02], [s * .42, .92, .06], [s * .18, .78, .36]], .13, tone(M, .9), { across: [s * .7, 0, -.7] }); }
      addBox(d, -.16, .16, .72, .75, .24, .5, 0x8a7a5c); for (const s of [-1, 1]) ribbon(d, [[s * .02, 1.38, .06], [s * .1, 1.2, .24], [s * .05, .95, .25]], .03, 0x3c3226); });
  });
  place(L, { x: 29.8, y: -5.6, z: 10.2, ry: .5 }, () => { addBox(b, -1.7, 1.7, -2.5, .3, -.6, .6, 0x9b958a); const r = [[-1.3, .3], [1.35, .3], [1.45, 1.2], [1.1, 2.1], [.2, 2.45], [-.8, 2.2], [-1.35, 1.4]]; r.forEach(([x, y], i) => { const [u, v] = r[(i + 1) % 7]; b.pushQuad(0, [x, y, -.28], [u, v, -.28], [u, v, .28], [x, y, .28], 0x817c72, [v - y, x - u, 0]); for (const z of [-.28, .28]) b.pushTri(0, [0, 1.2, z], [x, y, z], [u, v, z], i % 2 ? 0x8f8a7f : 0x969186, [0, 0, z]); });
    b.pushQuad(0, [-.95, .7, .3], [1.0, .7, .3], [1.0, 1.75, .3], [-.95, 1.75, .3], 0x3b3a38, [0, 0, 1]); for (let i = 0; i < 7; i++) d.pushQuad(0, [.7 - i * .24, .95 + (i % 3) * .1, .31], [.76 - i * .24, .95 + (i % 3) * .1, .31], [.76 - i * .24, 1.62, .31], [.7 - i * .24, 1.62, .31], 0xb5b0a2, [0, 0, 1]); });
  // Yugudang: two parallel four-bay houses with tiled roofs.
  const H = (o, sides) => place(L, o, () => { const xs = [-4.8, -2.4, 0, 2.4, 4.8], y = .75; terrace(b, -5.6, 5.6, -2.5, 2.8, -2.2, y - .3, { course: .6, len: 1.5 }); steps(b, -.7, .7, 2.8, 3.5, 0, y - .3, 2); addBox(b, -4.9, 4.9, y - .3, y, -1.75, 1.9, tone(C.wood, .9));
    body(L, { xs, zs: [-1.7, 1.7], y0: y, y1: y + 2.45, r: .13, round: 4, lite: true, base: .02, head: .22, sides, opt: { bars: 4 } });
    giwaRoof(L, { X: 6, Z: 3, y: y + 2.4, h: 1.9, kind: 'matbae', nu: 3, gap: .75, ribW: .12, flat: true, wx: 4.95, wz: 1.75, rafters: 1.1, rafterR: .06, ornament: .2, ridgeH: .32, ridgeW: .3, lift: .2, ridgeLift: .12 }); });
  H({ x: -31.9, y: 4.9, z: -18.7, ry: -.05 }, { front: ['door', 'open', 'door', 'door'], back: 'window', left: 'plaster', right: 'plaster' });
  H({ x: -32.1, y: 3.6, z: -8, ry: -.05 }, { front: ['door', 'door', 'open', 'plank'], back: 'plaster', left: 'plaster', right: 'plaster' });
  return L;
}
