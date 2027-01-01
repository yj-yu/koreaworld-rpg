// Jangbuljae, the 900 m high saddle below Ipseokdae and Seoseokdae on Mudeungsan.
// There is no tower here: hikers find a shelter, a marker stone and a wide view.
// The shelter follows the mapped 85 m2 outline, two short wings that meet at an
// angle, and the three smaller huts follow theirs. Low grey-green roofs as seen
// from above. Stone, timber, doors, windows and all fittings are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, mulberry32, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(919), id = 'obs-gwangju-mudeungsan', rnd = mulberry32(31);
const G = 1.5, F = 1.72, EY = 4.35, RY = 6.35;                // ground, floor, wall plate, ridge
const ROCK = 0x7f7b73, WOOD = 0x7a573b, DARKW = 0x4c3626, ROOF = 0x4d5450, PALE = 0x9a7550, STEEL = 0x868d90, GLASS = 0x475a60;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; return Object.assign((u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[1] + uz * u + ux * d], { l }); };

// Fieldstone wall: uneven courses of proud blocks over dark joints. top(u) may slope.
function rubble(g, u0, u1, y0, top, { d = 0, size = .5, hex = ROCK, back = true } = {}) {
  const T = typeof top === 'function' ? top : () => top, ym = Math.max(T(u0), T(u1), T((u0 + u1) / 2)), n = Math.round((ym - y0) / (size * .62)), h = (ym - y0) / n;
  for (let j = 0; j < n; j++) { let u = u0; const y = y0 + j * h; while (u < u1 - .02) { let v = Math.min(u1, u + size * (.75 + rnd() * .85)); if (u1 - v < size * .4) v = u1; const a = Math.min(y + h, T(u)), c = Math.min(y + h, T(v)); if (a > y + .03 || c > y + .03) { const e = d + .03 + rnd() * .05; if (back) addQuad(b, g(u, y, d), g(v, y, d), g(v, Math.max(y, c), d), g(u, Math.max(y, a), d), shade(hex, .45)); addQuad(b, g(u + .025, y + .025, e), g(v - .025, y + .02, e), g(v - .03, Math.max(y + .02, c - .02), e), g(u + .02, Math.max(y + .02, a - .025), e), jitter(b, hex, .2)); } u = v; } }
}

