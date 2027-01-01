// Yi Sun-sin Marina, Ungcheon, Yeosu: the bent three storey clubhouse on its
// mapped outline, a slim S-curve about 47 m long. Aerial views show a green
// flat roof with a white pergola frame over the balconies along the front, a
// green-roofed stair core behind, and boats laid up in rows parallel to it.
// The building register gives floor areas of 255, 367 and 371 square metres on
// a 456 square metre outline, so the ground floor is partly open under the
// upper floors. Which part is open, storey heights, cladding, the lift and the
// places of the boats are estimates.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2016, [.62, .56, .42]), id = 'marina-yeosu-ungcheon', rnd = (a, c) => a + (c - a) * b.rng();
const G = 1.5, Q = G + .22, L2 = Q + 4, L3 = L2 + 3.7, RF = L3 + 3.8;
const white = 0xbdbdb6, grey = 0x8b9091, dark = 0x3e474c, frame = 0x5f6a70, glass = 0x46626f, steel = 0x858d91;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
// Wall frame from p to q with the outside on the right hand of travel seen from above.
const seg = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, f = (u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[1] + uz * u + ux * d]; f.l = l; return f; };

// Front (yard) and back (canal) edges of the mapped outline as smooth curves,
// west to east. The west end tapers. The glass stands W behind the front edge.
const N = 11, W = 2.5, X = Array.from({ length: N + 1 }, (_, i) => -23.5 + i * 46.9 / N);
const smooth = pts => x => { let i = pts.findIndex(p => p[0] > x); i = i < 1 ? (i ? pts.length - 1 : 1) : i; const p = pts[i - 1], q = pts[i], m = k => k <= 0 || k >= pts.length - 1 ? 0 : (pts[k + 1][1] - pts[k - 1][1]) / (pts[k + 1][0] - pts[k - 1][0]), h = q[0] - p[0], t = Math.min(1, Math.max(0, (x - p[0]) / h)), u = t * t, v = u * t; return (2 * v - 3 * u + 1) * p[1] + (v - 2 * u + t) * h * m(i - 1) + (3 * u - 2 * v) * q[1] + (v - u) * h * m(i); };
const fz = smooth([[-23.5, 8.2], [-15, 7.2], [-8, 4.9], [-1.4, 2.3], [6, 1.6], [23.4, 2.3]]), bz = smooth([[-23.5, 2.4], [-17, .6], [-10, -3.2], [-4, -6.6], [3, -8.8], [23.4, -8.3]]);
const F = X.map(x => [x, fz(x)]), I = X.map(x => [x, fz(x) - W]), B = X.map(x => [x, bz(x)]);
const strip = (f, r, y0, y1, hex, top = hex, under = shade(hex, .7)) => { // plate between two curves
  const P = (v, y) => [v[0], y, v[1]];
  for (let i = 0; i < N; i++) { const a = f[i], c = f[i + 1], d = r[i + 1], e = r[i];
    addQuad(b, P(a, y1), P(c, y1), P(d, y1), P(e, y1), top); addQuad(b, P(e, y0), P(d, y0), P(c, y0), P(a, y0), under); addQuad(b, P(a, y0), P(c, y0), P(c, y1), P(a, y1), hex); addQuad(b, P(d, y0), P(e, y0), P(e, y1), P(d, y1), hex); }
  addQuad(b, P(r[0], y0), P(f[0], y0), P(f[0], y1), P(r[0], y1), hex); addQuad(b, P(f[N], y0), P(r[N], y0), P(r[N], y1), P(f[N], y1), hex);
};
const off = (c, d) => c.map(([x, z], i) => [x + (i === 0 ? -.3 : i === N ? .3 : 0), z + d]);

