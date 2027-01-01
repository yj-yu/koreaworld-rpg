// Gwangju Arts Center (Gwangju Culture and Arts Center until 2023), the whole
// hilltop complex: main theatre with lobby, hall and stage tower, west wing
// round a small court, small theatre, south block, the paved court between
// them, the long south canopy, its stairs, bridge and round forecourt.
// Plan: our mapped outlines (public/korea) and a satellite picture compared by
// eye; the south front: one photograph on korean.visitkorea.or.kr, compared by
// eye. Only the 28 m of the stage tower is mapped for the main theatre. The
// other heights, the window grid, the back walls and the night lights are
// estimates.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, steps } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1991, [.66, .55, .38]), id = 'arts-gwangju-center';
// Heights below are metres above the ground at the pivot; LIFT buries the base.
const LIFT = 7.5, SHIFT = 20, C = 1.2, D = -.4, R = -3.2;   // court, bridge deck, round forecourt
const stone = 0xbdb6a6, cream = 0xc6bda6, pale = 0xc9c8c2, dark = 0x3c4347, glass = 0x36525e, blue = 0x3f6d80, brown = 0x625747, grey = 0x7f8488, green = 0x2c5f4c, orange = 0xa9512a, tile = 0xb9b5ab, floor = 0xa7a299, metal = 0x82898c, lamp = 0xffe9c6;

// Frame of the wall from p to q (plan points, clockwise seen from above).
const face = (p, q) => { const l = Math.hypot(p[0] - q[0], p[1] - q[1]), x = (p[0] - q[0]) / l, z = (p[1] - q[1]) / l; const f = (u, y, d = 0) => [q[0] + x * u - z * d, y, q[1] + z * u + x * d]; f.len = l; return f; };
const flat = (pts, y, hex) => { for (let i = 1; i + 1 < pts.length; i++) { const [a, c, e] = [pts[0], pts[i + 1], pts[i]].map(p => [p[0], y, p[1]]); addTri(b, a, c, e, hex); } };
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const inset = (P, w) => P.map((p, i) => { const n = (a, c) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[1] - a[1]) / l, (a[0] - c[0]) / l]; }, m = n(P.at(i - 1), p), o = n(p, P[(i + 1) % P.length]), k = w / (1 + m[0] * o[0] + m[1] * o[1]); return [p[0] - (m[0] + o[0]) * k, p[1] - (m[1] + o[1]) * k]; });
// Stone wall with open joints, courses every `h`, uprights every `w`.
function wall(f, u0, u1, y0, y1, { hex = stone, h = 2, w = 5, low = y0 } = {}) {
  panel(b, f, u0, u1, y0, y1, 0, jitter(b, hex, .03)); const j = shade(hex, .66), n = Math.round((u1 - u0) / w);
  for (let y = y1 - h; y > low + .3; y -= h) panel(b, f, u0, u1, y - .025, y + .025, .025, j);
  for (let i = 1; i < n; i++) { const u = u0 + (u1 - u0) * i / n; panel(b, f, u - .022, u + .022, low, y1, .02, j); }
}
// Building part on any plan: walls, parapet, cap and sunk roof surface.
function block(P, y0, y1, { hex = stone, roof = grey, tiles = [P], par = .55, w = .4, cap = pale, plain = false, low = y0, skip = [] } = {}) {
  const I = inset(P, w), F = P.map((p, i) => face(p, P[(i + 1) % P.length]));
  F.forEach((f, i) => { if (!skip.includes(i)) plain ? panel(b, f, 0, f.len, y0, y1, 0, jitter(b, hex, .05)) : wall(f, 0, f.len, y0, y1, { hex, low }); });
  if (par) P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = I[i], c = I[(i + 1) % P.length], v = (m, y) => [m[0], y, m[1]];
    addQuad(b, v(q, y1), v(p, y1), v(a, y1), v(c, y1), cap); addQuad(b, v(c, y1), v(a, y1), v(a, y1 - par), v(c, y1 - par), shade(cap, .8)); });
  for (const t of tiles) flat(t, y1 - par, roof.at ? roof[tiles.indexOf(t)] : roof);
  return F;
}
// Window strip: dark reveal, panes, sill.
function strip(f, u0, u1, y0, y1, n, lit = .25, g = glass) { const w = (u1 - u0) / n; panel(b, f, u0 - .1, u1 + .1, y0 - .1, y1 + .1, .035, dark);
  for (let i = 0; i < n; i++) { const on = b.rng() < lit; panel(b, f, u0 + i * w + .06, u0 + (i + 1) * w - .06, y0, y1, .06, on ? shade(0x8c9a94, .8 + b.rng() * .4) : jitter(b, g, .2), on ? GLOW : 0); }
  const v = [u0 - .15, u1 + .15, y0 - .1]; panel(b, f, v[0], v[1], v[2] - .15, v[2], .2, pale); addQuad(b, f(v[0], v[2], .2), f(v[1], v[2], .2), f(v[1], v[2], 0), f(v[0], v[2], 0), pale); }
