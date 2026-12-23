// International Convention Center Jeju, Jungmun. Published descriptions give a
// large oval of glass walls joined to a smaller round glass building with the
// restaurant and cafe, seven storeys and a 15,218 sq m building area. The plan
// follows the building record in public/korea at 33.2414 N, 126.4249 E (35 m
// high): an egg-shaped curve cut by a 116 m straight front to the south-east.
// Storey heights, roof form, columns, entrance, planting are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, mulberry32, panel, paving, shade, startModel, steps } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(2003, [.6, .55, .43]), id = 'civic-jeju-icc';
const F = 3.6, H = 5.1, E = F + 4 * H, T = E + 1.6, UP = T + 6.6, TOP = 36.5;   // hall floor, storey, eaves, roof edge, upper drum, top
const white = 0xc3c7c6, alu = 0xa5adb0, dark = 0x434c51, glass = 0x476676, sea = 0x3f6379, basalt = 0x55565a, metal = 0x959ea2, stone = 0x8d8a83;

const wall = (p, q) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ex = (q[0] - p[0]) / l, ez = (q[1] - p[1]) / l;
  const f = (u, y, d = 0) => [p[0] + ex * u - ez * d, y, p[1] + ez * u + ex * d];
  f.L = l;
  return f;
};
const pane = (f, u0, u1, y0, y1, d, lit = .2, hex = glass) => { const on = b.rng() < lit; panel(b, f, u0, u1, y0, y1, d, on ? shade(0x64828e, .9 + b.rng() * .2) : jitter(b, hex, .13), on ? GLOW : 0); };

