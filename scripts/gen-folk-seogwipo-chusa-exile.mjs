// Chusa's place of exile, Daejeong: the Jeju Chusa Memorial Hall (timber
// gable hall, 236 m2 above ground, after the Sehando drawing) and the rebuilt
// thatched farmstead behind it. Plans follow the mapped outlines; heights,
// boards, openings and yard details are estimated. Ground is about y = 1.5.
import { BOTH, GLOW, HUE, addBox, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(840), id = 'folk-seogwipo-chusa-exile', RY = -.063;
const mix = (a, c, t) => a + (c - a) * t;
const map = (x, z) => [x * Math.cos(RY) - z * Math.sin(RY), x * Math.sin(RY) + z * Math.cos(RY)];
// Builder that draws in a turned local frame.
const turned = (x, z, a) => {
  const [ox, oz] = map(x, z), c = Math.cos(a - RY), s = Math.sin(a - RY);
  const T = p => [ox + p[0] * c + p[2] * s, p[1], oz - p[0] * s + p[2] * c];
  return { ...b, pushQuad: (k, p, q, r, t, h) => b.pushQuad(k, T(p), T(q), T(r), T(t), h), pushTri: (k, p, q, r, h) => b.pushTri(k, T(p), T(q), T(r), h) };
};
const basalt = 0x55534f, board = 0x81705b, grey = 0x77716a;

// Dry basalt masonry: uneven stones over a dark joint.
function rubble(g, f, u0, u1, y0, y1, d = 0, { w = .42, h = .27 } = {}) {
  panel(g, f, u0, u1, y0, y1, d, 0x363533);
  const rows = Math.max(1, Math.round((y1 - y0) / h)), dy = (y1 - y0) / rows, j = k => (g.rng() - .5) * k;
  for (let r = 0; r < rows; r++) for (let u = u0; u < u1 - .04;) {
    let e = u + w * (.65 + g.rng() * .8); if (u1 - e < w * .4) e = u1;
    const a = y0 + r * dy + .02, c = a + dy - .035, o = d + .02 + g.rng() * .035;
    const q = g.rng() * .07, v = g.rng() * .07;
    addQuad(g, f(u + .015 + q, a + j(.07), o), f(e - .015 - v, a + j(.07), o), f(e - .08 + v, c + j(.09), o), f(u + .08 - q, c + j(.09), o), jitter(g, basalt, .28));
    u = e;
  }
}
// Free-standing wall with rough cap stones.
function yardWall(x0, z0, x1, z1, y0, y1, t = .5) {
  const l = Math.hypot(x1 - x0, z1 - z0), g = turned((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0));
  for (const side of ['front', 'back']) rubble(g, wallFrame(side, t / 2), -l / 2, l / 2, y0, y1, 0, { w: .5, h: .32 });
  for (const side of ['left', 'right']) panel(g, wallFrame(side, l / 2), -t / 2, t / 2, y0, y1, 0, jitter(g, basalt, .2));
  for (let u = -l / 2; u < l / 2 - .1;) { const e = Math.min(l / 2, u + .45 + g.rng() * .4); addBox(g, u + .01, e - .01, y1 - .06, y1 + .08 + g.rng() * .12, -t / 2 - .03, t / 2 + .03, jitter(g, basalt, .22)); u = e; }
}
// Jeju thatch: a low rounded mound tied down with a net of straw rope.
function thatch(g, X, Z, eave, rise, gx = Math.max(.4, X - Z * .85)) {
  const P = 3.2, straw = 0x9d8a62;
  const nr = (u, v) => ((Math.abs(v) / Z) ** P + (Math.max(0, Math.abs(u) - gx) / (X - gx)) ** P) ** (1 / P);
  const H = r => eave + .3 + rise * (1 - Math.min(1, r) ** 1.75);
  const edge = [], N = 44;
  for (let i = 0; i < N; i++) { // points round the eave: direction from the ridge line
    const a = i / N * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** P + Math.abs(s) ** P) ** (-1 / P);
    edge.push([c, s, k]);
  }
  const at = (i, r, dy = 0) => { const [c, s, k] = edge[i % N]; return [Math.sign(c) * (Math.abs(c) < 1e-6 ? 0 : gx) + c * k * r * (X - gx), H(r) + dy, s * k * r * Z]; };
  const rings = [0, .3, .55, .75, .9, 1];
  for (let j = 1; j < rings.length; j++) for (let i = 0; i < N; i++)
    addQuad(g, at(i, rings[j - 1]), at(i + 1, rings[j - 1]), at(i + 1, rings[j]), at(i, rings[j]), jitter(g, straw, .11));
  for (let i = 0; i < N; i++) { // cut edge and underside
    const p = at(i, 1), q = at(i + 1, 1), lo = v => [v[0] * .985, v[1] - .3, v[2] * .985], n = v => [v[0] * .8, v[1] - .22, v[2] * .76];
    addQuad(g, p, q, lo(q), lo(p), jitter(g, 0x7a6a4a, .15)); addQuad(g, lo(p), lo(q), n(q), n(p), 0x4c4130);
  }
  const rope = (fix, lim, along) => { let prev = null; const n = 9; for (let i = 0; i <= n; i++) {
    const t = mix(-lim, lim, i / n), [u, v] = along ? [t, fix] : [fix, t], p = [u, H(nr(u, v)) + .055, v], w = .022;
    if (prev) addQuad(g, ...(along ? [[prev[0], prev[1], fix + w], [p[0], p[1], fix + w], [p[0], p[1], fix - w], [prev[0], prev[1], fix - w]] : [[fix - w, p[1], p[2]], [fix + w, p[1], p[2]], [fix + w, prev[1], prev[2]], [fix - w, prev[1], prev[2]]]), 0x7a6947);
    prev = p; } };
  const reach = r => (1 - r ** P) ** (1 / P);
  const m = Math.round(2 * X / .5), q = Math.round(2 * Z / .5);
  for (let i = 1; i < m; i++) { const u = -X + i * 2 * X / m; rope(u, Z * reach(Math.max(0, Math.abs(u) - gx) / (X - gx)), false); }
  for (let i = 1; i < q; i++) { const v = -Z + i * 2 * Z / q; rope(v, gx + (X - gx) * reach(Math.abs(v) / Z), true); }
}
// Farmhouse: basalt outer walls, timber front with an open floor in the middle.
function house(x, z, a, L, W, { rise = 1.75, bays = 'kfmr', back = true } = {}) {
  const g = turned(x, z, a), X = L / 2 - .6, Z = W / 2 - .6, F = 2.3, E = 4.12, wood = 0x6b5136;
  addBox(g, -X - .32, X + .32, .4, F - .05, -Z - .32, Z + .42, shade(basalt, 1.1));
  for (const side of ['front', 'right', 'left']) { const f = wallFrame(side, side === 'front' ? Z + .42 : X + .32), U = side === 'front' ? X + .32 : Z + .32; rubble(g, f, -U, U, 1.4, F - .06, 0, { w: .6, h: .4 }); }
  thatch(g, L / 2, W / 2, E - .1, rise);
  for (const side of back ? ['back', 'left', 'right'] : ['left', 'right']) {
    const f = wallFrame(side, side === 'back' ? Z : X), U = side === 'back' ? X : Z;
    rubble(g, f, -U, U, F - .1, E - .35);
    panel(g, f, -U, U, E - .35, E + .3, -.02, 0xa08a68);
    if (side !== 'left') { const c = side === 'back' ? -U * .35 : 0; bar(g, f, c - .5, c + .5, F + .75, F + 1.5, .03, .11, wood); panel(g, f, c - .42, c - .02, F + .83, F + 1.42, .115, 0x503c28); panel(g, f, c + .02, c + .42, F + .83, F + 1.42, .115, 0x574330); }
  }
  const f = wallFrame('front', Z), n = bays.length, w = 2 * X / n;
  [...bays].forEach((t, i) => {
    const u0 = -X + i * w, u1 = u0 + w, m = (u0 + u1) / 2;
    if (t === 'k') { rubble(g, f, u0, u1, F - .1, E - .35, 0); bar(g, f, m - .62, m + .62, F - .05, F + 1.62, .04, .12, wood); for (const s of BOTH) panel(g, f, m + s * .28 - .26, m + s * .28 + .26, F, F + 1.55, .125, jitter(g, 0x59442f, .1)); }
    if (t === 'm') { panel(g, f, u0, u1, F, E, -.85, 0x3f3022); addBox(g, u0, u1, F + .02, F + .3, Z - .9, Z + .35, 0x7a5f41); panel(g, f, m - .75, m + .75, F + .35, F + 1.6, -.84, 0xb9aa86, GLOW); for (let k = 0; k <= 6; k++) panel(g, f, m - .75 + k * .25 - .018, m - .75 + k * .25 + .018, F + .35, F + 1.6, -.825, wood); for (const y of [.35, .75, 1.15, 1.58]) panel(g, f, m - .75, m + .75, F + y - .02, F + y + .02, -.82, wood); }
    if (t === 'f' || t === 'r') { panel(g, f, u0, u1, F, E, 0, 0x9c8663); addBox(g, u0, u1, F + .02, F + .3, Z, Z + .35, 0x7a5f41); bar(g, f, m - .6, m + .6, F + .4, F + 1.6, .01, .07, wood); panel(g, f, m - .52, m + .52, F + .47, F + 1.53, .075, 0xc4b594, GLOW); for (let k = 1; k < 8; k++) panel(g, f, m - .52 + k * .13 - .012, m - .52 + k * .13 + .012, F + .47, F + 1.53, .085, wood); for (let k = 1; k < 5; k++) panel(g, f, m - .52, m + .52, F + .47 + k * .21 - .012, F + .47 + k * .21 + .012, .088, wood); }
    if (t === 'o') { panel(g, f, u0, u1, F, E, -1.6, 0x3a3027); addBox(g, u0, u1, F, F + .02, Z - 1.6, Z, 0x6b6456); }
  });
  for (let i = 0; i <= n; i++) bar(g, f, -X + i * w - .07, -X + i * w + .07, F - .05, E + .1, -.02, .1, wood);
  bar(g, f, -X, X, E - .22, E - .06, -.02, .1, wood); panel(g, f, -X, X, E - .1, E + .3, -.03, 0x4c4130);
  return g;
}
const an = house(-10.7, -27.4, .45, 10.6, 6.7, { rise: 1.85, bays: 'kfmr' });          // main house, faces the yard
house(-5.1, -15.1, .46 + Math.PI, 11.2, 6.8, { rise: 1.85, bays: 'rmfk' });   // outer house, faces it
house(-.6, -25, 1.195 + Math.PI, 6.8, 4.4, { rise: 1.35, bays: 'fr' }); // side house where Chusa taught
// Kitchen yard: jars on a stone stand and a stone mortar.
for (const [u, r] of [[-5.9, .3], [-6.6, .36], [-6.2, .24]]) { for (let k = 0; k < 3; k++) { const y = [1.9, 2.15, 2.45, 2.7], q = [.7, 1, .95, .62]; for (let i = 0; i < 8; i++) { const c = (n, j) => [u + Math.cos(n * Math.PI / 4) * r * q[j], y[j], 1.2 + r + Math.sin(n * Math.PI / 4) * r * q[j]]; addQuad(an, c(i + 1, k), c(i, k), c(i, k + 1), c(i + 1, k + 1), shade(0x4d3527, .9 + i % 2 * .15)); } } addBox(an, u - r * .7, u + r * .7, 2.68, 2.76, 1.2 + r * .3, 1.2 + r * 1.7, 0x5a4232); }
// Gatehouse on the lane: open passage with plank leaves folded back.
{
  const g = turned(3.55, -17.6, 1.3), F = 1.9, E = 4;
  thatch(g, 2.6, 1.6, E, 1.05);
  for (const s of BOTH) { const x0 = s > 0 ? .95 : -2.15, x1 = x0 + 1.2; addBox(g, x0 + .06, x1 - .06, .4, E + .1, -1, 1, 0x2b2a29);
    for (const side of ['front', 'back']) { const f = wallFrame(side, 1.02), k = side === 'front' ? 1 : -1; rubble(g, f, Math.min(k * x0, k * x1), Math.max(k * x0, k * x1), 1.2, E + .1); }
    for (const [side, d] of [['right', x1], ['left', -x0]]) rubble(g, wallFrame(side, d - .04), -1, 1, 1.2, E + .1);
    addBox(g, s * .84 - .07, s * .84 + .07, F - .4, E + .1, .75, .9, 0x6b5136); addBox(g, s * .78 - .035, s * .78 + .035, F + .1, E - .5, -.75, .15, 0x5b452f); }
  addBox(g, -.95, .95, E - .35, E - .15, .74, .91, 0x6b5136, 0, { bottom: true });
}
// Yard wall round the farmstead, kept off the lane.
for (const p of [[3.5, -14.6, 2.6, -12], [2.6, -12, -8.8, -6.6], [-8.8, -6.6, -13.6, -15], [-13.6, -15, -19, -28], [-19, -28, -16.2, -31.8], [-16.2, -31.8, -7, -35.6], [-7, -35.6, -2.6, -29.6], [1.9, -21.6, 2.9, -20.6]]) yardWall(...p, .5, 3.25);

