// Jeonbuk State provincial government office, Hyoja-dong, Jeonju (2005).
// An 18-storey slab whose east half falls away in one long slope to a wide
// podium with a roof garden; a round council chamber under a spoked ring roof to
// the east, a white elliptical hall to the south-west and a half-round glass
// foyer on the plaza. Plan and roofs follow the map outline and the aerial
// picture; heights, facades and entrance details are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, steps } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2005, [.62, .57, .44]), id = 'civic-jeonbuk-office', G = 5, FL = G + .75;
const stone = 0xaeaaa1, stoneD = 0x85817a, pale = 0xc6c4bd, white = 0xcfd1cf, alu = 0x9da5a9, dark = 0x353c41, glass = 0x44606e, green = 0x2f6e4c, deck = 0x908c84;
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
function parapet(pts, y, h, { hex = stone, t = .5, out = .15 } = {}) { pts.forEach((p, i) => { const f = wall(p, pts[(i + 1) % pts.length]), L = f.L; panel(b, f, -out, L + out, y - .5, y + h, out, hex); q4(f(-out, y + h, out), f(L + out, y + h, out), f(L - t, y + h, -t), f(t, y + h, -t), shade(hex, 1.08)); q4(f(L - t, y, -t), f(t, y, -t), f(t, y + h, -t), f(L - t, y + h, -t), shade(hex, .75)); }); }
// Tilted solar rows on a roof: long along x.
const solar = (x0, x1, z0, z1, y, n = 1, { tilt = .9, cols = 4 } = {}) => { const d = (z1 - z0) / n; for (let k = 0; k < n; k++) { const a = z0 + k * d + .25, c = a + d - .7; for (let i = 0; i < cols; i++) { const u = mix(x0, x1, i / cols), v = mix(x0, x1, (i + 1) / cols) - .12; q4([u, y + .5, c], [v, y + .5, c], [v, y + .5 + tilt, a], [u, y + .5 + tilt, a], jitter(b, 0x2b3645, .13)); } q4([x1, y, a], [x0, y, a], [x0, y + .5 + tilt, a], [x1, y + .5 + tilt, a], 0x6d7478); } };
const disc = (cx, cz, r, y0, y1, hex, n = 24, r1 = r) => addPolyFrustum(b, { cx, cz, y0, y1, r0: r, r1, sides: n, hex });