// Outline, clockwise: left end, front with its inner corner, right end, back corner.
const P = { lb: [-7.7, -2.3], lf: [-5.3, 3.1], mf: [-.2, 1], rf: [5, 4.6], rb: [8.1, .1], mb: [-.2, -5.5] };
const EL = edge(P.lb, P.lf), F1 = edge(P.lf, P.mf), F2 = edge(P.mf, P.rf), ER = edge(P.rf, P.rb), B2 = edge(P.rb, P.mb), B1 = edge(P.mb, P.lb);
const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], A = mid(P.lb, P.lf), M = [-.2, -2.25], Z = mid(P.rf, P.rb);
for (const [g, l] of [[EL, EL.l], [ER, ER.l], [B1, B1.l], [B2, B2.l]]) rubble(g, 0, l, .2, F, { size: 1.1, d: .1 });
for (const g of [F1, F2]) rubble(g, 0, g.l, .2, F - .02, { size: 1.1, d: .1 });
{ const ps = [P.lf, P.mf, P.rf, P.rb, P.mb, P.lb], t = (i, j, k, y, h) => addTri(b, ...[i, j, k].map(m => [ps[m][0], y, ps[m][1]]), h); for (const [i, j, k] of [[0, 1, 5], [1, 4, 5], [1, 2, 4], [2, 3, 4]]) t(i, j, k, F + .01, 0x8d877c); }
// End gables in stone with a small window each, stone back walls with strip windows.
for (const [g, flip] of [[EL, 0], [ER, 0]]) { const T = u => EY + (RY - EY) * (1 - Math.abs(u - g.l / 2) / (g.l / 2)); rubble(g, 0, g.l, F, T, { size: .55 }); bar(b, g, g.l / 2 - .85, g.l / 2 + .85, 2.75, 4, .06, .14, DARKW); for (const s of BOTH) panel(b, g, g.l / 2 + (s < 0 ? -.76 : .04), g.l / 2 + (s < 0 ? -.04 : .76), 2.84, 3.91, .15, flip ? GLASS : 0x6f7f7c, GLOW); }
for (const g of [B1, B2]) { rubble(g, 0, g.l, F, 2.9, { size: .6 }); panel(b, g, 0, g.l, 2.9, EY, 0, DARKW); const n = Math.round(g.l / 1.3), w = g.l / n; for (let i = 0; i < n; i++) { const on = i % 3 === 1; panel(b, g, i * w + .08, (i + 1) * w - .08, 3, EY - .22, .03, on ? 0x6f7f7c : jitter(b, GLASS, .2), on ? GLOW : 0); bar(b, g, i * w - .06, i * w + .06, 2.9, EY, .02, .1, WOOD); } bar(b, g, 0, g.l, 2.86, 2.96, .02, .14, WOOD); }
// Timber front: stone sill, posts, glass; the left wing is the open porch side.
for (const [k, g] of [[0, F1], [1, F2]]) { const n = k ? 5 : 4, w = (g.l - .2) / n; for (let i = 0; i <= n; i++) { const u = .1 + i * w; bar(b, g, u - .09, u + .09, F, EY, -.1, .1, WOOD); if (i < n) for (const s of BOTH) addStrut(b, g(u + (s < 0 ? .06 : w - .06), EY - .6, 0), g(u + (s < 0 ? .55 : w - .55), EY - .12, 0), .05, WOOD); }
  bar(b, g, 0, g.l, EY - .16, EY + .08, -.12, .12, WOOD);
  for (let i = 0; i < n; i++) { const u = .1 + i * w, door = k ? i === 0 : i === 3; if (door) { panel(b, g, u + .1, u + w - .1, F + .02, EY - .16, -.02, DARKW); for (let m = 0; m < 5; m++) panel(b, g, u + .14 + m * (w - .28) / 5, u + .14 + (m + 1) * (w - .28) / 5 - .015, F + .05, F + 1, .01, jitter(b, PALE, .1)); panel(b, g, u + .2, u + w - .2, F + 1.1, EY - .3, .01, 0x7e8c86, GLOW); bar(b, g, u + w - .32, u + w - .27, F + .85, F + 1.25, .01, .09, STEEL); continue; }
    rubble(g, u + .09, u + w - .09, F, F + .75, { size: .45, d: -.06 }); bar(b, g, u + .09, u + w - .09, F + .75, F + .85, -.06, .13, PALE); const on = (i + k) % 2 === 0; panel(b, g, u + .09, u + w - .09, F + .85, EY - .16, -.03, on ? 0x7e8c86 : jitter(b, GLASS, .15), on ? GLOW : 0); bar(b, g, u + w / 2 - .03, u + w / 2 + .03, F + .85, EY - .16, -.03, .03, WOOD); panel(b, g, u + .09, u + w - .09, 3.45, 3.51, .0, WOOD); } }

// Bent gable roof with a mitred valley and hip, standing seams, open rafters.
{ const nrm = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }, d1 = nrm(A, M), d2 = nrm(M, Z), n1 = [-d1[1], d1[0]], n2 = [-d2[1], d2[0]], W = 3.85, y0 = EY - .32, o = .75;
  const mm = [n1[0] + n2[0], n1[1] + n2[1]], ml = Math.hypot(...mm), cs = (mm[0] * n1[0] + mm[1] * n1[1]) / ml, mt = [mm[0] / ml / cs, mm[1] / ml / cs], A1 = [A[0] - d1[0] * o, A[1] - d1[1] * o], Z1 = [Z[0] + d2[0] * o, Z[1] + d2[1] * o];
  const pt = (c, n, s, t, y = 0) => [c[0] + n[0] * s * W * t, RY + .16 + (y0 - RY) * t + y, c[1] + n[1] * s * W * t], lp = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  for (const [c0, m0, c1, m1] of [[A1, n1, M, mt], [M, mt, Z1, n2]]) for (const s of BOTH) { const N = 10; for (let i = 0; i < N; i++) { const at = (t, e, y) => lp(pt(c0, m0, s, e, y), pt(c1, m1, s, e, y), t), a = i / N, c = (i + 1) / N, v = [at(a, 1, 0), at(c, 1, 0), at(c, 0, 0), at(a, 0, 0)]; addQuad(b, ...(s > 0 ? v : v.reverse()), jitter(b, ROOF, .07)); addStrut(b, at(a, 1, .02), at(a, 0, .02), .028, shade(ROOF, .75)); const u = [at(a, 1, -.13), at(c, 1, -.13), at(c, 0, -.13), at(a, 0, -.13)]; addQuad(b, ...(s > 0 ? u.reverse() : u), PALE); if (i % 2) addStrut(b, at(a, 1, -.2), at(a, .7, -.2), .06, WOOD); }
      const f = [pt(c0, m0, s, 1, -.2), pt(c1, m1, s, 1, -.2), pt(c1, m1, s, 1, .03), pt(c0, m0, s, 1, .03)]; addQuad(b, ...(s > 0 ? f : f.reverse()), DARKW); }
  for (const [c, n, k] of [[A1, n1, 1], [Z1, n2, -1]]) for (const s of BOTH) { const v = [pt(c, n, s, 1, -.22), pt(c, n, s, 0, -.22), pt(c, n, s, 0, .06), pt(c, n, s, 1, .06)]; addQuad(b, ...(s * k > 0 ? v.reverse() : v), DARKW); addQuad(b, ...(s * k > 0 ? v.slice().reverse() : v.slice().reverse()), DARKW); }
  addStrut(b, pt(A1, n1, 1, 0, .04), pt(M, mt, 1, 0, .04), .09, shade(ROOF, .7)); addStrut(b, pt(M, mt, 1, 0, .04), pt(Z1, n2, 1, 0, .04), .09, shade(ROOF, .7)); }
