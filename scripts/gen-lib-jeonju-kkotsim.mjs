// Jeonju Municipal Library Kkotsim, 306 Baekje-daero (opened December 2019):
// one basement and four floors. Plan is the bent building mapped beside the
// ice rink, a 50 by 13.5 m arm and a 29 by 15 m wing, on ground that falls
// 5 m to the south-east so that the basement stands open there. Storey
// heights, materials, windows, doors and the court are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(306, [.62, .5, .32]), id = 'lib-jeonju-kkotsim';
const G = 6.5, F = 6.62, F2 = F + 4.3, F3 = F2 + 3.9, F4 = F3 + 3.9, RF = F4 + 3.9, TOP = RF + .95, B1 = F - 4.1; // pivot ground is y = 6.5
const brick = 0xa79c8b, dark = 0x4a4d4d, conc = 0x9b9a94, wood = 0x8a6243, frame = 0x3f4649, glass = 0x4a6570, white = 0xbdbab0, plum = 0x8c4a4e;
const O1 = [35.2, -14.4], O2 = [-15.3, -14.1], O3 = [-32, 9.9], I3 = [-20, 18.5], I2 = [-6.7, -.8], I1 = [35.2, -.9], RING = [O1, O2, O3, I3, I2, I1];
const wall = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / l, z = (q[1] - p[1]) / l, f = (u, y, d = 0) => [p[0] + x * u - z * d, y, p[1] + z * u + x * d]; f.L = l; return f; };
const sub = (f, o) => (u, y, d) => f(u + o, y, d);
const S1 = wall(I2, I1), S2 = wall(O3, I3), S3 = wall(I3, I2), E = wall(I1, O1), N = wall(O1, O2), W = wall(O2, O3), ALL = [S1, S2, S3, E, N, W];
function back(f, u0, u1, y0, y1, d, hex, holes, o0 = 0) {
  const xs = [...new Set([u0, u1, ...holes.flatMap(o => [o[0], o[1]])])].sort((p, q) => p - q);
  for (let i = 0; i + 1 < xs.length; i++) { const m = (xs[i] + xs[i + 1]) / 2, own = holes.filter(o => m > o[0] && m < o[1]).sort((p, q) => p[2] - q[2]); let y = y0; for (const o of own) { if (o[2] > y) panel(b, f, xs[i], xs[i + 1], y, o[2], d - o0, shade(hex, .8)); y = o[3]; } if (y < y1) panel(b, f, xs[i], xs[i + 1], y, y1, d - o0, shade(hex, .8)); }
}
// Long brick in running bond over a darker bed; skip(u0, u1, y0, y1) leaves openings.
function bond(f, u0, u1, y0, y1, d, hex, { w = 4.3, h = .97, holes = [] } = {}) {
  const ny = Math.max(1, Math.round((y1 - y0) / h)), c = (y1 - y0) / ny;
  // Wall behind, cut round the openings: floor by floor where no opening crosses a floor line.
  const rows = [y0, ...[F2, F3, F4].filter(y => y > y0 && y < y1), y1];
  if (rows.length > 2 && !holes.some(o => rows.some(y => o[2] < y && o[3] > y))) { rows.slice(1).forEach((y, i) => back(f, u0, u1, rows[i], y, d, hex, holes.filter(o => o[2] >= rows[i] && o[3] <= y), i * .002)); }
  else back(f, u0, u1, y0, y1, d, hex, holes);
  for (let j = 0; j < ny; j++) {
    const lo = y0 + j * c + .012, hi = y0 + (j + 1) * c - .012;
    for (let a = u0 - (j % 3) * w / 3; a < u1; a += w) {
      let list = [[Math.max(u0, a) + .012, Math.min(u1, a + w) - .012]];
      for (const o of holes) if (hi > o[2] && lo < o[3]) list = list.flatMap(([p, q]) => q <= o[0] || p >= o[1] ? [[p, q]] : [[p, o[0]], [o[1], q]]);
      for (const [p, q] of list) if (q - p > .1) panel(b, f, p, q, lo, hi, d + .014, jitter(b, hex, .07));
    }
  }
}
// Deep window: reveal, glass, frame bars and a sill.
function win(f, u0, u1, y0, y1, d, { deep = .42, cols = 1, lit = .4, tone = white, rim = true } = {}) {
  const on = b.rng() < lit, i = d - deep;
  panel(b, f, u0, u1, y0, y1, i, on ? 0x84918b : jitter(b, glass, .15), on ? GLOW : 0);
  const R = shade(tone, .8), k0 = .004;
  addQuad(b, f(u0, y0 + k0, i), f(u0, y0 + k0, d - k0), f(u0, y1 - k0, d - k0), f(u0, y1 - k0, i), R); addQuad(b, f(u1, y0 + k0, d - k0), f(u1, y0 + k0, i), f(u1, y1 - k0, i), f(u1, y1 - k0, d - k0), R);
  addQuad(b, f(u0 + k0, y1, d), f(u1 - k0, y1, d), f(u1 - k0, y1, i), f(u0 + k0, y1, i), shade(tone, .65)); addQuad(b, f(u0 + k0, y0, i), f(u1 - k0, y0, i), f(u1 - k0, y0, d), f(u0 + k0, y0, d), tone);
  for (let k = 1; k < cols; k++) { const u = u0 + (u1 - u0) * k / cols; panel(b, f, u - .035, u + .035, y0, y1, i + .04, frame); }
  if (y1 - y0 > 2.2) panel(b, f, u0, u1, y0 + .8, y0 + .87, i + .044, frame);
  if (!rim) return; bar(b, f, u0 - .08, u1 + .08, y0 - .1, y0, d, d + .1, tone); const e = d + .03; panel(b, f, u0 - .08, u0, y0, y1 + .08, e, tone); panel(b, f, u1, u1 + .08, y0, y1 + .08, e, tone); panel(b, f, u0, u1, y1, y1 + .08, e, tone);
}
const books = (f, u0, u1, lines, seed) => { // upright windows of uneven width, like spines on a shelf
  const out = []; for (let r = 0; r < lines.length; r++) { let u = u0 + .6 + (seed + r * 1.7) % 1.6; const y = lines[r]; let k = seed + r * 5; while (u < u1 - 1.4) { const w = [.75, 1.5, .95, 2.3, .75, 1.2][k % 6]; if (u + w > u1 - .5) break; out.push([u, u + w, y + [.75, .55, .95, .55, .75, 1.05][k % 6], y + 3.25]); u += w + [1, 1.5, .9, 1.9, 1.1][k % 5]; k++; } } return out; };