// Yard: pale concrete, a tan walk along the building and brick at the east end.
addBox(b, -36, 27, 0, Q - .03, -10.6, 31, 0x85827a); paving(b, -36, 27, 11.6, 31, Q, { size: 3.6, hex: 0x9b988f, bed: false });
for (let i = 0; i < 21; i++) { const x = -36 + i * 3, e = x + 3, z = v => Math.max(-10.6, fz(v) - 3), m = (x0, k) => z(x0) + (11.6 - z(x0)) * k; for (const [k0, k1, hex] of [[0, .72, 0x75756f], [.72, 1, 0x9a7f68]]) addQuad(b, [x + .02, Q, m(x, k1)], [e - .02, Q, m(e, k1)], [e - .02, Q, m(e, k0)], [x + .02, Q, m(x, k0)], jitter(b, x > 20 ? 0x94664f : hex, .05)); }
addQuad(b, [-36, Q - .01, 8], [27, Q - .01, 8], [27, Q - .01, -10.6], [-36, Q - .01, -10.6], 0x6f6d64);

// Ground floor: glazed hall in the east wing, open bay on columns to the west.
const east = [[.9, -.1], [23.4, -.1], [23.2, -8.3], [-.6, -8.2]].map((p, i) => [p[0] + (i === 0 || i === 3 ? .1 : -.5), p[1] + (i < 2 ? 0 : .4)]);
{ const y0 = Q, y1 = L2 - .3, W = east.map((p, i) => seg(...[[east[0], east[1]], [east[1], east[2]], [east[2], east[3]], [east[3], east[0]]][i]));
  curtainWall(b, W[0], .2, W[0].l - .2, y0 + .12, y1, { cols: 13, rows: 2, glass, frame, lit: .4, bar: .08, depth: .1 }); panel(b, W[0], 0, W[0].l, y0, y1, -.03, dark);
  for (const [k, n] of [[1, 5], [2, 11], [3, 4]]) { panel(b, W[k], 0, W[k].l, y0, y1, 0, white); const w = W[k].l / n; for (let i = 0; i < n; i++) { if (k === 2 && i === 4) continue; bar(b, W[k], (i + .18) * w, (i + .82) * w, y0 + .95, y0 + 2.9, 0, .06, frame); panel(b, W[k], (i + .22) * w, (i + .78) * w, y0 + 1.03, y0 + 2.82, .07, jitter(b, glass, .15), b.rng() < .4 ? GLOW : 0); } }
  // Entrance on the yard side with its canopy under the balcony.
  const e = W[0], u = 5.2; bar(b, e, u - 1.5, u + 1.5, y0, y0 + 2.9, 0, .12, dark); for (const s of BOTH) { panel(b, e, u + (s < 0 ? -1.38 : .06), u + (s < 0 ? -.06 : 1.38), y0 + .06, y0 + 2.3, .13, 0x71898f, GLOW); bar(b, e, u + s * .16 - .025, u + s * .16 + .025, y0 + .9, y0 + 1.5, .13, .2, steel); } panel(b, e, u - 1.38, u + 1.38, y0 + 2.38, y0 + 2.8, .13, 0x71898f, GLOW);
  bar(b, e, u - 2.6, u + 2.6, y0 + 2.9, y0 + 3.08, 0, 2.2, white); for (const s of BOTH) { const p = e(u + s * 2.3, 0, 1.95); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: Q, y1: y0 + 2.9, r0: .09, r1: .09, sides: 8, hex: steel }); }
  bar(b, e, u - 1.6, u + 1.6, y0 + 3.08, y0 + 3.12, 2.1, 2.16, grey); signText(b, e, '클럽하우스', u, y0 + 3.17, .42, { d: 2.14, hex: 0x2f4c60, gap: .25 }); }