bar(b, F2, 1.35, 4.75, 3.62, 4.16, .1, .17, 0x3a2a1f); signText(b, F2, '장불재 쉼터', 3.05, 3.71, .36, { d: .18, hex: 0xd8cba6, bucket: GLOW, gap: .22 });

// Ground under the forecourt, metres above the pivot, read from the terrain grid.
const GX = [-10, -4, 0, 4, 8, 14, 20], GZ = [5, 10, 16], GH = [[-.1, .1, .2, .2, .3, .4, .6], [-.3, 0, .2, .3, .4, .7, 1], [-.7, -.2, 0, .2, .5, 1, 1.4]];
const ground = (x, z) => { const k = (a, v) => { let i = 0; while (i < a.length - 2 && v > a[i + 1]) i++; return [i, Math.min(1, Math.max(0, (v - a[i]) / (a[i + 1] - a[i])))]; }, [i, u] = k(GX, x), [j, t] = k(GZ, z), l = r => r[i] + (r[i + 1] - r[i]) * u; return G + l(GH[j]) + (l(GH[j + 1]) - l(GH[j])) * t; };
// The hikers road passes 3 m in front, so the forecourt stops short of it.
// Forecourt: worn granite flags, marker stone, benches, boards and rope posts.
for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { const x = -4.6 + i * 1.12 + (j % 2) * .4, z = 5.3 + j * 1.05, w = .42 + rnd() * .1, h = .36 + rnd() * .12, s = () => (rnd() - .5) * .16, c = [[x - w + s(), z + h + s()], [x + w + s(), z + h + s()], [x + w + s(), z - h + s()], [x - w + s(), z - h + s()]].map(p => [p[0], ground(...p) + .06, p[1]]); addQuad(b, ...c, jitter(b, 0x8f8a80, .16)); }
{ // Upright natural boulder with the name of the pass.
  const c = [-2.9, 9.1], N = 10, lay = [[-.6, 1.15, .62], [.5, 1.2, .6], [1.3, 1.05, .5], [2.1, .8, .42], [2.55, .42, .26]], off = lay.map(() => Array.from({ length: N }, () => 1 + (rnd() - .5) * .16)); const q = (k, i) => { const a = i / N * 2 * Math.PI, r = off[k][i % N]; return [c[0] + Math.cos(a) * lay[k][1] * r, G + lay[k][0], c[1] + Math.sin(a) * lay[k][2] * r]; };
  for (let k = 0; k < 4; k++) for (let i = 0; i < N; i++) addQuad(b, q(k, i + 1), q(k, i), q(k + 1, i), q(k + 1, i + 1), jitter(b, 0x86827a, .1)); for (let i = 0; i < N; i++) addTri(b, q(4, i + 1), q(4, i), [c[0], G + 2.68, c[1]], 0x8b877e);
  const f = wallFrame('front', c[1] + .74, c[0]); panel(b, f, -.62, .62, G + .5, G + 1.42, -.06, 0x9b968c); bar(b, f, -.66, .66, G + .46, G + 1.46, -.4, -.07, 0x8d887e); signText(b, f, '장불재', 0, G + .74, .37, { d: -.045, hex: 0x3a3833, gap: .1, w: .13 }); for (const [x, z, r] of [[-4.3, 8.9, .5], [-1.6, 9.6, .42], [-3.5, 10, .34]]) addBlob(b, { x, y: G + r * .3, z, rx: r, ry: r * .7, rz: r * .8, hex: 0x7b776f, seed: x * 9 | 0, sub: 1 }); }
