// Jeollanam-do provincial office, Namak, Muan (2005): a square 23-storey white
// tower at the north-west corner of a 170 m long, green-roofed block, a
// deeper hall block behind its middle, an egg-shaped council hall with its own
// rear wing beside the lake, and reflecting pools along the plaza front. Plan
// follows the mapped outlines and the aerial picture; 105 m is mapped. Facades,
// storey heights, porch, canopy and terraces are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, steps } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2005, [.6, .54, .42]), id = 'civic-jeonnam-office', G = 6, FY = G - 2.1, P = G + 21, TOP = G + 105;   // ground at the pivot, plaza, long roof, tower top
const stone = 0xc3c3c0, stoneD = 0x8c8983, pale = 0xcfcfcc, white = 0xd3d4d2, alu = 0xa3abae, dark = 0x343c42, glass = 0x46626f, green = 0x4f9472, greenP = 0x6fa98b, pave = 0xa5a199, water = 0x26394a;
const mix = (a, c, t) => a + (c - a) * t, q4 = (p, q, r, s, hex, k = 0) => addQuad(b, p, q, r, s, hex, k), pick = a => a[Math.floor(b.rng() * a.length)];
// Wall between two [x, z] points; it faces +Z when it runs towards +X.
const wall = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), c = (q[0] - p[0]) / L, s = (q[1] - p[1]) / L, f = (u, y, d = 0) => [p[0] + c * u - s * d, y, p[1] + s * u + c * d]; f.L = L; return f; };
const flat = (x0, x1, z0, z1, y, hex) => q4([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex);
const pane = (f, u0, u1, y0, y1, d, lit = .2, hex = glass) => { const on = b.rng() < lit; panel(b, f, u0, u1, y0, y1, d, on ? shade(0x80918f, .85 + b.rng() * .25) : jitter(b, hex, .15), on ? GLOW : 0); };
// Storeys of windows in a cladding: glass bands (gap 0) or single openings.
function storeys(f, u0, u1, y0, y1, rows, cols, { hex = stone, sill = .36, gap = 0, lit = .18, tint = glass, fin = 0, finHex = hex, skip = () => false } = {}) {
  const h = (y1 - y0) / rows, w = (u1 - u0) / cols; panel(b, f, u0, u1, y0, y1, 0, hex);
  for (let j = 0; j < rows; j++) { let run = 0;
    if (!gap) panel(b, f, u0 + .06, u1 - .06, y0 + (j + sill) * h, y0 + (j + .96) * h, .03, shade(tint, 1.05));   // seen from afar
    for (let i = 0; i < cols; i++) { if (skip(i, j)) { run = 0; continue; } if (gap) { pane(f, u0 + (i + gap) * w, u0 + (i + 1 - gap) * w, y0 + (j + sill) * h, y0 + (j + .94) * h, .04, lit, tint); continue; }
      if (i % 3 === 0) run = Math.min(3, cols - i); if (run) { pane(f, u0 + i * w + .06, u0 + (i + 1) * w - .06, y0 + (j + sill) * h, y0 + (j + .96) * h, .08, lit, tint); } } }
  if (fin) for (let i = 0; i <= cols; i += fin) { const u = u0 + i * w; q4(f(u - .22, y0, .45), f(u + .22, y0, .45), f(u + .22, y1, .45), f(u - .22, y1, .45), finHex); q4(f(u + .22, y0, .45), f(u + .22, y0, 0), f(u + .22, y1, 0), f(u + .22, y1, .45), shade(finHex, .85)); q4(f(u - .22, y0, 0), f(u - .22, y0, .45), f(u - .22, y1, .45), f(u - .22, y1, 0), shade(finHex, .85)); }
}
// Parapet: outer band, top and inner face along a closed outline.
function parapet(pts, y, h, { hex = stone, t = .5, out = .15 } = {}) { pts.forEach((p, i) => { const f = wall(p, pts[(i + 1) % pts.length]), L = f.L; panel(b, f, -out, L + out, y - 1.1, y + h, out, hex); if (out > .2) q4(f(-out, y - 1.1, 0), f(L + out, y - 1.1, 0), f(L + out, y - 1.1, out), f(-out, y - 1.1, out), shade(hex, .8)); q4(f(-out, y + h, out), f(L + out, y + h, out), f(L - t, y + h, -t), f(t, y + h, -t), shade(hex, 1.08)); q4(f(L - t, y, -t), f(t, y, -t), f(t, y + h, -t), f(L - t, y + h, -t), shade(hex, .75)); }); }
// Tilted solar rows on a roof: long along x.
const solar = (x0, x1, z0, z1, y, n = 1, { tilt = .9, cols = 4 } = {}) => { const d = (z1 - z0) / n; for (let k = 0; k < n; k++) { const a = z0 + k * d + .25, c = a + d - .7; for (let i = 0; i < cols; i++) { const u = mix(x0, x1, i / cols), v = mix(x0, x1, (i + 1) / cols) - .12; q4([u, y + .5, c], [v, y + .5, c], [v, y + .5 + tilt, a], [u, y + .5 + tilt, a], jitter(b, 0x2b3645, .13)); } q4([x1, y, a], [x0, y, a], [x0, y + .5 + tilt, a], [x1, y + .5 + tilt, a], 0x6d7478); } };
const disc = (cx, cz, r, y0, y1, hex, n = 24, r1 = r) => addPolyFrustum(b, { cx, cz, y0, y1, r0: r, r1, sides: n, hex });

// ---- Long block: glass bands between white floors, pilasters, white roof rim.
const X0 = -87, X1 = 83.3, ZF = 19.2, ZB = -22.6, PX = [38, 83.3];
const front = wall([X0, ZF], [X1, ZF]), run = X1 - X0, base = (f, y = FY + .5) => panel(b, f, 0, f.L, 0, y, .1, stoneD);
storeys(front, 0, PX[0] - X0, FY + 1, P - 1, 5, 42, { sill: .3, lit: .24, fin: 3, finHex: pale }); base(front);
storeys(front, PX[0] - X0, run, FY + 13.6, P - 1, 2, 15, { sill: .3, lit: .3, fin: 3, finHex: pale });
storeys(wall([X1, ZF], [X1, ZB]), 0, ZF - ZB, FY + 1, P - 1, 5, 14, { sill: .34, fin: 7 }); base(wall([X1, ZF], [X1, ZB])); storeys(wall([X1, ZB], [31, ZB]), 0, X1 - 31, G, P - 1, 4, 18, { sill: .34, fin: 3 }); base(wall([X1, ZB], [31, ZB]), G);
storeys(wall([-28.4, ZB], [-55.2, ZB]), 0, 26.8, G, P - 1, 4, 9, { sill: .34, fin: 3 }); storeys(wall([X0, 0], [X0, ZF]), 0, ZF, G + 11, P - 1, 2, 6, { sill: .34 }); panel(b, wall([X0, 0], [X0, ZF]), 0, ZF, 0, G + 11, 0, stone);
flat(X0, X1, ZB, ZF, P, greenP); flat(28, X1 - 1.6, ZB + 1.6, ZF - 1.6, P + .05, green); parapet([[X0, ZF], [X1, ZF], [X1, ZB], [X0, ZB]], P, 1.1, { hex: white, t: 1.6, out: .5 });
// Tall open porch towards the avenue, with the main doors.
{ const [a, c] = [PX[0] - X0, run], D = -9; panel(b, front, a, c, FY, FY + 13.6, D, dark); for (let i = 0; i < 15; i++) for (let j = 0; j < 4; j++) { const w = (c - a) / 15, door = j === 0 && i > 3 && i < 11; pane(front, a + i * w + .07, a + (i + 1) * w - .07, FY + j * 3.4 + .08, FY + (j + 1) * 3.4, D + .05, door ? 1 : .42); if (door) bar(b, front, a + (i + .5) * w - .06, a + (i + .5) * w + .06, FY, FY + 2.7, D + .05, D + .2, dark); }
  for (const y of [3.4, 6.8, 10.2]) bar(b, front, a, c, FY + y - .1, FY + y + .1, D, D + .3, alu);
  q4(front(a, FY + 13.6, D), front(c, FY + 13.6, D), front(c, FY + 13.6, 0), front(a, FY + 13.6, 0), 0x9b9a96); for (const [u, s] of [[a, 1], [c, -1]]) { const q = [front(u, FY, 0), front(u, FY, D), front(u, FY + 13.6, D), front(u, FY + 13.6, 0)]; q4(...(s > 0 ? q.reverse() : q), pale); }
  for (let i = 0; i <= 6; i++) { const [x, , z] = front(mix(a + .8, c - .8, i / 6), 0, -1); disc(x, z, .75, FY, FY + 13.6, pale, 12); if (i < 6) for (const d of [-3, -6]) { const p = front(mix(a + .8, c - .8, (i + .5) / 6), FY + 13.56, d); addBox(b, p[0] - .4, p[0] + .4, p[1] - .05, p[1], p[2] - .4, p[2] + .4, 0xf0e2c0, GLOW, { bottom: true }); } }
  bar(b, front, a - .3, c + .1, FY + 13.4, FY + 14.7, 0, .7, white); bar(b, front, a + 10, c - 10, FY + 3.6, FY + 4.1, D, .9, white);
  signText(b, wall([X0, ZF + .72], [X1, ZF + .72]), '전라남도청', (a + c) / 2, P - .75, 1.5, { d: .06, hex: 0x35485a }); }
// Roof: louvred skylight strip, solar tables, oval lantern, monitor.
for (const [x0, x1, n] of [[-79.5, -31.5, 7], [-24.5, 27.6, 8]]) { flat(x0, x1, 6, 17.4, P + .5, 0x3a464d); for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n); addBox(b, x - .25, x + .25, P + .4, P + 1.2, 5.8, 17.6, white); } for (let j = 0; j < 9; j++) { const z = 6.6 + j * 1.28; flat(x0, x1, z - .22, z + .22, P + 1.12, white); } }
solar(-17, 27, -.8, 5.2, P, 2, { cols: 7, tilt: .7 }); solar(-23, 20, -11.6, -3.4, P, 3, { cols: 7, tilt: .6 }); addBox(b, -26.4, -20.6, P, P + 2.8, -1.6, 2.4, white); addBox(b, -30.8, -26, P, P + 3, 7.6, 14, pale); flat(-30.2, -26.6, 8.2, 13.4, P + 3.02, greenP);
{ const E = [-51, 2.6], n = 32, O = (k, y, i) => { const a = i / n * 2 * Math.PI; return [E[0] + Math.sin(a) * 17.4 * k, y, E[1] + Math.cos(a) * 10.8 * k]; }; for (let i = 0; i < n; i++) { const w = (k0, k1, y0, y1, h, g = 0) => q4(O(k0, y0, i), O(k0, y0, i + 1), O(k1, y1, i + 1), O(k1, y1, i), h, g); w(.97, .97, P, P + 2.6, jitter(b, glass, .15), i % 6 === 2 ? GLOW : 0); w(.97, 1.02, P + 2.6, P + 2.65, alu); w(1.02, 1.02, P + 2.6, P + 3.9, white); w(1.02, .96, P + 3.9, P + 3.9, white); w(.96, .96, P + 3.9, P + 3.5, pale); addTri(b, O(.96, P + 3.5, i), O(.96, P + 3.5, i + 1), [E[0], P + 3.5, E[1]], greenP); }
  for (let j = 0; j < 7; j++) { const z = -7.2 + j * 2.2, h = 15.6 * Math.sqrt(Math.max(.1, 1 - (z / 10.2) ** 2)) - 1; q4([E[0] - h, P + 3.8, E[1] + z + 1.5], [E[0] + h, P + 3.8, E[1] + z + 1.5], [E[0] + h, P + 4.5, E[1] + z], [E[0] - h, P + 4.5, E[1] + z], jitter(b, 0x2b3645, .15)); } }