// ---- Podium, four storeys, with a glazed south front.
const X0 = -59, X1 = 52, Z0 = -22.3, Z1 = 26, PY = G + 20, TX0 = -50, TX1 = 9, SX = 45, TZ0 = -22.3, TZ1 = 3, T = G + 80;
const south = wall([X0, Z1], [X1, Z1]);
storeys(south, 0, 111, FL + 5.4, PY - .4, 3, 36, { sill: .24, lit: .28, fin: 3, finHex: pale });
for (let i = 0; i < 37; i++) pane(south, i * 3, i * 3 + 2.86, FL, FL + 4.6, .02, .4); for (let i = 0; i <= 12; i++) { const x = X0 + .6 + i * 9.15; addBox(b, x - .5, x + .5, 0, FL + 5.4, Z1 - .1, Z1 + .9, pale); }
bar(b, south, 0, 111, FL + 4.6, FL + 5.5, 0, .95, pale); panel(b, south, 0, 111, 0, FL + .1, .05, stoneD);
storeys(wall([X1, Z1], [X1, Z0]), 0, 48.3, G + .5, PY - .4, 4, 14, { sill: .4, lit: .2 }); storeys(wall([X1, Z0], [TX1, Z0]), 0, X1 - TX1, G + .5, PY - .4, 4, 12, { sill: .4 }); storeys(wall([X0, Z0], [X0, -21]), 0, 1.3, G, PY, 1, 1);
storeys(wall([TX0, Z0], [X0, Z0]), 0, 9, G + .5, PY - .4, 4, 3, { sill: .4 });
for (const f of [wall([X1, Z1], [X1, Z0]), wall([X1, Z0], [X0, Z0])]) panel(b, f, 0, f.L, 0, G + .6, .06, stoneD);
flat(X0, X1, Z0, Z1, PY, deck); parapet([[X0, Z1], [X1, Z1], [X1, Z0], [X0, Z0]], PY, 1.2, { hex: pale, t: 1.3 });
// Roof garden: green coating, beds, three round terraces, pergolas, solar rows.
flat(-14, X1 - 1.4, 4, 11, PY + .04, green); flat(46, X1 - 1.4, -21, 4, PY + .04, green);
for (const [x0, x1, z0, z1] of [[-58, -52, -18, 10], [-49.5, -38, 5, 9], [-26, -17, 5.5, 8.5]]) flat(x0, x1, z0, z1, PY + .1, 0x5d5a40);
for (let i = 0; i < 6; i++) disc(-55.5 + (i % 2) * 1.8, -16 + i * 4.6, 1.5, PY, PY + .9 + i % 3 * .4, [0x54653c, 0x6b6a44, 0x4b5b39][i % 3], 6, .6);
for (const [x, z, r] of [[-53, 18.6, 4.6], [-45, 16, 4.2], [-35.5, 18.4, 5.6]]) { disc(x, z, r, PY, PY + .5, 0xb9a184, 18); disc(x, z, r * .72, PY, PY + .52, r > 5 ? 0x4b5a42 : 0x8d7657, 16); }
for (const [x0, x1, n] of [[-50, -14.5, 14], [2, 23, 9]]) { for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n); addBox(b, x - .3, x + .3, PY + 2.9, PY + 3.2, 4.6, 11.4, 0x9a9c99); } for (const z of [5.2, 10.6]) { addBox(b, x0, x1, PY + 2.5, PY + 2.9, z, z + .3, alu); for (const x of [x0 + .5, (x0 + x1) / 2, x1 - .5]) addStrut(b, [x, PY, z], [x, PY + 2.6, z], .13, alu); } }
solar(-27, 50, 11.6, 24.4, PY, 2, { cols: 10, tilt: 2.2 });