// Memorial hall: X 23.7 m, Z 8.5 m, boarded walls and roof under one gable.
const x0 = -18.25, x1 = 5.45, zc = 19.35, D = 4.25, F = 1.75, E = F + 5.1, R = F + 8.5, cx = (x0 + x1) / 2, X = (x1 - x0) / 2;
addBox(b, x0 - .3, x1 + .3, 0, F - .02, zc - D - .3, zc + D + .3, 0x6d6b67);
for (const side of ['front', 'back']) {
  const f = wallFrame(side, D, cx, zc);
  panel(b, f, -X, X, F, F + .12, 0, grey);
  curtainWall(b, f, -X + .35, X - .35, F + .12, F + 1.02, { cols: 16, rows: 1, lit: .8, d: -.12, frame: 0x4a4540, glass: 0x4b5a5e }); // low band of windows
  bar(b, f, -X, X, F + 1.02, F + 1.14, -.12, .05, 0x5f5140);
  const n = 100, w = 2 * X / n;
  panel(b, f, -X, X, F + 1.02, E, -.01, 0x4a3d2e);
  for (let i = 0; i < n; i++) { const u = -X + i * w; panel(b, f, u + .008, u + w - .008, F + 1.14, E, .012 + (i % 3) * .006, jitter(b, i % 7 ? board : grey, .1)); }
  for (let k = -1; k <= 1; k += 2) bar(b, f, k * X - (k > 0 ? .35 : 0), k * X + (k > 0 ? 0 : .35), F, F + 1.1, -.1, .04, board);
}
// Roof: standing timber boards with battens, flush verges.
for (const s of BOTH) {
  const e = D + .28, n = 48, w = (2 * X + .3) / n, P = (u, t, up = 0) => [cx + u, mix(R, E - .18, t) + up, zc + s * e * t];
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
    const u = -X - .15 + i * w, q = [P(u, k / 2), P(u, (k + 1) / 2), P(u + w, (k + 1) / 2), P(u + w, k / 2)];
    addQuad(b, ...(s > 0 ? q : q.reverse()), jitter(b, 0x84755f, .08));
  }
  for (let i = 0; i <= n; i += 2) { const u = -X - .15 + i * w; addStrut(b, P(u, .01, .03), P(u, 1, .03), .035, 0x6f624f); }
  const q = [P(-X - .15, 1), P(-X - .15, 1, -.2), P(X + .15, 1, -.2), P(X + .15, 1)]; addQuad(b, ...(s > 0 ? q : q.reverse()), 0x5d5040);
  const v = [P(-X - .15, 1, -.2), [cx - X - .15, E - .1, zc + s * D], [cx + X + .15, E - .1, zc + s * D], P(X + .15, 1, -.2)]; addQuad(b, ...(s > 0 ? v : v.reverse()), 0x54483a);
}
addBox(b, x0 - .15, x1 + .15, R - .06, R + .09, zc - .16, zc + .16, 0x5d5343);
// Gable ends: vertical boards cut round the single round window.
for (const side of ['right', 'left']) {
  const f = wallFrame(side, X, cx, zc), n = 38, w = 2 * D / n, top = u => mix(R - .1, E - .1, Math.abs(u) / D), rw = side === 'right' ? 1.05 : 0, yc = F + 4.7;
  for (let i = 0; i < n; i++) {
    const u0 = -D + i * w + .008, u1 = u0 + w - .016, d = .012 + (i % 3) * .006, c = jitter(b, i % 6 ? board : grey, .1), m = Math.abs((u0 + u1) / 2);
    const cut = m < rw ? Math.sqrt(rw * rw - m * m) : 0, low = F + 1.14;
    if (cut) { panel(b, f, u0, u1, low, yc - cut, d, c); addQuad(b, f(u0, yc + cut, d), f(u1, yc + cut, d), f(u1, top(u1), d), f(u0, top(u0), d), c); }
    else addQuad(b, f(u0, low, d), f(u1, low, d), f(u1, top(u1), d), f(u0, top(u0), d), c);
  }
  for (const s of BOTH) { const q = [f(s * D, E - .1, -.01), f(0, R - .1, -.01), f(0, F + 1, -.01), f(s * D, F + 1, -.01)]; if (!rw) addQuad(b, ...(s < 0 ? q.reverse() : q), 0x4a3d2e); }
  curtainWall(b, f, -D + .35, D - .35, F + .12, F + 1.02, { cols: 6, rows: 1, lit: .8, d: -.12, frame: 0x4a4540, glass: 0x4b5a5e });
  bar(b, f, -D, D, F + 1.02, F + 1.14, -.12, .05, 0x5f5140); panel(b, f, -D, D, F, F + .12, 0, grey);
  for (const s of BOTH) bar(b, f, s > 0 ? D - .35 : -D, s > 0 ? D : -D + .35, F, F + 1.1, -.1, .04, board);
  if (rw) for (let i = 0; i < 28; i++) {
    const p = (k, r, d) => { const a = k / 28 * 2 * Math.PI; return f(Math.cos(a) * r, yc + Math.sin(a) * r, d); };
    b.pushTri(GLOW, f(0, yc, -.28), p(i, 1.05, -.28), p(i + 1, 1.05, -.28), 0x9fa39a);
    addQuad(b, p(i, 1.0, -.28), p(i + 1, 1.0, -.28), p(i + 1, 1.0, .09), p(i, 1.0, .09), 0x4d4132);
    addQuad(b, p(i, 1.0, .09), p(i, 1.16, .09), p(i + 1, 1.16, .09), p(i + 1, 1.0, .09), 0x5f5140);
    addQuad(b, p(i, 1.16, .09), p(i, 1.16, 0), p(i + 1, 1.16, 0), p(i + 1, 1.16, .09), 0x54483a);
  }
  // Verge boards.
  for (const s of BOTH) { const o = .16, q = [f(0, R + .02, o), f(0, R - .24, o), f(s * (D + .28), E - .42, o), f(s * (D + .28), E - .18, o)]; addQuad(b, ...(s < 0 ? q : q.reverse()), 0x5d5040); }
}
// Low concrete entry and lift block on the north side.
{
  const a = -11.9, e = -6.6, zn = 8.15, T = F + 3.3, f = wallFrame('back', -zn), g = wallFrame('right', e), h = wallFrame('left', -a);
  addBox(b, a, e, 0, F, zn, zc - D, 0x8b8983); addBox(b, a - .25, e + .25, T, T + .28, zn - .5, zc - D, 0x93918b, 0, { bottom: true });
  for (const [k, lo, hi] of [[g, -(zc - D), -zn], [h, zn, zc - D]]) { panel(b, k, lo, hi, F, T, 0, 0xa09d96); for (let i = 1; i < 6; i++) { const u = mix(lo, hi, i / 6); panel(b, k, u - .015, u + .015, F, T, .006, 0x85827b); } for (const y of [1.1, 2.2]) panel(b, k, lo, hi, F + y - .012, F + y + .012, .007, 0x85827b); }
  curtainWall(b, f, -e, -a, F, T, { cols: 4, rows: 2, lit: .7, frame: 0x4a4540, d: -.05 });
  bar(b, f, 8.55, 9.95, F, F + 2.35, .02, .14, 0x4a4540); for (const u of [8.92, 9.58]) { panel(b, f, u - .28, u + .28, F + .1, F + 2.25, .15, 0x7f8c88, GLOW); bar(b, f, u + (u < 9.2 ? .18 : -.22), u + (u < 9.2 ? .22 : -.18), F + .9, F + 1.4, .15, .2, HUE.steel); }
  steps(b, { u: (a + e) / 2, w: 3, edge: zn, y0: F - .35, y1: F, n: 2, dir: 'z-', hex: 0x74716b, base: 0 });
}
// Name wall of basalt beside the lane, and a floor light under it.
{
  const g = { ...b }, f = wallFrame('front', 28.3);
  addBox(b, -6.4, .2, 0, 2.95, 27.7, 28.26, 0x4a4947); rubble(g, f, -6.4, .2, .7, 2.95, -.05, { w: .6, h: .36 });
  for (const side of ['right', 'left']) rubble(g, wallFrame(side, side === 'right' ? .2 : 6.4), side === 'right' ? -28.26 : 27.7, side === 'right' ? -27.7 : 28.26, .7, 2.95, 0);
  bar(b, f, -5.5, -.7, 1.72, 2.62, -.02, .09, 0x7a6a53); signText(b, f, '제주추사관', -3.1, 1.92, .5, { d: .1, hex: 0xe6dfcf, gap: .22 });
  for (const u of [-4.7, -3.1, -1.5]) bar(b, f, u - .25, u + .25, 1.44, 1.52, .1, .22, 0xe2cfa0, GLOW);
}
await finishModel(b, id, { quantum: .002, fine: .8 });