addBox(b, 23, 67, P, P + 2.4, -11.4, -7.4, white); for (let i = 0; i < 12; i++) flat(25.6 + i * 3.3, 28.6 + i * 3.3, -11, -7.8, P + 2.45, 0x75848c); flat(30, X1 - 1.8, 5.2, 5.6, P + .12, white);

// ---- Deeper hall block behind the middle, its roof stepped and rounded east.
{ const H = P + 2.6, o = [[-28.3, ZB], [30.2, ZB], [34.5, -51.3], [-28.3, -50.7]], W = [[1, 2], [2, 3], [3, 0]].map(([i, j]) => wall(o[i], o[j])); W.forEach((f, i) => { storeys(f, 0, f.L, G, H - 1, 4, i === 1 ? 20 : 9, { sill: .42, lit: .14, fin: i === 1 ? 4 : 3 }); base(f, G); });
  q4(...o.map(([x, z]) => [x, H, z]), greenP); parapet(o, H, 1, { hex: white, t: 1, out: .3 });
  const q = [[-20.5, -15], [23.5, -15], [24.6, -24], [24.8, -33], [24, -41], [22.4, -47], [-20.5, -47]], hh = H + 3; q.forEach((p, i) => { const f = wall(p, q[(i + 1) % 7]); panel(b, f, 0, f.L, P, hh, 0, i ? pale : white); }); for (let i = 1; i < 6; i++) addTri(b, ...[q[0], q[i], q[i + 1]].map(([x, z]) => [x, hh, z]), greenP); parapet(q, hh, .5, { hex: white, t: .5, out: .1 });
  for (let k = 0; k < 4; k++) solar(-19.4, 22.2, -45.8 + k * 8.4, -40.2 + k * 8.4, hh, 1, { cols: 8, tilt: 1.7 }); disc(29, -46, 2.6, H, H + 2, pale, 14); }

