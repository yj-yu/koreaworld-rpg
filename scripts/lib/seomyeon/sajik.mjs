// Sajik Baseball Stadium, Sajik-dong (1985), a round multi purpose bowl with light towers.
// From general knowledge, not checked against a source: opened 1985, two tier infield stand,
//   field 95.8 m to the poles and 121 m to centre after the 2022 works.
// Plan: OpenStreetMap outline (about 204 x 178 m), used for size and axis.
// Compared by eye with public aerial imagery (nothing stored): home plate at the north end and centre field to the
//   south, an even rim all round without a roof, six light tower places, score board on the south rim, seat colours.
// Entrance front, ribs, raking stand undersides, rim band and the big name compared by eye with a visitor photo
//   (Korea Tourism Organization, nothing stored): https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=d5e395ba-8c24-4ab6-95f5-4b74a6010ea2
// Estimated: heights (scaled from the photo), which side the photo front faces (south, from the paved forecourt in the aerial),
//   the ground floor behind the fascia, dugouts, stairs.
import { createLeveled, GLASS, GLOW, addBlob, addBox, addStrut, slab, tube } from '../leveled-kit.mjs';
import { lettering } from '../r8-busan-b/jamo.mjs';
import { blend, hash, mix, turn } from './common.mjs';

const N = 56, TAU = Math.PI * 2, CONC = 0xcdc9bf, CONC2 = 0xaba79d, STEEL = 0xbcc3c6, BASE = -13;
export function build() {
  const L = createLeveled({ matte: { rough: .82, metal: .02 }, emissive: [1, .96, .87], flat: true }), { b, d } = L;
  const T = turn(2.92), P = (x, y, z) => { const [u, v] = T(x, z); return [u, y, v]; };   // local z points from centre field to home
  const H = 43, R = Math.SQRT1_2;
  // Edge of the playing field: backstop, foul ground, fence.
  const half = [];
  for (let k = 0; k <= 6; k++) { const a = Math.PI / 2 - k / 6 * Math.PI / 4; half.push([Math.cos(a) * 17, H + Math.sin(a) * 17]); }
  for (const [s, o] of [[20, 17], [45, 15.5], [75, 10], [92, 5]]) half.push([s * R + o * R, H - s * R + o * R]);
  for (let k = 0; k <= 10; k++) { const t = 1 - k / 10, a = t * Math.PI / 4, r = 121 - 25.2 * t ** 1.9; half.push([Math.sin(a) * r, H - Math.cos(a) * r]); }
  const field = [...half, ...half.slice(1, -1).reverse().map(([x, z]) => [-x, z])];
  const IN = a => { const c = Math.cos(a), s = Math.sin(a); let best = 60; for (let i = 0; i < field.length; i++) { const p = field[i], q = field[(i + 1) % field.length], ex = q[0] - p[0], ez = q[1] - p[1], den = c * ez - s * ex; if (Math.abs(den) < 1e-9) continue; const r = (p[0] * ez - p[1] * ex) / den, u = (p[0] * s - p[1] * c) / den; if (r > 0 && u >= -1e-6 && u <= 1.000001) best = r; } return [c * best, s * best]; };
  // The long axis of the bowl is turned 12 degrees against the axis of the field.
  const OUT = (a, g = 0) => { const c = Math.cos(a), s = Math.sin(a), r = ((Math.cos(a + .208) / (88 + g)) ** 2 + (Math.sin(a + .208) / (101 + g)) ** 2) ** -.5; return [c * r, s * r]; };
  const cache = Array.from({ length: N + 1 }, (_, k) => IN(k / N * TAU));
  const at = (a, t) => { const u = a / TAU * N, k = Math.floor(u) % N, f = u - Math.floor(u), i = f < 1e-6 ? cache[k] : IN(a), o = OUT(a); return [mix(i[0], o[0], t), mix(i[1], o[1], t)]; };
  const hi = a => { const s = Math.sin(a), t = Math.max(0, Math.min(1, (s + .52) / .5)); return t * t * (3 - 2 * t); }; // 1 around home, 0 in the outfield
  const ring = (B, f0, y0, f1, y1, hex, { bucket = 0 } = {}) => { for (let k = 0; k < N; k++) { const a = k / N * TAU, c = (k + 1) / N * TAU, h = typeof hex === 'function' ? hex(k, (a + c) / 2) : hex, y = (f, q) => typeof f === 'function' ? f(q) : f; if (h == null) continue;
    const p = f0(a), q = f0(c), r = f1(c), s = f1(a); B.pushQuad(bucket, P(p[0], y(y0, a), p[1]), P(q[0], y(y0, c), q[1]), P(r[0], y(y1, c), r[1]), P(s[0], y(y1, a), s[1]), h); } };
  // Field surfaces.
  const poly = (pts, y, hex, B = b) => slab(B, pts.map(([x, z]) => T(x, z)), y, hex), inset = f => field.map(([x, z]) => [x * f, (z - 5) * f + 5]);
  poly(field, 0, 0xa5654f); poly(inset(.94), .2, 0x55803f);
  for (let k = 0; k < 4; k++) { const r0 = 46 + k * 17, r1 = r0 + 8.5, q = []; for (let j = 0; j <= 8; j++) { const a = (j / 8 - .5) * 1.35; q.push([Math.sin(a) * r0, H - Math.cos(a) * r0]); } for (let j = 8; j >= 0; j--) { const a = (j / 8 - .5) * 1.35; q.push([Math.sin(a) * r1, H - Math.cos(a) * r1]); } poly(q, .32, 0x4b7437); }
  const inf = [[0, H + 4]]; for (let k = 0; k <= 12; k++) { const a = (k / 12 - .5) * 2.05, c = [0, H - 18.44]; inf.push([Math.sin(a) * 29 + c[0], c[1] - Math.cos(a) * 29]); } inf.push([-4, H + 1]); inf[1][1] = Math.min(inf[1][1], H - 8);
  poly(inf, .45, 0xa9795a);
  const s0 = 4.5, bs = 27.43; poly([[0, H - s0 * 1.4], [bs * R - s0 * .9, H - bs * R], [0, H - bs * 2 * R + s0 * 1.4], [-bs * R + s0 * .9, H - bs * R]], .6, 0x5a8642);
  const disc = (x, z, r, y, hex) => poly(Array.from({ length: 12 }, (_, k) => [x + Math.cos(k / 12 * TAU) * r, z + Math.sin(k / 12 * TAU) * r]), y, hex);
  disc(0, H - 18.44, 2.8, .85, 0xa9795a); disc(0, H, 4, .7, 0xa9795a);
  const line = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / l * .1, v = (z1 - z0) / l * .1; d.pushQuad(0, P(x0 - v, .8, z0 + u), P(x1 - v, .8, z1 + u), P(x1 + v, .8, z1 - u), P(x0 + v, .8, z0 - u), 0xdcdcd6, [0, 1, 0]); };
  for (const s of [-1, 1]) line(s * 1, H - 1, s * 66.5, H - 66.5);
  for (const [x, z] of [[bs * R, H - bs * R], [0, H - 2 * bs * R], [-bs * R, H - bs * R]]) { const p = P(x, 0, z); addBox(d, p[0] - .3, p[0] + .3, .6, .95, p[2] - .3, p[2] + .3, 0xdcdcd6); }
  // Fence, dugouts, protective net posts, foul poles.
  ring(b, a => at(a, 0), 0, a => at(a, 0), a => mix(6.5, 1.3, hi(a)), (k, a) => hi(a) < .4 ? 0x2f5a4a : 0x34566f);
  for (const s of [-1, 1]) { const c = [s * (22 * R + 14.6 * R), H - 22 * R + 14.6 * R], ux = s * R, uz = -R, vx = s * R, vz = R; const q = (u, y, v) => P(c[0] + ux * u + vx * v, y, c[1] + uz * u + vz * v);
    b.pushQuad(0, q(-11, 2.6, -1.4), q(11, 2.6, -1.4), q(11, 2.8, 2), q(-11, 2.8, 2), 0x3c5d78); b.pushQuad(0, q(-11, 2.2, -1.4), q(11, 2.2, -1.4), q(11, 2.6, -1.4), q(-11, 2.6, -1.4), 0x2f4a60);
    for (let k = 0; k <= 6; k++) addStrut(d, q(-11 + k * 22 / 6, 0, -1.3), q(-11 + k * 22 / 6, 2.4, -1.3), .08, STEEL); for (const y of [.5, 1]) addStrut(d, q(-11, y, -1.3), q(11, y, -1.3), .05, STEEL);
    addStrut(b, P(s * 67.7, 0, H - 67.7), P(s * 67.7, 16, H - 67.7), .16, 0xe0b23a); }
  for (let k = -5; k <= 5; k++) { const a = Math.PI / 2 + k * .13, p = at(a, 0); addStrut(d, P(p[0], 1.3, p[1]), P(p[0], 12, p[1]), .09, STEEL); if (k < 5) { const q = at(a + .13, 0); for (const y of [5, 8.5, 12]) addStrut(d, P(p[0], y, p[1]), P(q[0], y, q[1]), .05, STEEL); } }
  // Seating. Two tiers around home sink into one low tier in the outfield.
  const y1 = a => mix(12.5, 10, hi(a)), y2 = a => mix(13, 14.2, hi(a)), y3 = a => 26.5, M = .48;
  // Red middle block and sand coloured upper block behind home, grey elsewhere, pale aisles.
  const pal = (id, k, a, r) => { const o = Math.abs(a - Math.PI / 2 - .05); return blend(id && o < .62 && r > 0 ? 0xb3a27c : (id ? o < .75 : o < .78 && r > 1) ? 0xa4564c : hi(a) < .5 ? 0x76858f : 0x858f92, 0xcfcac0, k % 4 === 0 ? .6 : hash(k, r, id) * .2); };
  const rows = (t0, t1, f0, f1, n, id) => { for (let r = 0; r < n; r++) { const u = mix(t0, t1, r / n), v = mix(t0, t1, (r + 1) / n), ya = a => mix(f0(a), f1(a), r / n), yb = a => mix(f0(a), f1(a), (r + 1) / n);
    ring(b, a => at(a, u), ya, a => at(a, u), yb, (k, a) => blend(pal(id, k, a, r), 0x8d9092, .55)); ring(b, a => at(a, u), yb, a => at(a, v), yb, (k, a) => pal(id, k, a, r)); } };
  rows(0, M, a => mix(6.5, 1.3, hi(a)), y1, 4, 0); rows(M, 1, y2, y3, 4, 1);
  ring(b, a => at(a, M), y1, a => at(a, M), y2, (k, a) => hi(a) < .02 ? null : hash(k, 3) < .3 ? null : 0x47606f, { bucket: GLASS });
  ring(b, a => at(a, M), y1, a => at(a, M), y2, (k, a) => hi(a) >= .02 && hash(k, 3) < .3 ? 0x859aa2 : null, { bucket: GLOW });
  ring(b, a => at(a, M - .012), a => y2(a) - .1, a => at(a, M - .012), a => y2(a) + 1.1, (k, a) => hi(a) < .02 ? null : 0xd3d0c8);
  for (let k = 0; k < N; k++) { const a = k / N * TAU, c = (k + 1) / N * TAU; for (const [t, y] of [[0, a => mix(6.5, 1.3, hi(a))], [M - .012, a => y2(a) + 1.1]]) { const p = at(a, t), q = at(c, t); addStrut(d, P(p[0], y(a) + .9, p[1]), P(q[0], y(c) + .9, q[1]), .05, STEEL); if (k % 4 === 1) addStrut(d, P(p[0], y(a), p[1]), P(p[0], y(a) + .9, p[1]), .05, STEEL); }
    if (k % 7 === 3) for (const [t, y] of [[.2, 5.4], [.72, 18.6]]) { const h = hi(a); if (t > .5 && h < .9) continue; const p = at(a, t), q = at(a, t + .12), s = Math.sin(a), g = Math.cos(a), m = (o, u, y) => P(o[0] - s * u, y, o[1] + g * u); d.pushQuad(0, m(p, -1.5, y - 1.5), m(p, 1.5, y - 1.5), m(p, 1.5, y + 1.6), m(p, -1.5, y + 1.6), 0x33383a); d.pushQuad(0, m(p, -1.6, y + 1.6), m(p, 1.6, y + 1.6), m(q, 1.6, y + 1.6), m(q, -1.6, y + 1.6), CONC); } }
  // Outside: raking stand undersides between leaning ribs, a beige rim band, and the entrance front on the south side.
  const D = 7.4, DR = 24.9, rim = 27.9, SOF = 0x8d958f, SOF2 = 0x79827d, RIB = 0xb3bdc3, BEIGE = 0xa6905c, WALL = 0xb9bbb6, NAVY = 0x1d2747, soffit = g => 14.5 + (g + 8) * (DR - 14.5) / 9.6;
  const F0 = 40, F1 = 47, front = k => k >= F0 && k < F1;   // seven bays of the entrance front
  ring(b, a => OUT(a), 26.5, a => OUT(a), rim, WALL); ring(b, a => OUT(a), rim, a => OUT(a, 1.6), rim, 0xd8d5cc);
  for (const [y0, y1, h] of [[DR, 26.5, BEIGE], [26.5, rim, 0xd8d5cc]]) ring(b, a => OUT(a, 1.6), y0, a => OUT(a, 1.6), y1, h);
  ring(d, a => OUT(a, 1.66), DR, a => OUT(a, 1.66), DR + .35, 0x9cc6a0);
  for (let r = 0; r < 4; r++) { const g = -8 + r * 2.4; ring(b, a => OUT(a, g), soffit(g), a => OUT(a, g + 2.4), soffit(g + 2.4), r % 2 ? SOF : SOF2); }
  for (let r = 0; r < 4; r++) { const g = -6.95 + r * 2.4; ring(d, a => OUT(a, g), soffit(g) - .03, a => OUT(a, g + .3), soffit(g + .3) - .03, 0x5d6662); }
  // Concourse wall behind the ribs: open ground floor, brick panels, window strip.
  const wall = a => OUT(a, -8); ring(b, wall, D, wall, 10.4, k => k % 4 === 2 ? 0x8b9698 : 0x3a4549, { bucket: GLASS }); ring(b, wall, 10.4, wall, 11.8, k => k % 2 ? BEIGE : 0xb2a071);
  ring(b, wall, 11.8, wall, 13.3, k => hash(k, 7) < .25 ? null : 0x46545a, { bucket: GLASS }); ring(b, wall, 11.8, wall, 13.3, k => hash(k, 7) < .25 ? 0x9fa99f : null, { bucket: GLOW }); ring(b, wall, 13.3, wall, 14.5, WALL);
  ring(b, a => OUT(a, 5), D, a => OUT(a, -8), D + .02, 0xb0ada4); ring(b, a => OUT(a, 5), D - 1.4, a => OUT(a, 5), D + 1.1, k => front(k) ? null : WALL); ring(b, a => OUT(a, 5), D - 1.4, a => OUT(a, 5), D, k => front(k) ? WALL : null);
  ring(b, a => OUT(a, 2.6), BASE, a => OUT(a, 2.6), D - 1.4, k => k % 3 === 1 ? 0x566268 : 0xb4b0a6);
  for (let k = 0; k < N; k++) { const a = k / N * TAU, s = Math.sin(a), g = Math.cos(a), w = .48, q = (gg, y, u) => { const o = OUT(a, gg); return P(o[0] - s * u, y, o[1] + g * u); };
    const O = [[-4.2, D], [-4.2, 14.5], [-2.7, 19.2], [1.75, DR + .1]], I = [[-5.6, D], [-5.6, soffit(-5.6)], [-1.2, soffit(-1.2)], [1.6, DR]];
    for (let j = 0; j < 3; j++) { for (const u of [-w, w]) b.pushQuad(0, q(...I[j], u), q(...O[j], u), q(...O[j + 1], u), q(...I[j + 1], u), RIB, [-s * u, 0, g * u]); b.pushQuad(0, q(...O[j], -w), q(...O[j], w), q(...O[j + 1], w), q(...O[j + 1], -w), RIB); }
    d.pushQuad(0, q(1.85, DR, -w * .8), q(1.85, DR, w * .8), q(1.85, rim + .35, w * .8), q(1.85, rim + .35, -w * .8), 0xcfccc4);
    if (!front(k) && k !== F1) { for (const u of [-w, w]) d.pushQuad(0, q(2.5, BASE, u), q(5, BASE, u), q(5, D - 1.4, u), q(2.5, D - 1.4, u), CONC); d.pushQuad(0, q(5, BASE, -w), q(5, BASE, w), q(5, D - 1.4, w), q(5, D - 1.4, -w), CONC); }
    if (k % 2 === 0) { const o = OUT(a, 1); addStrut(d, P(o[0], rim, o[1]), P(o[0], rim + 4.2, o[1]), .07, 0xc9cccd); }
    // Window posts and beige side panels in each bay.
    const am = a + TAU / N / 2, s2 = Math.sin(am), g2 = Math.cos(am), o = OUT(am, -7.94), m = (u, y) => P(o[0] - s2 * u, y, o[1] + g2 * u); for (const u of [-1.7, 1.7]) d.pushQuad(0, m(u - .09, 11.8), m(u + .09, 11.8), m(u + .09, 13.3), m(u - .09, 13.3), WALL); d.pushQuad(0, m(-4.6, 9.2), m(4.6, 9.2), m(4.6, 9.32), m(-4.6, 9.32), WALL); }
  { // Entrance front: navy fascia over an open ground floor, blank hangings between the ribs, the name on the rim and in the forecourt.
    const lim = k => k >= F0 && k < F1 ? 1 : 0, only = h => k => lim(k) ? h : null, A = k => k / N * TAU, mid = A((F0 + F1) / 2);
    ring(b, a => OUT(a, 5.4), 12.2, a => OUT(a, 5.4), 14, only(NAVY)); ring(b, a => OUT(a, 5.4), 11.6, a => OUT(a, 5.4), 12.2, only(RIB)); ring(b, a => OUT(a, 5.4), 14, a => OUT(a, -5), 14, only(WALL)); ring(b, a => OUT(a, 5.4), 11.6, a => OUT(a, -8), 11.6, only(0x8f9896));
    ring(b, a => OUT(a, -1), D, a => OUT(a, -1), 11.6, k => lim(k) ? (k % 2 ? 0x2c363c : 0x39454b) : null, { bucket: GLASS }); ring(b, a => OUT(a, 1.8), 11.5, a => OUT(a, 2.3), 11.5, only(0xe6e0cc), { bucket: GLOW });
    ring(d, a => OUT(a, 5.46), 12.95, a => OUT(a, 5.46), 13.05, only(0x8fa0c4)); ring(d, a => OUT(a, -.95), 9.6, a => OUT(a, -.95), 9.75, only(RIB));
    for (let k = F0; k <= F1; k++) { const o = OUT(A(k), 4.4); tube(b, [P(o[0], BASE + 8, o[1]), P(o[0], 11.6, o[1])], .48, 0x8fa3ae, { sides: 6, caps: false }); if (k === F0 || k === F1) { const p = OUT(A(k), 5.4), q = OUT(A(k), -5); b.pushQuad(0, P(p[0], 11.6, p[1]), P(q[0], 11.6, q[1]), P(q[0], 14, q[1]), P(p[0], 14, p[1]), NAVY); } }
    const plane = (a, g) => { const o = OUT(a, g), s = Math.sin(a), c = Math.cos(a); return (u, y, z = 0) => P(o[0] + s * u + c * z, y, o[1] - c * u + s * z); };   // u to the right, seen from outside
    [0x5b8ca8, 0x2a2d33, 0x35306e].forEach((h, i) => { const m = plane(A(44.5 - i), -3.9); b.pushQuad(0, m(-3.4, 14.6), m(3.4, 14.6), m(3.4, 20.2), m(-3.4, 20.2), h); });
    [...'야구장'].forEach((c, i) => { const m = plane(A(45.5 - i), 1.74); lettering(b, c, 1.15, (u, y) => m(u, y + 25.32), 0x24498f, { weight: .17 }); });
    // Forecourt with two low steps, planters and the free standing name.
    const C = plane(mid, 5), fw = 24, fz = 9; const box = (x0, x1, y0, y1, z0, z1, hex) => { const v = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; for (let i = 0; i < 4; i++) { const u = v[i], w = v[(i + 1) % 4]; b.pushQuad(0, C(u[0], y0, u[1]), C(w[0], y0, w[1]), C(w[0], y1, w[1]), C(u[0], y1, u[1]), hex); } b.pushQuad(0, C(x0, y1, z0), C(x1, y1, z0), C(x1, y1, z1), C(x0, y1, z1), hex, [0, 1, 0]); };
    box(-fw, fw, BASE + 8, D - .02, -3, fz, 0xb4b1a8); box(-fw - .5, fw + .5, BASE + 8, D - .25, -3, fz + .5, 0xa5a299); for (const x of [-20, 20]) { box(x - 3.4, x + 3.4, D - .02, D + 1.3, fz - 5.4, fz - 1, 0x9d9c96); const p = C(x, D + 3, fz - 3.2); addBlob(b, { x: p[0], y: p[1], z: p[2], rx: 2.8, ry: 1.7, rz: 2.2, shadeHex: 0x3c5236, midHex: 0x4d6741, sunHex: 0x66804f, sub: 0, jit: .12, flattenBottom: .4, seed: x + 40 }); }
    for (const [z, h, B] of [[fz - 1.4, 0xd6d8da, b], [fz - 1.75, 0x6f7680, d]]) lettering(B, '사직야구장', 3.3, (u, y) => C(u, y + D + .1, z), h, { weight: .15 }); }
  // Scoreboard in the outfield, with its frame.
  const sb = (x0, x1, y0, y1, z0, z1, hex, bucket = 0) => { const q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; for (let i = 0; i < 4; i++) { const u = q[i], v = q[(i + 1) % 4]; b.pushQuad(bucket, P(u[0], y0, u[1]), P(v[0], y0, v[1]), P(v[0], y1, v[1]), P(u[0], y1, u[1]), hex); } b.pushQuad(bucket, P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1), hex); };
  sb(-18.5, 18.5, 26.9, 38.6, -98.5, -96, 0x363d42); sb(-17.5, 17.5, 28, 37.8, -95.95, -95.9, 0x62747d, GLOW); for (const x of [-16, -5.5, 5.5, 16]) { sb(x - .5, x + .5, 24, 26.9, -98, -96.8, 0x757c80); addStrut(d, P(x, 26.5, -101), P(x, 37.8, -98.5), .25, 0x757c80); }
  for (let k = 0; k < 8; k++) for (const z of [-95.85]) addStrut(d, P(-17.5 + k * 5, 28, z), P(-17.5 + k * 5, 37.8, z), .04, 0x2f363a);
  // Six lattice light towers outside the bowl.
  for (const a of [2.112, 2.841, .88, .213, -.994, -2.076]) {
    const c = Math.cos(a), s = Math.sin(a), o = OUT(a, 9), q = (rr, y, u) => P(o[0] + c * rr - s * u, y, o[1] + s * rr + c * u), top = 46;
    for (const m of [-1, 1]) for (const u of [-1, 1]) addStrut(b, q(m * 2.2, BASE, u * 2.2), q(m * 1, top - 9, u * 2), .26, STEEL);
    for (let k = 0; k < 5; k++) { const y = BASE + k * 9.9, z = y + 9.9, e = t => mix(2.2, 1, (t - BASE) / (top - 9 - BASE)); for (const u of [-1, 1]) { addStrut(d, q(-e(y), y, u * 2.1), q(e(z), z, u * 2.1), .12, STEEL); addStrut(d, q(u * e(y), y, -2.1), q(u * e(z), z, 2.1), .12, STEEL); } }
    for (const u of [-6, 0, 6]) addStrut(d, q(0, top - 9.5, u), q(0, top, u), .22, STEEL);
    for (let r = 0; r < 4; r++) { const y = top - 8.5 + r * 2.4; addStrut(d, q(-.5, y - .8, -7), q(-.5, y - .8, 7), .1, STEEL);
      b.pushQuad(GLOW, q(-.5, y - .55, -6.8), q(-.5, y - .55, 6.8), q(-.15, y + .7, 6.8), q(-.15, y + .7, -6.8), 0xd9dcd8); b.pushQuad(0, q(-.4, y - .55, -6.9), q(-.4, y - .55, 6.9), q(.1, y + .75, 6.9), q(.1, y + .75, -6.9), 0x80888b); 
      for (let k = 2; k < 7; k += 2) d.pushQuad(0, q(-.6, y - .55, -6.8 + k * 1.94 - .07), q(-.6, y - .55, -6.8 + k * 1.94 + .07), q(-.25, y + .7, -6.8 + k * 1.94 + .07), q(-.25, y + .7, -6.8 + k * 1.94 - .07), 0x6d7578); }
  }
  // Main stairs and gate canopy on the low sides, both to the east.
  for (const a of [2.5, -2.6]) { const s = Math.sin(a), c = Math.cos(a), o = OUT(a, 5), q = (rr, y, u) => P(o[0] + c * rr - s * u, y, o[1] + s * rr + c * u);
    for (let k = 0; k < 20; k++) { const y = D - k * .5, r = k * .75; b.pushQuad(0, q(r, y, -6), q(r + .75, y, -6), q(r + .75, y, 6), q(r, y, 6), 0xbab6ac, [0, 1, 0]); b.pushQuad(0, q(r + .75, y - .5, -6), q(r + .75, y, -6), q(r + .75, y, 6), q(r + .75, y - .5, 6), 0x9c988e); }
    for (const u of [-6.05, 6.05]) { b.pushQuad(0, q(0, BASE, u), q(0, D + .3, u), q(15, D - 9.7, u), q(15, BASE, u), CONC2); addStrut(d, q(0, D + 1.2, u), q(15, D - 8.8, u), .06, STEEL); }
    for (const y of [11.4, 11.9]) b.pushQuad(0, q(-6, y, -8), q(3, y, -8), q(3, y, 8), q(-6, y, 8), 0x7d9fb5); b.pushQuad(0, q(3, 11.4, -8), q(3, 11.9, -8), q(3, 11.9, 8), q(3, 11.4, 8), 0x7d9fb5); for (const u of [-7, 7]) addStrut(b, q(2, D, u), q(2, 11.4, u), .25, STEEL); }
  L.stands = Array.from({ length: 18 }, (_, k) => { const a = k / 18 * TAU, c = (k + 1) / 18 * TAU; return [at(a, 0), OUT(a), OUT(c), at(c, 0)].map(([x, z]) => T(x, z)); });
  return L;
}