// ---- Tower: full slab in the west, one falling slope to the east.
const N = 17, FH = (T - 3 - G) / N, sy = x => mix(T - 1, PY + 1, (x - TX1) / (SX - TX1));
for (const [f, s, lo] of [[wall([TX0, TZ1], [TX1, TZ1]), 1, 5], [wall([TX1, TZ0], [TX0, TZ0]), -1, 0]]) {
  const y0 = G + lo * FH, W = TX1 - TX0;
  storeys(f, 0, W, y0, T - 3, N - lo, 21, { sill: .4, lit: s > 0 ? .24 : .14, fin: 3 }); panel(b, f, 0, W, T - 3, T, .1, pale);
  if (!lo) panel(b, f, 0, W, 0, G + .3, .06, stoneD);
}
storeys(wall([TX0, TZ0], [TX0, TZ1]), 0, TZ1 - TZ0, G + 5 * FH, T - 3, N - 5, 6, { sill: .4, lit: .15, fin: 2 }); panel(b, wall([TX0, TZ0], [TX0, TZ1]), 0, TZ1 - TZ0, T - 3, T, .05, pale); panel(b, wall([TX0, TZ0], [TX0, TZ1]), 0, TZ1 - TZ0, PY, G + 5 * FH, 0, stone);
// Triangular walls beside the slope, with square openings climbing under its edge.
for (const s of BOTH) { const z = s > 0 ? TZ1 : TZ0, f = s > 0 ? wall([TX1, z], [SX, z]) : wall([SX, z], [TX1, z]), W = SX - TX1, X = u => s > 0 ? TX1 + u : SX - u, lo = PY - .5;
  const v = [f(0, lo), f(W, lo)]; if (s > 0) { addTri(b, v[0], v[1], f(0, sy(TX1)), stone); addTri(b, v[1], f(W, sy(SX)), f(0, sy(TX1)), stone); } else { addTri(b, v[0], v[1], f(W, sy(TX1)), stone); addTri(b, v[0], f(W, sy(TX1)), f(0, sy(SX)), stone); }
  for (let j = 0; j < 13; j++) { const y = PY + 1 + j * FH * .99, x1 = TX1 + (T - 1 - y - FH) / (T - 2 - PY) * W - 3.2; for (let x = TX1 + .4; x + 1.9 < x1 - 3; x += 2.6) { const u = s > 0 ? x - TX1 : SX - x - 2.3; pane(f, u, u + 2.3, y + 1.3, y + FH - .3, .05, .16); } if (x1 > TX1 + 2) { const u = s > 0 ? x1 - TX1 - .3 : SX - x1 - 1.4; panel(b, f, u, u + 1.7, y + 1.5, y + 3.1, .06, 0x20272c); } }
  for (let k = 0; k < 2; k++) { const e = (x, d, o) => [x, sy(x) + d, z + s * o]; const q = [e(TX1, -1.4, .3), e(SX, -1.4, .3), e(SX, .5, .3), e(TX1, .5, .3)]; if (!k) q4(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), pale); else { const r = [e(TX1, .5, .3), e(SX, .5, .3), e(SX, .5, -.9), e(TX1, .5, -.9)]; q4(...(s > 0 ? r : r.reverse()), pale); } }
}
for (let i = 0; i < 8; i++) { const x0 = mix(TX1, SX, i / 8), x1 = mix(TX1, SX, (i + 1) / 8), P = (x, z, d = 0) => [x, sy(x) + d, z]; q4(P(x0 + .1, TZ1), P(x1 - .1, TZ1), P(x1 - .1, TZ0), P(x0 + .1, TZ0), jitter(b, pale, .05)); q4(P(x0 - .1, TZ1, -.02), P(x0 + .1, TZ1, -.02), P(x0 + .1, TZ0, -.02), P(x0 - .1, TZ0, -.02), stoneD); }
for (let i = 0; i < 12; i++) { const x = TX1 + 2.4 + i * 2.75, w = 1.25, P = (u, z, d) => [u, sy(u) + d, z]; q4(P(x, -3, .1), P(x + w, -3, .1), P(x + w, -15.5, .1), P(x, -15.5, .1), jitter(b, 0x2f373d, .12)); q4(P(x + w, -3, .3), P(x + w + .3, -3, .3), P(x + w + .3, -15.5, .3), P(x + w, -15.5, .3), alu); }
panel(b, wall([SX, TZ1], [SX, TZ0]), 0, 25.3, PY, PY + 1.5, .02, dark);
// Tower head: planted ends, steel frame, plant block and helipad.
{ const cx0 = -43, cx1 = 1; q4([TX1, T - 1, TZ0], [TX1, T - 1, TZ1], [TX1, T + 1.1, TZ1], [TX1, T + 1.1, TZ0], pale); q4([TX1, T - 3, TZ1], [TX1, T - 3, TZ0], [TX1, T, TZ0], [TX1, T, TZ1], pale); flat(TX0, TX1, TZ0, TZ1, T - .4, 0x5f7a62); parapet([[TX0, TZ1], [TX1, TZ1], [TX1, TZ0], [TX0, TZ0]], T - .4, 1.5, { hex: pale, t: 1 });
  addBox(b, cx0 + 2, cx1 - 2, T - .4, T + 2.6, TZ0 + 3, TZ1 - 3, dark); addBox(b, cx0, cx1, T + 2.6, T + 3.2, TZ0 + 1.6, TZ1 - 1.6, alu, 0, { bottom: true });
  for (const x of [cx0 + .5, cx0 + 9, -21, cx1 - 9, cx1 - .5]) for (const z of [TZ0 + 2.1, TZ1 - 2.1]) addBox(b, x - .35, x + .35, T - .4, T + 2.6, z - .35, z + .35, pale);
  for (let i = 0; i < 4; i++) for (const s of BOTH) { const x = s < 0 ? cx0 + 1 : cx1 - 8.4, z = TZ0 + 2.6 + i * 5.3; flat(x, x + 7.4, z, z + 4.4, T + 3.24, 0x5f686d); }
  addBox(b, -33.5, -8.5, T + 3.2, T + 3.9, TZ0 + 2.2, TZ1 - 2.2, 0xa9adae); const y = T + 3.95, ln = (x0, x1, z0, z1) => flat(x0, x1, z0, z1, y, 0xe2e4e2);
  for (const s of BOTH) { ln(-21 - 7 * (s > 0) + (s > 0 ? 0 : 6.4) - .0, -21 - 7 * (s > 0) + (s > 0 ? .6 : 7), -16.6, -2.6); ln(-28, -14, s > 0 ? -16.6 : -3.2, s > 0 ? -16 : -2.6); ln(-21 + s * 2 - .4, -21 + s * 2 + .4, -12.4, -6.8); } ln(-23, -19, -10, -9.2);
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, c = (i + 1) / 20 * 6.2832, P = (r, t) => [-21 + Math.sin(t) * r, y, -9.6 + Math.cos(t) * r]; q4(P(5.6, a), P(5.6, c), P(5.1, c), P(5.1, a), 0xe2e4e2); } }