for (const [x, z] of [[.4, 11.6], [7.4, 12.6], [4.2, 11.4]]) { const G = ground(x, z); slab(x - .9, x + .9, G + .4, G + .5, z - .22, z + .22, PALE); for (const s of BOTH) addBox(b, x + s * .6 - .14, x + s * .6 + .14, G - .4, G + .4, z - .18, z + .18, ROCK); }
{ const x = 2.6, z = 9.4, G = ground(x, z); for (const s of BOTH) addBox(b, x + s * 1.25 - .07, x + s * 1.25 + .07, G - .4, G + 2.2, z - .07, z + .07, DARKW); slab(x - 1.55, x + 1.55, G + 2.2, G + 2.32, z - .35, z + .35, ROOF); const f = wallFrame('front', z, x); bar(b, f, -1.18, 1.18, G + .8, G + 2.1, -.03, .04, PALE); panel(b, f, -1.08, 1.08, G + .88, G + 1.72, .05, 0x8fa09a); for (let i = 0; i < 9; i++) { const u = -1 + i * .11, h = .34 + [0, .12, .2, .1, .18, .24, .14, .06, 0][i]; panel(b, f, u, u + .1, G + .88, G + .88 + h, .055, jitter(b, 0x5d5c55, .15)); } for (let i = 0; i < 8; i++) { const u = .2 + i * .1, h = .5 + Math.sin(i * .8) * .12; panel(b, f, u, u + .095, G + .88, G + .88 + h, .055, jitter(b, 0x6a675e, .15)); } signText(b, f, '입석대', -.5, G + 1.8, .2, { d: .055, hex: 0x33291f, gap: .2 }); signText(b, f, '서석대', .56, G + 1.8, .2, { d: .055, hex: 0x33291f, gap: .2 }); }
{ const x = 7.4, z = 10.6, G = ground(x, z); addBox(b, x - .08, x + .08, G - .4, G + 2.7, z - .08, z + .08, DARKW); for (const [y, s, t] of [[2.35, 1, '입석대'], [1.95, 1, '서석대'], [1.55, -1, '증심사']]) { const f = wallFrame('front', z + .1, x), u0 = s > 0 ? -.2 : -1.25, u1 = u0 + 1.45; bar(b, f, u0, u1, G + y - .15, G + y + .15, -.02, .03, PALE); const tip = s > 0 ? u1 : u0, v = [f(tip, G + y - .15, .03), f(tip + s * .2, G + y, .03), f(tip, G + y + .15, .03)]; addTri(b, ...(s > 0 ? v : v.reverse()), PALE); signText(b, f, t, (u0 + u1) / 2, G + y - .1, .2, { d: .04, hex: 0x33291f, gap: .2 }); } }