// The curved wall, clockwise from the east end of the straight front to its west end.
const KEY = [[10.7, 35.9], [27.5, 13], [38, -13], [41, -36], [32, -58], [10, -73.5], [-16, -77], [-43, -71.5], [-72, -56.5], [-93, -34], [-104, -9], [-107, 14], [-105.6, 35.9]];
const curve = [];
{ const at = i => KEY[Math.max(0, Math.min(KEY.length - 1, i))], fine = [];
  for (let i = 0; i < KEY.length - 1; i++) for (let k = 0; k < 24; k++) { const t = k / 24, [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; fine.push([0, 1].map(e => .5 * (2 * p1[e] + (p2[e] - p0[e]) * t + (2 * p0[e] - 5 * p1[e] + 4 * p2[e] - p3[e]) * t * t + (3 * p1[e] - p0[e] - 3 * p2[e] + p3[e]) * t ** 3))); }
  fine.push(KEY.at(-1)); const len = [0]; for (let i = 1; i < fine.length; i++) len.push(len[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const N = 84; for (let i = 0, j = 0; i <= N; i++) { const s = len.at(-1) * i / N; while (j < len.length - 2 && len[j + 1] < s) j++; const t = (s - len[j]) / (len[j + 1] - len[j]); curve.push([0, 1].map(e => fine[j][e] + (fine[j + 1][e] - fine[j][e]) * t)); } }
const N = curve.length - 1, XW = -105.6, XE = 10.7, ZF = 35.9, CX = -44, CZ = -17;
const grow = ([x, z], k) => { const l = Math.hypot(x - CX, z - CZ); return [x + (x - CX) / l * k, z + (z - CZ) / l * k]; };
const slab = (pts, y0, y1, k0, k1, hex) => { for (let i = 0; i < pts.length - 1; i++) { const [p, q] = [pts[i], pts[i + 1]], [a, c] = [grow(p, k0), grow(q, k0)], [e, g] = [grow(p, k1), grow(q, k1)];
  addQuad(b, [e[0], y0, e[1]], [g[0], y0, g[1]], [g[0], y1, g[1]], [e[0], y1, e[1]], hex); addQuad(b, [a[0], y1, a[1]], [e[0], y1, e[1]], [g[0], y1, g[1]], [c[0], y1, c[1]], hex); addQuad(b, [e[0], y0, e[1]], [a[0], y0, a[1]], [c[0], y0, c[1]], [g[0], y0, g[1]], shade(hex, .8)); } };

// 1. Glass oval: four tall storeys between white rings.
for (let i = 0; i < N; i++) {
  const f = wall(curve[i], curve[i + 1]), L = f.L;
  panel(b, f, 0, L, 0, F + .5, .12, basalt);
  panel(b, f, 0, L, F, E, -.06, sea);
  for (let j = 0; j < 4; j++) { const y = F + j * H; pane(f, .06, L - .06, y + .55, y + H * .56, .02, j ? .12 : .3, sea); pane(f, .06, L - .06, y + H * .56 + .06, y + H, .02, .12, sea); }
  panel(b, f, L / 2 - .035, L / 2 + .035, F + .5, E, .06, alu);
  bar(b, f, -.06, .06, F + .5, E, 0, i % 4 ? .18 : .34, i % 4 ? alu : white);
}
for (let j = 1; j < 4; j++) slab(curve, F + j * H - .05, F + j * H + .5, 0, .42, white);
slab(curve, F + .3, F + .55, 0, .5, stone);
// Slender columns under the oversailing roof edge.
for (let i = 4; i < N; i += 6) { const [x, z] = grow(curve[i], 2.3); addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: E, r0: .34, r1: .28, sides: 10, hex: white, capTop: false }); }

// 2. Straight front to the plaza: a glass lobby behind tall columns.
const front = wall([XW, ZF], [XE, ZF]), W = XE - XW, IN = -3.2, n = 14, w = W / n;
panel(b, front, 0, W, 0, F, 0, basalt);
addQuad(b, front(0, F, 0), front(W, F, 0), front(W, F, IN), front(0, F, IN), stone);
panel(b, front, 0, W, F, E, IN - .06, sea);
const cols = 42, cw = W / cols;
for (let i = 0; i < cols; i++) for (let j = 0; j < 4; j++) { const y = F + j * H; pane(front, i * cw + .05, (i + 1) * cw - .05, y + (j ? .5 : .1), y + H * .58, IN, j ? .2 : .45, sea); pane(front, i * cw + .05, (i + 1) * cw - .05, y + H * .58 + .06, y + H, IN, .2, sea); }
for (let i = 0; i <= cols; i++) bar(b, front, i * cw - .05, i * cw + .05, F, E, IN, IN + (i % 3 ? .12 : .4), i % 3 ? alu : white);
for (let i = 0; i < cols; i++) panel(b, front, (i + .5) * cw - .035, (i + .5) * cw + .035, F, E, IN + .06, alu);
for (let j = 1; j < 4; j++) bar(b, front, 0, W, F + j * H - .1, F + j * H + .5, IN, IN + .5, white);
for (let i = 0; i <= n; i++) { const x = XW + .6 + i * (W - 1.2) / n; addPolyFrustum(b, { cx: x, cz: ZF - .5, y0: F, y1: E, r0: .46, r1: .4, sides: 12, hex: white, capTop: false }); addPolyFrustum(b, { cx: x, cz: ZF - .5, y0: F, y1: F + .4, r0: .66, r1: .62, sides: 12, hex: stone }); }
for (const [p, q] of [[[XW, ZF + IN], [XW, ZF]], [[XE, ZF], [XE, ZF + IN]]]) { const f = wall(p, q); panel(b, f, 0, f.L, E - .7, E, 0, white); }

// 3. Roof edge, then a set-back upper drum over the main hall and a shallow metal shell.
const ring = [...curve, ...Array.from({ length: 12 }, (_, i) => [XW + W * (i + 1) / 12, ZF])];
slab(ring, E, T, -.8, 3.4, white); slab(ring, E + .5, E + .72, 3.35, 3.46, shade(metal, .75));
for (let i = 0; i < ring.length - 1; i++) { const [p, q, a, c] = [grow(ring[i], 3.4), grow(ring[i + 1], 3.4), grow(ring[i], -1), grow(ring[i + 1], -1)]; addQuad(b, [p[0], E + .01, p[1]], [a[0], E + .01, a[1]], [c[0], E + .01, c[1]], [q[0], E + .01, q[1]], 0xaeb1ac);
  if (i % 3 === 1) { const m = grow([(ring[i][0] + ring[i + 1][0]) / 2, (ring[i][1] + ring[i + 1][1]) / 2], 1.5); addBox(b, m[0] - .3, m[0] + .3, E - .05, E, m[1] - .3, m[1] + .3, 0xffe9c6, GLOW, { bottom: true, top: false }); } }
const M = 48, UX = -42, UZ = -17, UA = 55, UB = 37, ell = (i, k = 1, o = 0) => { const a = -i / M * 6.2832; return [UX + Math.cos(a) * (UA * k + o), UZ + Math.sin(a) * (UB * k + o)]; };
for (let i = 0; i < ring.length - 1; i++) { const near = p => { const a = Math.atan2((p[1] - UZ) / UB, (p[0] - UX) / UA); return [UX + Math.cos(a) * UA, UZ + Math.sin(a) * UB]; }, [p, q] = [grow(ring[i], 3.4), grow(ring[i + 1], 3.4)], [a, c] = [near(p), near(q)]; addQuad(b, [p[0], T, p[1]], [q[0], T, q[1]], [c[0], T + 1.4, c[1]], [a[0], T + 1.4, a[1]], jitter(b, metal, .04)); }
for (let i = 0; i < M; i++) {
  const f = wall(ell(i), ell(i + 1)), L = f.L;
  panel(b, f, 0, L, T, UP, 0, 0x8f999d); pane(f, .1, L - .1, T + 2.6, UP - 1, .04, .3, sea); bar(b, f, -.14, .14, T, UP, 0, .5, white);
  const [p, q, a, c] = [ell(i, 1, 2.2), ell(i + 1, 1, 2.2), ell(i, 1, -.2), ell(i + 1, 1, -.2)];
  addQuad(b, [p[0], UP, p[1]], [q[0], UP, q[1]], [q[0], UP + .7, q[1]], [p[0], UP + .7, p[1]], white); addQuad(b, [p[0], UP, p[1]], [a[0], UP, a[1]], [c[0], UP, c[1]], [q[0], UP, q[1]], 0xaeb1ac);
  const prof = [[1, UP + .7, 2.2], [.8, UP + 2.35, 0], [.52, UP + 3.75, 0], [.2, TOP - .25, 0]];
  for (let k = 0; k < 3; k++) { const [A, B, C, D] = [ell(i, prof[k][0], prof[k][2]), ell(i + 1, prof[k][0], prof[k][2]), ell(i + 1, prof[k + 1][0], prof[k + 1][2]), ell(i, prof[k + 1][0], prof[k + 1][2])]; addQuad(b, [A[0], prof[k][1], A[1]], [B[0], prof[k][1], B[1]], [C[0], prof[k + 1][1], C[1]], [D[0], prof[k + 1][1], D[1]], shade(metal, i % 2 ? 1.05 : .97));
    if (i % 2 === 0) addStrut(b, [A[0], prof[k][1] + .05, A[1]], [D[0], prof[k + 1][1] + .05, D[1]], .13, white); }
  const [r, s] = [ell(i, .2), ell(i + 1, .2)]; addQuad(b, [r[0], TOP - .7, r[1]], [s[0], TOP - .7, s[1]], [s[0], TOP, s[1]], [r[0], TOP, r[1]], dark); addTri(b, [r[0], TOP, r[1]], [s[0], TOP, s[1]], [UX, TOP, UZ], alu);
}

// 4. Round glass pavilion at the west corner, on its own basalt base.
const PX = -114.5, PZ = 4, PR = 13.2, K = 28, PT = F + 11.6, rim = (i, r) => { const a = -i / K * 6.2832; return [PX + Math.cos(a) * r, PZ + Math.sin(a) * r]; };
for (let i = 0; i < K; i++) {
  const f = wall(rim(i, PR), rim(i + 1, PR)), L = f.L; panel(b, f, 0, L, 0, F + .5, .1, basalt); panel(b, f, 0, L, F, PT, -.06, glass);
  for (let j = 0; j < 4; j++) pane(f, .05, L - .05, F + .55 + j * 2.75, F + 3.2 + j * 2.75, .02, .4); bar(b, f, -.07, .07, F + .5, PT, 0, .24, white);
  if (i % 4 === 0) { const [x, z] = rim(i, PR + 1.5); addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: PT, r0: .24, r1: .2, sides: 8, hex: white, capTop: false }); }
  for (const [y0, y1, r] of [[F + 5.4, F + 6, PR + .5], [PT, PT + .8, PR + 2.4]]) { const [p, q, a, c] = [rim(i, r), rim(i + 1, r), rim(i, PR - .3), rim(i + 1, PR - .3)]; addQuad(b, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], white); addQuad(b, [p[0], y0, p[1]], [a[0], y0, a[1]], [c[0], y0, c[1]], [q[0], y0, q[1]], 0xaeb1ac); addQuad(b, [p[0], y1, p[1]], [q[0], y1, q[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], alu); }
  const [p, q, a, c] = [rim(i, PR + 2.4), rim(i + 1, PR + 2.4), rim(i, 3), rim(i + 1, 3)]; addQuad(b, [p[0], PT + .8, p[1]], [q[0], PT + .8, q[1]], [c[0], PT + 3.4, c[1]], [a[0], PT + 3.4, a[1]], shade(metal, i % 2 ? 1.06 : .95)); addTri(b, [a[0], PT + 3.4, a[1]], [c[0], PT + 3.4, c[1]], [PX, PT + 3.9, PZ], alu);
}