for (const [x, z] of [[-22.7, 7.6], [-22.7, 3.2], [-17, 7], [-17, 1.4], [-11.2, 5.6], [-12.6, -.8], [-6, 3.6], [-8.4, -3], [-1, 1.6], [6, 1], [12, 1.1], [18, 1.5], [22.8, 1.7]]) addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: L2 - .3, r0: .27, r1: .27, sides: 12, hex: 0xa7a69e });
for (const [x, z] of [[-19.8, 3.6], [-14.2, 3.4], [-7.6, 1]]) slab(x - .6, x + .6, L2 - .36, L2 - .3, z - .12, z + .12, 0xbcb596, GLOW);
for (const x of [4, 10.5, 17]) slab(x - .5, x + .5, L2 - .36, L2 - .3, .85, 1.05, 0xbcb596, GLOW);

// Upper floors: sea side glazing behind balconies, punched windows to the land.
const GREEN = 0x4d7565, onCore = x => x > -9.5 && x < -1.5;
strip(off(F, 0), off(B, -.3), L2 - .3, L2, white, 0xa19d94); strip(off(F, 0), off(B, -.3), L3 - .3, L3, white, 0xa19d94);
strip(off(I, .3), off(B, -.4), RF - .1, RF + .16, white, GREEN); // roof with green coating inside a white parapet
for (const [c, d0, d1] of [[I, -.1, .3], [B, -.4, 0]]) strip(off(c, d1), off(c, d0), RF + .16, RF + .5, white);
for (const [i, x] of [[0, -23.6], [N, 23.5]]) addBox(b, x - .2, x + .2, RF + .16, RF + .5, B[i][1], I[i][1], white);
// Pergola frame over the balconies: outer beam and cross beams.
strip(off(F, .35), off(F, -.35), RF, RF + .46, white);
for (let i = 0; i <= 14; i++) { if (i === 1) continue; const x = -23.4 + i * 46.6 / 14, w = i === 5 || i === 7 ? .45 : .22, z = fz(x); addBox(b, x - w, x + w, RF + .04, RF + .44, z - W + .2, z - .3, white, 0, { bottom: true }); }
for (const [y0, y1] of [[L2, L3 - .3], [L3, RF - .1]]) {
  for (let i = 0; i < N; i++) { const g = seg(I[i], I[i + 1]), r = seg(B[i + 1], B[i]), n = 2; curtainWall(b, g, 0, g.l, y0, y1, { cols: n, rows: 1, glass, frame, lit: .38, bar: .07, depth: .08 });
    panel(b, r, 0, r.l, y0, y1, 0, i % 2 ? white : shade(white, .96)); if (onCore((X[i] + X[i + 1]) / 2)) continue; const w = r.l / 2;
    for (let k = 0; k < 2; k++) { panel(b, r, (k + .14) * w, (k + .86) * w, y0 + .9, y0 + 2.5, .05, frame); for (const [u, v] of [[.18, .49], [.51, .82]]) panel(b, r, (k + u) * w, (k + v) * w, y0 + .98, y0 + 2.42, .07, jitter(b, glass, .15), b.rng() < .35 ? GLOW : 0); } }
  handrail(b, [[F[0][0], y0, I[0][1]], ...F.map(([x, z]) => [x, y0, z - .12]), [F[N][0], y0, I[N][1]]], { h: 1.08, step: 2.3, hex: steel, r: .024, rails: 2 });
  for (const [p, q] of [[B[0], I[0]], [I[N], B[N]]]) { const g = seg(p, q); panel(b, g, 0, g.l, y0, y1, 0, white); curtainWall(b, g, g.l * .3, g.l * .7, y0 + .88, y0 + 2.52, { cols: 2, rows: 1, glass, frame, lit: .3, d: .04, bar: .05, depth: .05 }); } }
// Slim posts between the balcony plates.
for (let i = 0; i <= N; i++) slab(X[i] - .07, X[i] + .07, L2, RF, F[i][1] - .4, F[i][1] - .26, white);