const slab = (ring, y, hex, up = true) => { for (const [a, c, e] of [[0, 1, 4], [0, 4, 5], [1, 2, 4], [2, 3, 4]]) { const [p, q, r] = [a, c, e].map(i => [ring[i][0], y, ring[i][1]]); const flip = ((q[0] - p[0]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[0] - p[0]) > 0) === up; addTri(b, p, ...(flip ? [r, q] : [q, r]), hex); } };

// Upper floors: brick with book windows. The south arm keeps a glazed reading room.
const top = F2 - .1;
{ // S1: colonnade below, reading room of two storeys behind upright timber fins, bricks above.
  const f = S1, L = f.L, a = 5.2, c = 33.4;
  const hs = [[a, c, F2 + .35, F4 - .25], ...books(f, 0, L, [F4], 2), [35.2, 36.4, F2 + .7, F2 + 3.2], [38, 40.3, F2 + .7, F2 + 3.2], [35.8, 38.1, F3 + .7, F3 + 3.2], [39.4, 40.6, F3 + .7, F3 + 3.2], [1.6, 3.1, F2 + .7, F2 + 3.2], [2.3, 3.8, F3 + .7, F3 + 3.2]];
  bond(f, 0, L, top, TOP, 0, brick, { holes: hs }); hs.slice(1).forEach(h => win(f, ...h, 0, { cols: h[1] - h[0] > 1.4 ? 2 : 1 }));
  curtainWall(b, f, a, c, F2 + .35, F4 - .25, { cols: 10, rows: 2, glass, frame, lit: .42, d: -.7, bar: .06, depth: .12 });
  for (const [y, h] of [[F2 + .2, .15], [F4 - .25, .15]]) bar(b, f, a - .15, c + .15, y, y + h, -.7, .5, white); for (const u of [a - .15, c]) bar(b, f, u, u + .15, F2 + .35, F4 - .25, -.7, .5, white);
  for (let i = 1; i < 32; i++) { const u = a + (c - a) * i / 32; bar(b, f, u - .045, u + .045, F2 + .35, F4 - .25, .08, .4, jitter(b, wood, .14)); }
  bar(b, f, a, c, F3 - .12, F3 + .12, -.65, .06, white);
  // ground floor: glass set back 2.4 m behind round columns
  curtainWall(b, f, 0, L - .3, F, top, { cols: 14, rows: 1, glass, frame, lit: .6, d: -2.4, bar: .07, depth: .14 });
  bar(b, f, 0, L, F + 2.75, F + 2.85, -2.4, -2.2, frame);
  addQuad(b, f(0, top, -2.4), f(L, top, -2.4), f(L, top, 0), f(0, top, 0), shade(wood, 1.25));
  for (let i = 0; i < 7; i++) { const [x, , z] = f(4 + i * 6.05, 0, -.5); addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: top, r0: .26, r1: .26, sides: 12, hex: conc, capTop: false }); }
  for (let i = 0; i < 12; i++) { const p = f(3 + i * 3.2, 0, -1.3); addBox(b, p[0] - .5, p[0] + .5, top - .05, top - .01, p[2] - .05, p[2] + .05, 0xffe9c6, GLOW, { bottom: true, top: false }); }
}
{ // S3: entrance side of the wing.
  const f = S3, L = f.L, hs = books(f, .6, L - .4, [F2, F3, F4], 1); bond(f, 0, L, top, TOP, 0, brick, { holes: hs }); hs.forEach(h => win(f, ...h, 0, { cols: h[1] - h[0] > 1.4 ? 2 : 1 }));
  curtainWall(b, f, .5, L - .3, F, top, { cols: 11, rows: 1, glass, frame, lit: .7, d: -.5, bar: .07, depth: .14 }); addQuad(b, f(0, top, -.5), f(L, top, -.5), f(L, top, 0), f(0, top, 0), conc); bar(b, f, 0, .5, F, top, -.5, .02, conc);
  // timber draught lobby with sliding doors, canopy
  const m = 13.2; bar(b, f, m - 2.6, m + 2.6, F, F + 3.05, -.5, 1.5, wood); panel(b, f, m - 2.2, m + 2.2, F + .05, F + 2.65, 1.51, frame);
  for (let i = 0; i < 4; i++) panel(b, f, m - 2.1 + i * 1.06, m - 1.12 + i * 1.06, F + .12, F + 2.55, 1.525, 0x8ba0a2, GLOW); for (const e of BOTH) bar(b, f, m + e * .12 - .02, m + e * .12 + .02, F + .9, F + 1.5, 1.92, 1.59, 0xb4b7b2);
  bar(b, f, 1.2, L - .6, F + 3.1, F + 3.42, -.3, 3.6, white); for (const u of [3.2, 8.8, 17.6, L - 1.8]) { const [x, , z] = f(u, 0, 3.2); addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: F + 3.1, r0: .09, r1: .09, sides: 10, hex: frame }); }
  for (const u of [6, 13.2, 20]) panel(b, (p, y, d) => { const q = f(p, F + 3.09, y); return q; }, u - .8, u + .8, 2, 1.88, 0, 0xffe9c6, GLOW);
  signText(b, f, '전주시립도서관', m - 1.5, F + 3.5, .62, { d: 3.45, hex: 0x3b3f40, gap: .3 });
}
// S2: end wall towards Baekje-daero with the big name; W, N, E.
{ const f = S2, L = f.L, hs = [[1.3, 4.6, F2 + .6, F4 - .4], [11.2, 13.2, F3 + .6, F3 + 3.2]]; bond(f, 0, L, 0, TOP, 0, brick, { holes: [...hs, [1.3, 13.2, F + .5, F + 3.3]] }); win(f, ...hs[0], 0, { cols: 2, lit: 1 }); win(f, ...hs[1], 0); win(f, 1.3, 13.2, F + .5, F + 3.3, 0, { cols: 6, lit: 1 });
  signText(b, f, '꽃심', 10.6, F4 + .75, 2.2, { d: .1, hex: 0x8c3f42, gap: .14, bucket: GLOW, w: .13 }); signText(b, f, '전주시립도서관', 9.15, F3 + 4.0 - .2, .62, { d: .1, hex: 0x3b3f40, gap: .2 }); }
