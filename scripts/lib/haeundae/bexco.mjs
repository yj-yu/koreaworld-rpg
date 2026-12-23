// BEXCO first exhibition centre: three column-free halls under white arched roofs, a long curved glass gallery with
// a glazed ridge roof on the square side, louvre trellis and a loading dock on the east side.
// Plan read by eye from an aerial view, front from the photo at english.visitkorea.or.kr vcontsId=89982 (reference only).
// Estimated: heights, bay widths, the sides not seen in the photo. x east, z south.
import { createLeveled, surface, ribbon, tube, walls, GLASS, GLOW } from '../leveled-kit.mjs';
import { prism } from './frame.mjs';

const ROOF = 0xd3d2cc, PANEL = 0xbfc2c1, TRIM = 0x868e94, WHITE = 0xd6d5cf, GLASSY = 0x557f88, DEEP = 0x2f4f57;
const { sin, PI, hypot, max, min } = Math, lerp = (a, b, t) => a + (b - a) * t;
const spline = P => t => { const s = min(.99999, max(0, t)) * (P.length - 1), i = Math.floor(s), f = s - i, g = k => k < 0 ? P[0].map((v, m) => 2 * v - P[1][m]) : k >= P.length ? P.at(-1).map((v, m) => 2 * v - P.at(-2)[m]) : P[k];
  return [0, 1].map(m => .5 * (2 * g(i)[m] + (g(i + 1)[m] - g(i - 1)[m]) * f + (2 * g(i - 1)[m] - 5 * g(i)[m] + 4 * g(i + 1)[m] - g(i + 2)[m]) * f * f + (3 * g(i)[m] - g(i - 1)[m] - 3 * g(i + 1)[m] + g(i + 2)[m]) * f ** 3)); };
const W = spline([[-103, -64], [-51, -7], [-6.4, 65.6], [30, 137.4]]), E = spline([[-13.3, -120], [38.5, -64], [85.2, 5], [122.5, 77.6]]);
const FRONT = spline([[-121, -48.5], [-91.7, 1.6], [-67.6, 44.8], [-43.4, 100], [-21, 164]]);
const out = (f, t, o) => { const a = f(max(0, t - .004)), c = f(min(1, t + .004)), l = hypot(c[0] - a[0], c[1] - a[1]), p = f(t); return [p[0] - (c[1] - a[1]) / l * o, p[1] + (c[0] - a[0]) / l * o]; }; // o > 0 to the west
const HALL = [[0, .322], [.345, .655], [.678, 1]];
const roofY = v => 22.5 + 5.6 * sin(PI * v) ** .9;

