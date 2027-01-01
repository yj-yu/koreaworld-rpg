// Saemangeum Promotion Hall, Saemangeum-ro 6, Byeonsan-myeon, Buan. A folded
// metal building on the mapped 2,328 m2 outline: a body with a square glazed
// end to the south, and a raised arm to the east that carries the third floor
// lookout behind a widening ribbon of glass on a concrete pylon. Forms and
// materials after one front photograph and an aerial picture; metres estimated.
import { GLOW, addBox, addPolyFrustum, addQuad, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(339, [.6, .54, .42]), id = 'rural-buan-saemangeum', RY = .558, G = 4.7, F = G + .15, H = F + 13;
const metal = 0x7f8081, deep = 0x595a5b, seam = 0x808a8b, white = 0xc9c8c0, conc = 0xaaa89f, frame = 0xb9b8b1, dark = 0x2f3438, glass = 0x3b525b, pale = 0x8fa6a8;
const c0 = Math.cos(RY), s0 = Math.sin(RY), mix = (a, c, t) => a + (c - a) * t, lerp = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
// All plan points are map offsets [x east, z south]; M turns them to the model.
const M = ([x, z], y) => [x * c0 - z * s0, y, x * s0 + z * c0];
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; const f = (u, y, d = 0) => M([p[0] + t[0] * u - t[1] * d, p[1] + t[1] * u + t[0] * d], y); f.l = l; return f; };
const A = [5.4, -.6], Se = [-.8, 27.1], Sw = [-10.8, 28], V = [-21.5, 10.9], W = [-46.3, -2.7], N = [-12.8, -27.7], N2 = [3.6, -28], T1 = [44.4, -28.6], T2 = [44.9, -25];
const Ca = [3.4, -4.7], Na = [3.4, -20.2], Cn = [25.4, -20.4], Cs = [26.2, -18.2], Wa = [-33, 4.6], Sa = [-19.4, 10.8];
const fn = v => typeof v === 'number' ? () => v : v;
// Folded metal shingles: slanted leaves whose lean turns from one column to the next.
function shingle(f, u0, u1, lo, hi, { w = 1.7, h = 1.25, hex = metal, d = 0 } = {}) {
  lo = fn(lo); hi = fn(hi); const m = Math.max(1, Math.round((u1 - u0) / w)), a = (u1 - u0) / m;
  for (let i = 0; i < m; i++) { const p = u0 + i * a, q = p + a, s = i % 2 ? .7 : -.7, L = Math.min(lo(p), lo(q)), U = Math.max(hi(p), hi(q)), k = (u, y) => Math.min(hi(u), Math.max(lo(u), y));
    for (let y = L - .7; y < U + .7; y += h) { const v = [k(p, y), k(q, y + s), k(q, y + s + h), k(p, y + h)]; if (v[2] - v[1] < .02 && v[3] - v[0] < .02) continue; addQuad(b, f(p, v[0], d), f(q, v[1], d), f(q, v[2], d), f(p, v[3], d), jitter(b, hex, i % 2 ? .1 : .13)); } }
}
function glaze(f, u0, u1, lo, hi, d, { w = 1.5, lit = .35, rows = 1, tone = glass, post = .08 } = {}) {
  lo = fn(lo); hi = fn(hi); const m = Math.max(1, Math.round((u1 - u0) / w)), a = (u1 - u0) / m;
  for (let i = 0; i < m; i++) { const p = u0 + i * a, q = p + a; for (let j = 0; j < rows; j++) { const y = (u, k) => mix(lo(u), hi(u), k / rows), on = b.rng() < lit; addQuad(b, f(p, y(p, j), d), f(q, y(q, j), d), f(q, y(q, j + 1), d), f(p, y(p, j + 1), d), on ? shade(pale, .85 + b.rng() * .25) : jitter(b, tone, .16), on ? GLOW : 0); } }
  for (let i = 0; i <= m; i++) { const u = u0 + i * a; if (hi(u) - lo(u) > .2) addQuad(b, f(u - post / 2, lo(u), d + .06), f(u + post / 2, lo(u), d + .06), f(u + post / 2, hi(u), d + .06), f(u - post / 2, hi(u), d + .06), dark); }
  for (let j = 1; j < rows; j++) for (let i = 0; i < m; i++) { const y = u => mix(lo(u), hi(u), j / rows), p = u0 + i * a; addQuad(b, f(p, y(p) - .04, d + .05), f(p + a, y(p + a) - .04, d + .05), f(p + a, y(p + a) + .04, d + .05), f(p, y(p) + .04, d + .05), dark); }
}
const roof = (q, hex, n = 1) => { for (let i = 0; i < n; i++) { const [p, r, s, t] = [lerp(q[0], q[1], i / n), lerp(q[0], q[1], (i + 1) / n), lerp(q[3], q[2], (i + 1) / n), lerp(q[3], q[2], i / n)], v = [p, r, s, t].map(([x, z, y]) => M([x, z], y)), c = jitter(b, hex, .045); const up = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]) > 0; const o = up ? v : [...v].reverse(); addTri(b, o[0], o[1], o[2], c); addTri(b, o[0], o[2], o[3], c); } };
const soffit = (q, hex) => { const v = q.map(([x, z, y]) => M([x, z], y)), up = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]) > 0; addQuad(b, ...(up ? v.reverse() : v), hex); };
const cap = (f, hi, hex = 0x9fa5a3) => { const [p, q] = [hi(0), hi(f.l)]; addQuad(b, f(0, p - .05, .1), f(f.l, q - .05, .1), f(f.l, q + .18, .1), f(0, p + .18, .1), hex); addQuad(b, f(0, p + .18, .1), f(f.l, q + .18, .1), f(f.l, q + .18, -.5), f(0, p + .18, -.5), hex); addQuad(b, f(f.l, q + .18, -.5), f(f.l, q - .9, -.5), f(0, p - .9, -.5), f(0, p + .18, -.5), shade(hex, .8)); };
const base = (f, y = F, d = .04) => { panel(b, f, 0, f.l, 0, y + .35, d, 0x6e6b65); };