// ---- Tower, 23 storeys, 38 m square, on the north-west corner.
{ const a = [-93.3, -45.8], c = [-55.2, -6.2], o = [[a[0], c[1]], [c[0], c[1]], [c[0], a[1]], [a[0], a[1]]], FH = (TOP - 5 - G) / 23;
  o.forEach((p, i) => { const f = wall(p, o[(i + 1) % 4]), lo = i === 0 || i === 1 ? 5 : 0; const y0 = G + lo * FH; for (const [u0, u1] of [[0, 3.4], [f.L - 3.4, f.L]]) panel(b, f, u0, u1, y0, TOP - 5, .5, pale); q4(f(3.4, y0, .5), f(3.4, y0, 0), f(3.4, TOP - 5, 0), f(3.4, TOP - 5, .5), stone); q4(f(f.L - 3.4, y0, 0), f(f.L - 3.4, y0, .5), f(f.L - 3.4, TOP - 5, .5), f(f.L - 3.4, TOP - 5, 0), stone);
    storeys(f, 3.4, f.L - 3.4, y0, TOP - 5, 23 - lo, 12, { hex: pale, sill: .48, lit: i < 2 ? .2 : .13, fin: 6, finHex: white }); for (let k = 0; k < 2; k++) for (let j = 1; j < 8; j++) { const y = y0 + (TOP - 5 - y0) * j / 8; panel(b, f, k ? f.L - 3.4 : 0, k ? f.L : 3.4, y - .06, y + .06, .53, stoneD); }
    if (!lo) base(f, G + .4); });
  // Open crown behind a white frame.
  o.forEach((p, i) => { const f = wall(p, o[(i + 1) % 4]); bar(b, f, -.4, f.L + .4, TOP - 5, TOP - 4.2, -.5, .8, white); for (let k = 0; k < 9; k++) pane(f, 1.5 + k * (f.L - 3) / 9 + .2, 1.5 + (k + 1) * (f.L - 3) / 9 - .2, TOP - 4.2, TOP - 1.6, -1.1, .45); for (let k = 0; k < 7; k++) bar(b, f, k * f.L / 6 - .4, k * f.L / 6 + .4, TOP - 4.2, TOP - 1.5, -.8, .3, white); });
  flat(a[0], c[0], a[1], c[1], TOP - 1.4, greenP); parapet(o, TOP - 1.3, 1.3, { hex: white, t: 1.5, out: .8 });
  const y = TOP - .6; addBox(b, -89.4, -68.8, TOP - 1.4, y, -41.6, -20.4, white); flat(-88.8, -69.4, -41, -21, y + .03, green); for (let i = 0; i < 24; i++) { const s = i / 24 * 6.2832, e = (i + 1) / 24 * 6.2832, Q = (r, t) => [-79 + Math.sin(t) * r, y + .06, -31 + Math.cos(t) * r]; q4(Q(4.2, s), Q(4.2, e), Q(3.6, e), Q(3.6, s), white); } for (const s of BOTH) flat(-79 + s * 1.5 - .3, -79 + s * 1.5 + .3, -33.2, -28.8, y + .06, white); flat(-80.5, -77.5, -31.3, -30.7, y + .06, white);
  disc(-67.6, -20.6, 7.8, TOP - 1.4, TOP - .05, white, 24); disc(-67.6, -20.6, 7.1, TOP - 1.4, TOP - .02, 0x55736a, 24); addBox(b, -67.9, -67.3, TOP - .2, TOP, -28, -13.2, white); addBox(b, -75, -60.2, TOP - .2, TOP, -20.9, -20.3, white); for (let i = 0; i < 6; i++) flat(-67.6 + i % 3 * 3.4, -64.6 + i % 3 * 3.4, -43 + (i / 3 | 0) * 4, -39.4 + (i / 3 | 0) * 4, TOP - 1.3, 0x4a6a80); }