// Glass wall whose posts and rails have only the faces that can be seen.
function glazing(f, u0, u1, y0, y1, { cols, rows, glass: g, frame, lit, d = 0, bar: t, depth = .1 }) { const w = (u1 - u0) / cols, h = (y1 - y0) / rows, e = d + depth;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const on = b.rng() < lit; panel(b, f, u0 + i * w, u0 + (i + 1) * w, y0 + j * h, y0 + (j + 1) * h, d, on ? shade(0x8c9a94, .8 + b.rng() * .4) : jitter(b, g, .22), on ? GLOW : 0); }
  for (let i = 0; i <= cols; i++) { const a = u0 + i * w - t / 2, c = a + t; panel(b, f, a, c, y0, y1, e, frame); addQuad(b, f(a, y0, d), f(a, y0, e), f(a, y1, e), f(a, y1, d), frame); addQuad(b, f(c, y0, e), f(c, y0, d), f(c, y1, d), f(c, y1, e), frame); }
  for (let j = 0; j <= rows; j++) panel(b, f, u0, u1, y0 + j * h - t / 2, y0 + j * h + t / 2, e + .01, frame); }
const unit = (x, z, y, a = 1.2, c = .9, h = 1.3, hex = 0x9a9f9e) => { addBox(b, x - a, x + a, y, y + h, z - c, z + c, hex); addBox(b, x - a * .7, x + a * .7, y + h, y + h + .08, z - c * .7, z + c * .7, dark); };

// Main theatre: stage tower, hall and white-roofed lobby in one row.
{ const F = block(rect(-24.2, 13.6, -80.2, -57.8), 2, 28, { roof: brown, par: .8 });
  for (const i of [1, 3]) for (let k = 0; k < 3; k++) bar(b, F[i], 3, F[i].len - 3, 24 + k * .8, 24.4 + k * .8, 0, .14, metal);
  addBox(b, -11, -5.6, 27.2, 29, -75, -71, 0x7a6a52); addBox(b, -11.2, -5.4, 28.9, 29.05, -75.2, -70.8, pale); }
{ block(rect(-24.6, 14.2, -57.8, -14), 1, 22.4, { roof: brown, par: .7, skip: [0] }); for (const x of [-21, 10.5]) addBox(b, x - 1.8, x + 1.8, 21.7, 22.9, -56.6, -54.8, metal); }
const LT = 16.2, LV = 11.4;
block(rect(-40, 27.5, -22.7, LV), 0, 13.7, { par: 0, tiles: [], skip: [2], low: 1 });
block(rect(-40, 27.5, -22.7, 15.4), 13.7, LT, { hex: pale, roof: 0xc3c9cc, par: .35, w: .5, cap: 0xd2d2cc });
addQuad(b, [-40, 13.7, LV], [27.5, 13.7, LV], [27.5, 13.7, 15.4], [-40, 13.7, 15.4], 0xa9a69d);
{ const f = (u, y, d = 0) => [u, y, LV + d], y0 = C + .45;
  for (const [a, c] of [[-40, -38], [25.5, 27.5]]) { bar(b, f, a, c, 0, 13.7, 0, 3.6, stone); for (let k = 1; k < 9; k++) panel(b, f, a, c, k * 1.5 - .03, k * 1.5 + .03, 3.62, shade(stone, .66)); }
  glazing(f, -38, 25.5, y0, 13.7, { cols: 24, rows: 5, glass, frame: dark, lit: .3, d: 0, bar: .09, depth: .14 });
  bar(b, f, -27, 14.5, C + 6.1, C + 10.2, 0, 1.1, pale); bar(b, f, 8.6, 14.5, y0, C + 6.1, 0, 1.1, pale);   // stone band over the dark ground floor
  for (let i = 1; i < 21; i++) panel(b, f, -27 + i * 1.976 - .02, -27 + i * 1.976 + .02, C + 6.1, C + 10.2, 1.115, shade(pale, .7));
  for (const y of [7.45, 8.8]) panel(b, f, -27, 14.5, C + y, C + y + .04, 1.115, shade(pale, .7));
  signText(b, f, '광주예술의전당', .75, C + 7.5, 1.12, { d: 1.16, hex: 0x2f3437, gap: .3 });
  strip(f.len ? f : Object.assign((u, y, d = 0) => [u, y, LV + 1.1 + d], { len: 1 }), 9.6, 13.4, C + 1.6, C + 4.9, 3, .3);
  bar(b, f, -14.5, 2.5, C + 3.5, C + 3.85, 0, 3, dark); for (let k = 0; k < 8; k++) { const u = -14 + k * 2.02; panel(b, f, u + .08, u + 1.9, y0 + .05, C + 3.3, .2, 0x8c9a94, GLOW); bar(b, f, u + .9, u + 1.06, y0, C + 3.4, .1, .3, metal); }
  for (const u of [-30.5, -18, -5.5, 7, 19.5]) { addPolyFrustum(b, { cx: u, cz: 14.1, y0: C + .4, y1: 13.72, r0: .82, r1: .82, sides: 16, hex: 0xc4c3bd }); addPolyFrustum(b, { cx: u, cz: 14.1, y0: C + .4, y1: C + .75, r0: 1, r1: 1, sides: 16, hex: grey }); } }