// South arm. East wall in one metal sheet, open box end with a white frame.
{ const f = edge(Se, A), l = f.l, R = F + 4.1, e = edge(Sw, Se), D = -3.2;
  shingle(f, 0, 1.6, R, H); shingle(f, 1.6, l, F - .1, H); base(f); cap(f, () => H);
  panel(b, e, 0, e.l, 0, R, -1.6, shade(deep, .8)); shingle(e, 0, e.l, F, R, { d: -1.58, hex: deep, w: 1.4 }); addQuad(b, e(0, R, -1.6), e(e.l, R, -1.6), e(e.l, R, 0), e(0, R, 0), conc);
  const [i0, i1, y0, y1] = [.95, e.l - .95, R + 1, H - 1]; for (const [a, c, p, q] of [[0, e.l, R, y0], [0, e.l, y1, H], [0, i0, y0, y1], [i1, e.l, y0, y1]]) panel(b, e, a, c, p, q, 0, frame);
  addQuad(b, e(i0, y0, 0), e(i1, y0, 0), e(i1, y0, D), e(i0, y0, D), shade(frame, 1.05)); addQuad(b, e(i0, y1, D), e(i1, y1, D), e(i1, y1, 0), e(i0, y1, 0), shade(frame, .7)); addQuad(b, e(i0, y0, 0), e(i0, y0, D), e(i0, y1, D), e(i0, y1, 0), shade(deep, .9)); addQuad(b, e(i1, y0, D), e(i1, y0, 0), e(i1, y1, 0), e(i1, y1, D), shade(deep, .7));
  glaze(e, i0, i1, y0, y1, D, { w: 1.35, rows: 2, lit: .55, tone: 0x5b7980 }); cap(e, () => H, frame);
  const g = edge(V, Sw), r = edge(W, V); shingle(g, 0, g.l - 1.6, F - .1, H); shingle(g, g.l - 1.6, g.l, R, H); base(g); cap(g, () => H); shingle(r, 0, r.l, F + 3.6, H); panel(b, r, 0, r.l, 0, F + .5, .03, 0x6e6b65); cap(r, () => H);
  glaze(r, 1, r.l - .5, F + .5, F + 3.6, -.3, { w: 1.8, lit: .3 }); bar(b, r, 0, r.l, F + 3.5, F + 3.75, -.3, .25, conc); bar(b, r, 0, r.l, F + .4, F + .6, -.3, .12, conc); for (const [a, c] of [[0, 1], [r.l - .5, r.l]]) panel(b, r, a, c, F + .5, F + 3.6, .02, deep);
  // Terrace strip at the west foot with its rail wall.
  bar(b, r, 2, r.l - 1, 0, F - .3, .03, 2.6, 0x8b8377); }
