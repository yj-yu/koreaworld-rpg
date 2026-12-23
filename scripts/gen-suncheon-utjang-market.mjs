// Utjang (the upper market), Suncheon, on its real plan: three market halls under dark green
// ribbed roofs of low parallel ridges, a long blue arcade beside the south hall and a dark
// covered lane between the two north halls. World axes, x east, z south. Published: a
// permanent market with a fair on the 5th and 10th days, known for its street of pork rice
// soup houses; toilets on two floors. Heights, fronts, colours below the roofs, trade words
// and the portal are estimates.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(510, [.74, .6, .4]), id = 'suncheon-utjang-market', G = 2.6;
const green = 0x37554b, greenHi = 0x456459, white = 0xc2c3bb, blue = 0x6289b3, steel = 0x858c8d, wallA = 0xb3aa97, wallB = 0xa39d90, brick = 0x8c5c46, glass = 0x465c65, dark = 0x43484b;
// Ground heights under the plan, 10 m grid from (-20, -60), relative to the pivot.
const DEM = { x0: -20, z0: -60, s: 10, rows: [[1.96,1.55,1.02,0.18,-0.65,-0.93,-0.84,-0.84],[1.96,1.2,0.61,-0.02,-0.7,-0.81,-0.75,-0.81],[1.96,1.32,0.69,-0.02,-0.67,-0.92,-0.87,-0.86],[1.96,1.4,0.74,-0.01,-0.68,-1.4,-1.55,-1.48],[1.94,1.13,0.55,0.08,-0.61,-1.82,-2.01,-1.94],[1.82,0.59,0.17,0.06,-0.57,-1.74,-1.92,-1.88],[1.76,0.35,0,0.06,-0.53,-1.81,-1.93,-1.82],[1.86,0.58,0.17,0.06,-0.61,-1.63,-1.82,-1.84],[1.99,1.19,0.58,0.02,-0.66,-0.95,-1.29,-1.8],[2.06,1.51,0.53,-0.4,-0.78,-0.74,-0.91,-1.33]] };
const ground = (x, z) => {
  const R = DEM.rows, u = Math.min(R[0].length - 1.001, Math.max(0, (x - DEM.x0) / DEM.s)), v = Math.min(R.length - 1.001, Math.max(0, (z - DEM.z0) / DEM.s)), i = Math.floor(u), j = Math.floor(v), a = u - i, c = v - j;
  return G + (R[j][i] * (1 - a) + R[j][i + 1] * a) * (1 - c) + (R[j + 1][i] * (1 - a) + R[j + 1][i + 1] * a) * c;
};
const along = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l; return { l, f: (u, y, d = 0) => [p[0] + dx * u - dz * d, y, p[1] + dz * u + dx * d] }; };
const coll = [];
const solid = (pts, h) => coll.push({ pts: pts.map(v => [+v[0].toFixed(2), +v.at(-1).toFixed(2)]), h: +(h - G).toFixed(2) });

