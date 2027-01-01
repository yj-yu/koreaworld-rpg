// Former South Gyeongsang provincial office of 1925, the wartime government hall, now a university museum.
// Red brick U plan open to the west: 71 m front to the east with porch and cross gable, two wings behind, all under one
// hipped roof. Plan read from an aerial view (reference only); storeys and materials from the public description.
import { GLASS, GLOW, addStrut, tube, walls, edge } from '../leveled-kit.mjs';
import { frame, lamp } from './common.mjs';
import { punched } from './punched.mjs';

export const F = frame(0, 0, .06, -.9982); // s north, t east (towards the road)
const BRICK = 0x8b5548, BRICK2 = 0x7d4c40, STONE = 0xc4bfb2, GRAN = 0xa9a59b, SLATE = 0x7d9c9b, SLATE2 = 0x748f90, WOOD = 0xcfccc2;
const HS = 35.4, HT = 6.1, CS = 25.3, WT = -37, EAVE = 11.6, C = 5.6, TOP = 14.7;

export function build(L) {
  const { b, d } = L, P = F.P, box = F.box;
  const E = (s0, t0, s1, t1) => { const m = edge(F.xz(s0, t0), F.xz(s1, t1), 1), k = m.p(1, 0, 1).map((v, i) => v - m.p(1, 0, 0)[i]); return { e: m, out: k }; };
  const outer = F.ring([[-HS, HT], [HS, HT], [HS, WT], [CS, WT], [CS, -HT], [-CS, -HT], [-CS, WT], [-HS, WT]]);
  const rows = [[2.75, 5.65], [7.45, 10.2]], cols = [0, 13, 3, 9, 14, 9, 3, 13];
  const pil = (e, s, h, y0, y1, o, hex) => { e.quad(b, s - h, s + h, y0, y1, o, hex); for (const k of [-1, 1]) b.pushQuad(0, e.p(s + k * h, y0, 0), e.p(s + k * h, y1, 0), e.p(s + k * h, y1, o), e.p(s + k * h, y0, o), hex, [e.dx * k, 0, e.dz * k]); };
  const wing = (e, n, lit, plain) => {
    e.quad(b, 0, e.len, -3, 1.72, .14, GRAN); if (!plain) e.bar(b, 0, e.len, 1.72, 1.95, 0, .24, STONE);
    punched(L, e, { y0: 1.7, y1: EAVE - .7, rows, cols: n, ww: 1.4, wall: BRICK, frame: WOOD, sill: plain ? null : STONE, head: plain ? null : STONE, lit, ...(plain ? { plain, split: 1 } : {}) });
    if (plain) return;
    e.bar(b, 0, e.len, 6.35, 6.72, 0, .13, STONE); e.bar(b, 0, e.len, EAVE - .72, EAVE - .3, 0, .3, STONE); e.bar(b, 0, e.len, EAVE - .3, EAVE, 0, .62, 0xcbc7bb);
    const w = e.len / n;
    for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .3, Math.max(.3, k * w)); pil(e, s, .3, 1.95, EAVE - .72, .16, BRICK2); e.bar(d, s - .38, s + .38, EAVE - 1.1, EAVE - .72, .02, .24, STONE); }
    for (let k = 0; k < n; k++) { const s = (k + .5) * w; e.quad(b, s - .55, s + .55, .55, 1.3, .17, 0x3c474d, GLASS); e.bar(d, s - .65, s + .65, .45, .55, .14, .22, STONE); for (let q = -1; q <= 1; q++) e.quad(d, s + q * .28 - .02, s + q * .28 + .02, .55, 1.3, .2, 0x4a4d4e); }
    for (let y = 2.2; y < 10.6; y += .75) for (const [a, c] of [[.02, .6], [e.len - .6, e.len - .02]]) if (Math.abs(y - 6.5) > .3) e.quad(d, a, c, y, y + .36, .175, 0xb08c76); // corner quoins
  };
  // Side that faces the road, whichever way the ring runs.
  const out1 = (e, p, q) => { const a = e.p(1, 0, 1), c = e.p(1, 0, 0), m = edge([p[0], p[2]], [q[0], q[2]], 1), g = m.p(1, 0, 1), h = m.p(1, 0, 0); return (a[0] - c[0]) * (g[0] - h[0]) + (a[2] - c[2]) * (g[2] - h[2]) > 0 ? 1 : -1; };
  walls(outer, (e, i) => {
    if (i === 0) { // front, split around the middle block
      const l = HS - C; for (const s of [0, HS + C]) { const p = e.p(s, 0), q = e.p(s + l, 0); wing(edge([p[0], p[2]], [q[0], q[2]], out1(e, p, q)), 10, (c, r) => (c + r * 2 + (s ? 1 : 0)) % 5 === 0); }
    } else wing(e, cols[i], (c, r) => (c * 3 + r + i) % 7 === 0, i > 2 && i < 6);
  });
  // Hipped roof over the U. Heights follow one pitch from the eaves.
  const o = .85, K = .62, A = HS + o, B = HT + o, I = CS - o, W0 = WT - o, wr = (A - I) / 2, m = I + wr, h = v => EAVE + v * K;
  const outN = k => (s, t) => h(A - s * k), inN = k => (s, t) => h(s * k - I), end = (s, t) => h(t - W0), outE = (s, t) => h(B - t), inE = (s, t) => h(t + B), e0 = A - B;
  const face = (y, hex, pts) => { const q = pts.map(([s, t]) => P(s, y(s, t), t)); for (let i = 1; i + 1 < q.length; i++) { const [a, c, e] = [q[0], q[i], q[i + 1]], up = (c[2] - a[2]) * (e[0] - a[0]) - (c[0] - a[0]) * (e[2] - a[2]) > 0; b.pushTri(0, a, up ? c : e, up ? e : c, hex); } };
  const courses = (y, a0, a1, c0, c1) => { for (let k = 1; k < 12; k++) { const u = k / 12, f = (p, q, v) => { const s = p[0] + (q[0] - p[0]) * v, t = p[1] + (q[1] - p[1]) * v; return P(s, y(s, t) + .035, t); }; d.pushQuad(0, f(a0, c0, u), f(a1, c1, u), f(a1, c1, u + .014), f(a0, c0, u + .014), 0x5f7a7a); } };
  for (const k of [1, -1]) {
    const Q = r => r.map(([s, t]) => [s * k, t]);
    face(outN(k), SLATE2, Q([[m, -B + wr], [e0, 0], [A, B], [A, W0], [m, W0 + wr]])); face(inN(k), SLATE, Q([[I, -B], [m, -B + wr], [m, W0 + wr], [I, W0]])); face(end, SLATE2, Q([[A, W0], [I, W0], [m, W0 + wr]]));
    courses(outN(k), ...Q([[A, B - 1], [A, W0], [m, 0], [m, W0 + wr]])); courses(inN(k), ...Q([[I, -B], [I, W0], [m, -B + wr], [m, W0 + wr]]));
    const L0 = (y, p, q) => addStrut(b, P(p[0] * k, y(p[0] * k, p[1]), p[1]), P(q[0] * k, y(q[0] * k, q[1]), q[1]), .14, 0x93adab);
    L0(outN(k), [A, B], [e0, 0]); L0(outN(k), [m, -B + wr], [m, W0 + wr]); L0(outN(k), [A, W0], [m, W0 + wr]); L0(inN(k), [I, W0], [m, W0 + wr]);
  }
  face(outE, SLATE, [[A, B], [e0, 0], [-e0, 0], [-A, B]]); face(inE, SLATE2, [[I, -B], [m, -B + wr], [e0, 0], [-e0, 0], [-m, -B + wr], [-I, -B]]);
  courses(outE, [A, B], [-A, B], [e0, 0], [-e0, 0]); courses(inE, [I, -B], [-I, -B], [e0, 0], [-e0, 0]); addStrut(b, P(-e0, h(B), 0), P(e0, h(B), 0), .16, 0x93adab);
  { const R = [[-A, B], [A, B], [A, W0], [I, W0], [I, -B], [-I, -B], [-I, W0], [-A, W0]], V = [[-HS, HT], [HS, HT], [HS, WT], [CS, WT], [CS, -HT], [-CS, -HT], [-CS, WT], [-HS, WT]]; // eave underside
    R.forEach((r, i) => { const q = R[(i + 1) % 8], v = V[i], w = V[(i + 1) % 8]; b.pushQuad(0, P(r[0], EAVE - .02, r[1]), P(q[0], EAVE - .02, q[1]), P(w[0], EAVE - .02, w[1]), P(v[0], EAVE - .02, v[1]), 0xb5b1a5, [0, -1, 0]); addStrut(d, P(r[0], EAVE - .05, r[1]), P(q[0], EAVE - .05, q[1]), .11, 0x767b7d); }); }
  // Court: glazed roof over the later exhibition hall, lift block, plant block, low north annex.
  box(b, -24.4, 23.4, -2, 6, -20.4, -8.9, 0x9a958a, 0, { top: false }); for (let k = 0; k < 24; k++) for (const [a, c, y0, y1] of [[-20.6, -14.65, 6, 7.3], [-14.65, -8.7, 7.3, 6]]) b.pushQuad(GLASS, P(-24.5 + k * 2, y0, a), P(-22.62 + k * 2, y0, a), P(-22.62 + k * 2, y1, c), P(-24.5 + k * 2, y1, c), 0x93aba3, [0, 1, 0]);
  for (const t of [-20.6, -17.6, -14.65, -11.7, -8.7]) addStrut(b, P(-24.5, 7.32 - Math.abs(t + 14.65) * .218, t), P(23.5, 7.32 - Math.abs(t + 14.65) * .218, t), .09, 0xc6cbc6);
  box(b, -24, -13.6, -2, 9.4, -20.2, -12.8, 0xcfcbc2); box(b, 13, 25, -2, 6.4, -35.7, -27, 0xa7a49b); for (let k = 0; k < 5; k++) box(d, 14 + k * 2.2, 15.5 + k * 2.2, 6.4, 7.6, -34.5, -32.8, 0x9fa3a3); box(b, HS, HS + 4.6, -2, 7.6, -36, -5.6, 0xb7b2a7);
  // Dormers that light the attic trusses. u along the wall, v outward
  const dorm = (px, pz, dx, dz) => {
    const D = frame(...F.xz(px, pz), ...F.N(dx, dz).filter((_, k) => k !== 1)), y = 13;
    D.box(b, -2, .55, y - 1, y + .95, -.75, .75, 0xbdb8ab, 0, { top: false }); b.pushQuad(GLASS, D.P(.58, y - .55, -.5), D.P(.58, y + .7, -.5), D.P(.58, y + .7, .5), D.P(.58, y - .55, .5), 0x46565e);
    D.box(d, .58, .64, y - .55, y + .7, -.04, .04, WOOD); D.box(d, .58, .64, y + .1, y + .17, -.5, .5, WOOD);
    for (const k of [-1, 1]) b.pushQuad(0, D.P(.85, y + .85, k * 1.05), D.P(-3.1, y + .85, k * 1.05), D.P(-3.1, y + 1.65, 0), D.P(.85, y + 1.65, 0), SLATE2);
    b.pushTri(0, D.P(.56, y + .95, -.75), D.P(.56, y + 1.55, 0), D.P(.56, y + .95, .75), 0xbdb8ab);
  };
  for (const s of [-23, -16.4, -9.9, 9.9, 16.4, 23]) dorm(s, HT - 1.2, 0, 1);
  for (const s of [-21.5, -11, 11, 21.5]) dorm(s, -HT + 1.2, 0, -1);
  // Middle block, a storey higher with a pediment
  const T1 = HT + .7, mid = F.ring([[-C, -1], [C, -1], [C, T1], [-C, T1]]);
  walls(mid, (e, i) => {
    e.quad(b, 0, e.len, -3, 1.72, .12, GRAN); e.bar(b, 0, e.len, TOP - .75, TOP - .3, 0, .3, STONE); e.bar(b, 0, e.len, TOP - .3, TOP, 0, .6, 0xcbc7bb);
    if (i !== 2) { e.quad(b, 0, e.len, 1.72, TOP - .75, 0, BRICK); return; }
    punched(L, e, { y0: 1.7, y1: TOP - .7, rows: [[2.75, 5.65], [7.45, 10.6], [11.75, 13.35]], cols: 3, ww: 1.62, wall: BRICK, frame: WOOD, sill: STONE, head: STONE, lit: (c, r) => (c + r) % 3 === 0, skip: (c, r) => r === 0 && c === 1 });
    e.bar(b, 0, e.len, 11.05, 11.35, 0, .18, STONE); for (let k = 0; k <= 3; k++) { const s = Math.min(e.len - .36, Math.max(.36, k * e.len / 3)); e.bar(b, s - .36, s + .36, 1.95, TOP - .75, 0, .22, k % 3 ? STONE : BRICK2); e.bar(d, s - .46, s + .46, TOP - 1.2, TOP - .75, .02, .32, STONE); }
    const c = e.len / 2; e.quad(b, c - 1.3, c + 1.3, 1.75, 5.2, .06, 0x51402f); for (const q of [-.66, .66]) e.quad(b, c + q - .5, c + q + .5, 3, 4.9, .1, 0x6f6b5c, GLOW); for (const q of [-1.3, 0, 1.3]) e.bar(d, c + q - .06, c + q + .06, 1.75, 5.2, .06, .18, 0x3f3226);
  });
  const px = 6.4, g = [T1 + .85, -4], pk = 17.6;
  for (const k of [-1, 1]) { b.pushQuad(0, P(k * px, TOP, g[0]), P(0, pk, g[0]), P(0, pk, g[1]), P(k * px, TOP, g[1]), SLATE); addStrut(b, P(k * px, TOP + .02, g[0] - .1), P(0, pk + .02, g[0] - .1), .24, STONE); for (let i = 1; i < 12; i++) { const u = i / 12; d.pushQuad(0, P(k * px * u, pk + (TOP - pk) * u + .04, g[0]), P(k * px * u, pk + (TOP - pk) * u + .04, g[1]), P(k * px * (u + .01), pk + (TOP - pk) * (u + .01) + .04, g[1]), P(k * px * (u + .01), pk + (TOP - pk) * (u + .01) + .04, g[0]), 0x5f7a7a); } }
  b.pushTri(0, P(-C, TOP, T1 + .02), P(0, pk - .3, T1 + .02), P(C, TOP, T1 + .02), BRICK, F.N(0, 1)); b.pushTri(0, P(C, TOP, g[1] + .5), P(0, pk - .3, g[1] + .5), P(-C, TOP, g[1] + .5), BRICK, F.N(0, -1));
  // Round stone window in the pediment
  const disc = (to, r, y, t, hex, k = 0) => { for (let i = 0; i < 14; i++) { const a = i / 7 * Math.PI, c = (i + 1) / 7 * Math.PI; to.pushTri(k, P(0, y, t), P(Math.cos(a) * r, y + Math.sin(a) * r, t), P(Math.cos(c) * r, y + Math.sin(c) * r, t), hex); } };
  disc(b, .72, TOP + 1.05, T1 + .07, STONE); disc(b, .5, TOP + 1.05, T1 + .12, 0x46565e, GLASS);
  // Stone carriage porch: three arches to the front, one on each side, balcony over
  const Y = 6.3, t0 = T1, t1 = HT + 6.4, W = 3.1;
  const arch = (e, n, pier) => { const w = (e.len - pier) / n, r = (w - pier) / 2, sp = 3.35;
    for (let k = 0; k < n; k++) { const s = pier + k * w + r; const N = 8, q = i => [s - Math.cos(i / N * Math.PI) * r, Math.min(5.3, sp + Math.sin(i / N * Math.PI) * Math.min(r, 1.75))];
      for (let i = 0; i < N; i++) { const [a, ya] = q(i), [c, yc] = q(i + 1); for (const o of [0, -.7]) b.pushQuad(0, e.p(a, ya, o), e.p(a, Y - .6, o), e.p(c, Y - .6, o), e.p(c, yc, o), STONE); b.pushQuad(0, e.p(a, ya, 0), e.p(c, yc, 0), e.p(c, yc, -.7), e.p(a, ya, -.7), 0xb3aea1); }
      e.bar(d, s - .2, s + .2, sp + Math.min(r, 1.75) - .05, Y - .6, 0, .14, 0xcdc9bd); }
    for (let k = 0; k <= n; k++) { const s = k * w; e.bar(b, s, s + pier, -3, Y - .6, -.7, 0, STONE); e.bar(b, s - .07, s + pier + .07, -3, .8, -.72, .09, GRAN); e.bar(d, s - .06, s + pier + .06, sp - .2, sp, -.72, .08, 0xcdc9bd); e.quad(b, s, s + pier, .8, Y - .6, -.7, STONE); } };
  const c0 = E(W, t0, W, t1), fl = E(W, t1, -W, t1), c1 = E(-W, t1, -W, t0);
  arch(fl.e, 1, .95); arch(c0.e, 1, .95); arch(c1.e, 1, .95);
  box(b, -W - .15, W + .15, Y - .6, Y - .25, t0, t1 + .15, 0xb9b4a7, 0, { bottom: true }); box(b, -W - .4, W + .4, Y - .25, Y, t0, t1 + .4, 0xcbc7bb, 0, { bottom: true });
  // Balustrade
  const bal = (s0, u0, s1, u1) => { const n = Math.round(Math.hypot(s1 - s0, u1 - u0) / .42), a = Math.min(s0, s1), z = Math.max(s0, s1), p = Math.min(u0, u1), q = Math.max(u0, u1); box(b, a - .14, z + .14, Y + .82, Y + 1, p - .14, q + .14, STONE, 0, { bottom: true }); box(b, a - .14, z + .14, Y, Y + .16, p - .14, q + .14, STONE); for (let i = 1; i < n; i++) { const s = s0 + (s1 - s0) * i / n, t = u0 + (u1 - u0) * i / n; tube(i % 2 ? d : b, [P(s, Y + .16, t), P(s, Y + .82, t)], .085, 0xcbc7bb, { sides: 4 }); } };
  bal(-W, t1, W, t1); bal(-W, t0 + .2, -W, t1); bal(W, t0 + .2, W, t1); for (const s of [-W, W]) box(b, s - .25, s + .25, Y, Y + 1.15, t1 - .25, t1 + .25, STONE);
  // Porch floor, curved ramps for cars on both sides, lamps
  box(b, -W, W, -3, 1.72, HT + .6, t1, GRAN); for (let k = 0; k < 9; k++) box(b, -2.2, 2.2, -3, 1.72 - k * .19, t1 + k * .32, t1 + (k + 1) * .32, 0xb3afa5);
  for (const k of [-1, 1]) { const path = [[3.1, 9.6], [5, 9.9], [7, 11], [8.8, 13], [9.9, 15.6]], wd = 2.4, side = (i, q) => { const a = path[Math.max(0, i - 1)], c = path[Math.min(4, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [k * (path[i][0] - (c[1] - a[1]) / l * q * wd), path[i][1] + (c[0] - a[0]) / l * q * wd]; };
    for (let i = 0; i < 4; i++) { const y = [1.72 * (1 - i / 4), 1.72 * (1 - (i + 1) / 4)], [p, q, r, u] = [side(i, -1), side(i, 1), side(i + 1, 1), side(i + 1, -1)]; b.pushQuad(0, P(p[0], y[0] + .04, p[1]), P(q[0], y[0] + .04, q[1]), P(r[0], y[1] + .04, r[1]), P(u[0], y[1] + .04, u[1]), 0xc2beb4, [0, 1, 0]); for (const [f, g] of [[p, u], [q, r]]) { b.pushQuad(0, P(f[0], -1, f[1]), P(g[0], -1, g[1]), P(g[0], y[1] + .55, g[1]), P(f[0], y[0] + .55, f[1]), GRAN); } } }
  addStrut(d, P(0, 5.7, HT + 3.4), P(0, 5, HT + 3.4), .03, 0x33363a); box(b, -.25, .25, 4.35, 5, HT + 3.15, HT + 3.65, 0x8a8370, GLOW, { bottom: true });
  for (const s of [-1, 1]) { const q = F.xz(s * 13.5, HT + 7); lamp(d, q[0], q[1], 0, 3.6); }
  for (const s of [-HS + .5, -C - .5, C + .5, HS - .5]) tube(d, [P(s, .3, HT + .3), P(s, EAVE - .3, HT + .3)], .07, 0x5b5f60, { sides: 5 });
  for (const [s, t] of [[33, 2.6], [-32.6, -1.4]]) { box(b, s - .5, s + .5, 12, 16.4, t - .5, t + .5, 0xcfcbc2); }
}