// North side: the roof edge climbs to its highest point.
{ const f = edge(N, W), g = edge(N2, N), y = u => mix(H + 2.6, H, u / f.l); shingle(f, 0, f.l, F - 1.5, y, { w: 2.1, h: 1.6 }); base(f, F - 1.8); cap(f, y); shingle(g, 0, g.l, F - 1.5, H + 2.6, { w: 2.1, h: 1.6 }); base(g, F - 1.8); cap(g, () => H + 2.6);
  for (const [u0, u1, v] of [[5, 15, 3.4], [18, 30, 7.4]]) { glaze(f, u0, u1, F + v, F + v + 1.5, .05, { w: 2, lit: .3 }); bar(b, f, u0 - .1, u1 + .1, F + v - .15, F + v, .02, .2, deep); } bar(b, f, f.l - 4.4, f.l - 1.6, F - 1.6, F + 1.1, .02, .1, dark); panel(b, f, f.l - 4.2, f.l - 1.8, F - 1.5, F + 1, .12, pale, GLOW); bar(b, f, f.l - 4.8, f.l - 1.2, F + 1.2, F + 1.4, 0, 1.5, conc); }

// Raised arm: concrete trough, widening glass, metal wedge above it.
const arm = edge(A, T2), AL = arm.l, under = u => F + mix(4.7, 6.1, u / AL), sill = u => under(u) + 1.15, head = u => Math.min(H - 1.35, sill(u) + .05 + Math.max(0, u - 1.5) / 25 * (H - 1.35 - sill(28)));
{ for (let i = 0; i < 16; i++) { const p = i * AL / 16, q = p + AL / 16; addQuad(b, arm(p, under(p), 0), arm(q, under(q), 0), arm(q, sill(q), .12), arm(p, sill(p), .12), jitter(b, conc, .03)); }
  glaze(arm, 1.6, AL - .1, sill, head, -.12, { w: 1.55, lit: .3 }); shingle(arm, 0, AL, u => u < 1.6 ? sill(u) : head(u), H, { w: 1.7, h: 1.25 }); cap(arm, () => H);
  // The name stands in blue letters on the edge above the lookout.
  signText(b, arm, "새만금홍보관", AL - 8.8, H - 1.22, 1.08, { d: .16, hex: 0x2b4d8f, w: .15, gap: .42 });
  const t = edge(T2, T1), n = edge(T1, N2), un = u => mix(under(AL), F + 4.7, u / n.l), top = u => mix(H, H + 2.6, Math.max(0, u - 20) / (n.l - 20));
  panel(b, t, 0, t.l, under(AL), sill(AL), .1, conc); glaze(t, 0, t.l, sill(AL), H - 1.35, 0, { w: 1.2, lit: .5 }); panel(b, t, 0, t.l, H - 1.35, H, 0, metal); cap(t, () => H);
  shingle(n, 0, n.l, un, top, { w: 2.1, h: 1.6 }); cap(n, u => top(u)); 
  for (let k = 0; k < 9; k++) glaze(n, 1.5 + k * 1.9, 3.3 + k * 1.9, H - 5, H - 2, .05, { w: 1.8, lit: .3 });
  // Walls round the open triangle between the two strips, and their undersides.
  const i1 = edge(Cs, Ca), i2 = edge(Na, Cn), i3 = edge(Ca, Na), lo1 = u => mix(under(23), under(2), u / i1.l), lo2 = u => mix(F + 4.7, under(23), u / i2.l); shingle(i1, 0, i1.l, lo1, H, { w: 2.3, h: 2.1 }); shingle(i2, 0, i2.l, lo2, H, { w: 2.3, h: 2.1 }); shingle(edge(Cn, Cs), 0, edge(Cn, Cs).l, under(23), H, { w: 1.4, h: 2 });
  glaze(i3, .3, i3.l - .3, F, F + 4.4, .05, { w: 1.7, lit: .5 }); shingle(i3, 0, i3.l, F + 4.4, H, { w: 2.3, h: 2.1 }); base(i3, F - .3);
  const y1 = under(1), y2 = under(23), y3 = under(AL), z = (p, y) => [...p, y]; soffit([z(A, y1), z(Ca, y1), z(Cs, y2), z(lerp(A, T2, .5), y2)], shade(conc, .8)); soffit([z(lerp(A, T2, .5), y2), z(Cs, y2), z(T1, y3), z(T2, y3)], shade(conc, .8)); soffit([z(Cs, y2), z(Cn, y2), z(lerp(N2, T1, .54), y2), z(T1, y3)], shade(conc, .8)); soffit([z(N2, F + 4.7), z(Na, F + 4.7), z(Cn, y2), z(lerp(N2, T1, .54), y2)], shade(conc, .8));
  // Pylon: a leaning concrete fin under the arm, and a plain one behind.
  const s = 22, P = (u, y, d) => arm(u, y, d), sec = [[2.1, 0], [2.1, F], [2.9, F + 2.4], [6.2, 0]]; sec[3][1] = under(s) + .05;
  for (let k = 0; k < 3; k++) { const [w0, a] = sec[k], [w1, c] = sec[k + 1], u = (w, g) => s + (g < 0 ? -w * (w > 3 ? 1 : .8) : w * .8), d0 = -.35, d1 = -3.6; addQuad(b, P(u(w0, -1), a, d0), P(u(w0, 1), a, d0), P(u(w1, 1), c, d0), P(u(w1, -1), c, d0), jitter(b, conc, .03)); addQuad(b, P(u(w0, 1), a, d1), P(u(w0, -1), a, d1), P(u(w1, -1), c, d1), P(u(w1, 1), c, d1), shade(conc, .8)); addQuad(b, P(u(w0, 1), a, d0), P(u(w0, 1), a, d1), P(u(w1, 1), c, d1), P(u(w1, 1), c, d0), shade(conc, .95)); addQuad(b, P(u(w0, -1), a, d1), P(u(w0, -1), a, d0), P(u(w1, -1), c, d0), P(u(w1, -1), c, d1), shade(conc, .85)); }
  bar(b, n, 13, 16.5, 0, under(23) + .1, -3, -.4, conc); { const q = edge(lerp(T1, N2, 16.5 / n.l), lerp(T1, N2, 13 / n.l)); panel(b, (u, y, d) => q(u, y, d + 3), 0, 3.5, 0, under(23) + .1, 0, shade(conc, .8)); }
  // Entrance hall glass in the corner, below the concrete edge.
  const h1 = [15.2, -7.2], e = edge(lerp(A, h1, 0), h1), r = edge(h1, [13.4, -10.2]); for (const g of [e, r]) { glaze(g, 0, g.l, F + .05, u => under(g === e ? u : 11) + .1, -.6, { w: 1.35, lit: .55, rows: 2, tone: 0x4c666c }); panel(b, g, 0, g.l, 0, F + .08, -.5, 0x7a766e); } bar(b, e, 4, 7, F, F + 2.7, -.55, .35, 0x3f474b); for (const u of [4.15, 5.55]) panel(b, e, u, u + 1.3, F + .05, F + 2.5, .36, 0x93a7a9, GLOW); for (const u of [5.3, 5.62]) bar(b, e, u, u + .05, F + .9, F + 1.6, .36, .44, 0xb9bdbb); bar(b, e, 1.5, 9, F + 3.05, F + 3.3, -.55, 1.7, conc); }