// Low parts beside and behind the hall.
{ const F = block(rect(14, 50, -73, -58), 2, 11.2, { roof: green }); strip(F[1], 3, 12, 8, 9.6, 5); for (const x of [23, 30, 37]) unit(x, -65, 10.7, 1.3, 1.6, 1.6); }
{ const F = block(rect(29.4, 50.3, -58, -42), 0, 13, { roof: grey, skip: [0] }); for (const y of [4.8, 7.6, 10.2]) { strip(F[2], 1.6, 19.2, y, y + 1.4, 7); strip(F[1], 1.6, 14.4, y, y + 1.4, 7); } unit(35, -48, 12.5, 1.6, 1.3, 1.8); }
{ const F = block(rect(14.2, 35.8, -58, -18), 0, 9.4, { roof: 0x74797b, skip: [0, 3] }); for (let i = 0; i < 4; i++) strip(F[1], 3 + i * 5.4, 6.6 + i * 5.4, 5.4, 7.6, 3); addBox(b, 16, 25, 8.8, 9.2, -40, -26, 0x39514a); addBox(b, 28.5, 32, 8.8, 9.5, -36, -25, 0x5d8a6c); unit(31, -44, 8.8); unit(20, -50, 8.8, 2.4, 1.8, 1.8); }
{ const F = block([[27.5, -23], [41.5, -23], [43.6, -7], [39.4, -7], [39.4, 8.5], [27.5, 8.5]], -1.5, 9, { roof: 0x969b9c, skip: [5] }); strip(F[4], 1.4, 10.4, C + .3, C + 3, 6, .6); strip(F[4], 1.4, 10.4, 5.4, 7.4, 6); addPolyFrustum(b, { cx: 44, cz: -15, y0: -2, y1: 9.8, r0: 2.1, r1: 2.1, sides: 14, hex: cream }); }
block(rect(-41, -28, -73, -58), 1, 8.4, { roof: 0x4d5558, skip: [1] }); addBox(b, -28.1, -24.2, 1, 7.2, -72, -60, stone);
block(rect(-37.5, -24.6, -42.5, -22.7), .5, 8.2, { roof: green, skip: [1, 2] }); unit(-31, -30, 7.6);
block(rect(-19, 4, -88.5, -80.2), 2, 10.2, { roof: 0x6d7174, skip: [2] });

// Pointed studio block with the green roof, and its glass stair drum.
{ const F = block([[-62.7, -29.5], [-47.2, -14.1], [-45.8, 9.8], [-60.4, 10.5]], -2.5, 12, { hex: cream, roof: green });
  for (const y of [C + .9, C + 4.4, C + 7.8]) { strip(F[1], 2, 21.5, y, y + 1.7, 9); strip(F[3], 3, 37, y, y + 1.7, 10); }
  unit(-55, -2, 11.45, 1.6, 1.3, 1.6); addPolyFrustum(b, { cx: -60.6, cz: 11.6, y0: -3, y1: 12.8, r0: 2.2, r1: 2.2, sides: 16, hex: cream, altHex: blue }); addPolyFrustum(b, { cx: -60.6, cz: 11.6, y0: 12.8, y1: 13.5, r0: 2.3, r1: .4, sides: 16, hex: blue }); }