// 5. Main entrance: canopy, doors, stair and plaza.
const C = -47, D = ZF + 7.6;
const cf = wall([C - 13, D], [C + 13, D]);
bar(b, cf, 0, 26, F + 4.5, F + 5.1, -11, 0, white); addQuad(b, cf(0, F + 4.5, -11), cf(26, F + 4.5, -11), cf(26, F + 4.5, 0), cf(0, F + 4.5, 0), 0xaeb1ac); panel(b, cf, .3, 25.7, F + 4.62, F + 4.72, .02, 0xffe6bd, GLOW);
for (let i = 0; i < 6; i++) for (const z of [-2, -5.5]) addBox(b, C - 11 + i * 4.4 - .3, C - 11 + i * 4.4 + .3, F + 4.44, F + 4.5, D + z - .3, D + z + .3, 0xffe9c6, GLOW, { bottom: true, top: false });
for (const s of BOTH) for (const x of [11.4, 4.2]) { addPolyFrustum(b, { cx: C + s * x, cz: D - 1.2, y0: F, y1: F + 4.5, r0: .24, r1: .24, sides: 12, hex: white, capTop: false }); addStrut(b, [C + s * x, F + 5.1, D - 1], [C + s * x, F + 9.4, ZF - .1], .07, alu); }
const door = wall([C - 9.2, ZF + IN], [C + 9.2, ZF + IN]);
bar(b, door, 0, 18.4, F + 2.9, F + 3.3, .02, .9, dark);
for (let i = 0; i < 8; i++) { const u = i * 2.3; bar(b, door, u - .07, u + .07, F, F + 2.9, .02, .7, dark); panel(b, door, u + .1, u + 2.2, F + .06, F + 2.86, .3, i % 3 === 1 ? 0x93a5a6 : 0x5d7986, i % 3 === 1 ? GLOW : 0); bar(b, door, u + (i % 2 ? .24 : 1.98), u + (i % 2 ? .3 : 2.04), F + .9, F + 1.8, .3, .38, alu); }
bar(b, door, 18.33, 18.47, F, F + 2.9, .02, .7, dark);
addBox(b, C - 24, C + 24, 0, F, ZF, D + .6, stone); paving(b, C - 24, C + 24, ZF + .1, D + .5, F + .02, { size: 1.9, hex: 0x99958c, bed: false });
steps(b, { u: C, w: 26, edge: D + .6, y0: F - 1.1, y1: F, n: 6, tread: .36, hex: 0x8b8a86, base: 0 });
for (const s of BOTH) { handrail(b, [[C + s * 6.5, F, D + .6], [C + s * 6.5, F - 1, D + 2.8]], { h: .95, step: 1.2, rails: 2 }); handrail(b, [[C + s * 13.8, F, D + .4], [C + s * 23.8, F, D + .4]], { h: 1.05, step: 2, rails: 3 }); }
// North entrance on the curve, facing the road.
{ const f = wall(curve[33], curve[36]), L = f.L; bar(b, f, -1, L + 1, F + 3.9, F + 4.4, 0, 5.2, white); addQuad(b, f(-1, F + 3.9, 0), f(L + 1, F + 3.9, 0), f(L + 1, F + 3.9, 5.2), f(-1, F + 3.9, 5.2), 0xaeb1ac); for (const u of [0, L]) { const [x, , z] = f(u, 0, 4.4); addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: F + 3.9, r0: .2, r1: .2, sides: 10, hex: white, capTop: false }); }
  bar(b, f, L / 2 - 4.2, L / 2 + 4.2, F + .1, F + 3, .3, .8, dark); for (let k = 0; k < 4; k++) panel(b, f, L / 2 - 4 + k * 2, L / 2 - 2.15 + k * 2, F + .2, F + 2.8, .82, k % 3 ? 0x93a5a6 : 0x5d7986, k % 3 ? GLOW : 0); bar(b, f, -1, L + 1, 0, F + .1, 0, 5.4, stone); }