for (const [f, seed, y0] of [[W, 3, 0], [N, 4, 0], [E, 0, 0]]) {
  const L = f.L, low = f === E ? [] : books(f, .5, L - .5, [F], seed + 2), hs = [...low, ...books(f, .5, L - .5, [F2, F3, F4], seed)];
  if (f === N) { hs.push([43, 46.5, F, F + 2.6]); for (let i = low.length; i--;) if (hs[i][1] > 42) hs.splice(i, 1); }
  if (f === E) hs.push([1.6, 11.8, F + .4, F + 3.2], [2, 5.2, B1 + .7, B1 + 3.2], [7.2, 11.4, B1 + .7, B1 + 3.2]);
  bond(f, 0, L, y0, TOP, 0, brick, { holes: hs, w: 4.6, h: .98 }); hs.forEach(h => win(f, ...h, 0, { cols: h[1] - h[0] > 3.5 ? 4 : h[1] - h[0] > 1.4 ? 2 : 1, rim: f !== N, lit: .3 }));
  if (f === N) { bar(b, f, 42.4, 47.1, F + 2.75, F + 2.95, 0, 1.9, white); signText(b, f, '후문', 44.75, F + 3.05, .4, { d: 1.7, hex: 0x3b3f40, gap: .4 }); }
}
// Basement front, open to the lower garden: glass doors and windows in dark concrete.
{ const f = S1, L = f.L, hs = [[14.5, 18.7, B1 + .1, B1 + 3], [20.5, 24.7, B1 + .1, B1 + 3], [26.5, 30.7, B1 + .7, B1 + 3], [32.5, 36.7, B1 + .7, B1 + 3], [38, 41, B1 + .7, B1 + 3]];
  bond(f, 0, L, 0, F - .3, 0, conc, { holes: hs, w: 3.6, h: .98 }); hs.forEach(h => win(f, ...h, 0, { cols: 4, lit: .5 })); bar(b, f, 0, L, F - .32, F + .02, -2.4, .12, white);
  handrail(b, [f(13, F, -.1), f(L - .1, F, -.1)], { h: 1.1, rails: 4, step: 2, r: .022, hex: frame });
  addQuad(b, f(0, F, .1), f(L, F, .1), f(L, F, -2.4), f(0, F, -2.4), 0x8f8b82); }