// West wing: four storeys on the falling west side, small inner court, plant storey, glass drum.
{ const T = 13.2, P = [[-76.7, 14.2], [-55, 14.2], [-54.5, 55], [-39.5, 55], [-39.5, 91.5], [-76.7, 91.5], [-76.7, 52], [-72.6, 52], [-72.6, 24.5], [-76.7, 24.5]];
  const F = block(P, -LIFT, T, { roof: grey, low: -3.5, cap: 0xa9aaa6, tiles: [rect(-76.7, -54.9, 14.2, 24.5), rect(-72.6, -70, 24.5, 52), rect(-60, -54.5, 24.5, 52), rect(-70, -60, 24.5, 28.5), rect(-70, -60, 35, 52), rect(-76.7, -54.5, 52, 55), rect(-76.7, -62.4, 55, 91.5), rect(-48, -39.5, 55, 91.5), rect(-62.4, -48, 55, 60.7), rect(-62.4, -48, 74.5, 91.5)] });
  const V = block(rect(-62.4, -48, 60.7, 74.5).reverse(), C, T, { cap: 0xa9aaa6, tiles: [], hex: cream }); flat(rect(-62.4, -48, 60.7, 74.5), C, 0x5b5a52); for (const f of V) for (const y of [2.4, 5.8, 9.2]) strip(f, 1.4, f.len - 1.4, y, y + 1.7, 6, .35);
  block(rect(-70, -60, 28.5, 35).reverse(), 7, T, { tiles: [], plain: true, hex: cream, cap: 0xa9aaa6 }); flat(rect(-70, -60, 28.5, 35), 7, 0x4a4d4c);
  { const y = [C + .8, C + 4.3, C + 7.9]; for (const v of y) { strip(F[1], 2, 13, v, v + 1.8, 6, .35); strip(F[1], 24, 39, v, v + 1.8, 8, .35); strip(F[2], 1.5, 13.5, v, v + 1.8, 7, .35); strip(F[3], 13, 34, v, v + 1.8, 12, .35); strip(F[0], 3, 18.5, v, v + 1.8, 8); }
    for (const v of [-2.4, ...y]) { strip(F[4], 2, 13.2, v, v + 1.8, 6); strip(F[4], 21.5, 35.2, v, v + 1.8, 7); strip(F[5], 2, 18, v, v + 1.8, 8); strip(F[5], 31.5, 38, v, v + 1.8, 4); strip(F[9], 1.6, 8.8, v, v + 1.8, 4); }
    bar(b, F[3], 4, 10, C, C + 3.1, 0, .25, dark); for (let k = 0; k < 4; k++) panel(b, F[3], 4.2 + k * 1.44, 5.5 + k * 1.44, C + .1, C + 2.6, .28, 0x8c9a94, GLOW); bar(b, F[3], 3.2, 10.8, C + 3.1, C + 3.45, 0, 2.6, pale); }
  for (let i = 0; i < 9; i++) { const z = 24.5 + i * 3.055, q = z + 3.055; for (const [x0, y0, x1, y1] of [[-76.6, 1, -74.7, 6.6], [-74.7, 6.6, -72.6, 12]]) addQuad(b, [x0, y0, z + .08], [x0, y0, q - .08], [x1, y1, q - .08], [x1, y1, z + .08], jitter(b, 0x2c4550, .2)); addStrut(b, [-76.6, 1.05, z], [-74.7, 6.65, z], .08, metal); addStrut(b, [-74.7, 6.65, z], [-72.6, 12.05, z], .08, metal); }
  addBox(b, -76.7, -76.45, -LIFT, 1, 24.5, 52, stone); addQuad(b, [-76.6, 6.6, 24.5], [-74.7, 6.6, 24.5], [-74.7, 6.6, 52], [-76.6, 6.6, 52], dark);
  { const Q = block(rect(-71.8, -59, 36, 55.2), T - .6, 16.9, { hex: cream, roof: 0x8d9195, cap: pale }); strip(Q[2], 2, 11, 14.2, 15.6, 6); unit(-68, 46, 16.35, 1, 1, 1.4); unit(-63.5, 44, 16.35, 1.1, 1.8, .5, 0x565c5f); }
  // Raised kerbs that divide the grey roof, and the glass ridge at the south edge.
  for (const [x0, x1, z0, z1] of [[-74.5, -57.5, 16.4, 17], [-57.8, -57.2, 17, 23], [-75, -64.6, 77.3, 77.9], [-75, -74.4, 77.9, 89], [-46.6, -42, 57, 57.7], [-44, -43.4, 61, 76], [-47, -41.6, 77.3, 77.9]]) addBox(b, x0, x1, T - .56, T + .1, z0, z1, 0x6c7175);
  { const z0 = 79, z1 = 91.8, y = T - .5; for (const s of BOTH) for (let i = 0; i < 6; i++) { const p = z0 + (z1 - z0) * i / 6, q = z0 + (z1 - z0) * (i + 1) / 6, v = [[-61.2 + s * 2.6, y, p], [-61.2 + s * 2.6, y, q], [-61.2, y + 2.3, q], [-61.2, y + 2.3, p]]; addQuad(b, ...(s < 0 ? v : v.reverse()), jitter(b, 0x3b5f63, .2)); } addTri(b, [-63.8, y, z1], [-58.6, y, z1], [-61.2, y + 2.3, z1], blue); addTri(b, [-58.6, y, z0], [-63.8, y, z0], [-61.2, y + 2.3, z0], blue); addStrut(b, [-61.2, y + 2.35, z0], [-61.2, y + 2.35, z1], .1, metal);
    glazing((u, y, d = 0) => [u, y, 91.5 + d], -63.8, -58.6, -2, T - .55, { cols: 3, rows: 6, glass: 0x3b5f63, frame: metal, lit: .35, d: .08 }); }
  const cx = -75.2, cz = 66.5, n = 20, E = (r, y, i) => [cx + Math.cos(i / n * 2 * Math.PI) * 5.2 * r, y, cz + Math.sin(i / n * 2 * Math.PI) * 6 * r];
  for (let i = 0; i < n; i++) { for (let k = 0; k < 5; k++) { const y0 = -6.8 + k * 4.12, on = b.rng() < .3; addQuad(b, E(1, y0, i + 1), E(1, y0, i), E(1, y0 + 4.05, i), E(1, y0 + 4.05, i + 1), k === 0 ? cream : on ? 0x8c9a94 : jitter(b, blue, .15), k && on ? GLOW : 0); }
    for (const [r, y, s, v, h] of [[1.05, 13.4, 1.05, 14, pale], [1.05, 14, .86, 14, pale], [.86, 14, .5, 15.6, 0], [.5, 15.6, 0, 16.2, 0]]) addQuad(b, E(r, y, i + 1), E(r, y, i), E(s, v, i), E(s, v, i + 1), h || jitter(b, 0x4b7f86, .16)); } }