// Three smaller huts on their mapped outlines: a store north of the shelter, the
// long hut south of it and the last one lower down the slope. Same low roofs.
function hut(cx, cz, a, L, W, y, { wall = 2.3, rise = .95, door = 0, base = 1.1, roof = ROOF, sash = 3 } = {}) {
  const c = Math.cos(a), t = Math.sin(a), at = (u, v) => [cx + u * c - v * t, cz + u * t + v * c], f0 = y + .15, e = f0 + wall, r = e + rise;
  const q = [at(-L / 2, -W / 2), at(-L / 2, W / 2), at(L / 2, W / 2), at(L / 2, -W / 2)], [EL, FR, ER, BK] = q.map((p, i) => edge(p, q[(i + 1) % 4]));
  for (const g of [EL, FR, ER, BK]) { bar(b, g, 0, g.l, y - base, f0, 0, .1, shade(ROCK, .8)); panel(b, g, 0, g.l, f0, e, 0, shade(ROCK, .45)); }
  for (const g of [EL, ER]) { rubble(g, 0, g.l, f0, u => e + rise * (1 - Math.abs(u - g.l / 2) / (g.l / 2)), { size: .95, back: false }); addTri(b, g(0, e), g(g.l, e), g(g.l / 2, r), shade(ROCK, .45)); bar(b, g, g.l / 2 - .5, g.l / 2 + .5, f0 + 1.1, f0 + 1.9, .06, .13, DARKW); panel(b, g, g.l / 2 - .42, g.l / 2 + .42, f0 + 1.18, f0 + 1.82, .14, GLASS); }
  for (const [g, front] of [[FR, 1], [BK, 0]]) { rubble(g, 0, g.l, f0, e, { size: .95, back: false }); bar(b, g, 0, g.l, e - .12, e + .04, 0, .1, WOOD);
    const n = sash, w = g.l / n; for (let i = 0; i < n; i++) { const m = (i + .5) * w; if (front && i === door) { bar(b, g, m - .55, m + .55, f0, f0 + 2.05, .05, .13, DARKW); panel(b, g, m - .46, m + .46, f0 + .04, f0 + 1.97, .14, PALE); panel(b, g, m + .28, m + .36, f0 + .9, f0 + 1.1, .16, STEEL); } else { bar(b, g, m - .7, m + .7, f0 + .98, f0 + 1.92, .05, .13, DARKW); for (const s of BOTH) panel(b, g, m + (s < 0 ? -.62 : .03), m + (s < 0 ? -.03 : .62), f0 + 1.06, f0 + 1.84, .14, i % 2 ? 0x6f7f7c : GLASS, i % 2 ? GLOW : 0); } } }
  const X = L / 2 + .45, Z = W / 2 + .5, lo = e - rise * .5 / (W / 2) + .08, N = Math.round(X * 1.2), P3 = (u, v, h) => { const p = at(u, v); return [p[0], h, p[1]]; };
  for (const s of BOTH) { for (let i = 0; i < N; i++) { const u0 = -X + i * 2 * X / N, u1 = u0 + 2 * X / N, v = [P3(u0, s * Z, lo), P3(u1, s * Z, lo), P3(u1, 0, r + .1), P3(u0, 0, r + .1)], k = v.map(p => [p[0], p[1] - .12, p[2]]).reverse(); addQuad(b, ...(s > 0 ? v : v.reverse()), jitter(b, roof, .07)); addQuad(b, ...(s > 0 ? k : k.reverse()), PALE); addStrut(b, P3(u0, s * Z, lo + .02), P3(u0, 0, r + .12), .028, shade(roof, .75)); }
    const v = [P3(-X, s * Z, lo - .16), P3(X, s * Z, lo - .16), P3(X, s * Z, lo + .02), P3(-X, s * Z, lo + .02)]; addQuad(b, ...(s > 0 ? v : v.reverse()), DARKW);
    for (const k of BOTH) { const g = [P3(k * X, s * Z, lo - .16), P3(k * X, 0, r - .06), P3(k * X, 0, r + .12), P3(k * X, s * Z, lo + .03)]; addQuad(b, ...(s * k < 0 ? g : g.reverse()), DARKW); } }
  addStrut(b, P3(-X, 0, r + .12), P3(X, 0, r + .12), .08, shade(roof, .7));
}
hut(17.35, -4.65, -.35, 12.4, 5, G - .15, { sash: 5, door: 2, base: 1.2 });
hut(-13.3, -4, -.35, 5.9, 4.1, G - .45, { sash: 2, door: 1, wall: 2.05, rise: .6, roof: 0x79858a });
hut(33.2, -19.3, -.885, 8.1, 3.7, G - 1.75, { sash: 3, door: 1, wall: 2.1, rise: .7, base: 1.2 });
// Rope fence along the worn grass between the huts and the road.
for (let i = 0; i < 5; i++) { const x = 9.6 + i * 2, z = 6.4 - i * .6, y = ground(Math.min(x, 20), 6) - (x > 14 ? (x - 14) * .02 : 0); addBox(b, x - .06, x + .06, y - .5, y + .95, z - .06, z + .06, DARKW); if (i < 4) for (const h of [.45, .85]) addStrut(b, [x, y + h, z], [x + 2, ground(Math.min(x + 2, 20), 6) + h, z - .6], .022, 0xa39678); }
// Winter silver grass and boulders at the edges.
for (const [x, z] of [[-8.2, 4.8], [-5.6, 8.2], [8.2, 12.6], [15.2, 9], [-.6, 13], [6.4, 13]]) { const G = ground(x, z); for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = rnd() * .5, h = .7 + rnd() * .5, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, l = .2 + rnd() * .25; for (const s of BOTH) addTri(b, ...(s > 0 ? [[px - .05, G - .1, pz], [px + .05, G - .1, pz], [px + Math.cos(a) * l, G + h, pz + Math.sin(a) * l]] : [[px + .05, G - .1, pz], [px - .05, G - .1, pz], [px + Math.cos(a) * l, G + h, pz + Math.sin(a) * l]]), jitter(b, 0x9c8a62, .15)); } addBlob(b, { x: x + .7, y: G + .05, z: z - .3, rx: .5, ry: .32, rz: .4, hex: 0x77736b, seed: 3 + (z * 7 | 0), sub: 1 }); }
await finishModel(b, id, { fine: .5, quantum: .002 });