// Roof: gravel, parapet cap and inner face, plant, skylights, solar panels.
slab(RING, RF + .1, 0x7a7972);
for (const f of ALL) { bar(b, f, -.05, f.L + .05, TOP, TOP + .07, -.35, .07, frame); addQuad(b, f(f.L, RF, -.3), f(0, RF, -.3), f(0, TOP, -.3), f(f.L, TOP, -.3), shade(brick, .7)); }
for (let y = .15; y < 1.75; y += .3) for (const z of [-11.4, -5.6]) addBox(b, 18, 29, RF + y, RF + y + .19, z - .04, z + .04, 0x858a8a); for (const x of [18, 29]) for (let y = .15; y < 1.75; y += .3) addBox(b, x - .04, x + .04, RF + y, RF + y + .19, -11.4, -5.6, 0x858a8a);
for (const x of [20.4, 23.5, 26.6]) { addBox(b, x - 1.1, x + 1.1, RF + .2, RF + 1.5, -10, -7, 0x989c99); addPolyFrustum(b, { cx: x, cz: -8.5, y0: RF + 1.5, y1: RF + 1.68, r0: .8, r1: .8, sides: 10, hex: 0x5d6567 }); }
for (let k = 0; k < 4; k++) { const x = -3 + k * 4.6; addBox(b, x, x + 3, RF, RF + .5, -11.5, -8.5, white); addBox(b, x + .15, x + 2.85, RF + .5, RF + .54, -11.35, -8.65, 0x6d8892, k % 2 ? GLOW : 0); }
for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) { const x = -4 + k * 2.8, z = -3.2 - r * 2.3; addQuad(b, [x, RF + .35, z], [x + 2.6, RF + .35, z], [x + 2.6, RF + 1.05, z - 1.5], [x, RF + 1.05, z - 1.5], 0x2c3a4b); addQuad(b, [x + 2.6, RF + .1, z - 1.52], [x, RF + .1, z - 1.52], [x, RF + 1.04, z - 1.52], [x + 2.6, RF + 1.04, z - 1.52], 0x777c7c); }
addBox(b, -17, -11.5, RF, RF + 3, -7.5, -2.5, conc); addBox(b, -17.15, -11.35, RF + 3, RF + 3.15, -7.65, -2.35, frame);