// Small theatre: L-shaped stone body, taller stage block, curved skylight, glass drum.
{ const T = 12.5, dg = [[39.4, 15], [53.5, 27.5], [69.5, 27.5]];
  const F = block([[39.4, -7], [79.2, -7], [79.2, 20], [69.5, 20], [69.5, 40.5], [39.4, 40.5]], -5, T, { hex: cream, roof: [brown, brown, 0x9ba1a4, 0x9ba1a4], low: -2,
    tiles: [[[39.4, -7], [57.4, -7], [57.4, 27.5], dg[1], dg[0]], rect(57.4, 69.5, 17, 27.5), [dg[0], dg[1], [53.5, 40.5], [39.4, 40.5]], rect(53.5, 69.5, 27.5, 40.5)] });
  const Q = block(rect(57.4, 79.2, -7, 18), T - .6, 18, { hex: cream, roof: brown, par: .6 }); addBox(b, 73.6, 73.9, 17.4, 17.7, -6.4, 17.4, 0xa8a59a); strip(Q[2], 2, 20, 14, 15, 9, 0);
  const A = [[45.7, 2], [46.6, 8], [49, 13.6], [52.8, 18], [57.8, 21.2], [64, 23]]; for (let i = 0; i < 5; i++) { const p = A[i], q = A[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = i => { const a = A[Math.max(0, i - 1)], c = A[Math.min(5, i + 1)], m = Math.hypot(c[0] - a[0], c[1] - a[1]); return [-(c[1] - a[1]) / m * 1.3, (c[0] - a[0]) / m * 1.3]; }, m = n(i), o = n(i + 1), v = (p, k, n, y) => [p[0] + n[0] * k, y, p[1] + n[1] * k];
    addQuad(b, v(p, 1, m, T), v(q, 1, o, T), v(q, 0, o, T + 1.1), v(p, 0, m, T + 1.1), jitter(b, 0x35525c, .2)); addQuad(b, v(q, -1, o, T), v(p, -1, m, T), v(p, 0, m, T + 1.1), v(q, 0, o, T + 1.1), jitter(b, 0x35525c, .2)); for (const [r, k] of [[1, 0], [-1, 0]]) { const w = [v(p, r, m, T - .55), v(q, r, o, T - .55), v(q, r, o, T + k), v(p, r, m, T + k)]; addQuad(b, ...(r > 0 ? w : w.reverse()), pale); } }
  addBox(b, 45, 47.4, T - .6, T + .6, -4, -.6, 0x4d8262);
  // Court front (west): glazed foyer under a slab, name over the doors.
  const f = F[5]; bar(b, f, 6, 28, C + 5.2, C + 5.7, 0, 2.4, pale); glazing(f, 6.5, 27.5, C, C + 5.2, { cols: 12, rows: 2, glass: blue, frame: dark, lit: .55, d: .05, bar: .08 }); glazing(f, 6.5, 27.5, C + 6.2, T - 1.2, { cols: 12, rows: 2, glass: blue, frame: dark, lit: .25, d: .05, bar: .08 }); signText(b, f, '소극장', 34.5, C + 6.8, 1.3, { d: .05, hex: 0x2f3437 }); strip(f, 38, 45, 5.4, 7.4, 5);
  const g = F[4]; strip(g, 1.8, 4.6, C + .8, C + 6.4, 2); strip(g, 19, 28, C + .8, C + 2.8, 5); strip(g, 19, 28, C + 5.6, C + 7.6, 5); strip(F[1], 4, 24, C + 3, C + 4.6, 10); strip(F[1], 4, 24, C - 1.8, C - .2, 10);
  for (const [cx, cz, r, h, m] of [[59.6, 40.5, 4.2, 9.2, blue], [69.5, 24.5, 4, 7.4, blue]]) { const n = 16; for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const p = (j, y) => { const a = j / n * 2 * Math.PI; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; }, y0 = k ? h * k / 3 : -5, y1 = h * (k + 1) / 3 - .12, on = b.rng() < .35; addQuad(b, p(i + 1, y0), p(i, y0), p(i, y1), p(i + 1, y1), on ? 0x8c9a94 : jitter(b, m, .16), on ? GLOW : 0); }
    addPolyFrustum(b, { cx, cz, y0: h - .14, y1: h + .45, r0: r + .25, r1: r + .25, sides: n, hex: pale }); addPolyFrustum(b, { cx, cz, y0: h + .45, y1: h + .9, r0: r * .55, r1: r * .55, sides: n, hex: 0x4f7a86 }); } }

// South block, blue glass towards the court, two window rows over the drive.
{ const T = 11.4, F = block(rect(25.8, 63.9, 64.4, 79.9), -5, T, { hex: cream, roof: 0x6b6a62, low: -3 });
  glazing(F[3], .6, 14.9, C, C + 6.2, { cols: 7, rows: 3, glass: blue, frame: metal, lit: .3, d: .05, bar: .07 });
  for (const y of [C + 1.2, C + 5.4]) { for (let i = 0; i < 4; i++) strip(F[2], 9.6 + i * 7, 14.4 + i * 7, y, y + 1.9, 4); strip(F[0], 3, 35, y, y + 1.9, 9); strip(F[1], 2, 13.4, y, y + 1.9, 6); } strip(F[2], 9.6, 35.4, -2.2, -.7, 10);
  for (let i = 0; i < 4; i++) { const p = [[47.2, 67.4], [53.6, 67.4], [53.6, 73.8], [47.2, 73.8]], a = p[i], c = p[(i + 1) % 4]; addTri(b, [c[0], T - .5, c[1]], [a[0], T - .5, a[1]], [50.4, T + 2.4, 70.6], jitter(b, 0x2f5f74, .16)); }
  unit(33, 70, T - .55, 1.4, 1, 1.2); unit(60, 76, T - .55, 1, 1, 1); }

