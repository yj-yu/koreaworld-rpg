// BEXCO first exhibition centre: three column-free halls under white arched roofs, a long curved glass gallery with
// a glazed ridge roof on the square side, louvre trellis and a loading dock on the east side.
// Plan read by eye from an aerial view. Front from the photos at english.visitkorea.or.kr vcontsId=89982 and
// korean.visitkorea.or.kr cotid=c58c1fa3-7014-40cc-b1b0-fe85356e07c9 (looked at only): flat pale lattice screen above a pale
// band, dark teal wall with blade lines and banners, square piers with one louvred canopy a bay.
// Estimated: heights (scaled from the photo), bay widths, the sides not seen in the photos. x east, z south.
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
      ribbon(b, [g(a, -1, .25), g(a, roofY(a) - 1.8, .25)], .5, TRIM, { across: [n[1], 0, -n[0]] });
      if (k % 3 === 1) { b.pushQuad(0, g(a + .012, 0, .12), g(c - .012, 0, .12), g(c - .012, 6.2, .12), g(a + .012, 6.2, .12), 0x6d7a84); for (let y = .8; y < 6; y += 1) d.pushQuad(0, g(a + .012, y, .15), g(c - .012, y, .15), g(c - .012, y + .07, .15), g(a + .012, y + .07, .15), 0x5a666e); }
      for (let y = 7.5; y < 13; y += 1.8) d.pushQuad(0, g(a, y, .03), g(c, y, .03), g(c, y + .06, .03), g(a, y + .06, .03), 0xa0a4a4);
    }
  }
  // East wall: panels, high windows, truck doors, and a trellis of white louvre tubes over it.
  const NE = 24;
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
  const N = 48, top = s => 26 + 11 * sin(PI / 2 * min(1, s / .75)) ** 1.5 - 3 * (max(0, s - .75) / .25) ** 2, rid = s => { const p = FRONT(s), q = out(W, s, 6.5); return [lerp(p[0], q[0], .47), lerp(p[1], q[1], .47)]; };
  const at = (s, y, o = 0) => { const p = out(FRONT, s, o); return [p[0], y, p[1]]; };
  const S1 = .985;
  const Y0 = 8.2, Y1 = 20, Y2 = 22.2, strip = (k, y0, y1, o, hex, n = 24, m = 0) => surface(k, (s, t) => at(s * S1, y0 + (y1 - y0) * t, typeof o === 'number' ? o : o(t)), n, 1, hex, m);
  // Lower wall: dark teal panes, a little different one from the next, darker towards the foot.
  const low = [[0x1f434b, 0x25505a, 0x1c3d45], [0x2b5a64, 0x336873, 0x28545e], [0x3a727c, 0x32666f, 0x427c84]];
  for (let r = 0; r < 3; r++) { const y0 = lerp(Y0, Y1, r / 3), y1 = lerp(Y0, Y1, (r + 1) / 3); for (let i = 0; i < N; i++) b.pushQuad(GLASS, at(i / N * S1, y0, 0), at((i + 1) / N * S1, y0, 0), at((i + 1) / N * S1, y1, 0), at(i / N * S1, y1, 0), low[r][(i * 7 + r * 5 + (i >> 2)) % 3]); }
  // Pale panel band between the two glass walls.
  strip(b, Y1, Y2, 1.5, 0xccc8c2); strip(b, Y1, Y1, t => 1.5 * t, 0x8f9696); strip(b, Y2, Y2, t => 1.5 - 2.4 * t, 0xbfc1be);
  strip(d, Y1 + 1.08, Y1 + 1.13, 1.53, 0xa39f99); for (let i = 1; i < N * 2; i++) { const s = i / N / 2 * S1, k = .02 / 238; d.pushQuad(0, at(s - k, Y1, 1.53), at(s + k, Y1, 1.53), at(s + k, Y2, 1.53), at(s - k, Y2, 1.53), 0xa39f99); }
  // Upper screen: one flat slope of clear glass to the ridge, daylight seen through it.
  const up = (s, t) => { const p = out(FRONT, s * S1, -.9), q = rid(s * S1); return [lerp(p[0], q[0], t), lerp(Y2, top(s), t), lerp(p[1], q[1], t)]; };
  const sky = [0x93aca6, 0x9cb2a8, 0x8ba5a1, 0xa7b7a6, 0x97afa6];
  for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) b.pushQuad(GLASS, up(i / N, j / 3), up((i + 1) / N, j / 3), up((i + 1) / N, (j + 1) / 3), up(i / N, (j + 1) / 3), sky[(i * 3 + j * 4 + (i * j >> 2)) % 5]);
  const back = (s, t) => { const p = rid(s * S1), q = out(W, s * S1, 6.5); return [lerp(p[0], q[0], t), lerp(top(s), 22.6, t), lerp(p[1], q[1], t)]; };
  surface(b, back, N, 2, 0x2c4d54, GLASS);
  // White fascia strip between the gallery and the halls, then a stone terrace at the south hall.
  surface(b, (s, t) => { const u = s * .66, p = out(W, u, 7 - 7 * t); return [p[0], 23.6, p[1]]; }, 24, 1, 0xdcdad4); surface(b, (s, t) => { const u = s * .66, p = out(W, u, 7); return [p[0], 21.6 + 2 * t, p[1]]; }, 24, 1, WHITE);
  surface(b, (s, t) => { const u = .66 + s * .34, p = out(W, u, 6.6 - 6.6 * t); return [p[0], 21.4, p[1]]; }, 12, 1, 0xa3917c);
  surface(b, (s, t) => { const p = W(s); return [p[0], 20 + 2.6 * t, p[1]]; }, 24, 1, WHITE);
  // White edge along the top of the screen, its lattice, ribs of the slope behind.
  { const e = (s, h, g) => { const p = up(s, 1), q = up(s, 0), l = hypot(p[0] - q[0], p[2] - q[2]) || 1; return [p[0] + (q[0] - p[0]) / l * g, p[1] + h, p[2] + (q[2] - p[2]) / l * g]; };
    surface(b, (s, t) => e(s, -.55 + 1.5 * t, .7), N, 1, 0xd8d5d0); surface(b, (s, t) => e(s, .95, .7 - 1.5 * t), N, 1, 0xd8d5d0); surface(b, (s, t) => e(s, .95 - 1.5 * t, -.8), N / 2, 1, 0xb9b8b3); }
  const lift = (p, y = .14) => [p[0], p[1] + y, p[2]], LAT = 0xc6cdc4, rib = { across: [.5, 0, .85] };
  for (let i = 0; i <= N; i++) { const s = i / N; ribbon(b, [lift(up(s, 0)), lift(up(s, 1))], i % 2 ? .16 : .34, i % 2 ? LAT : 0x7f8f8c, rib); if (i < N) for (const f of [.33, .67]) ribbon(d, [lift(up(s + f / N, 0)), lift(up(s + f / N, 1))], .08, LAT, rib); if (i % 2 === 0) ribbon(b, [0, 1].map(t => lift(back(s, t), .1)), .16, 0x5f7d82, rib); }
  for (let k = 1; k < 10; k++) ribbon(k % 3 ? d : b, Array.from({ length: 25 }, (_, i) => lift(up(i / 24, k / 10), .18)), k % 3 ? .12 : .22, k % 3 ? LAT : 0x93a29b);
  // Blade lines across the lower wall, posts, and the plain event banners hung before it.
  for (let k = 1; k < 12; k++) { const y = lerp(Y0, Y1, k / 12), main = k % 2 === 0; ribbon(main ? b : d, Array.from({ length: 25 }, (_, i) => at(i / 24 * S1, y, .5)), main ? .2 : .12, main ? 0x8b9791 : 0x6d7f7b); if (main) ribbon(d, Array.from({ length: 25 }, (_, i) => at(i / 24 * S1, y + .1, .3)), .4, 0x98a39c, { across: [.83, 0, -.55] }); }
  for (let i = 0; i <= N; i++) ribbon(b, [at(i / N * S1, Y0, .12), at(i / N * S1, Y1, .12)], .2, 0x57757a, { across: [.5, 0, .85] });
  // Ground floor: pale lintel, square piers, recessed doors, stone panels and dark glass by turns.
  const C0 = .05, C1 = .95, M = 24, c = (i, o, y) => at(lerp(C0, C1, i / M), y, o), slot = (i, a, z, y0, y1, o, hex, m = 0, k = b) => k.pushQuad(m, c(i + a, o, y0), c(i + z, o, y0), c(i + z, o, y1), c(i + a, o, y1), hex);
  strip(b, -3, 6.9, -1.6, 0x77787a, 30); strip(b, 6.7, Y0, .9, 0xc4c0ba); strip(b, 6.7, 6.7, t => -1.6 + 2.5 * t, 0x8b8f91); strip(b, Y0, Y0, t => .9 - .9 * t, 0xb9b8b3); strip(d, 7.42, 7.47, .93, 0x9c9893);
  const beam = (i, j, o0, o1, y0, y1, h, hex, k = b) => { k.pushQuad(0, c(i, o0, y0), c(j, o1, y1), c(j, o1, y1 + h), c(i, o0, y0 + h), hex); };
  for (let i = 0; i < M; i++) {
    const kind = [1, 0, 2, 1, 0, 1, 2, 0][i % 8];
    if (kind === 2) { slot(i, .07, .93, 0, 5.6, -1.5, 0xaa9d8c); for (const y of [1.4, 2.8, 4.2]) slot(i, .07, .93, y, y + .05, -1.46, 0x8d8172, 0, d); for (const a of [.35, .64]) slot(i, a, a + .006, 0, 5.6, -1.46, 0x8d8172, 0, d); }
    else { slot(i, .07, .93, .1, 5.6, -1.5, 0x2b444a, GLASS); for (const y of [2.5, 4]) slot(i, .07, .93, y, y + .14, -1.42, 0x8a8f8e); for (const a of [.07, .28, .5, .72, .92]) slot(i, a, a + .014, .1, 5.6, -1.4, 0x8a8f8e);
      if (kind === 1) { slot(i, .29, .71, .1, 2.5, -1.45, 0xb29a72, GLOW); for (const a of [.39, .6]) slot(i, a, a + .012, .1, 2.5, -1.38, 0x4f5450); } }
    // Canopy: thin deck tipped up to the square, edge beams, slats and tie posts on top.
    b.pushQuad(0, c(i + .05, .9, 6.1), c(i + .95, .9, 6.1), c(i + .95, 7.4, 6.95), c(i + .05, 7.4, 6.95), 0x9aa3a8, [0, 1, 0]);
    beam(i + .03, i + .97, 7.4, 7.4, 6.8, 6.8, .42, 0xb4babc); for (const a of [.05, .95]) beam(i + a, i + a, .9, 7.4, 5.9, 6.7, .45, 0x8f989c);
    for (const o of [2.2, 3.5, 4.8, 6.1]) beam(i + .05, i + .95, o, o, 6.32 + (o - .9) * .131, 6.32 + (o - .9) * .131, .3, o > 4 ? 0x7f8a90 : 0x8b969b);
    for (const a of [.3, .7]) { beam(i + a, i + a, .9, 6.6, 7.9, 7.25, .1, 0xc3c7c8); beam(i + a - .006, i + a + .006, 6.6, 6.6, 6.9, 6.9, .8, 0xc3c7c8); }
    for (const a of [.2, .35, .5, .65, .8]) beam(i + a, i + a, .9, 7.3, 5.95, 6.75, .16, 0xaab1b4, d);
  }
  for (let i = 0; i <= M; i++) { const w = .55 / 9, q = [[-w, 1], [w, 1], [w, 2.2], [-w, 2.2]].map(([a, o]) => { const p = c(i + a, o, 0); return [p[0], p[2]]; }); prism(b, q, -3, 6.7, 0x98928b, { top: false }); }
  // Banners: plain cloth in the colours of the photo, without lettering.
  for (const [i, hex, foot] of [[3, 0x2f5f94, 0x86a6bd], [5, 0x283f70, 0x54658c], [8, 0xcfc9a6, 0x4f8fa6], [10, 0xa9bccb, 0xb7a07c], [12, 0x3f8da6, 0xb9a583], [14, 0x2f76a6, 0xd3c9a0], [17, 0x2f5f94, 0x8fb0c4], [19, 0x8d3f49, 0xc9b79a]]) { slot(i, .16, .84, 11.6, 17.4, .85, hex); slot(i, .16, .84, 9.3, 11.6, .85, foot); slot(i, .14, .86, 17.4, 17.55, .86, 0xb9bfc0); slot(i, .14, .86, 9.15, 9.3, .86, 0xb9bfc0); for (const a of [.16, .84]) ribbon(d, [c(i + a, .85, 17.5), c(i + (a < .5 ? a - .15 : a + .15), .9, 20)], .04, 0xc3c8c8); }
  // Ends of the gallery.
  for (const [s, k] of [[0, 0], [1, 1]]) { const u = s * S1, f = [at(u, -2, -1.6), at(u, 20, 0), at(u, Y2, -.9), ...[.35, .7, 1].map(t => up(s, t)), back(s, .5), back(s, 1), (p => [p[0], -2, p[1]])(out(W, u, 6.5))]; for (let i = 1; i + 1 < f.length; i++) b.pushTri(GLASS, f[0], f[i], f[i + 1], k ? 0x4f7a82 : 0x42656d);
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