// Roofs: a white sunk deck, the grey fold rising north, seamed metal on the arms.
{ const y = H - .5, k = H - 1.2, p = (q, h) => [...q, h]; roof([p(Wa, k), p(Na, k), p(Ca, k), p(Sa, k)], white, 6); for (const [u, v] of [[Sa, Wa], [Ca, Sa], [Wa, Na], [Na, Ca]]) { const f = edge(v, u); panel(b, f, 0, f.l, k, y + .1, 0, shade(white, .85)); }
  roof([p(W, y), p(N, H + 2.1), p(Na, y), p(Wa, y)], seam, 15); roof([p(N, H + 2.1), p(N2, H + 2.1), p(Na, y), p(Na, y)], seam, 6); roof([p(N2, H + 2.1), p(lerp(N2, T1, .54), H - .4), p(Cn, y), p(Na, y)], seam, 9);
  roof([p(Sa, y), p(Ca, y), p(Se, y), p(Sw, y)], seam, 7); roof([p(Ca, y), p(A, y), p(Se, y), p(Se, y)], seam, 2); roof([p(Sa, y), p(V, y), p(Sw, y), p(Sw, y)], seam, 1);
  roof([p(A, y), p(lerp(A, T2, .5), y), p(Cs, y), p(Ca, y)], seam, 9); roof([p(lerp(A, T2, .5), y), p(T2, y), p(T1, y), p(Cs, y)], seam, 8); roof([p(Cs, y), p(T1, y), p(lerp(N2, T1, .54), H - .4), p(Cn, y)], seam, 5);
  // Stair light and plant on the white deck.
  const g = edge([-14, 0], [-5.5, 5.2]); bar(b, g, 0, g.l, k, k + .5, -.35, .35, 0x7d8482); for (const [x, z] of [[-3, -9], [-1, -12]]) { const [a, , c] = M([x, z], 0); addBox(b, a - 1, a + 1, k, k + 1, c - .7, c + .7, 0xa7acaa); }
  for (const q of [[-12, -20], [30, -21]]) { const [a, , c] = M(q, 0); addPolyFrustum(b, { cx: a, cz: c, y0: H, y1: H + 4.2, r0: .06, r1: .03, sides: 6, hex: 0x9da2a2 }); } }