// Court between the wings, on fill over the sloping ground.
for (const [x0, x1, z0, z1] of [[-55, -39.6, 10.2, 55], [-39.6, 39.5, 8, 85.6], [39.5, 65.5, 40.4, 64.5]]) addBox(b, x0, x1, -5, C - .03, z0, z1, tile);
for (const [x0, x1, z0, z1, s, h] of [[-54.6, -39.6, 10.4, 54.9, 5, floor], [-39.6, 39.4, 20.5, 79.8, 6.6, floor], [27.6, 39.3, 8.6, 20.5, 5.8, 0x928d84], [39.4, 65, 40.7, 64.3, 4.2, 0x80695c], [-39.4, 33.8, 79.8, 85.4, 5.2, 0x9b958a]]) paving(b, x0, x1, z0, z1, C, { size: s * 1.15, hex: h, joint: .05, bed: false });
handrail(b, [[65.2, C, 41], [65.2, C, 64.2]], { h: 1.1, step: 3, rails: 3, hex: metal });
// Lobby terrace and its curved steps.
addBox(b, -40, 27.5, C - .2, C + .45, LV, 20.6, 0x938876);
for (let k = 0; k < 3; k++) { const n = 28, y = C + .45 - k * .15, e = i => { const a = Math.PI * i / n; return [-6 + Math.cos(a) * (14.6 + k * .55), 20.5 + Math.sin(a) * (6.4 + k * .55)]; }, hex = k ? 0xa59d8f : 0x8b7f6c; flat(Array.from({ length: n + 1 }, (_, i) => e(n - i)).reverse(), y, hex); for (let i = 0; i < n; i++) { const p = e(i), q = e(i + 1); addQuad(b, [q[0], y - .15, q[1]], [p[0], y - .15, p[1]], [p[0], y, p[1]], [q[0], y, q[1]], shade(hex, .75)); } }
for (let k = 0; k < 2; k++) { const e = (i, r) => { const a = Math.PI * i / 24; return [-6 + Math.cos(a) * r, C + .462, 20.6 + Math.sin(a) * r * .43]; }; for (let i = 0; i < 24; i++) addQuad(b, e(i + 1, 9 + k * 3.2), e(i, 9 + k * 3.2), e(i, 7.6 + k * 3.2), e(i + 1, 7.6 + k * 3.2), k ? 0x74705f : 0x9d9584); }
// Sand floor of the open-air stage, hedges, sculpture of our own on its stepped base.
addBox(b, -15.4, 6.9, C - .1, C + .1, 30.3, 62.4, 0x8a8478); addBox(b, -14.9, 6.4, C, C + .13, 30.8, 61.9, 0x8d6c4c); addBox(b, -14.9, -12.6, C, C + .16, 30.8, 61.9, 0x7a5d43);
const bed = (x0, x1, z0, z1, n, y = C) => { addBox(b, x0, x1, y - .3, y + .42, z0, z1, pale); addBox(b, x0 + .25, x1 - .25, y + .4, y + .46, z0 + .25, z1 - .25, 0x4b4233); const L = x1 - x0 > z1 - z0; for (let i = 0; i < n; i++) { const t = (i + .5) / n; addBlob(b, { x: L ? x0 + (x1 - x0) * t : (x0 + x1) / 2, z: L ? (z0 + z1) / 2 : z0 + (z1 - z0) * t, y: y + .85, rx: L ? (x1 - x0) / n * .58 : (x1 - x0) * .4, ry: .62, rz: L ? (z1 - z0) * .4 : (z1 - z0) / n * .58, midHex: [0x4c5b3b, 0x5a6442, 0x6a5b40][i % 3], jit: .3, sub: 0, seed: 40 + i }); } };
bed(9, 12.4, 29, 40, 4); bed(9, 12.4, 42, 52, 4); bed(9, 12.4, 54, 60, 2); bed(14, 20, 22, 27, 3); bed(-31, -26.5, 57, 61, 2); bed(-46, -40.5, 13, 21, 4);
for (let k = 0; k < 3; k++) addBox(b, -4 + k * .8, 5 - k * .8, C, C + .3 + k * .25, 64.4 + k * .6, 70 - k * .6, [0x5a5b59, 0x6a6b68, 0x77776f][k]);
for (const s of BOTH) { const L = [], h = s < 0 ? 5.6 : 4.1; for (let i = 0; i <= 7; i++) { const t = i / 7, a = s * 1.1 + t * 2 * s, w = (1 - t) * .85 + .1, x = .5 + s * (.55 + Math.sin(t * 3.1) * .55), z = 67.2 + Math.sin(t * 2.6) * .35 * s; L.push([[1, 0], [0, .34], [-1, 0], [0, -.34]].map(([p, q]) => [x + (p * Math.cos(a) - q * Math.sin(a)) * w, C + .8 + h * t, z + (p * Math.sin(a) + q * Math.cos(a)) * w])); } for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; addQuad(b, L[i][m], L[i][k], L[i + 1][k], L[i + 1][m], 0xc3c1bb); } }
// Round planted pit with a brick rim (kept at court level) and the white capsule over its stair.
{ const cx = -44.6, cz = 39, n = 26, p = (i, r, y) => [cx + Math.cos(i / n * 2 * Math.PI) * r, y, cz + Math.sin(i / n * 2 * Math.PI) * r];
  for (let i = 0; i < n; i++) { addQuad(b, p(i + 1, 8, C), p(i, 8, C), p(i, 8, C + .9), p(i + 1, 8, C + .9), jitter(b, 0x7d5e4a, .08)); addQuad(b, p(i + 1, 8, C + .9), p(i, 8, C + .9), p(i, 7.5, C + .9), p(i + 1, 7.5, C + .9), pale); addQuad(b, p(i, 7.5, C), p(i + 1, 7.5, C), p(i + 1, 7.5, C + .9), p(i, 7.5, C + .9), 0x5d4738); addTri(b, p(i + 1, 7.5, C + .03), p(i, 7.5, C + .03), [cx, C + .03, cz], i % 13 < 7 ? 0x33372c : 0x46523a); }
  for (let i = 0; i < 6; i++) addBlob(b, { x: cx - 3 + (i % 3) * 1.8, z: cz - 2 + i * .9, y: C + .7, rx: 1.4, ry: .9, rz: 1.3, midHex: 0x3f5236, jit: .3, sub: 0, seed: 70 + i });
  const m = 7, cap = r => { const o = []; for (let i = 0; i <= m; i++) { const a = -Math.PI / 2 + Math.PI * i / m; o.push([-28.4 + Math.cos(a) * r, 39 + Math.sin(a) * r]); } for (let i = 0; i <= m; i++) { const a = Math.PI / 2 + Math.PI * i / m; o.push([-35.6 + Math.cos(a) * r, 39 + Math.sin(a) * r]); } return o; };
  for (const [r0, y0, r1, y1, h] of [[2.3, C, 2.3, C + 2.5, 0], [2.9, C + 2.5, 2.9, C + 2.95, 0xcfcfca], [2.9, C + 2.95, 2.1, C + 3.6, 0xc9cbca], [2.1, C + 3.6, .9, C + 3.9, 0xc9cbca]]) { const P = cap(r0), Q = cap(r1); P.forEach((q, i) => { const j = (i + 1) % P.length; addQuad(b, [P[j][0], y0, P[j][1]], [q[0], y0, q[1]], [Q[i][0], y1, Q[i][1]], [Q[j][0], y1, Q[j][1]], h || (i % 3 ? glass : metal)); }); } flat(cap(.9), C + 3.9, 0xc9cbca); }