// ---- Half-round glass foyer, entrance and plaza.
{ const cx = -21, R = 15.2, n = 14, H = 10.5, P = (i, j) => { const a = -Math.PI / 2 + i / n * Math.PI, t = j / 5 * Math.PI / 2, r = R * Math.cos(t); return [cx + Math.sin(a) * r, FL + 1.4 + H * Math.sin(t), Z1 + .9 + Math.cos(a) * r]; };
  for (let i = 0; i < n; i++) { for (let j = 0; j < 5; j++) q4(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), jitter(b, 0x3b515b, .2), b.rng() < .3 ? GLOW : 0); const p = P(i, 0), q = P(i + 1, 0), f = wall([p[0], p[2]], [q[0], q[2]]); bar(b, f, -.05, f.L + .05, 1, FL + 1.4, -.3, .25, pale); if (i) for (let j = 0; j < 4; j++) addStrut(b, P(i, j), P(i, j + 1), .1, alu); } for (let j = 1; j < 4; j++) for (let i = 0; i < n; i += 2) { addStrut(b, P(i, j), P(i + 1, j), .09, alu); addStrut(b, P(i + 1, j), P(i + 2, j), .09, alu); } }
addBox(b, 9, 33, FL + 5.6, FL + 6.2, Z1, Z1 + 8.6, pale, 0, { bottom: true }); for (let i = 0; i < 11; i++) flat(10 + i * 2.05, 11.4 + i * 2.05, Z1 + 1.5, Z1 + 7.6, FL + 6.23, 0x59636a);
for (const x of [10, 17.3, 24.7, 32]) addBox(b, x - .3, x + .3, FL, FL + 5.6, Z1 + 7.3, Z1 + 7.9, alu);
for (let i = 0; i < 8; i++) { panel(b, south, 71 + i * 2.6, 73.4 + i * 2.6, FL, FL + 2.8, .08, i % 3 ? 0x5d7079 : 0x8d9d9b, i % 3 ? 0 : GLOW); bar(b, south, 72.15 + i * 2.6, 72.25 + i * 2.6, FL, FL + 2.8, .08, .18, dark); }
panel(b, south, 70, 92.4, PY - 3.6, PY - .2, .48, pale); signText(b, wall([X0, Z1 + .5], [X1, Z1 + .5]), '전북특별자치도청', 81.2, PY - 2.9, 2.1, { d: .06, hex: 0x35505f, gap: .14 });
addBox(b, -43.6, X1, 0, FL, Z1, 42.4, stoneD); for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) flat(-43.4 + i * 7.95, -35.6 + i * 7.95, 27 + j * 7.7, 34.5 + j * 7.7, FL + .02, jitter(b, 0x9d988f, .06));
steps(b, { u: 4, w: 70, edge: 42.4, y0: G - .2, y1: FL, n: 5, tread: .4, hex: 0xa29d94, base: 0 });
for (const x of [38, 41, 44]) addStrut(b, [x, FL, 38.5], [x, FL + 12, 38.5], .09, 0xbfc3c3);