// Stair core on the land side, taller than the roof, with the name on it.
{ const c = [[-3.3, -9.9], [-9, -5.8], [-7.3, -3.4], [-1.6, -7.5]], y1 = RF + 2.1; for (let i = 0; i < 4; i++) { const g = seg(c[i], c[(i + 1) % 4]); panel(b, g, 0, g.l, 0, y1, 0, i ? 0x9aa0a0 : 0x8f9697);
    if (!i) { panel(b, g, 2.9, 4.1, Q + 3.4, RF + .2, .03, 0x6d8b99, GLOW); curtainWall(b, g, 2.9, 4.1, Q + 3.4, RF + .2, { cols: 1, rows: 6, glass, frame, lit: .6, bar: .06, d: .02 }); bar(b, g, 2.7, 4.3, Q, Q + 2.4, 0, .06, dark); for (const s of BOTH) panel(b, g, 3.5 + (s < 0 ? -.72 : .04), 3.5 + (s < 0 ? -.04 : .72), Q + .05, Q + 2.3, .07, 0x71898f, GLOW); signText(b, g, '이순신', 3.5, RF + 1.08, .82, { d: .03, hex: 0x25465c, gap: .3 }); signText(b, g, '마리나', 3.5, RF + .38, .55, { d: .03, hex: 0x25465c, gap: .3 }); } }
  addQuad(b, ...c.map(([x, z]) => [x, y1, z]).reverse(), GREEN); for (let i = 0; i < 4; i++) { const g = seg(c[i], c[(i + 1) % 4]); bar(b, g, -.1, g.l + .1, y1 - .1, y1 + .25, -.25, .08, white); } }
// Roof: parapet name toward the basin, plant and rail.
{ const g = seg([3.2, 1.75], [21.6, 2.3]); bar(b, g, 0, g.l, RF + .46, RF + .54, -.3, 0, grey); signText(b, g, '이순신마리나', g.l / 2, RF + .56, 1.3, { d: -.12, bucket: GLOW, hex: 0x36627c, gap: .42, w: .13 });
  for (const u of [.6, 4.2, 8, 11.8, 15.4, 17.9]) addStrut(b, g(u, RF + .28, -1.1), g(u, RF + 1.25, -.2), .03, steel);
  for (const x of [5, 8.2, 14.5]) { slab(x - .9, x + .9, RF + .4, RF + 1.5, -5.6, -4.3, grey); addPolyFrustum(b, { cx: x, cz: -4.95, y0: RF + 1.5, y1: RF + 1.6, r0: .5, r1: .5, sides: 10, hex: dark }); } }