// Fan palms, basalt planters and lamps along the front.
function palm(x, z, y, h, seed) {
  const r = mulberry32(seed), lean = (r() - .5) * .5, top = [x + lean, y + h, z];
  for (let k = 0; k < 3; k++) { const p = t => [x + lean * t * t, y + h * t, z]; addStrut(b, p(k / 3), p((k + 1) / 3 + .01), .24 - k * .035, shade(0x75695a, .9 + k * .08)); }
  addPolyFrustum(b, { cx: top[0], cz: z, y0: y + h - 1, y1: y + h + .1, r0: .34, r1: .5, sides: 6, hex: 0x7d6a48 });
  for (let i = 0; i < 19; i++) { const a = i * 2.4 + r() * .3, up = .75 - (i / 19) * 1.7, l = 1.7 + r() * .5, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]], m = [top[0] + d[0] * l * .55, top[1] + up * l * .55 + .25, z + d[1] * l * .55], e = [top[0] + d[0] * l, top[1] + up * l - .25, z + d[1] * l], hex = jitter(b, up > 0 ? 0x5a6f3e : 0x4f6138, .15);
    const o = [top[0] + d[0] * .12, top[1] + i * .006, z + d[1] * .12], q = [o, [m[0] + n[0] * .4, m[1] - .12, m[2] + n[1] * .4], e, [m[0] - n[0] * .4, m[1] - .12, m[2] - n[1] * .4]]; addTri(b, q[0], q[1], q[2], hex); addTri(b, q[0], q[2], q[3], hex); addTri(b, q[0], q[2], q[1], 0x5c6d3c); addTri(b, q[0], q[3], q[2], 0x5c6d3c); }
}
let seed = 5;
for (const s of BOTH) {
  const x0 = C + s * 41, w2 = 14.5; addBox(b, x0 - w2, x0 + w2, 0, F + .35, ZF + 1.8, ZF + 6.2, basalt); addBox(b, x0 - w2 - .1, x0 + w2 + .1, F + .35, F + .48, ZF + 1.7, ZF + 6.3, 0x6e6d6b); addBox(b, x0 - w2 + .4, x0 + w2 - .4, F + .48, F + .53, ZF + 2.2, ZF + 5.8, 0x4d5a37);
  for (let k = 0; k < 4; k++) palm(x0 - 11.4 + k * 7.6, ZF + 4 + (k % 2 ? .6 : -.5), F + .5, 7.4 + (k * 37 % 5) * .35, seed += 11);
  for (let k = 0; k < 8; k++) addBlob(b, { x: x0 - 12.8 + k * 3.6, y: F + .8, z: ZF + 4.6 - (k % 3) * .7, rx: 1, ry: .55, rz: .8, midHex: k % 2 ? 0x4c613f : 0x5c7044, jit: .3, sub: 0, seed: seed += 3 });
  for (const u of [16.5, 22.5]) { const x = C + s * u; addPolyFrustum(b, { cx: x, cz: D - .3, y0: F, y1: F + 4.6, r0: .09, r1: .06, sides: 8, hex: dark }); addPolyFrustum(b, { cx: x, cz: D - .3, y0: F + 4.6, y1: F + 5, r0: .2, r1: .26, sides: 8, hex: 0xffe9c6, bucket: GLOW }); }
}
await finishModel(b, id, { quantum: .004, fine: 2.15 });