// ---- West wing: solar rows, white roof with a round light well, lower south block.
const WX0 = -91, WY = G + 18.5, LY = G + 13;
{ const o = [[WX0, 52], [X0, 52], [X0, -25], [WX0, -25]], W = [wall([WX0, -25], [WX0, 52]), wall([X0, -25], [WX0, -25]), wall([X0, 45], [X0, 26])];
  storeys(W[0], 0, 77, G + .8, WY - .4, 4, 24, { sill: .34, fin: 3, finHex: pale }); storeys(W[1], 0, 32, G + .8, WY - .4, 4, 10, { sill: .34, fin: 5, finHex: pale }); storeys(W[2], 0, 19, G + .8, WY - .4, 4, 6, { sill: .3, lit: .3 }); for (const f of W) panel(b, f, 0, f.L, 0, G + .9, .08, stoneD);
  flat(WX0, X0, -25, 52, WY, 0x9b9d9b); flat(WX0 + .8, X0 - .8, 22, 45, WY + .1, white); parapet(o, WY, 1, { hex: pale, t: .8 }); panel(b, wall([WX0, 52], [X0, 52]), 0, 32, LY, WY, 0, pale); panel(b, wall([X0, 52], [X0, 45]), 0, 7, LY, WY, 0, pale);
  solar(-90, -70, -24, 14, WY, 5, { cols: 3, tilt: 2.6 }); for (let i = 0; i < 5; i++) { addBox(b, -66, -61, WY, WY + 2.2, -22.6 + i * 7.6, -18.6 + i * 7.6, 0x59626a); } for (let i = 0; i < 4; i++) flat(-89.5 + i * 7.4, -83.5 + i * 7.4, 16.5, 20.6, WY + .1, 0x4a423b);
  for (const x of [-83, -67]) flat(x, x + .25, 22, 45, WY + .13, 0x8f9696); solar(-90, -76.2, 46, 51.6, WY, 1, { cols: 2, tilt: 1.4 }); solar(-74, -60.4, 46, 51.6, WY, 1, { cols: 2, tilt: 1.4 });
  addPolyFrustum(b, { cx: -75, cz: 33.5, y0: WY, y1: WY + .9, r0: 8, r1: 8, sides: 28, hex: pale }); disc(-75, 33.5, 7.2, WY, WY + .92, 0x15191c, 28); }
{ const s0 = [[-52, 91.5], [-52, 45]]; const f = wall([WX0, 91.5], [-52, 91.5]), g = wall([WX0, 52], [WX0, 91.5]); storeys(f, 0, 39, G + .8, LY - .4, 2, 12, { sill: .3, lit: .3, fin: 3, finHex: pale }); storeys(g, 0, 39.5, G + .8, LY - .4, 2, 12, { sill: .3, fin: 3, finHex: pale }); for (const w of [f, g]) panel(b, w, 0, w.L, 0, G + .9, .08, stoneD);
  flat(WX0, -52, 52, 91.5, LY, white); flat(X0, -52, 45, 52, LY, white); parapet([[WX0, 91.5], [-52, 91.5], [-52, 45], [WX0, 45]], LY, .9, { hex: pale, t: .7 }); addBox(b, -64, -54, LY, LY + 4, 56, 74, 0xb9bcba);
  // Glazed lean-to with deep fins towards the plaza.
  for (let i = 0; i < 14; i++) { const z = 46 + i * 3.25; q4([-44, FL + 3, z + 3.1], [-44, FL + 3, z], [-51.9, LY - .6, z], [-51.9, LY - .6, z + 3.1], jitter(b, 0x53656e, .15), i % 5 === 2 ? GLOW : 0); addBox(b, -52, -43.6, 0, FL + 3.2, z - .15, z + .15, pale); q4([-44, FL + 3.4, z + .2], [-44, FL + 3.4, z - .2], [-52, LY - .1, z - .2], [-52, LY - .1, z + .2], pale); pane(wall([-44, z + 3.1], [-44, z]), .1, 3, FL, FL + 3, 0, .4); }
  for (const [p, q] of [[[-52, 91.5], [-44, 91.5]], [[-44, 45], [-52, 45]]]) { const w = wall(p, q); panel(b, w, 0, 8, 0, FL + 3, 0, stone); addTri(b, ...(p[1] > 60 ? [w(0, FL + 3), w(8, FL + 3), w(0, LY - .6)] : [w(0, FL + 3), w(8, FL + 3), w(8, LY - .6)]), stone); } panel(b, wall([-44, 91.5], [-44, 45]), 0, 46.5, 0, FL, .02, stoneD); }