// Boats. Local frame: t along the keel from stern to bow, s to starboard.
function boat(x, z, L, { dir = 1, along = false, sail = true, hull = white, boot = 0x34566a, y = G + .1, cover = 0x35566b, cradle = false } = {}) {
  const W = L * (sail ? .31 : .33), P = (t, s, h) => along ? [x + (t - .5) * L * dir, y + h, z - s * dir] : [x + s * dir, y + h, z + (t - .5) * L * dir], S = sail ? [[0, .72, 1.02], [.3, .98, .95], [.55, 1, .98], [.8, .62, 1.1], [1, .02, 1.24]] : [[0, .9, 1.05], [.35, 1, 1.1], [.62, .94, 1.25], [.84, .6, 1.42], [1, .03, 1.6]], k = L / 10;
  const sec = S.map(([t, w, h]) => [t, w * W / 2, h * k]), q = (...v) => addQuad(b, ...v);
  for (let i = 0; i < 4; i++) { const [t, w, h] = sec[i], [u, v, g] = sec[i + 1]; for (const s of BOTH) { const A = (a, c, d, e, hex) => q(...(s > 0 ? [a, c, d, e] : [e, d, c, a]), hex);
      A(P(t, s * w * .86, .1 * k), P(t, s * w, h), P(u, s * v, g), P(u, s * v * .8, .12 * k), hull); A(P(t, 0, -.45 * k), P(t, s * w * .86, .1 * k), P(u, s * v * .8, .12 * k), P(u, 0, i === 3 ? .1 * k : -.45 * k), boot); A(P(t, s * w * 1.012, h * .8), P(t, s * w * 1.012, h * .9), P(u, s * v * 1.012, g * .9), P(u, s * v * 1.012, g * .8), cover); }
    q(P(t, -w, h - .02), P(u, -v, g - .02), P(u, v, g - .02), P(t, w, h - .02), 0xa9a08a); }
  { const [, w, h] = sec[0]; q(P(0, w, h), P(0, -w, h), P(0, -w * .86, .1 * k), P(0, w * .86, .1 * k), hull); q(P(0, w * .86, .1 * k), P(0, -w * .86, .1 * k), P(0, -.02, -.45 * k), P(0, .02, -.45 * k), boot); }
  const cab = (t0, t1, w, h0, h1, rake, hex) => { const a = [[t0, -w], [t1, -w * .7], [t1, w * .7], [t0, w]], A = a.map(([t, s]) => P(t, s, h0)), T = a.map(([t, s], i) => P(t + (i === 1 || i === 2 ? -rake : 0), s * .86, h1)); q(T[0], T[1], T[2], T[3], hex); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q(A[j], A[i], T[i], T[j], i % 2 ? shade(hex, .9) : hex); const m = (U, V, r, e) => U.map((c, o) => c + (V[o] - c) * r + e[o]); if (i === 3) continue; const o = [A[i], A[j]], n = [T[i], T[j]], c = P((t0 + t1) / 2, 0, h0), mid = o[0].map((v, d) => (v + o[1][d]) / 2 - c[d]), ln = Math.hypot(mid[0], mid[2]), e = [mid[0] / ln * .02, 0, mid[2] / ln * .02], lerp = (a1, a2, r) => a1.map((v, d) => v + (a2[d] - v) * r), lo0 = lerp(o[0], n[0], .35), lo1 = lerp(o[1], n[1], .35), hi0 = lerp(o[0], n[0], .8), hi1 = lerp(o[1], n[1], .8); q(m(lo1, lo0, .1, e), m(lo0, lo1, .1, e), m(hi0, hi1, .1, e), m(hi1, hi0, .1, e), 0x35444d); } };
  if (sail) { cab(.34, .7, W * .33, .9 * k, 1.42 * k, .1, shade(hull, 1.03)); const H = L * 1.22, m = P(.56, 0, 1.4 * k); addStrut(b, m, [m[0], y + H, m[2]], .065, 0xa9adab); for (const s of BOTH) { addStrut(b, P(.54, s * W * .47, k), [m[0], y + H * .93, m[2]], .012, steel); addStrut(b, P(.56, 0, H * .62), P(.555, s * W * .3, H * .62), .025, 0xa9adab); } addStrut(b, P(.985, 0, 1.2 * k), [m[0], y + H * .97, m[2]], .05, 0xa8a697); addStrut(b, P(.01, 0, 1.05 * k), [m[0], y + H, m[2]], .012, steel); addStrut(b, P(.55, 0, 2.05 * k), P(.12, 0, 2 * k), .14, cover); cab(.2, .36, W * .32, .95 * k, 1.75 * k, .05, cover); }
  else { cab(.3, .74, W * .38, 1.05 * k, 1.75 * k, .16, shade(hull, 1.03)); cab(.32, .58, W * .33, 1.75 * k, 2.45 * k, .07, hull); q(P(.24, -W * .38, 2.52 * k), P(.56, -W * .34, 2.52 * k), P(.56, W * .34, 2.52 * k), P(.24, W * .38, 2.52 * k), cover); addStrut(b, P(.34, 0, 2.5 * k), P(.32, 0, 3.5 * k), .03, steel); for (const s of BOTH) addStrut(b, P(0, s * W * .2, .5 * k), P(-.03, s * W * .2, 1.35 * k), .16, 0x3b4145); }
  for (const s of BOTH) { const r = [P(.7, s * W * .4, 1.75 * k), P(.99, s * .04, 1.95 * k)]; addStrut(b, r[0], r[1], .018, steel); addStrut(b, P(.7, s * W * .4, 1.05 * k), r[0], .016, steel); addStrut(b, P(.86, s * W * .22, 1.12 * k), P(.86, s * W * .21, 1.86 * k), .016, steel); }
  if (cradle) { for (const t of [.25, .66]) { const l = P(t, -W * .5, -y), n = P(t, W * .5, -y); addStrut(b, [l[0], Q + .1, l[2]], [n[0], Q + .1, n[2]], .08, 0x3f5f78); for (const s of BOTH) { const o = P(t, s * W * .5, 0); addStrut(b, [o[0], Q + .1, o[2]], P(t, s * W * .4, .1 * k), .06, 0x3f5f78); } } { const u = P(.25, 0, 0), v = P(.66, 0, 0); addStrut(b, [u[0], Q + .1, u[2]], [v[0], Q + .1, v[2]], .08, 0x3f5f78); } }
}
// Winter hardstanding in front of the clubhouse: boats laid up on cradles in
// rows parallel to the building, as in the aerial views.
[[-20, 15.6, 9.6, 1, 0], [-7, 15, 8.6, 0, 1], [6, 15.4, 10.6, 1, 2], [18.6, 15, 9, 1, 3], [-26, 21.6, 9.4, 1, 1], [-13.4, 21, 10.4, 1, 0], [-.6, 21.4, 9, 0, 2], [12.4, 21, 10.8, 1, 0], [-20, 27.4, 10, 1, 3], [-6.6, 27, 8.8, 0, 0], [6, 27.6, 10.4, 1, 1], [19, 27, 9.4, 1, 0]].forEach(([x, z, L, s, c], i) => boat(x, z, L, { along: true, dir: i % 5 === 3 ? -1 : 1, sail: !!s, y: Q + 1, cradle: true, hull: [white, 0xb0aea2, white, 0x4f6472][c], cover: [0x35566b, 0x6d4038, 0x46565c, 0x9c937c][c] }));