// Entrance court in the elbow, at floor level; steps lead down to the garden.
const Q = [[-20, 18.5], [-9.5, 21], [7, 15], [7, -.8], [-6.7, -.8]], hub = [-6, 8];
for (let i = 0; i < 5; i++) { const p = Q[i], q = Q[(i + 1) % 5]; addTri(b, [p[0], F - .04, p[1]], [q[0], F - .04, q[1]], [hub[0], F - .04, hub[1]], 0x77736b); if (i < 3) { const f = wall(p, q); bond(f, 0, f.L, 0, F - .2, 0, conc, { w: 3.6, h: .98 }); bar(b, f, 0, f.L, F - .22, F + .02, -.4, .06, white); } }
for (let i = 0; i < 14; i++) for (let j = 0; j < 12; j++) { const x = -19.3 + i * 1.95, z = -.6 + j * 1.95, ok = p => { let c = false; for (let a = 0, e = 4; a < 5; e = a++) if ((Q[a][1] > p[1]) !== (Q[e][1] > p[1]) && p[0] < (Q[e][0] - Q[a][0]) * (p[1] - Q[a][1]) / (Q[e][1] - Q[a][1]) + Q[a][0]) c = !c; return c; }; if ([[x, z], [x + 1.92, z], [x, z + 1.92], [x + 1.92, z + 1.92]].every(ok)) addQuad(b, [x, F, z + 1.92], [x + 1.92, F, z + 1.92], [x + 1.92, F, z], [x, F, z], jitter(b, (i + j) % 5 ? 0x9b968c : 0x857f76, .06)); }
for (let k = 0; k < 14; k++) addBox(b, 7 + k * .34, 7 + (k + 1) * .34 + .02, 0, F - (k + 1) * .165, 1.6, 6.4, shade(0x98948a, k % 2 ? 1.05 : .95));
for (const z of [1.7, 6.3]) handrail(b, [[7, F, z], [11.7, F - 2.3, z]], { h: .95, rails: 2, step: 1.7, hex: frame });
handrail(b, [[7 - .15, F, 6.5], [7 - .15, F, 14.8], [-9.4, F, 20.75], [-12.2, F, 20.1]], { h: 1.1, rails: 4, step: 2.2, r: .022, hex: frame });
let seed = 2;
for (const [x, z] of [[2.8, 12.4], [-4.5, 15.2]]) { addBox(b, x - 1.9, x + 1.9, F, F + .48, z - .9, z + .9, conc); for (let k = 0; k < 5; k++) addBlob(b, { x: x - 1.4 + k * .7, y: F + .66, z: z + (k % 2 - .5) * .5, rx: .47, ry: .36, rz: .45, midHex: k % 2 ? 0x424c37 : 0x55543d, jit: .3, seed: seed += 3 }); for (let k = 0; k < 3; k++) addBox(b, x - 1.8, x + 1.8, F + .42, F + .47, z - 1.45 + k * .18, z - 1.31 + k * .18, wood); for (const e of BOTH) addBox(b, x + e * 1.5 - .05, x + e * 1.5 + .05, F, F + .42, z - 1.42, z - .95, frame); }
for (const [x, z] of [[-11.5, 17.6], [5.2, 9]]) { addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: F + 3.8, r0: .07, r1: .05, sides: 8, hex: frame }); addBox(b, x - .5, x + .1, F + 3.8, F + 3.9, z - .12, z + .12, frame); addBox(b, x - .46, x - .1, F + 3.75, F + 3.8, z - .1, z + .1, 0xffe9c6, GLOW, { bottom: true }); }
{ const f = sub(wall([-17, 19.12], [-12.4, 20.2]), 0); bar(b, f, 0, 4.7, F, F + 1.25, -.35, 0, 0x5c5f5e); signText(b, f, '꽃심도서관', 2.2, F + .4, .58, { d: .02, hex: 0xd8d2c2, gap: .18 }); }
{ const f = wallFrame('front', -.2, 0, 0); for (let k = 0; k < 4; k++) { const x = 1.2 + k * 1.1; bar(b, f, x, x + .05, F, F + .8, .3, .34, 0x9aa0a0); bar(b, f, x, x + .05, F + .76, F + .8, .3, .95, 0x9aa0a0); bar(b, f, x, x + .05, F, F + .8, .91, .95, 0x9aa0a0); } }
await finishModel(b, id, { fine: 1, quantum: .002 });