for (const [x, z] of [[-20, 33], [-20, 58], [17, 44], [29, 32]]) { addPolyFrustum(b, { cx: x, cz: z, y0: C, y1: C + 6.4, r0: .11, r1: .07, sides: 6, hex: metal }); addBox(b, x - .7, x + .7, C + 6.35, C + 6.45, z - .12, z + .12, metal); for (const s of BOTH) addBox(b, x + s * .55 - .22, x + s * .55 + .22, C + 6.24, C + 6.35, z - .12, z + .12, lamp, GLOW, { bottom: true }); }

// South canopy: gull-shaped slab, orange copper lip, round posts with orange caps.
{ const x0 = -39.6, x1 = 33.8, V = 82.9, U = 2.2, S = [[-2.75, 6.1, orange], [-2.75, 5.72, 0xaaa8a2], [-.95, 4.1, 0x9d9b95], [.95, 4.1, 0xaaa8a2], [2.75, 5.72, orange], [2.75, 6.1, orange], [2.35, 6.12, 0xa3adb3], [0, 6.3, 0xb7bec1], [-2.35, 6.12, orange]], n = 14;
  for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n; S.forEach((p, k) => { const q = S[(k + 1) % S.length]; addQuad(b, [a, C + p[1], V + p[0]], [c, C + p[1], V + p[0]], [c, C + q[1], V + q[0]], [a, C + q[1], V + q[0]], k > 0 && k < 4 ? jitter(b, p[2], .05) : p[2]); }); }
  for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; for (let k = 1; k < 4; k++) { const p = S[k], q = S[k + 1], v = (a, m) => [a, C + m[1] - .03, V + m[0] + (k === 1 ? -.02 : k === 3 ? .02 : 0)]; addQuad(b, v(x - .035, p), v(x + .035, p), v(x + .035, q), v(x - .035, q), 0x4a4945); } }
  for (const [x, s] of [[x0, -1], [x1, 1]]) for (let k = 1; k + 1 < S.length; k++) { const t = [S[0], S[k], S[k + 1]].map(p => [x, C + p[1], V + p[0]]); addTri(b, ...(s > 0 ? t.reverse() : t), 0x9d9b95); }
  for (let k = -8; k <= 6; k++) { if (!k) continue; const x = U + k * 5.18; if (x < x0 + .4 || x > x1 - .4) continue;
    addPolyFrustum(b, { cx: x, cz: V, y0: C, y1: C + 2.75, r0: .46, r1: .46, sides: 10, hex: 0xc4c2ba, capTop: false }); addPolyFrustum(b, { cx: x, cz: V, y0: C + 2.75, y1: C + 3.25, r0: .46, r1: .82, sides: 10, hex: orange }); addPolyFrustum(b, { cx: x, cz: V, y0: C + 3.25, y1: C + 3.4, r0: .82, r1: .82, sides: 10, hex: orange }); addPolyFrustum(b, { cx: x, cz: V, y0: C + 3.4, y1: C + 4.12, r0: .26, r1: .26, sides: 8, hex: 0x2f3234 });
    if (k % 2) addBox(b, x + 2.2, x + 2.9, C + 4.02, C + 4.09, V - .3, V + .3, lamp, GLOW, { bottom: true }); }
  // Stairs through the canopy, planted terraces of white tile on both sides.
  steps(b, { u: U, w: 9.2, edge: 85.6, y0: D, y1: C, n: 9, tread: .36, hex: 0x9f988c, cheek: false, base: -4 });
  const tiled = (f, u0, u1, y0, y1) => { panel(b, f, u0, u1, y0, y1, 0, 0xb5b2a8); const n = Math.round((u1 - u0) / 1.9); for (let i = 1; i < n; i++) { const u = u0 + (u1 - u0) * i / n; panel(b, f, u - .02, u + .02, Math.max(y0, -3), y1, .02, 0x85837a); } for (let y = y1 - .75; y > -3; y -= .75) panel(b, f, u0, u1, y - .018, y + .018, .02, 0x85837a); };
  for (const [a, c, n] of [[-39.2, -2.4, 9], [6.8, 33.6, 7]]) { addBox(b, a, c, -5, C + .28, 85.6, 90, 0xb5b2a8); tiled(face([c, 90], [a, 90]), 0, c - a, -5, C + .28); tiled(face([c, 85.6], [c, 90]), 0, 4.4, -5, C + .28); tiled(face([a, 90], [a, 85.6]), 0, 4.4, -5, C + .28); addBox(b, a + .3, c - .3, C + .28, C + .33, 86, 89.7, 0x5a4636); addBox(b, a - .05, c + .05, C + .18, C + .34, 89.7, 90.06, pale);
    for (let i = 0; i < n; i++) addBlob(b, { x: a + (c - a) * (i + .5) / n, y: C + .72, z: 88.2 + (i % 2) * .5, rx: 2.2, ry: .55, rz: 1.1, midHex: [0x4c5b3b, 0x6b6340, 0x5b4a37][i % 3], jit: .3, sub: 0, seed: 90 + i });
    const lx = a < 0 ? c - 5 : c, l0 = a < 0 ? a : a + 5; addBox(b, l0, lx, -5, -1.2, 90, 94.6, 0x9f9a8f); addBox(b, l0 + .3, lx - .3, -1.2, -1.15, 90.2, 94.3, 0x4f4a38); for (let i = 0; i < 5; i++) addBlob(b, { x: l0 + (lx - l0) * (i + .5) / 5, y: -.75, z: 92.3, rx: 2.9, ry: .6, rz: 1.2, midHex: [0x4c5b3b, 0x5a6442][i % 2], jit: .3, sub: 0, seed: 120 + i });
    for (const y of [.45, .85]) addStrut(b, [a, C + y, 85.75], [c, C + y, 85.75], .09, orange); for (let i = 0; i <= 8; i++) { const x = a + .1 + (c - a - .2) * i / 8; addStrut(b, [x, C, 85.75], [x, C + .85, 85.75], .05, metal); } }
  // Bridge with glass sides and orange rails, then steps to the round forecourt.
  addBox(b, U - 4.8, U + 4.8, -6, D - .02, 88.8, 106, 0x9f9a8f); paving(b, U - 4.1, U + 4.1, 88.9, 106, D, { size: 1.7, hex: 0x8f8f8c, joint: .025, bed: false });
  for (const s of BOTH) { const x = U + s * 4.45; addBox(b, x - .35, x + .35, D - .1, D + .4, 88.9, 106, 0xb5b2a8); for (let i = 0; i < 7; i++) { const z = 89.1 + i * 2.43; addBox(b, x - .03, x + .03, D + .4, D + 1.15, z, z + 2.33, 0x7d9296); addStrut(b, [x, D + .35, z - .05], [x, D + 1.25, z - .05], .04, metal); } addStrut(b, [x - s * .12, D + 1.3, 88.7], [x - s * .12, D + 1.3, 106.2], .1, orange); addStrut(b, [x - s * .12, D + 1.3, 106.2], [x - s * .12, R + 1.2, 111], .1, orange); addBox(b, x - .3, x + .3, -7, R + .6, 106, 111, 0xb5b2a8); }
  steps(b, { u: U, w: 8.3, edge: 106, y0: R, y1: D, n: 13, tread: .36, hex: 0x9f988c, cheek: false, base: -6.5 }); }
{ const cx = -.6, cz = 120.4, n = 36, q = (i, r, y) => [cx + Math.sin(i / n * 2 * Math.PI) * r, y, cz + Math.cos(i / n * 2 * Math.PI) * r];
  addPolyFrustum(b, { cx, cz, y0: -LIFT, y1: R - .02, r0: 11, r1: 11, sides: n, hex: tile, capTop: false });
  for (let i = 0; i < n; i++) for (const [r0, r1, h] of [[11, 9, 0x7f5a45], [9, 8.7, 0x55504a], [8.7, 4.8, 0x9d978b], [4.8, 0, 0x8b8478]]) addQuad(b, q(i, r0, R), q(i + 1, r0, R), q(i + 1, r1, R), q(i, r1, R), jitter(b, h, .06));
  steps(b, { u: cx, w: 6, edge: cz + 10.8, y0: -5.9, y1: R, n: 10, tread: .34, hex: 0x9f988c, cheek: false, base: -LIFT });
  // Open ring frame round the forecourt, clear of the bridge.
  for (let i = -14; i < 14; i++) { for (const [r, y] of [[14, R + 3.5]]) { const p = (r, y, k) => q(k, r, y); addQuad(b, p(r + .3, y, i), p(r + .3, y, i + 1), p(r + .3, y + .5, i + 1), p(r + .3, y + .5, i), 0x8f918e); addQuad(b, p(r - .3, y, i + 1), p(r - .3, y, i), p(r - .3, y + .5, i), p(r - .3, y + .5, i + 1), 0x8f918e); addQuad(b, p(r + .3, y + .5, i), p(r + .3, y + .5, i + 1), p(r - .3, y + .5, i + 1), p(r - .3, y + .5, i), 0x9c9e9a); addQuad(b, p(r - .3, y, i), p(r - .3, y, i + 1), p(r + .3, y, i + 1), p(r + .3, y, i), 0x7d7f7c); } }
  for (let i = -14; i <= 14; i += 4) { const a = q(i, 14, 0), c = q(i, 10.4, 0); addStrut(b, [a[0], R + 3.7, a[2]], [c[0], R + 3.7, c[2]], .16, 0x8f918e); addPolyFrustum(b, { cx: c[0], cz: c[2], y0: R, y1: R + 3.3, r0: .3, r1: .3, sides: 10, hex: 0xc4c2ba }); addPolyFrustum(b, { cx: c[0], cz: c[2], y0: R + 3.1, y1: R + 3.6, r0: .32, r1: .55, sides: 10, hex: orange }); addPolyFrustum(b, { cx: a[0], cz: a[2], y0: -LIFT, y1: R + 3.55, r0: .26, r1: .26, sides: 8, hex: 0xb5b2a8 }); } }

addBox(b, -2, 2, -LIFT, -LIFT + 1, 118, 122, tile);
for (const k of b.buckets) for (let i = 0; i < k.pos.length; i += 3) { k.pos[i + 1] += LIFT; k.pos[i + 2] -= SHIFT; }
await finishModel(b, id, { quantum: .004, fine: 1 });