const WORDS = [['국밥', 4, 0x8c4a38], ['생선', 2, 0x3e6276], ['국밥', 4, 0x7a3f3a], ['채소', 1, 0x50703f], ['옹기', 5, 0x70503a], ['과일', 0, 0x9a7134], ['건어물', 2, 0x4d6a78], ['반찬', 3, 0x8b7440]];
const HUES = [[0xb9681f, 0x923b2c, 0xb89a55], [0x7f9455, 0x8d3a2b, 0xb8b496], [0x8d989d, 0xa58a5f, 0x6f7f86], [0x5e7488, 0xc9b98f, 0x9a5241]];
let no = 0;
// Shops along a wall; f runs along it and looks out. rich: every rich-th bay has letters and goods.
function shops(f, l, { rich = 3, first = 0, deep = 1.25, plain = false } = {}) {
  const n = Math.max(1, Math.round(l / 5.2)), w = l / n;
  for (let i = 0; i < n; i++) {
    const a = i * w + .22, c = (i + 1) * w - .22, m = (a + c) / 2, g = Math.max(...[a, c].map(u => { const v = f(u, 0, 1); return ground(v[0], v[2]); })) + .05, k = no++, full = rich && i % rich === first, [name, kind, hex] = WORDS[full ? (k * 3) % 8 : k % 8], open = full || k % 3 !== 1;
    panel(b, f, a, c, 0, g, .02, shade(brick, .9)); panel(b, f, a, c, g, g + 2.65, .02, open ? shade(0xa9977a, .8 + b.rng() * .3) : 0x747d80, open && k % 4 ? GLOW : 0);
    bar(b, f, i * w - .2, i * w + .2, 0, g + 2.7, 0, .12, brick);
    if (!open) for (const y of [.5, 1.05, 1.6, 2.15]) panel(b, f, a, c, g + y, g + y + .06, .035, 0x5a6265);
    full ? bar(b, f, a - .1, c + .1, g + 2.75, g + 3.5, 0, .24, hex, GLOW) : panel(b, f, a - .1, c + .1, g + 2.75, g + 3.5, .13, hex);
    if (plain) continue;
    const A = [0x3f6458, 0x8a4c40, 0x465f7d, 0x8d7a4c][k % 4]; addQuad(b, f(a, g + 2.22, 1.5), f(c, g + 2.22, 1.5), f(c, g + 2.72, .1), f(a, g + 2.72, .1), A); addQuad(b, f(a, g + 2.7, .1), f(c, g + 2.7, .1), f(c, g + 2.2, 1.5), f(a, g + 2.2, 1.5), shade(A, .7)); panel(b, f, a, c, g + 2, g + 2.22, 1.5, k % 2 ? 0xb9b19c : shade(A, 1.15));
    if (!full) { if (open) { panel(b, f, a, c, g, g + .8, .05, 0x6d6256); panel(b, f, m - .05, m + .05, g, g + 2.65, .06, dark); } continue; }
    signText(b, f, name, m, g + 2.89, .5, { d: .26, bucket: GLOW, gap: .5 });
    const d1 = deep, u0 = a + .2, u1 = c - .2;
    if (kind === 4) { // soup house: glazed front, stove with two cauldrons
      for (const u of [.3, .55, .8]) panel(b, f, a + (c - a) * u - .04, a + (c - a) * u + .04, g, g + 2.6, .05, 0x5a4632);
      bar(b, f, m - 1.05, m + 1.05, g - .3, g + .66, .25, 1.15, 0x8b877f); for (const s of BOTH) { const p = f(m + s * .5, 0, .7); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: g + .64, y1: g + .95, r0: .3, r1: .42, sides: 10, hex: 0x2f3234 }); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: g + .95, y1: g + .97, r0: .36, r1: .36, sides: 10, hex: 0xc0b79f }); }
    } else if (kind === 5) { for (let i = 0; i < 6; i++) { const p = f(u0 + .3 + i * (u1 - u0 - .6) / 5, 0, .6 + (i % 2) * .45), s = .75 + (i * 7 % 4) * .12; for (const [y0, y1, r0, r1] of [[0, .42, .2, .34], [.42, .8, .34, .24], [.8, .96, .28, .06]]) addPolyFrustum(b, { cx: p[0], cz: p[2], y0: g + y0 * s, y1: g + y1 * s, r0: r0 * s, r1: r1 * s, sides: 8, hex: jitter(b, 0x5f3c2a, .12) }); }
    } else { bar(b, f, u0, u1, g - .3, g + .62, .3, d1, [0x86704f, 0x79858a, 0x6d6256][k % 3]); const q = 6, s = (u1 - u0) / q;
      for (let i = 0; i < q; i++) { const u = u0 + (i + .5) * s, h = HUES[kind][i % 3]; if (kind === 2) addQuad(b, f(u - s * .45, g + .66, d1 - .04), f(u + s * .45, g + .66, d1 - .04), f(u + s * .45, g + .95, .35), f(u - s * .45, g + .95, .35), jitter(b, h, .14)); else { const p = f(u, 0, (.3 + d1) / 2); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: g + .62, y1: g + .94, r0: s * .46, r1: s * .18, sides: 6, hex: jitter(b, h, .12) }); } } }
    solid([f(a, 0, 0), f(c, 0, 0), f(c, 0, d1), f(a, 0, d1)], g + .95);
  }
}
function upper(f, l, y0, y1) { // window bands of the upper storey over a string course
  const n = Math.max(1, Math.round(l / 5.2)); bar(b, f, 0, l, y0 - .9, y0 - .72, 0, .1, 0x8f897c);
  for (let i = 0; i < n; i++) { const a = (i + .14) * l / n, c = (i + .86) * l / n, on = b.rng() < .16, m = (a + c) / 2; panel(b, f, a - .06, c + .06, y0 - .08, y1 + .06, .02, 0xb9b8b0); for (const [p, q] of [[a, m - .03], [m + .03, c]]) panel(b, f, p, q, y0, y1, .035, on ? 0x9d8d6a : jitter(b, glass, .15), on ? GLOW : 0); }
}