// Low west block and its bridge to the tower.
{ const H = G + 10.5, o = [[-113.3, 14.6], [X0, 14.6], [X0, 0], [-113.3, 0]]; for (const [i, j, n] of [[0, 1, 9], [2, 3, 9], [3, 0, 5]]) { const f = wall(o[i], o[j]); storeys(f, 0, f.L, FY + 1, H - .8, 3, n, { sill: .34, fin: 3 }); base(f); } q4(...o.map(([x, z]) => [x, H, z]), greenP); parapet(o, H, .9, { hex: white, t: .8 }); solar(-111.5, -97, 1.5, 13.4, H, 4, { cols: 3, tilt: .6 }); addBox(b, -92, -88.6, G + 5, G + 9, -6.4, .2, pale, 0, { bottom: true }); }

// ---- Plaza: pools, glazed walk, steps on the avenue axis.
addBox(b, -86, 130, 0, FY - .02, ZF - 10, 38, stoneD); for (let i = 0; i < 27; i++) for (const [z0, z1] of [[31.8, 38], [19.4, 31.6]]) { const x = -86 + i * 8; if (z0 < 30 && (x > -71 && x < 36 || x > 83 && x < 98)) continue; flat(x + .04, x + 7.96, z0, z1, FY + .01, jitter(b, pave, .05)); } flat(38, 83.2, 10.2, 19.4, FY + .02, 0x96928b);
for (const [x0, x1] of [[-69.6, 37.4], [84.4, 97.4]]) { addBox(b, x0 - .3, x1 + .3, FY - .1, FY + .42, 19.5, 31.6, stone); flat(x0 + .3, x1 - .3, 20, 31.1, FY + .44, water); }
for (let i = 0; i < 9; i++) { const z = 20 + i * 2.3; q4([-79.6, FY + 3.6, z + 2.2], [-70.4, FY + 3.6, z + 2.2], [-70.4, FY + 3.6, z], [-79.6, FY + 3.6, z], jitter(b, 0x7d9a95, .08)); } addBox(b, -79.8, -70.2, FY + 3.2, FY + 3.55, 19.2, 40.6, alu, 0, { bottom: true }); for (const x of [-79.3, -70.9]) for (const z of [24, 32, 39.8]) addBox(b, x - .15, x + .15, 0, FY + 3.2, z - .15, z + .15, alu);
steps(b, { u: 60.6, w: 40, edge: 38, y0: FY - 2.4, y1: FY, n: 13, tread: .38, hex: pave, base: 0 });
for (const x of [31, 33.6, 36.2]) { disc(x, 35.4, .12, FY, FY + 12, 0xb9bdbc, 6, .07); }