// Elliptical hall, its long axis pointing north-east.
{ const cx = -79.5, cz = 73.5, n = 36, c = Math.SQRT1_2, P = (k, y, i) => { const a = i / n * 2 * Math.PI, u = Math.cos(a) * 25 * k, v = -Math.sin(a) * 16.4 * k; return [cx + u * c + v * c, y, cz - u * c + v * c]; }, top = G + 23;
  for (let i = 0; i < n; i++) { const w = (k0, k1, y0, y1, hex, g = 0) => q4(P(k0, y0, i), P(k0, y0, i + 1), P(k1, y1, i + 1), P(k1, y1, i), hex, g); w(1, 1, 0, G + 1, stoneD); for (let j = 0; j < 4; j++) { w(1, 1.0, G + 1 + j * 4.6, G + 5.3 + j * 4.6, jitter(b, 0xa6a9aa, .05)); w(1.004, 1.004, G + 5.3 + j * 4.6, G + 5.6 + j * 4.6, 0x6d7478); }
    w(1, 1.03, top - 3.6, top - 3.4, pale); w(1.03, 1.03, top - 3.4, top - 1, pale); w(1.03, .96, top - 1, top - .6, alu); addTri(b, P(.96, top - .6, i), P(.96, top - .6, i + 1), [cx, top + .5, cz], jitter(b, white, .025)); }
  for (const k of [-.66, -.33, 0, .33, .66]) { const h = 16.4 * Math.sqrt(1 - k * k) * .94, e = v => [cx + 25 * k * c + v * c, top + .5 - 1 * Math.min(1, Math.hypot(k, v / 16.4)) + .08, cz - 25 * k * c + v * c]; addStrut(b, e(-h), e(0), .1, 0x8f9696); addStrut(b, e(0), e(h), .1, 0x8f9696); } }