// Halls: corners NW, NE, SE, SW; roof ridges run east to west; faces with real shop fronts.
const HALLS = [
  { p: [[-8.5, -53.3], [15.9, -51.8], [13.7, -17.4], [-10.7, -18.4]], top: G + 8.2, folds: 7, faces: { 0: { rich: 3, first: 1 }, 1: { rich: 0, plain: true }, 3: { rich: 3, first: 1 } }, vents: [[.1, .22, 1.6, 5.4, 0], [.78, .12, 1.8, 4.6, 1], [.2, .84, 4.6, 5.4, 2]] },
  { p: [[-10.9, -17.6], [13.6, -16.2], [11.6, 21.2], [-13.6, 20.6]], top: G + 7.8, folds: 8, faces: { 1: { rich: 3, first: 1 }, 2: { rich: 2, first: 0 }, 3: { rich: 4, first: 0 } }, vents: [[.78, .15, 1.6, 4, 1], [.24, .9, 1.4, 4.4, 1]] },
  { p: [[22.1, -49.4], [44.6, -48.2], [42.6, -13.8], [19.6, -15]], top: G + 6.6, folds: 7, faces: { 0: { rich: 3, first: 1 }, 1: { rich: 3, first: 0 }, 2: { rich: 0 }, 3: { rich: 0, plain: true } }, vents: [[.8, .13, 1.6, 4.4, 1], [.14, .86, 2.6, 3.4, 3]] },
];
for (const h of HALLS) {
  const { p, top, folds } = h, P = (u, v) => [0, 1].map(k => (p[0][k] * (1 - u) + p[1][k] * u) * (1 - v) + (p[3][k] * (1 - u) + p[2][k] * u) * v);
  solid(p, top + .4);
  for (let k = 0; k < 4; k++) { // walls, north first, clockwise from above
    const { f, l } = along(p[(k + 1) % 4], p[k]); panel(b, f, 0, l, 0, top, 0, k % 2 ? wallA : wallB); const face = h.faces[k]; if (face) shops(f, l, face); if (!face?.plain) upper(f, l, top - 2.7, top - 1.35);
    bar(b, f, -.1, l + .1, top - .25, top + .55, -.25, .16, k === 1 || k === 2 ? white : 0x8f9a92); panel(b, along(p[k], p[(k + 1) % 4]).f, 0, l, top, top + .55, .25, 0xa9aca4);
  }
  // Low parallel ridges of ribbed green sheet.
  for (let j = 0; j < folds; j++) { const v0 = j / folds, v1 = (j + 1) / folds, vm = (v0 + v1) / 2, lo = top + .1, hi = top + .75, Q = (u, v, y) => { const c = P(u, v); return [c[0], y, c[1]]; }, e = .012;
    for (let i = 0; i < 6; i++) { const u0 = e + (1 - 2 * e) * i / 6, u1 = e + (1 - 2 * e) * (i + 1) / 6; addQuad(b, Q(u0, vm, hi), Q(u1, vm, hi), Q(u1, v0, lo), Q(u0, v0, lo), jitter(b, green, .09)); addQuad(b, Q(u0, v1, lo), Q(u1, v1, lo), Q(u1, vm, hi), Q(u0, vm, hi), jitter(b, greenHi, .09)); }
    addTri(b, Q(e, v0, lo), Q(e, v1, lo), Q(e, vm, hi), 0x6b7a73); addTri(b, Q(1 - e, v1, lo), Q(1 - e, v0, lo), Q(1 - e, vm, hi), 0x6b7a73); }
  // Plant boxes and roof lights seen from the air.
  for (const [u, v, w, d, kind] of h.vents) { const c = P(u, v), y = top + (kind === 2 ? 1.2 : 1.5); addBox(b, c[0] - w / 2, c[0] + w / 2, top, y, c[1] - d / 2, c[1] + d / 2, [0xc9ccc8, 0x9db0ac, 0x4f8a5c, 0x6f93b0][kind]); }
}