// ---- Council: egg-shaped hall under a white rim, rear wing, link and terrace.
{ const pts = [[960, 810], [1050, 835], [1100, 812], [1180, 712], [1250, 622], [1272, 560], [1240, 497], [1150, 455], [1000, 432], [850, 430], [760, 447], [712, 500], [690, 590], [722, 655], [850, 742]].map(([x, y]) => [.10304 * x + 13.7, .10304 * y - 65.4]), n = pts.length, C = pts.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]), H = G + 19;
  const at = (k, y, i) => { const p = pts[(i + n) % n]; return [mix(C[0], p[0], k), y, mix(C[1], p[1], k)]; };
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], f = wall(p, q), m = Math.max(2, Math.round(f.L / 2.6)), shut = i > 8 && i < 13; base(f, FY + .7); storeys(f, 0, f.L, FY + .7, H - 2.4, 4, m, { sill: shut ? .5 : .14, lit: .3, hex: pale }); bar(b, f, -.2, f.L + .2, H - 2.6, H + .7, -.3, 1, white); q4(at(1.02, H + .7, i), at(1.02, H + .7, i + 1), at(.965, H + .7, i + 1), at(.965, H + .7, i), white); q4(at(.965, H, i + 1), at(.965, H, i), at(.965, H + .7, i), at(.965, H + .7, i + 1), stone); addTri(b, at(.965, H, i), at(.965, H, i + 1), [C[0], H, C[1]], greenP); bar(b, f, 0, f.L, FY + 5.4, FY + 5.8, 0, .7, white); }
  for (const [x0, x1, z0] of [[105, 136, -18.4], [95, 139, -9.6], [102.5, 131, 1.6]]) solar(x0, x1, z0, z0 + 7.4, H, 1, { cols: 7, tilt: 1.5 }); addBox(b, 92, 95.4, H, H + 2.6, -8, 2, white); addBox(b, 89, 91.6, H, H + 1.8, -10, -5, alu);
  const o = [[81.6, -34.6], [138.2, -34.6], [141.6, -39], [141.6, -51.6], [138, -55.2], [81.6, -55.2]], R = G + 16; o.forEach((p, i) => { const f = wall(p, o[(i + 1) % 6]); storeys(f, 0, f.L, G, R - .8, 4, Math.max(2, Math.round(f.L / 3)), { sill: .4, fin: 3 }); base(f, G + .1); }); for (let i = 1; i < 5; i++) addTri(b, ...[o[0], o[i], o[i + 1]].map(([x, z]) => [x, R, z]), greenP); parapet(o, R, 1, { hex: white, t: .8 }); addBox(b, 90, 91.2, R, R + 1.3, -54.6, -35.2, dark); solar(105.5, 136, -53.6, -36, R, 5, { cols: 6, tilt: .6 });
  addBox(b, 103.4, 113.6, 0, G + 14, -36, -18, stone); flat(103.6, 113.4, -34.4, -20, G + 14.03, greenP); addBox(b, 96, 103, 0, G + 6, -35, -21, white); 
  addBox(b, 98, 130, 0, FY + .5, 8, 31.8, pale); steps(b, { u: 114, w: 24, edge: 31.8, y0: FY - .1, y1: FY + .5, n: 3, tread: .4, hex: pave, base: 0 }); addBox(b, 108, 126.4, FY + 5, FY + 5.6, 14, 25.4, white, 0, { bottom: true }); for (const x of [109, 114.8, 119.6, 125.4]) disc(x, 24.4, .28, FY + .5, FY + 5, alu, 8);
  signText(b, wall([108, 25.42], [126.4, 25.42]), '전라남도의회', 9.2, FY + 5.75, 1.2, { d: .08, hex: 0x35485a }); 
  for (let i = 0; i < 12; i++) { const a = -.23 + i * .078, c = [118, -8], w = .5, Q = (r, s) => [c[0] + Math.sin(a + .7) * r + Math.cos(a + .7) * s, G + .3, c[1] + Math.cos(a + .7) * r - Math.sin(a + .7) * s]; q4(Q(37, -w), Q(37, w), Q(32, w), Q(32, -w), white); addStrut(b, [Q(33, 0)[0], 0, Q(33, 0)[2]], Q(33, 0), .14, alu); } addPolyFrustum(b, { cx: 131, cz: 2, y0: 0, y1: G - .4, r0: 19, r1: 19, sides: 24, hex: pale }); }
await finishModel(b, id, { quantum: .008, fine: 2.2 });