// Pale forecourt in the angle, two steps to the car park, bollards, poles, pines' beds.
{ const Q = [A, Se, [14, 26], [41, -6], [36, -15]], NT = 10, NR = 16, cell = (t, r) => M(lerp(lerp(A, Se, t), t < .5 ? lerp([36, -15], [41, -6], t * 2) : lerp([41, -6], [14, 26], t * 2 - 1), r), G + .02);
  for (let i = 0; i < NT; i++) for (let k = 0; k < NR; k++) addQuad(b, cell((i + 1) / NT, k / NR), cell((i + 1) / NT, (k + 1) / NR), cell(i / NT, (k + 1) / NR), cell(i / NT, k / NR), jitter(b, 0xa39e90, .05));
  for (const [p, q] of [[Se, Q[2]], [Q[2], Q[3]], [Q[3], Q[4]]]) { const f = edge(p, q); for (let k = 0; k < 3; k++) bar(b, f, 0, f.l, 2.6, G + .04 - k * .3, -.3, .05 + k * .4, k % 2 ? 0x8a857b : 0x98938a); }
  { const f = edge([14, 26], [41, -6]); for (let k = 0; k < 9; k++) { const [x, , z] = f(12 + k * 2, 0, -1); addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + .9, r0: .09, r1: .09, sides: 7, hex: 0xb4b7b4 }); } }
  [[8.4, 9, 0xb8bbb8], [10.4, 6.4, 0x2f5b8f]].forEach(([x, z, hex]) => { const [a, , c] = M([x, z], 0), y = G + 10.6; addPolyFrustum(b, { cx: a, cz: c, y0: G, y1: G + 11, r0: .08, r1: .04, sides: 7, hex: 0xb4b8b6 }); const q = [[a, y - 1.3, c], [a + 1.9, y - 1.5, c + .25], [a + 1.9, y - .2, c + .25], [a, y, c]]; addQuad(b, ...q, hex); addQuad(b, ...[...q].reverse(), hex); });
  let n = 0; for (const [x, z] of [[9, 14], [7.5, 17], [6.5, 20], [24, -7], [27, -9], [31, -10.5], [34.5, -12]]) { const [a, , c] = M([x, z], 0); addBlob(b, { x: a, y: G + .45, z: c, rx: 1.3, ry: .7, rz: 1, midHex: n % 2 ? 0x3f4a2c : 0x59502f, seed: ++n }); } }
await finishModel(b, id, { fine: 1, quantum: .002, indoors: 3 });