// Blue arcade east of the south hall and the dark covered lane between the north halls.
function arcade(q, y, rise, hex, lit, posts, n) { // q: NW, NE, SE, SW
  const P = (u, v) => [0, 1].map(k => (q[0][k] * (1 - u) + q[1][k] * u) * (1 - v) + (q[3][k] * (1 - u) + q[2][k] * u) * v), S = [[0, 0], [.14, .55], [.36, .92], [.64, .92], [.86, .55], [1, 0]], at = (k, v, o = 0) => { const c = P(S[k][0], v); return [c[0], y + S[k][1] * rise - o, c[1]]; };
  for (let j = 0; j < n; j++) { const v0 = j / n, v1 = (j + 1) / n;
    for (let k = 0; k < 5; k++) { addQuad(b, at(k, v1), at(k + 1, v1), at(k + 1, v0), at(k, v0), jitter(b, k === 0 || k === 4 ? shade(hex, .85) : hex, .05)); const on = k === 2 && j % 2; addQuad(b, at(k, v0, .08), at(k + 1, v0, .08), at(k + 1, v1, .08), at(k, v1, .08), lit, on ? GLOW : 0); addStrut(b, at(k, v0, .12), at(k + 1, v0, .12), .06, steel); }
    addStrut(b, at(0, v0, .2), at(5, v0, .2), .045, steel);
    for (const u of [0, 1]) { const a = P(u, v0), c = P(u, v1), t = u ? along(c, a) : along(a, c), m = u ? along(a, c) : along(c, a); panel(b, t.f, 0, t.l, y - .4, y + .05, 0, 0x7e98b4); panel(b, m.f, 0, m.l, y - .4, y + .05, 0, 0x6d8096); }
    if (posts) for (const u of posts) { const a = P(u, v0 + .01), g = ground(...a); addBox(b, a[0] - .1, a[0] + .1, g - .4, y, a[1] - .1, a[1] + .1, steel, 0, { top: false }); }
  }
}
arcade([[14, -10], [25.6, -9.3], [23.2, 21.4], [12, 21.8]], G + 5, 2.1, blue, 0xa9bcc4, [.03, .97], 6);
arcade([[15.6, -51.2], [22.4, -50.8], [19.9, -11], [13.6, -11.4]], G + 5.4, 1.2, 0x515a66, 0x8f9a9d, null, 6);
// Stalls under the blue arcade, east side, facing the hall.
{ const { f, l } = along([25.1, -7.5], [23.1, 18.5]); const t = (u, y, d) => f(l - u, y, d); for (let i = 0; i < 5; i++) { const F = (u, y, d = 0) => f(i * 5.2 + .4 + u, y, d + .2), v = F(2, 0, 0), g = ground(v[0], v[2]) + .03, W = 4.2, h = HUES[i % 4];
  for (const u of [0, W]) { const p = F(u, 0, 0); addBox(b, p[0] - .05, p[0] + .05, g - .3, g + 2.4, p[2] - .05, p[2] + .05, steel, 0, { top: false }); } bar(b, F, 0, W, g + .5, g + .62, 0, 1.3, 0x86704f); bar(b, F, .1, W - .1, g - .3, g + .5, .1, 1.15, 0x6d6256);
  const A = [0x3f6458, 0x465f7d, 0x8a4c40][i % 3]; addQuad(b, F(-.1, g + 2.15, 1.6), F(W + .1, g + 2.15, 1.6), F(W + .1, g + 2.5, -.1), F(-.1, g + 2.5, -.1), A); addQuad(b, F(-.1, g + 2.48, -.1), F(W + .1, g + 2.48, -.1), F(W + .1, g + 2.13, 1.6), F(-.1, g + 2.13, 1.6), shade(A, .7));
  for (let k = 0; k < 5; k++) { const p = F(.45 + k * .82, 0, .65); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: g + .62, y1: g + .95, r0: .38, r1: .15, sides: 6, hex: jitter(b, h[k % 3], .12) }); } solid([F(0, 0, 0), F(W, 0, 0), F(W, 0, 1.3), F(0, 0, 1.3)], g + 1); } }

