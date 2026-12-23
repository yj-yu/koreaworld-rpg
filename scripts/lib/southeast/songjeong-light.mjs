// White light on the end of the south breakwater of Songjeong harbour. Published: round
// white concrete tower of 10 m with a gallery, focal plane 10 m, green flash every five
// seconds, and its map point (ibiblio.org/lighthouse/krbusn.htm). Estimated: tower
// profile, heights, tetrapods, steps, bollards. Bend, width and rubble slope of the breakwater and the
// tower spot at its head are compared by eye with public aerial views.
// y = 0 is sea level.
import { createLeveled, lathe, ribbon, slab, walls, tube, addBox, mulberry32, GLOW } from '../leveled-kit.mjs';
import { gallery, tetrapod, circle } from './light-parts.mjs';

const { cos, sin, PI } = Math, T = PI * 2;
const WHITE = 0xd7d5ce, SHADE = 0xc3c3bd, GREEN = 0x4d7f66, CONC = 0xaaa79d, CONC2 = 0x8f8d85, TOP = 3.4;

export function songjeongLight() {
  const L = createLeveled({ flat: true, emissive: [.45, 1, .62], matte: { rough: .6, metal: .02 }, seed: 9 }), { b, d } = L, rand = mulberry32(23);
  // Frame: u runs along the bent mole from its head to the shore, w to the open sea (east, then south).
  const PATH = [[0, 0], [-10.4, 22.9], [-17.8, 42], [-47, 57]], DIR = PATH.slice(1).map((p, i) => { const v = [p[0] - PATH[i][0], p[1] - PATH[i][1]], l = Math.hypot(...v); return [v[0] / l, v[1] / l, l]; });
  const [c, s] = DIR[0], END = DIR.reduce((t, v) => t + v[2], 0);
  const at = (u, w) => { let i = 0, r = u; while (i < DIR.length - 1 && r > DIR[i][2]) r -= DIR[i++][2]; const [x, z, l] = DIR[i], n = [z, -x], B = 7, mixN = (o, k) => { const q = [n[0] * (1 - k) + o[1] * k, n[1] * (1 - k) - o[0] * k], m = Math.hypot(...q); return [q[0] / m, q[1] / m]; };
    const v = r > l - B && DIR[i + 1] ? mixN(DIR[i + 1], (r - l + B) / B / 2) : r < B && i ? mixN(DIR[i - 1], (B - r) / B / 2) : n; return [PATH[i][0] + x * r + v[0] * w, PATH[i][1] + z * r + v[1] * w]; };
  const P = (u, y, w) => { const [x, z] = at(u, w); return [x, y, z]; }, STEP = [0, 6, 12, 18, 23, 26, 32, 38, 43, 46, 52, 60, 68, END], cutU = (a, e) => [a, ...STEP.filter(v => v > a + .5 && v < e - .5), e];
  const strip = (k, u0, u1, w0, w1, y0, y1, hex, top = hex) => { const U = cutU(u0, u1); for (let i = 0; i + 1 < U.length; i++) { const a = U[i], e = U[i + 1]; k.pushQuad(0, P(a, y1, w0), P(e, y1, w0), P(e, y1, w1), P(a, y1, w1), top, [0, 1, 0]);
      for (const [w, g] of [[w0, -1], [w1, 1]]) { const p = P(a, y0, w), q = P(e, y0, w), o = at((a + e) / 2, w + g), m = at((a + e) / 2, w); k.pushQuad(0, p, q, P(e, y1, w), P(a, y1, w), hex, [o[0] - m[0], 0, o[1] - m[1]]); } }
    for (const [u, g] of [[u0, -1], [u1, 1]]) { const o = at(u + g * .1, 0), m = at(u, 0); k.pushQuad(0, P(u, y0, w0), P(u, y1, w0), P(u, y1, w1), P(u, y0, w1), hex, [(o[0] - m[0]) || -c, 0, (o[1] - m[1]) || -s]); } };
  const R = 4.3, W0 = 3.4; lathe(b, 0, 0, [[R + .5, -4], [R + .5, .9], [R, .9], [R, TOP], [0, TOP]], CONC, { sides: 24 });
  strip(b, 0, END, -W0, W0, -4, TOP, CONC, 0xb4b0a5); strip(b, 24, END, W0 - .1, W0 + 1.3, -2, TOP + .02, CONC2, 0xb4b0a5);
  strip(b, 1.5, 24, -W0 - .9, -W0, -4, 1.1, CONC2, 0xa29f96);                       // low step on the harbour side
  strip(b, 25.5, END, -W0 - 6.2, -W0, -4, 1.7, CONC, 0xb7b2a6);                    // wide mooring quay behind the bend
  // Sea wall along the open side with a step.
  strip(b, 5, END, 2.6, 3.4, TOP, TOP + 1.15, 0xb0ada2, 0xbab6ab); strip(b, 5, END, 2.15, 2.6, TOP, TOP + .42, 0xa39f94);
  for (let k = 0; k < 4; k++) strip(b, 28, 31.4 - k * .6, -W0 - 1.2, -W0 + .01, 1.7 + k * .42, 2.12 + k * .42, k % 2 ? CONC : 0xb4b0a5);
  for (let u = 6; u < END; u += 4.75) { const [f, g] = [at(u, 0), at(u + .1, 0)], a = [(g[0] - f[0]) * 10, 0, (g[1] - f[1]) * 10]; ribbon(d, [P(u, TOP + .012, -W0), P(u, TOP + .012, 2.15)], .05, 0x7d7a71, { across: a }); ribbon(d, [P(u, 1.2, -W0 - .02), P(u, TOP, -W0 - .02)], .05, 0x7d7a71, { across: a }); }
  for (const u of [29, 38, 47, 56, 65, 74]) { const [x, z] = at(u, -W0 - 5.6); lathe(b, x, z, [[.24, 1.7], [.18, 2], [.3, 2.08], [.27, 2.22], [0, 2.26]], 0xb49b45, { sides: 8 }); }
  for (const u of [31, 42, 53, 64]) { const [x, z] = at(u, -W0 - 6.35); addBox(d, x - .22, x + .22, .5, 1.4, z - .22, z + .22, 0x33363a); }
  ribbon(d, cutU(5, END).map(u => P(u, TOP + .014, -W0 + .2)), .16, 0xc2a548, { across: [-s, 0, c] });
  // Rubble slope of the sea side and round the head, then tetrapods laid over it.
  const slope = [[-1, 3.6, 2.7], [1, 8.5, 1.5], [2, 14, -1.4]], grey = [0x8b8880, 0x7f7c74, 0x96938a, 0x85827a];
  const rim = [...Array.from({ length: 7 }, (_, i) => ({ a: PI * (.97 - i * .16) })), ...cutU(0, END).map(u => ({ u }))], pt = (q, k) => { const [, w, y] = slope[k], j = 1 + .1 * sin((q.a ?? q.u) * 9 + k * 2); if (q.a == null) return P(q.u, y, w * j); const f = k ? w * j * (.62 + .38 * (1 - q.a / PI)) : 4.2; return [-c * f * sin(q.a) + s * f * cos(q.a), y, -s * f * sin(q.a) - c * f * cos(q.a)]; };
  for (let i = 0; i + 1 < rim.length; i++) for (let k = 0; k < 2; k++) b.pushQuad(0, pt(rim[i], k), pt(rim[i + 1], k), pt(rim[i + 1], k + 1), pt(rim[i], k + 1), grey[(i * 3 + k) % 4]);
  const NT = 58; for (let i = 0; i < NT; i++) { const v = i / NT, row = i % 3, k = (row + .5 + rand() * .5) / 3, q = v < .24 ? { a: PI * (.95 - v / .24 * .9) } : { u: (v - .24) / .76 * (END - 1) }, A = pt(q, 0), B = pt(q, 1), C = pt(q, 2), t = k * 2, p = t < 1 ? A.map((x, m) => x + (B[m] - x) * t) : B.map((x, m) => x + (C[m] - x) * (t - 1));
    tetrapod(b, [p[0], p[1] + .55, p[2]], rand() * T, .2 + rand() * 1.1, 1.25, i % 3 ? 0xa19e94 : 0x8f8c83); }
  // Two round steps, flared foot, slim tower with two raised bands.
  const B = TOP + .55; lathe(b, 0, 0, [[3.5, TOP - .1], [3.5, TOP + .28], [3, TOP + .28], [3, B], [0, B]], SHADE, { sides: 28 });
  lathe(b, 0, 0, [[1.95, B], [1.95, B + .3], [1.62, B + .8], [1.4, B + 3], [1.24, B + 5.6], [1.18, B + 7.1]], WHITE, { sides: 28 });
  for (const y of [B + 3.2, B + 5.8]) lathe(b, 0, 0, [[1.38, y], [1.46, y + .03], [1.46, y + .16], [1.3, y + .19]], SHADE, { sides: 28 });
  const G = B + 7.1; gallery(L, G + .5, 1.95, 1.16, WHITE, WHITE);
  // Lamp house: low drum, green light under a small cap, vane mast, solar panel.
  const y = G + .74; lathe(b, 0, 0, [[.72, y], [.72, y + .95], [.6, y + 1.05], [0, y + 1.05]], WHITE, { sides: 18 });
  lathe(b, 0, 0, [[.36, y + 1.05], [.36, y + 1.18], [.3, y + 1.18]], GREEN, { sides: 12 }); lathe(b, 0, 0, [[.31, y + 1.18], [.34, y + 1.45], [.31, y + 1.72]], 0x7fcaa0, { sides: 12, bucket: GLOW }); lathe(b, 0, 0, [[.38, y + 1.72], [.38, y + 1.8], [.1, y + 1.97], [0, y + 1.97]], GREEN, { sides: 12 });
  tube(b, [[.5, y + 1, 0], [.5, y + 2.4, 0]], .025, 0x8f9496, { sides: 4 }); ribbon(d, [[.2, y + 2.25, 0], [.8, y + 2.25, 0]], .05, 0x8f9496);
  b.pushQuad(0, [-.45, y + .35, 1.5], [.45, y + .35, 1.5], [.45, y + .9, 1], [-.45, y + .9, 1], 0x3d4b60, [0, 1, 1]); for (const x of [-.35, .35]) ribbon(b, [[x, y, 1.25], [x, y + .62, 1.25]], .05, 0x8f9496, { across: [1, 0, 0] });
  // Door on the landward side with steps, hood and lamp, portholes, rungs.
  const a0 = Math.atan2(s, c), r = yy => { const t = yy - B; return t < .8 ? 1.62 + (.8 - t) * .5 : t < 3 ? 1.62 - .22 * (t - .8) / 2.2 : t < 5.6 ? 1.4 - .16 * (t - 3) / 2.6 : 1.24 - .06 * (t - 5.6) / 1.5; }, W = (yy, w, o, a = a0) => { const q = r(yy) + o; return [q * cos(a) - w * sin(a), yy, q * sin(a) + w * cos(a)]; };
  const plate = (k, w, y0, y1, o, hex, a = a0) => k.pushQuad(0, W(y0, -w, o, a), W(y1, -w, o, a), W(y1, w, o, a), W(y0, w, o, a), hex, [cos(a), 0, sin(a)]);
  const post = (k, w0, w1, y0, y1, o0, o1, hex) => { const q = (o, w) => { const rr = 1.35 + o; return [rr * cos(a0) - w * sin(a0), rr * sin(a0) + w * cos(a0)]; }, g = [q(o0, w0), q(o1, w0), q(o1, w1), q(o0, w1)]; walls(g, e => e.quad(k, 0, e.len, y0, y1, 0, hex)); slab(k, g, y1, hex); };
  post(b, -.62, .62, B, B + 2.5, 0, .72, SHADE); post(b, -.85, .85, B + 2.5, B + 2.64, 0, 1.05, WHITE);
  { const q = (w, yy, o = .735) => { const rr = 1.35 + o; return [rr * cos(a0) - w * sin(a0), yy, rr * sin(a0) + w * cos(a0)]; }; b.pushQuad(0, q(-.43, B + .06), q(-.43, B + 2.2), q(.43, B + 2.2), q(.43, B + .06), 0x5c666b, [c, 0, s]); for (const k of [.7, 1.45]) d.pushQuad(0, q(-.32, B + k, .75), q(-.32, B + k + .55, .75), q(.32, B + k + .55, .75), q(.32, B + k, .75), 0x6e797e, [c, 0, s]); d.pushQuad(0, q(.27, B + 1.1, .765), q(.27, B + 1.35, .765), q(.34, B + 1.35, .765), q(.34, B + 1.1, .765), 0xc8cac9, [c, 0, s]); }
  for (const [yy, da] of [[B + 4.4, PI / 2], [B + 4.4, -PI / 2], [B + 6.4, 0], [B + 6.4, PI]]) { const a = a0 + da, ring = (q, o) => Array.from({ length: 10 }, (_, i) => W(yy + q * sin(i / 10 * T), q * cos(i / 10 * T), o, a)), n = [cos(a), 0, sin(a)]; for (const [q, o, hex] of [[.34, .05, SHADE], [.24, .07, 0x47606c]]) { const p = ring(q, o); for (let i = 1; i < 9; i++) b.pushTri(0, p[0], p[i], p[i + 1], hex, n); } }
  { const a = a0 + PI * .62; for (let i = 0; i < 18; i++) ribbon(d, [W(B + 1 + i * .34, -.2, .12, a), W(B + 1 + i * .34, .2, .12, a)], .035, 0x9ba2a4); for (const w of [-.2, .2]) ribbon(b, [W(B + .9, w, .12, a), W(B + 3, w, .12, a), W(B + 7, w, .12, a)], .045, 0x9ba2a4, { across: [-sin(a), 0, cos(a)] }); }
  // Rail on the round step, open at the door; life ring post and a blank notice.
  const N = 20, rail = circle(3.3, TOP + .28, N); for (let i = 0; i < N; i++) { const a = (i + .5) / N * T, k = Math.abs(Math.atan2(sin(a - a0), cos(a - a0))); if (k < .5) continue; for (const h of [.55, 1.05]) ribbon(h > 1 ? b : d, [rail[i], rail[i + 1]].map(p => [p[0], p[1] + h, p[2]]), .06, 0xb9bfc0); const p = rail[i]; ribbon(b, [p, [p[0], p[1] + 1.05, p[2]]], .06, 0xb9bfc0, { across: [-p[2] / 3.3, 0, p[0] / 3.3] }); }
  { const [x, , z] = P(6.2, 0, 1.6); addBox(b, x - .06, x + .06, TOP, TOP + 1.9, z - .06, z + .06, 0x9ba2a4); addBox(b, x - .42, x + .42, TOP + 1, TOP + 1.8, z - .12, z + .12, 0xc05a38); }
  return { L, at };
}