// ---- Council building: square base, round chamber with a spoked ring roof.
const EY = G + 13, C = [92, 4];
{ const o = [[67.6, 27.3], [123.2, 27.3], [123.2, -21.8], [105, -21.8], [105, -27.4], [81.6, -27.4], [81.6, -21.8], [67.6, -21.8]];
  o.forEach((p, i) => { if (!i) return; const q = o[(i + 1) % 8], f = wall(p, q); storeys(f, 0, f.L, G + .9, EY - .4, 3, Math.max(2, Math.round(f.L / 3)), { sill: .42, lit: .18, fin: 2, finHex: pale }); panel(b, f, 0, f.L, 0, G + 1, .06, stoneD); });
  panel(b, wall(o[0], o[1]), 0, 55.6, 0, EY, 0, stone); flat(67.6, 123.2, -21.8, 27.3, EY, 0x9a9fa1); flat(81.6, 105, -27.4, -21.8, EY, 0x9a9fa1); parapet(o, EY, .9, { hex: pale, t: .8 }); addBox(b, 82, 105, EY, EY + 1.6, -27, -10, 0xa8acad);
  addBox(b, 73.5, 78, EY, EY + 3, -2, 11, alu); addBox(b, 106, 113, EY, EY + 3, -2, 11, alu);
  const n = 36, P = (r, y, i, m = n) => { const a = i / m * 2 * Math.PI; return [C[0] + Math.sin(a) * r, y, C[1] + Math.cos(a) * r]; }, R = 16.2, top = G + 22, ring = (r0, r1, y0, y1, h, g = () => 0) => { for (let i = 0; i < n; i++) q4(P(r0, y0, i), P(r0, y0, i + 1), P(r1, y1, i + 1), P(r1, y1, i), typeof h === 'function' ? h(i) : h, g(i)); };
  ring(R - .5, R - .5, EY, EY + 1.2, stone); ring(R - .8, R - .8, EY + 1.2, top - 3.4, i => i % 3 ? jitter(b, glass, .16) : pale, i => i % 9 === 4 ? GLOW : 0); ring(R - .8, R, top - 3.4, top - 3.3, alu); ring(R, R, top - 3.3, top, pale); ring(R, 12.9, top, top, 0xa7afb4); ring(12.9, 12.9, top, top, dark);
  for (let i = 0; i < n; i++) q4(P(12.9, top, i), P(12.9, top, i + 1), P(12.9, top - 2.6, i + 1), P(12.9, top - 2.6, i), alu); ring(12.9, 8.6, top - 2.6, top - 2.6, 0x33383a); ring(8.6, 8.6, top - 2.6, top, alu); ring(8.6, 6.6, top, top, 0xa7afb4);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI, s = Math.sin(a), k = Math.cos(a), e = (r, w) => [C[0] + s * r + k * w, top + .02, C[1] + k * r - s * w]; q4(e(12.95, -.3), e(12.95, .3), e(8.5, .3), e(8.5, -.3), pale); }
  ring(6.6, 6.6, top, top + .9, pale); for (let j = 0; j < 4; j++) { const D = k => [6.5 * Math.cos(k * .37), top + .9 + 4.2 * Math.sin(k * .37)], [r0, h0] = D(j), [r1, h1] = D(j + 1); for (let i = 0; i < 18; i++) q4(P(r0, h0, i, 18), P(r0, h0, i + 1, 18), P(r1, h1, i + 1, 18), P(r1, h1, i, 18), jitter(b, 0x3f5e58, .18), (i + j) % 7 === 0 ? GLOW : 0); } disc(C[0], C[1], .8, top + 4.9, top + 5.3, pale, 10);
  // Glazed foyer with a pale lean-to roof on the south.
  const f = wall([71, 36.5], [115, 36.5]), FY = G + 10.5; for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) pane(f, i * 2.75 + .07, (i + 1) * 2.75 - .07, FL + j * 3.1 + .06, FL + (j + 1) * 3.1, 0, .45); panel(b, f, 0, 44, 0, FY - .2, -.06, alu); for (let i = 0; i <= 8; i++) bar(b, f, i * 5.5 - .3, i * 5.5 + .3, 0, FY - .3, 0, .7, pale);
  for (const w of [wall([115, 36.5], [115, 27.3]), wall([71, 27.3], [71, 36.5])]) { panel(b, w, 0, 9.2, 0, FY, 0, stone); for (let i = 0; i < 3; i++) pane(w, .6 + i * 2.8, 3 + i * 2.8, FL, FY - 1.6, .05, .3); }
  for (let i = 0; i < 11; i++) { const x = 70 + i * 4.2; q4([x + .05, FY, 38], [x + 4.15, FY, 38], [x + 4.15, EY + 1.2, 26.8], [x + .05, EY + 1.2, 26.8], jitter(b, 0xc9c7bf, .03)); } bar(b, wall([70, 38], [116.2, 38]), 0, 46.2, FY - .9, FY, -1.6, 0, pale); for (const s of BOTH) { const x = s > 0 ? 116.2 : 70, q = [[x, FY - .9, 38], [x, EY, 26.8], [x, EY + 1.2, 26.8], [x, FY, 38]]; q4(...(s > 0 ? q : q.reverse()), pale); }
  addBox(b, 71, 115, 0, FL, 36.5, 39.6, stoneD); steps(b, { u: 93, w: 30, edge: 39.6, y0: G - .1, y1: FL, n: 4, tread: .4, hex: 0xa29d94, base: 0 }); }
// Link bridge with a slatted roof.
{ const y = G + 9; for (const f of [wall([X1, 6.9], [67.6, 6.9]), wall([67.6, -12.3], [X1, -12.3])]) { storeys(f, 0, 15.6, G + .5, y, 2, 6, { sill: .22, lit: .35, hex: alu }); panel(b, f, 0, 15.6, 0, G + .6, .05, stoneD); } flat(X1, 67.6, -12.3, 6.9, y, 0x9a9fa1); for (let i = 0; i < 4; i++) { addBox(b, 53.6 + i * 3.4, 56 + i * 3.4, y, y + 1, -9, 4.5, 0x737c82); } }
await finishModel(b, id, { quantum: .004, fine: 2.2 });