// Ashore: the boat hoist west of the clubhouse.
{ const y = Q + 5.2, c = 0x3f6b86; for (const x of [-33.2, -28]) { for (const z of [6.4, 11.8]) { slab(x - .16, x + .16, Q + .7, y, z - .16, z + .16, c); addPolyFrustum(b, { cx: x, cz: z, y0: Q, y1: Q + .75, r0: .34, r1: .34, sides: 10, hex: 0x3b3d3d }); } slab(x - .16, x + .16, y - .36, y, 6.3, 11.9, c); slab(x - .13, x + .13, Q + .85, Q + 1.1, 6.3, 11.9, c); } slab(-33.3, -27.9, y, y + .4, 6.2, 6.55, c); for (const z of [7.6, 10.4]) { for (const x of [-32.4, -28.8]) { addStrut(b, [x, y - .1, z], [x, Q + 1.9, z], .035, 0x4a4f50); addStrut(b, [x, Q + 1.9, z], [-30.6, Q + 1.3, z], .05, 0x9c8a4a); } slab(-33.2, -28, y - .12, y + .06, z - .07, z + .07, steel); } slab(-33.75, -33.4, Q + 1.1, Q + 2.3, 8.2, 9.8, 0x55666f); }
// Yard lamps.
for (const [x, z] of [[-25, 11], [-8, 11], [9, 11], [25.6, 11]]) { addPolyFrustum(b, { cx: x, cz: z, y0: Q, y1: Q + 5.6, r0: .09, r1: .055, sides: 7, hex: 0x5a6468 }); slab(x - .5, x + .5, Q + 5.56, Q + 5.68, z - .12, z + .12, 0x5a6468); slab(x - .46, x + .46, Q + 5.52, Q + 5.56, z - .09, z + .09, 0xbcb596, GLOW); }
await finishModel(b, id, { quantum: .002, fine: 1 });