export function bexco() {
  const L = createLeveled({ emissive: [1, .83, .58], matte: { rough: .55, metal: .1 }, glass: { rough: .14, metal: .4 }, seed: 5 }), { b, d } = L;
  const mid = (u, v, y) => { const p = W(u), q = E(u); return [lerp(p[0], q[0], v), y, lerp(p[1], q[1], v)]; };
  // Halls: white arched roofs with a deep edge, glazed valleys between them.
  for (const [h, [u0, u1]] of HALL.entries()) {
    surface(b, (s, t) => mid(lerp(u0, u1, s), t, roofY(t)), 6, 14, (u, v) => Math.abs(v - .5) < .01 ? 0xdedcd6 : ROOF);
    for (const u of [u0, u1]) for (let k = 0; k < 14; k++) { const a = k / 14, c = (k + 1) / 14, low = (h === 0 && u === u0) || (h === 2 && u === u1) ? 1.7 : 3; b.pushQuad(0, mid(u, a, roofY(a) - low), mid(u, a, roofY(a) + .1), mid(u, c, roofY(c) + .1), mid(u, c, roofY(c) - low), WHITE); }
    for (let k = 1; k < 30; k++) { const v = k / 30; ribbon(d, Array.from({ length: 4 }, (_, i) => mid(lerp(u0, u1, i / 3), v, roofY(v) + .06)), .1, 0xbab9b3, { across: [.45, 0, .8] }); }
    if (h < 2) { const a = u1, c = HALL[h + 1][0]; for (let k = 0; k < 14; k++) { const p = k / 14, q = (k + 1) / 14; b.pushQuad(GLASS, mid(a, p, roofY(p) - 2.6), mid(a, q, roofY(q) - 2.6), mid(c, q, roofY(q) - 2.6), mid(c, p, roofY(p) - 2.6), 0x51696f, [0, 1, 0]); } }
  }
  // Gable walls: pale panels, pilasters, a high glass band and tall gates.
  for (const [u, sg] of [[0, -1], [1, 1]]) {
    const p0 = mid(u, 0, 0), p1 = mid(u, 1, 0), l = hypot(p1[0] - p0[0], p1[2] - p0[2]), n = [(p1[2] - p0[2]) / l * -sg, (p1[0] - p0[0]) / l * sg], g = (v, y, o = 0) => { const p = mid(u, v, y); return [p[0] + n[0] * o, y, p[2] + n[1] * o]; };
    for (let k = 0; k < 14; k++) {
      const a = k / 14, c = (k + 1) / 14, w = .06 / 14 * 2; b.pushQuad(0, g(a, -3), g(c, -3), g(c, roofY(c) - 1.6), g(a, roofY(a) - 1.6), k % 2 ? PANEL : 0xb8bbba);
      b.pushQuad(GLASS, g(a + w, 13.5, .1), g(c - w, 13.5, .1), g(c - w, 18.5, .1), g(a + w, 18.5, .1), 0x4d6a78);
      for (const y of [15.1, 16.8]) b.pushQuad(0, g(a + w, y, .16), g(c - w, y, .16), g(c - w, y + .15, .16), g(a + w, y + .15, .16), WHITE);
      tube(b, [g(a, -1, .25), g(a, roofY(a) - 1.8, .25)], .32, TRIM, { sides: 4 });
      if (k % 3 === 1) { b.pushQuad(0, g(a + .012, 0, .12), g(c - .012, 0, .12), g(c - .012, 6.2, .12), g(a + .012, 6.2, .12), 0x6d7a84); for (let y = .8; y < 6; y += 1) d.pushQuad(0, g(a + .012, y, .15), g(c - .012, y, .15), g(c - .012, y + .07, .15), g(a + .012, y + .07, .15), 0x5a666e); }
      for (let y = 7.5; y < 13; y += 1.8) d.pushQuad(0, g(a, y, .03), g(c, y, .03), g(c, y + .06, .03), g(a, y + .06, .03), 0xa0a4a4);
    }
  }
  // East wall: panels, high windows, truck doors, and a trellis of white louvre tubes over it.
  const NE = 30;
  surface(b, (s, t) => { const p = E(s); return [p[0], -3 + 25 * t, p[1]]; }, NE, 1, PANEL);
  for (let i = 0; i < NE; i++) {
    const a = (i + .1) / NE, c = (i + .9) / NE, q = (y0, y1, hex, k, o, to = b) => { const p = out(E, a, -o), r = out(E, c, -o); to.pushQuad(k, [p[0], y0, p[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [p[0], y1, p[1]], hex); };
    q(11, 14, 0x4d6a78, GLASS, .1); if (i % 5 !== 2) { q(1, 6, 0x7b8a95, 0, .1); for (let y = 1.8; y < 6; y += 1) q(y, y + .07, 0x5f6c76, 0, .14, d); if (i % 2) q(6.3, 6.55, 0xf3dfb4, GLOW, .2); }
    const v = i / NE, p = [0, 3.8, 7.6].map((o, k) => { const r = out(E, v, -o); return [r[0], 22.2 - k * 1, r[1]]; }); tube(b, p, .16, WHITE, { sides: 3 });
    if (i % 3 === 0) tube(b, [p[2], [out(E, v, -.2)[0], 14.5, out(E, v, -.2)[1]]], .14, WHITE, { sides: 3 });
  }
  for (const o of [1.3, 2.8, 4.3, 5.8, 7.3]) ribbon(b, Array.from({ length: 19 }, (_, i) => { const p = out(E, i / 18, -o); return [p[0], 22.5 - o * .26, p[1]]; }), .55, WHITE, { across: [.8, .35, -.45] });
  // Loading dock: a long curved deck with bays below, seen east of the halls.
  { const D0 = spline([[17.3, -120], [42, -88], [73, -40], [100, 8], [111, 50]]), D1 = spline([[22, -124.5], [55, -86], [86, -40], [114, 5], [133, 48]]), n = 14;
    for (let i = 0; i < n; i++) { const a = D0(i / n), c = D0((i + 1) / n), e = D1((i + 1) / n), f = D1(i / n); b.pushQuad(0, [a[0], 6, a[1]], [c[0], 6, c[1]], [e[0], 6, e[1]], [f[0], 6, f[1]], 0x8b8578, [0, 1, 0]);
      b.pushQuad(0, [f[0], 4.9, f[1]], [e[0], 4.9, e[1]], [e[0], 7, e[1]], [f[0], 7, f[1]], 0xb3b0a7); b.pushQuad(0, [a[0], 4.9, a[1]], [c[0], 4.9, c[1]], [c[0], 7, c[1]], [a[0], 7, a[1]], 0xb3b0a7); b.pushQuad(0, [f[0], -2, f[1]], [e[0], -2, e[1]], [e[0], 4.9, e[1]], [f[0], 4.9, f[1]], i % 2 ? 0x5b6166 : 0x9a988f);
      tube(b, [[a[0], -2, a[1]], [a[0], 5, a[1]]], .4, 0xa5a299, { sides: 6 }); }
    const s = [D0(0), D1(0)], t = [D0(1), D1(1)]; for (const [p, q] of [s, t]) b.pushQuad(0, [p[0], -2, p[1]], [q[0], -2, q[1]], [q[0], 7, q[1]], [p[0], 7, p[1]], 0xb3b0a7); }

  // Glass gallery. Section from the square: wall, white band, upper glass leaning in to a ridge, darker slope behind.
  const N = 44, top = s => 25.5 + 7.5 * sin(PI * min(1, .08 + s * .62)), rid = s => { const p = FRONT(s), q = out(W, s, 6.5); return [lerp(p[0], q[0], .47), lerp(p[1], q[1], .47)]; };
  const at = (s, y, o = 0) => { const p = out(FRONT, s, o); return [p[0], y, p[1]]; };
  const S1 = .985;
  surface(b, (s, t) => at(s * S1, 7 + 13 * t, .8 * t), N, 1, (u, v) => (Math.round(u * N) % 9 < 1 ? 0x3f5f66 : DEEP), GLASS);
  surface(b, (s, t) => at(s * S1, 20 + 2 * t, 1.5), N, 1, WHITE); surface(b, (s, t) => at(s * S1, 20, 1.5 * t), N, 1, 0xa9aeae); surface(b, (s, t) => at(s * S1, 22, 1.5 - 2.4 * t), N, 1, 0xbfc1be);
  const up = (s, t) => { const p = out(FRONT, s * S1, -.9), q = rid(s * S1), y1 = top(s); return [lerp(p[0], q[0], t), 22 + (y1 - 22) * sin(t * PI / 2) ** .85, lerp(p[1], q[1], t)]; };
  surface(b, up, N, 5, (u, v) => v < .3 ? 0x93aca9 : 0x6f979b, GLASS);
  const back = (s, t) => { const p = rid(s * S1), q = out(W, s * S1, 6.5); return [lerp(p[0], q[0], t), lerp(top(s), 22.6, t), lerp(p[1], q[1], t)]; };
  surface(b, back, N, 2, 0x2c4d54, GLASS);
  // White fascia strip between the gallery and the halls, then a stone terrace at the south hall.
  surface(b, (s, t) => { const u = s * .66, p = out(W, u, 7 - 7 * t); return [p[0], 23.6, p[1]]; }, 24, 1, 0xdcdad4); surface(b, (s, t) => { const u = s * .66, p = out(W, u, 7); return [p[0], 21.6 + 2 * t, p[1]]; }, 24, 1, WHITE);
  surface(b, (s, t) => { const u = .66 + s * .34, p = out(W, u, 6.6 - 6.6 * t); return [p[0], 21.4, p[1]]; }, 12, 1, 0xa3917c);
  surface(b, (s, t) => { const p = W(s); return [p[0], 20 + 2.6 * t, p[1]]; }, 24, 1, WHITE);
  // Ridge rail, ribs, transoms.
  tube(b, Array.from({ length: N + 1 }, (_, i) => up(i / N, 1)).map(p => [p[0], p[1] + .15, p[2]]), .3, WHITE, { sides: 4 });
  for (let i = 0; i <= N; i++) { const s = i / N; ribbon(i % 2 ? d : b, [0, .25, .5, .75, 1].map(t => { const p = up(s, t); return [p[0], p[1] + .12, p[2]]; }), .16, 0xb7c6c6, { across: [.5, 0, .85] }); ribbon(i % 2 ? d : b, [0, .5, 1].map(t => { const p = back(s, t); return [p[0], p[1] + .1, p[2]]; }), .14, 0x5f7d82, { across: [.5, 0, .85] }); }
  for (let k = 1; k < 9; k++) ribbon(k % 2 ? d : b, Array.from({ length: 23 }, (_, i) => { const p = up(i / 22, k / 9); return [p[0], p[1] + .1, p[2]]; }), .12, 0xb7c6c6);
  for (let y = 8.4; y < 20; y += 1.45) ribbon(d, Array.from({ length: 23 }, (_, i) => at(i / 22 * S1, y, .8 * (y - 7) / 13 + .12)), .12, 0x7f9499);
  for (const y of [9.8, 14.2, 18.4]) ribbon(b, Array.from({ length: 23 }, (_, i) => at(i / 22 * S1, y, .8 * (y - 7) / 13 + .2)), .3, 0x91a5a8);
  for (let i = 0; i <= N; i++) { const s = i / N * S1; tube(i % 2 ? d : b, [at(s, 6.6, .3), at(s, 20, 1.1)], .13, 0xa9b6b8, { sides: 3 }); }
  // Ground floor behind a colonnade with glazed canopies.
  const C0 = .06, C1 = .94, M = 30, c = (i, o, y) => at(lerp(C0, C1, i / M), y, o);
  surface(b, (s, t) => at(s * S1, -3 + 9.9 * t, -1.6), 30, 1, 0x8b9193);
  surface(b, (s, t) => at(s * S1, 6.6 + .8 * t, .9), 30, 1, WHITE); surface(b, (s, t) => at(s * S1, 6.6, -1.6 + 2.5 * t), 30, 1, 0x9da2a5);
  for (let i = 0; i < M; i++) {
    b.pushQuad(i % 3 === 1 ? GLOW : GLASS, c(i + .1, -1.5, .15), c(i + .9, -1.5, .15), c(i + .9, -1.5, 4.6), c(i + .1, -1.5, 4.6), i % 3 === 1 ? 0x9c8f78 : 0x3d555c);
    b.pushQuad(GLASS, c(i, .9, 6.5), c(i + 1, .9, 6.5), c(i + 1, 8.6, 5.7), c(i, 8.6, 5.7), 0x8fa9ae, [0, 1, 0]);
    b.pushQuad(0, c(i, 8.6, 5.35), c(i + 1, 8.6, 5.35), c(i + 1, 8.6, 5.85), c(i, 8.6, 5.85), WHITE);
    for (const o of [3.4, 6]) ribbon(b, [c(i, o, 6.35 - (o - .9) * .1), c(i + 1, o, 6.35 - (o - .9) * .1)], .22, 0xb4babb);
  }
  for (let i = 0; i <= M; i++) { tube(b, [c(i, 1.2, -1), c(i, 1.2, 5.6)], .42, 0x8d9192, { sides: 6 }); tube(b, [c(i, 1.2, 5.4), c(i, 8.6, 5.55)], .15, 0xb4babb, { sides: 3 }); for (const t of [.35, .7]) ribbon(d, [c(min(M, i + t), .9, 6.52), c(min(M, i + t), 8.5, 5.74)], .09, 0xc3c8c8, { across: [.5, 0, .85] }); tube(d, [c(i, 1.2, 3.6), c(i, 6, 5.6)], .09, 0xb4babb, { sides: 3 }); }
  // Ends of the gallery.
  for (const [s, k] of [[0, 0], [1, 1]]) { const u = s * S1, f = [at(u, -2, -1.6), at(u, 20, .8), at(u, 22, -.9), ...[.35, .7, 1].map(t => up(s, t)), back(s, .5), back(s, 1), (p => [p[0], -2, p[1]])(out(W, u, 6.5))]; for (let i = 1; i + 1 < f.length; i++) b.pushTri(GLASS, f[0], f[i], f[i + 1], k ? 0x4f7a82 : 0x42656d);
    for (const y of [4, 8, 12, 16, 20]) { const p = at(u, y, .5), q = out(W, u, 6.5); ribbon(b, [p, [q[0], y, q[1]]], .25, WHITE); } }
  { const p = out(W, S1, 6.5), q = W(1), r = [[p[0], p[1]], [p[0] + 3, p[1] + 1], q]; prism(b, r, -2, 21, PANEL); }

  // Low south west pavilion. The separate north west hall stays a map building.
  const PAV = [[-68, 146], [-37, 126], [-30, 143], [-61, 165]];
  prism(b, PAV, -3, 11, PANEL, { top: 0xb5b6b2 });
  walls(PAV, e => { const n = Math.max(1, Math.round(e.len / 3.6)); for (let k = 0; k < n; k++) e.quad(b, (k + .06) * e.len / n, (k + .94) * e.len / n, 1, 9, .08, k % 4 === 1 ? 0x5f8088 : 0x456069, GLASS); e.quad(b, 0, e.len, 4.9, 5.1, .16, 0xb4babb); });
  const r1 = p => p.map(q => q.map(v => +v.toFixed(1))), seq = (f, a, z, n) => Array.from({ length: n + 1 }, (_, i) => f(a + (z - a) * i / n));
  const hall = r1([...seq(W, 0, 1, 6), ...seq(E, 1, 0, 6)]), gal = r1([...seq(t => out(FRONT, t, -1.4), 0, S1, 7), ...seq(t => out(W, t, .2), 1, 0, 5)]);
  return { L, coll: [{ pts: hall, h: 24 }, { pts: gal, h: 22 }, { pts: PAV, h: 11 }] };
}
