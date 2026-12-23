// Sajik Baseball Stadium, Sajik-dong (1985), a round multi purpose bowl with light towers.
// From general knowledge, not checked against a source: opened 1985, two tier infield stand,
//   field 95.8 m to the poles and 121 m to centre after the 2022 works.
// Plan: OpenStreetMap outline (about 204 x 178 m), used for size and axis.
// Estimated: which end is home plate (taken as the south-south-east), every height, six light towers, colours.
import { createLeveled, GLASS, GLOW, addBox, addStrut, slab, tube } from '../leveled-kit.mjs';
import { blend, hash, mix, turn } from './common.mjs';

const N = 56, TAU = Math.PI * 2, CONC = 0xcdc9bf, CONC2 = 0xaba79d, STEEL = 0xbcc3c6, BASE = -13;
export function build() {
  const L = createLeveled({ matte: { rough: .82, metal: .02 }, emissive: [1, .96, .87], flat: true }), { b, d } = L;
  const T = turn(-.43), P = (x, y, z) => { const [u, v] = T(x, z); return [u, y, v]; };   // local z points from centre field to home
  const H = 43, R = Math.SQRT1_2;
  // Edge of the playing field: backstop, foul ground, fence.
  const half = [];
  for (let k = 0; k <= 6; k++) { const a = Math.PI / 2 - k / 6 * Math.PI / 4; half.push([Math.cos(a) * 17, H + Math.sin(a) * 17]); }
  for (const [s, o] of [[20, 17], [45, 15.5], [75, 10], [92, 5]]) half.push([s * R + o * R, H - s * R + o * R]);
  for (let k = 0; k <= 10; k++) { const t = 1 - k / 10, a = t * Math.PI / 4, r = 121 - 25.2 * t ** 1.9; half.push([Math.sin(a) * r, H - Math.cos(a) * r]); }
  const field = [...half, ...half.slice(1, -1).reverse().map(([x, z]) => [-x, z])];
  const IN = a => { const c = Math.cos(a), s = Math.sin(a); let best = 60; for (let i = 0; i < field.length; i++) { const p = field[i], q = field[(i + 1) % field.length], ex = q[0] - p[0], ez = q[1] - p[1], den = c * ez - s * ex; if (Math.abs(den) < 1e-9) continue; const r = (p[0] * ez - p[1] * ex) / den, u = (p[0] * s - p[1] * c) / den; if (r > 0 && u >= -1e-6 && u <= 1.000001) best = r; } return [c * best, s * best]; };
  const OUT = (a, g = 0) => { const c = Math.cos(a), s = Math.sin(a), r = ((c / (88 + g)) ** 2 + (s / (101 + g)) ** 2) ** -.5; return [c * r, s * r]; };
  const cache = Array.from({ length: N + 1 }, (_, k) => IN(k / N * TAU));
  const at = (a, t) => { const u = a / TAU * N, k = Math.floor(u) % N, f = u - Math.floor(u), i = f < 1e-6 ? cache[k] : IN(a), o = OUT(a); return [mix(i[0], o[0], t), mix(i[1], o[1], t)]; };
  const hi = a => { const s = Math.sin(a), t = Math.max(0, Math.min(1, (s + .52) / .5)); return t * t * (3 - 2 * t); }; // 1 around home, 0 in the outfield
  const ring = (B, f0, y0, f1, y1, hex, { bucket = 0 } = {}) => { for (let k = 0; k < N; k++) { const a = k / N * TAU, c = (k + 1) / N * TAU, h = typeof hex === 'function' ? hex(k, (a + c) / 2) : hex, y = (f, q) => typeof f === 'function' ? f(q) : f; if (h == null) continue;
    const p = f0(a), q = f0(c), r = f1(c), s = f1(a); B.pushQuad(bucket, P(p[0], y(y0, a), p[1]), P(q[0], y(y0, c), q[1]), P(r[0], y(y1, c), r[1]), P(s[0], y(y1, a), s[1]), h); } };
  // Field surfaces.
  const poly = (pts, y, hex, B = b) => slab(B, pts.map(([x, z]) => T(x, z)), y, hex), inset = f => field.map(([x, z]) => [x * f, (z - 5) * f + 5]);
  poly(field, 0, 0x9c7455); poly(inset(.94), .2, 0x55803f);
  for (let k = 0; k < 6; k++) { const r0 = 44 + k * 11.5, r1 = r0 + 5.7, q = []; for (let j = 0; j <= 8; j++) { const a = (j / 8 - .5) * 1.35; q.push([Math.sin(a) * r0, H - Math.cos(a) * r0]); } for (let j = 8; j >= 0; j--) { const a = (j / 8 - .5) * 1.35; q.push([Math.sin(a) * r1, H - Math.cos(a) * r1]); } poly(q, .32, 0x4b7437); }
  const inf = [[0, H + 4]]; for (let k = 0; k <= 12; k++) { const a = (k / 12 - .5) * 2.05, c = [0, H - 18.44]; inf.push([Math.sin(a) * 29 + c[0], c[1] - Math.cos(a) * 29]); } inf.push([-4, H + 1]); inf[1][1] = Math.min(inf[1][1], H - 8);
  poly(inf, .45, 0xa9795a);
  const s0 = 4.5, bs = 27.43; poly([[0, H - s0 * 1.4], [bs * R - s0 * .9, H - bs * R], [0, H - bs * 2 * R + s0 * 1.4], [-bs * R + s0 * .9, H - bs * R]], .6, 0x5a8642);
  const disc = (x, z, r, y, hex) => poly(Array.from({ length: 12 }, (_, k) => [x + Math.cos(k / 12 * TAU) * r, z + Math.sin(k / 12 * TAU) * r]), y, hex);
  disc(0, H - 18.44, 2.8, .85, 0xa9795a); disc(0, H, 4, .7, 0xa9795a);
  const line = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / l * .1, v = (z1 - z0) / l * .1; d.pushQuad(0, P(x0 - v, .8, z0 + u), P(x1 - v, .8, z1 + u), P(x1 + v, .8, z1 - u), P(x0 + v, .8, z0 - u), 0xdcdcd6, [0, 1, 0]); };
  for (const s of [-1, 1]) line(s * 1, H - 1, s * 66.5, H - 66.5);
  for (const [x, z] of [[bs * R, H - bs * R], [0, H - 2 * bs * R], [-bs * R, H - bs * R]]) { const p = P(x, 0, z); addBox(d, p[0] - .3, p[0] + .3, .6, .95, p[2] - .3, p[2] + .3, 0xdcdcd6); }
  // Fence, dugouts, protective net posts, foul poles.
  ring(b, a => at(a, 0), 0, a => at(a, 0), a => mix(4.8, 1.3, hi(a)), (k, a) => hi(a) < .4 ? 0x2f5a4a : 0x34566f);
  for (const s of [-1, 1]) { const c = [s * (22 * R + 14.6 * R), H - 22 * R + 14.6 * R], ux = s * R, uz = -R, vx = s * R, vz = R; const q = (u, y, v) => P(c[0] + ux * u + vx * v, y, c[1] + uz * u + vz * v);
    b.pushQuad(0, q(-11, 2.6, -1.4), q(11, 2.6, -1.4), q(11, 2.8, 2), q(-11, 2.8, 2), 0x3c5d78); b.pushQuad(0, q(-11, 2.2, -1.4), q(11, 2.2, -1.4), q(11, 2.6, -1.4), q(-11, 2.6, -1.4), 0x2f4a60);
    for (let k = 0; k <= 6; k++) addStrut(d, q(-11 + k * 22 / 6, 0, -1.3), q(-11 + k * 22 / 6, 2.4, -1.3), .08, STEEL); for (const y of [.5, 1]) addStrut(d, q(-11, y, -1.3), q(11, y, -1.3), .05, STEEL);
    addStrut(b, P(s * 67.7, 0, H - 67.7), P(s * 67.7, 16, H - 67.7), .16, 0xe0b23a); }
  for (let k = -5; k <= 5; k++) { const a = Math.PI / 2 + k * .13, p = at(a, 0); addStrut(d, P(p[0], 1.3, p[1]), P(p[0], 12, p[1]), .09, STEEL); if (k < 5) { const q = at(a + .13, 0); for (const y of [5, 8.5, 12]) addStrut(d, P(p[0], y, p[1]), P(q[0], y, q[1]), .05, STEEL); } }
  // Seating. Two tiers around home sink into one low tier in the outfield.
  const y1 = a => mix(9, 10, hi(a)), y2 = a => mix(9, 14.2, hi(a)), y3 = a => mix(13.5, 25.5, hi(a)), M = .48;
  const pal = (id, k, a, r) => blend(hi(a) < .5 ? 0x6d8ba0 : id ? 0xa75a48 : 0x3a5876, 0xcfcac0, k % 7 === 0 ? .75 : hash(k, r, id) * .2);
  const rows = (t0, t1, f0, f1, n, id) => { for (let r = 0; r < n; r++) { const u = mix(t0, t1, r / n), v = mix(t0, t1, (r + 1) / n), ya = a => mix(f0(a), f1(a), r / n), yb = a => mix(f0(a), f1(a), (r + 1) / n);
    ring(b, a => at(a, u), ya, a => at(a, u), yb, (k, a) => blend(pal(id, k, a, r), 0x8d9092, .55)); ring(b, a => at(a, u), yb, a => at(a, v), yb, (k, a) => pal(id, k, a, r)); } };
  rows(0, M, a => mix(4.8, 1.3, hi(a)), y1, 5, 0); rows(M, 1, y2, y3, 5, 1);
  ring(b, a => at(a, M), y1, a => at(a, M), y2, (k, a) => hi(a) < .02 ? null : hash(k, 3) < .3 ? null : 0x47606f, { bucket: GLASS });
  ring(b, a => at(a, M), y1, a => at(a, M), y2, (k, a) => hi(a) >= .02 && hash(k, 3) < .3 ? 0x859aa2 : null, { bucket: GLOW });
  ring(b, a => at(a, M - .012), a => y2(a) - .1, a => at(a, M - .012), a => y2(a) + 1.1, (k, a) => hi(a) < .02 ? null : 0xd3d0c8);
  for (let k = 0; k < N; k++) { const a = k / N * TAU, c = (k + 1) / N * TAU; for (const [t, y] of [[0, a => mix(4.8, 1.3, hi(a))], [M - .012, a => y2(a) + 1.1]]) { const p = at(a, t), q = at(c, t); addStrut(d, P(p[0], y(a) + .9, p[1]), P(q[0], y(c) + .9, q[1]), .05, STEEL); addStrut(d, P(p[0], y(a), p[1]), P(p[0], y(a) + .9, p[1]), .05, STEEL); }
    if (k % 7 === 3) for (const [t, y] of [[.2, 5.4], [.72, 18.6]]) { const h = hi(a); if (t > .5 && h < .9) continue; const p = at(a, t), q = at(a, t + .12), s = Math.sin(a), g = Math.cos(a), m = (o, u, y) => P(o[0] - s * u, y, o[1] + g * u); d.pushQuad(0, m(p, -1.5, y - 1.5), m(p, 1.5, y - 1.5), m(p, 1.5, y + 1.6), m(p, -1.5, y + 1.6), 0x33383a); d.pushQuad(0, m(p, -1.6, y + 1.6), m(p, 1.6, y + 1.6), m(q, 1.6, y + 1.6), m(q, -1.6, y + 1.6), CONC); } }
  // Rim and outside wall: sloping ribs over glazed concourses, solid base on the low side.
  const rim = a => y3(a) + 1.4, wall = a => OUT(a, -3);
  ring(b, a => OUT(a), y3, a => OUT(a), rim, CONC); ring(b, a => OUT(a), rim, a => OUT(a, 1.6), rim, 0xd6d3ca); ring(b, a => OUT(a, 1.6), rim, a => OUT(a, 1.6), a => rim(a) - 2.6, 0xd6d3ca); ring(b, a => OUT(a, 1.6), a => rim(a) - 2.6, wall, a => rim(a) - 3.4, CONC2);
  ring(b, wall, 4, wall, a => rim(a) - 3.4, (k, a) => hi(a) < .3 ? 0x9f9b91 : 0x55707f);
  for (const [y, q] of [[5.1, .3], [10.1, .22], [15.6, .15]]) ring(b, a => OUT(a, -2.93), y, a => OUT(a, -2.93), y + (y < 6 ? 3.8 : 4.3), (k, a) => hi(a) >= .98 && hash(k, y) < q ? 0x8a9fa6 : null, { bucket: GLOW });
  for (const y of [4, 9, 14.5, 20]) { const f = a => Math.min(y, rim(a) - 3.6); ring(b, wall, f, a => OUT(a, -.8), f, 0xc1bdb3); ring(b, a => OUT(a, -.8), f, a => OUT(a, -.8), a => Math.min(y + 1.1, rim(a) - 2.6), (k, a) => y < rim(a) - 5 ? CONC : null); }
  ring(b, a => OUT(a, 5), 4, a => OUT(a, -.8), 4.02, 0xb7b3a9); ring(b, a => OUT(a, 5), 2.9, a => OUT(a, 5), 5, 0x6f93ab); ring(b, a => OUT(a, 5), 2.9, a => OUT(a, 2.6), 2.9, CONC2);
  ring(b, a => OUT(a, 2.6), BASE, a => OUT(a, 2.6), -1.2, CONC2); ring(b, a => OUT(a, 2.6), -1.2, a => OUT(a, 2.6), 2.9, k => k % 3 === 1 ? null : 0xb4b0a6);
  ring(b, a => OUT(a, 2.4), -1.2, a => OUT(a, 2.4), 2.9, k => k % 6 === 1 ? 0x3d4d56 : null, { bucket: GLASS }); ring(b, a => OUT(a, 2.4), -1.2, a => OUT(a, 2.4), 2.9, k => k % 6 === 4 ? 0x7d9097 : null, { bucket: GLOW });
  for (let k = 0; k < N; k++) { const a = k / N * TAU, top = rim(a) - 1.6, s = Math.sin(a), g = Math.cos(a), w = .5, q = (gg, y, u) => { const o = OUT(a, gg); return P(o[0] - s * u, y, o[1] + g * u); };
    for (const u of [-w, w]) b.pushQuad(0, q(-3, 4, u), q(.3, 4, u), q(2.1, top, u), q(-3, top, u), CONC); b.pushQuad(0, q(.3, 4, -w), q(.3, 4, w), q(2.1, top, w), q(2.1, top, -w), 0xd8d4ca);
    for (const u of [-w, w]) d.pushQuad(0, q(2.5, BASE, u), q(5, BASE, u), q(5, 2.9, u), q(2.5, 2.9, u), CONC); d.pushQuad(0, q(5, BASE, -w), q(5, BASE, w), q(5, 2.9, w), q(5, 2.9, -w), CONC);
    const a1 = (k + 1) / N * TAU, p0 = OUT(a, 5), p1 = OUT(a1, 5); addStrut(d, P(p0[0], 6, p0[1]), P(p1[0], 6, p1[1]), .05, STEEL);
    if (hi(a) > .5) { const am = a + TAU / N / 2, o = OUT(am, -2.86), s2 = Math.sin(am), g2 = Math.cos(am); for (const y of [6.6, 11.8, 17.2]) d.pushQuad(0, P(o[0] - s2 * 4.6, y, o[1] + g2 * 4.6), P(o[0] + s2 * 4.6, y, o[1] - g2 * 4.6), P(o[0] + s2 * 4.6, y + .14, o[1] - g2 * 4.6), P(o[0] - s2 * 4.6, y + .14, o[1] + g2 * 4.6), 0xaab2b5);
      for (const u of [-1.7, 1.7]) d.pushQuad(0, P(o[0] - s2 * (u - .07), 4.1, o[1] + g2 * (u - .07)), P(o[0] - s2 * (u + .07), 4.1, o[1] + g2 * (u + .07)), P(o[0] - s2 * (u + .07), 21, o[1] + g2 * (u + .07)), P(o[0] - s2 * (u - .07), 21, o[1] + g2 * (u - .07)), 0xaab2b5); } }
  // Cantilever roof and press boxes behind home.
  const R0 = 9, a0 = k => Math.PI / 2 + (k - R0 / 2) * TAU / N * 1.5;
  for (let k = 0; k < R0; k++) { const a = a0(k), c = a0(k + 1), p = at(a, .62), q = at(c, .62), r = OUT(c, 1.5), s = OUT(a, 1.5); for (const y of [0, .55]) b.pushQuad(0, P(p[0], 34 + y, p[1]), P(q[0], 34 + y, q[1]), P(r[0], 31.5 + y, r[1]), P(s[0], 31.5 + y, s[1]), y ? 0xd3d4d1 : 0xb9bcbb); b.pushQuad(0, P(p[0], 34, p[1]), P(q[0], 34, q[1]), P(q[0], 34.55, q[1]), P(p[0], 34.55, p[1]), 0x6f93ab); b.pushQuad(0, P(s[0], 31.5, s[1]), P(r[0], 31.5, r[1]), P(r[0], 32.05, r[1]), P(s[0], 32.05, s[1]), 0x6f93ab); 
    addStrut(b, P(s[0], 26, s[1]), P(s[0], 31.6, s[1]), .3, STEEL); addStrut(d, P(...[at(a, .8)].flatMap(v => [v[0], 21.5, v[1]])), P(p[0], 33.9, p[1]), .16, STEEL); }
  // Scoreboard in the outfield, with its frame.
  const sb = (x0, x1, y0, y1, z0, z1, hex, bucket = 0) => { const q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; for (let i = 0; i < 4; i++) { const u = q[i], v = q[(i + 1) % 4]; b.pushQuad(bucket, P(u[0], y0, u[1]), P(v[0], y0, v[1]), P(v[0], y1, v[1]), P(u[0], y1, u[1]), hex); } b.pushQuad(bucket, P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1), hex); };
  sb(-18.5, 18.5, 15.6, 30, -98.5, -96, 0x363d42); sb(-17.5, 17.5, 16.8, 29, -95.95, -95.9, 0x62747d, GLOW); for (const x of [-16, -5.5, 5.5, 16]) { sb(x - .5, x + .5, 0, 15.6, -98, -96.8, 0x757c80); addStrut(d, P(x, 14, -101), P(x, 29, -98.5), .25, 0x757c80); }
  for (let k = 0; k < 8; k++) for (const z of [-95.85]) addStrut(d, P(-17.5 + k * 5, 16.8, z), P(-17.5 + k * 5, 29, z), .04, 0x2f363a);
  // Six lattice light towers outside the bowl.
  for (const a of [.24, .5, .76].flatMap(t => [Math.PI / 2 - t * Math.PI, Math.PI / 2 + t * Math.PI]).map((v, i) => v + (i % 2 ? .12 : -.12))) {
    const c = Math.cos(a), s = Math.sin(a), o = OUT(a, 9), q = (rr, y, u) => P(o[0] + c * rr - s * u, y, o[1] + s * rr + c * u), top = 46;
    for (const m of [-1, 1]) for (const u of [-1, 1]) addStrut(b, q(m * 2.2, BASE, u * 2.2), q(m * 1, top - 9, u * 2), .26, STEEL);
    for (let k = 0; k < 7; k++) { const y = BASE + k * 7.1, z = y + 7.1, e = t => mix(2.2, 1, (t - BASE) / (top - 9 - BASE)); for (const u of [-1, 1]) { addStrut(d, q(-e(y), y, u * 2.1), q(e(z), z, u * 2.1), .12, STEEL); addStrut(d, q(u * e(y), y, -2.1), q(u * e(z), z, 2.1), .12, STEEL); } }
    for (const u of [-6, 0, 6]) addStrut(b, q(0, top - 9.5, u), q(0, top, u), .22, STEEL);
    for (let r = 0; r < 4; r++) { const y = top - 8.5 + r * 2.4; addStrut(d, q(-.5, y - .8, -7), q(-.5, y - .8, 7), .1, STEEL);
      b.pushQuad(GLOW, q(-.5, y - .55, -6.8), q(-.5, y - .55, 6.8), q(-.15, y + .7, 6.8), q(-.15, y + .7, -6.8), 0xd9dcd8); b.pushQuad(0, q(-.4, y - .55, -6.9), q(-.4, y - .55, 6.9), q(.1, y + .75, 6.9), q(.1, y + .75, -6.9), 0x80888b); 
      for (let k = 1; k < 9; k++) d.pushQuad(0, q(-.6, y - .55, -6.8 + k * 1.51 - .07), q(-.6, y - .55, -6.8 + k * 1.51 + .07), q(-.25, y + .7, -6.8 + k * 1.51 + .07), q(-.25, y + .7, -6.8 + k * 1.51 - .07), 0x6d7578); }
  }
  // Main stairs and gate canopy on the home side.
  for (const a of [Math.PI / 2, Math.PI / 2 - 1.1, Math.PI / 2 + 1.1]) { const s = Math.sin(a), c = Math.cos(a), o = OUT(a, 5), q = (rr, y, u) => P(o[0] + c * rr - s * u, y, o[1] + s * rr + c * u);
    for (let k = 0; k < 20; k++) { const y = 4 - k * .5, r = k * .75; b.pushQuad(0, q(r, y, -6), q(r + .75, y, -6), q(r + .75, y, 6), q(r, y, 6), 0xbab6ac, [0, 1, 0]); b.pushQuad(0, q(r + .75, y - .5, -6), q(r + .75, y, -6), q(r + .75, y, 6), q(r + .75, y - .5, 6), 0x9c988e); }
    for (const u of [-6.05, 6.05]) { b.pushQuad(0, q(0, BASE, u), q(0, 4.3, u), q(15, -5.7, u), q(15, BASE, u), CONC2); addStrut(d, q(0, 5.2, u), q(15, -4.8, u), .06, STEEL); }
    for (const y of [8.6, 9.1]) b.pushQuad(0, q(-6, y, -8), q(3, y, -8), q(3, y, 8), q(-6, y, 8), 0x7d9fb5); b.pushQuad(0, q(3, 8.6, -8), q(3, 9.1, -8), q(3, 9.1, 8), q(3, 8.6, 8), 0x7d9fb5); for (const u of [-7, 7]) addStrut(b, q(2, 4, u), q(2, 8.6, u), .25, STEEL); }
  tube(d, Array.from({ length: N }, (_, k) => { const o = OUT(k / N * TAU, 1.6); return P(o[0], rim(k / N * TAU) + .9, o[1]); }), .06, STEEL, { sides: 3, closed: true });
  return L;
}