// Portals: the name of the market at the south mouth of the arcade and at the north lane.
function portal(at, dir, w, text, size) {
  const d = Math.hypot(...dir), nx = dir[0] / d, nz = dir[1] / d, g = ground(...at), f = (u, y, o = 0) => [at[0] + nz * u + nx * o, g + y, at[1] - nx * u + nz * o], r = (u, y, o = 0) => f(-u, y, -o);
  for (const s of BOTH) { for (const [t, k] of [[f, s], [r, -s]]) { bar(b, t, k * w - .32, k * w + .32, -.5, 5, 0, .3, 0x8f5d47); bar(b, t, k * w - .38, k * w + .38, -.5, .6, 0, .37, 0x918a7e); for (let j = 1; j < 6; j++) panel(b, t, k * w - .32, k * w + .32, j * .75 + .5, j * .75 + .54, .31, 0x6f4636); panel(b, t, k * w - .12, k * w + .12, 3.3, 3.95, .32, 0xe9d3a0, GLOW); } solid([f(s * w - .38, 0, .37), f(s * w + .38, 0, .37), f(s * w + .38, 0, -.37), f(s * w - .38, 0, -.37)], g + 5); }
  const n = 8, W = w + .5, Y = u => 6.2 + .75 * (1 - (u / W) ** 2);
  for (const t of [f, r]) for (let i = 0; i < n; i++) { const a = -W + i * 2 * W / n, c = a + 2 * W / n; addQuad(b, t(a, 4.9, .3), t(c, 4.9, .3), t(c, Y(c), .3), t(a, Y(a), .3), 0x2f5450); if (t === f) addQuad(b, f(a, Y(a), .45), f(c, Y(c), .45), f(c, Y(c), -.45), f(a, Y(a), -.45), 0x9b7a48); addStrut(b, t(a, Y(a), .42), t(c, Y(c), .42), .07, 0xa8854f); }
  addQuad(b, f(-W, 4.9, -.3), f(W, 4.9, -.3), f(W, 4.9, .3), f(-W, 4.9, .3), 0x9b7a48);
  signText(b, f, text, 0, 5.2, size, { d: .33, bucket: GLOW, w: .13 }); signText(b, r, '웃장', 0, 5.25, size * .9, { d: .33, w: .13 });
}
portal([17.6, 22.2], [.02, 1], 4.6, '순천 웃장', 1.05); portal([19, -51.6], [.06, -1], 2.9, '순천 웃장', .85);
{ const { f, l } = along(HALLS[1].p[3], HALLS[1].p[2]), y = HALLS[1].top - .95; bar(b, f, l / 2 - 5, l / 2 + 5, y, y + 1.35, .1, .3, 0x7a3f3a, GLOW); signText(b, f, '웃장 국밥골목', l / 2, y + .28, .8, { d: .32, bucket: GLOW, gap: .22 }); }
addBox(b, 30, 31, 0, .3, -35, -34, brick);
if (process.env.COLL) (await import('node:fs')).writeFileSync(process.env.COLL, JSON.stringify(coll));
await finishModel(b, id, { quantum: .002, fine: 1, indoors: 20 });
