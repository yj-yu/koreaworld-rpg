// Jeongeup Station, the KTX building of 2015, seen from the plaza. The plan is
// read from an aerial picture (looked at for proportions only): a hall of about
// 52 by 50 m over the tracks under a white roof folded into four sloping faces
// around a flat top, a long glazed escalator hall that climbs from the plaza to
// the concourse, a passage over all tracks along the south-west side with
// covered stairs down to each platform, and the green roofed railway office on
// the far side. An east-west passage, 5,358 square metres of floor and two
// storeys built over the tracks are published. Storey heights, glazing,
// cladding and signs are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2015, [.62, .52, .36]), id = 'station-branch-jeongeup';
const white = 0xcdcecb, pale = 0xaeb3b4, frame = 0x59636a, glass = 0x4f6a77, stone = 0xb3a994, stoneD = 0x8f8674, base = 0x77736b, soffit = 0xa3a49f, conc = 0x9c9a94, blue = 0x2f4d66;
const CX = -10, CZ = 5, RX = 26, RZ = 25, X = 23, Z = 22;       // hall centre, half roof, half walls
const S = 10.25, F = 11.25, E = 16.2, EV = 16.9, TOP = 21.2;    // underside, concourse floor, wall head, eaves, flat roof
const W = side => wallFrame(side, side === 'front' || side === 'back' ? Z : X, CX, CZ);
const lamp = 0xffe9c4;

function clad(f, u0, u1, y0, y1, { w = 1.8, h = .9 } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / w)), m = Math.max(1, Math.round((y1 - y0) / h)), a = (u1 - u0) / n, c = (y1 - y0) / m;
  panel(b, f, u0, u1, y0, y1, 0, stoneD);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) panel(b, f, u0 + i * a + .015, u0 + (i + 1) * a - .015, y0 + j * c + .015, y0 + (j + 1) * c - .015, .012, jitter(b, stone, .07));
}
const doors = (f, u, y, w, d) => { bar(b, f, u - w - .1, u + w + .1, y, y + 2.75, d, d + .16, frame); for (const s of BOTH) panel(b, f, u + (s < 0 ? -w : .04), u + (s < 0 ? -.04 : w), y + .06, y + 2.45, d + .17, 0x8ea1a6, GLOW); bar(b, f, u - w, u + w, y + 1.02, y + 1.09, d + .17, d + .22, 0xa9acaa); };

// Roof: four white folded faces round a flat top, thin eaves, folded soffit.
{
  const IX = 15.6, IZ = 17, ring = (x, z, y) => [[CX - x, y, CZ + z], [CX + x, y, CZ + z], [CX + x, y, CZ - z], [CX - x, y, CZ - z]];
  const o = ring(RX, RZ, EV), i = ring(IX, IZ, TOP), e = ring(RX, RZ, EV - .42), w = ring(X, Z, E + .02), mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
  for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, n = k % 2 ? 16 : 17;
    for (let s = 0; s < n; s++) { const a = s / n, c = (s + 1) / n; addQuad(b, mix(o[k], o[j], a), mix(o[k], o[j], c), mix(i[k], i[j], c), mix(i[k], i[j], a), jitter(b, white, .018));
      if (s) { const p = mix(o[k], o[j], a), q = mix(i[k], i[j], a); addStrut(b, [p[0], p[1] + .02, p[2]], [q[0], q[1] + .02, q[2]], .035, 0xaeb0ad); } }
    addQuad(b, e[k], e[j], o[j], o[k], white);
    for (let s = 0; s < 8; s++) addQuad(b, mix(w[k], w[j], s / 8), mix(w[k], w[j], (s + 1) / 8), mix(e[k], e[j], (s + 1) / 8), mix(e[k], e[j], s / 8), jitter(b, soffit, .04));
    addStrut(b, o[k], i[k], .1, 0xbcbeba); addStrut(b, i[k], i[j], .14, 0xb3b4b0); }
  for (let s = 0; s < 6; s++) { const a = CX - IX + s * IX / 3, c = a + IX / 3; addQuad(b, [a, TOP, CZ + IZ], [c, TOP, CZ + IZ], [c, TOP, CZ - IZ], [a, TOP, CZ - IZ], jitter(b, 0xa7a49b, .025)); }
  for (const u of [-8, 0, 8]) addBox(b, CX + u - .8, CX + u + .8, TOP, TOP + .35, CZ - 12, CZ - 10.4, pale);
  for (let k = 0; k < 7; k++) { const u = CX - 19.5 + k * 6.5, y = E + .3; if (Math.abs(u - CX) > 6) addQuad(b, [u - 1, y - .06, CZ + Z + 1.2], [u + 1, y - .06, CZ + Z + 1.2], [u + 1, y + .02, CZ + Z + 1.55], [u - 1, y + .02, CZ + Z + 1.55], lamp, GLOW); }
}

// Concourse: glass to the plaza, stone corners, ribbon windows at the sides.
addBox(b, CX - X, CX + X, S, F, CZ - Z, CZ + Z, conc, 0, { bottom: true });
{
  const f = W('front'), r = W('back');
  for (const [g, h] of [[f, X], [r, X], [W('left'), Z], [W('right'), Z]]) { bar(b, g, -h - .25, h + .25, S - .1, F + .35, -.1, .4, white); bar(b, g, -h - .05, h + .05, E - .4, E + .02, -.1, .25, white); }
  for (const s of BOTH) {
    const a = s < 0 ? -X : X - 3.2; clad(f, a, a + 3.2, F + .35, E - .4, { w: 1.6, h: .92 });
    const u0 = s < 0 ? -X + 3.2 : 6.2, u1 = s < 0 ? -6.2 : X - 3.2;
    curtainWall(b, f, u0, u1, F + .35, E - .4, { cols: 9, rows: 3, glass, frame, lit: .5, depth: .16, bar: .07 });
    for (let i = 0; i <= 3; i++) { const u = u0 + i * (u1 - u0) / 3; bar(b, f, u - .11, u + .11, F + .35, E - .4, .1, .6, white); }
  }
  clad(r, -X, X, F + .35, E - .4, { w: 3.4, h: 1.5 });
  for (let i = 0; i < 9; i++) { const u = -X + 2.2 + i * 4.9; panel(b, r, u, u + 3.2, F + 1.4, F + 4.1, .02, 0x3a444a); for (let k = 0; k < 3; k++) panel(b, r, u + .08 + k * 1.04, u + 1.04 + k * 1.04, F + 1.48, F + 4.02, .03, jitter(b, glass, .15), (i + k) % 4 === 1 ? GLOW : 0); }
  for (const s of ['left', 'right']) {
    const g = W(s); clad(g, -Z, Z, F + .35, F + 1.4, { w: 3.6, h: 1.05 });
    curtainWall(b, g, -Z + .3, Z - .3, F + 1.4, E - .4, { cols: 16, rows: 2, glass, frame, lit: .3, depth: .1 });
    for (let i = 0; i <= 5; i++) { const u = -Z + .3 + i * (2 * Z - .6) / 5; bar(b, g, u - .3, u + .3, F + .35, E - .4, 0, .2, pale); }
  }
  // Large name on the glass to the right of the escalator hall.
  bar(b, f, 8.2, 18, E - 2.95, E - .75, .62, .8, blue); signText(b, f, '정읍역', 13.1, E - 2.6, 1.5, { d: .83, bucket: GLOW, hex: 0xe6e8e2, gap: .5 });
}
// Columns between the tracks and on the platforms, cross beams above.
for (const z of [17.5, 2.1, -8, -15.8]) {
  for (let k = -2; k < 3; k++) { const x = CX + k * 10.7; addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: S - 1, r0: .5, r1: .5, sides: 10, hex: conc, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: 3.9, r0: .62, r1: .62, sides: 10, hex: 0x8a8882 }); }
  addBox(b, CX - X + .5, CX + X - .5, S - 1, S, z - .55, z + .55, soffit, 0, { bottom: true });
}
// Ground storey to the plaza: stone wall, offices and a few shop windows.
const P = 4.8, ZG = CZ + Z;
{
  const f = W('front'), g = wallFrame('back', -24.4, CX, 0);
  addBox(b, CX - X, CX + X, 0, S, 24.4, ZG - .02, stoneD, 0, {}); bar(b, f, -X, X, 0, P + .5, 0, .1, base);
  for (const s of BOTH) { const a = s < 0 ? -X : 5.8, c = s < 0 ? -5.8 : X; clad(f, a, c, P + .5, S - .1);
    for (let i = 0; i < 4; i++) { const u = a + .7 + i * 4.2; if (i === 1 && s > 0) { doors(f, u + 1.6, P, 1.1, .1); bar(b, f, u - .2, u + 3.4, P + 3, P + 3.2, 0, 1.3, white); continue; } panel(b, f, u, u + 3.2, P + .9, P + 3.2, .03, 0x3a444a); for (let k = 0; k < 2; k++) panel(b, f, u + .08 + k * 1.54, u + 1.54 + k * 1.54, P + .98, P + 3.12, .04, jitter(b, glass, .12), (i + k) % 2 ? GLOW : 0); bar(b, f, u - .1, u + 3.3, P + 3.2, P + 3.36, 0, .5, pale); panel(b, f, u, u + 3.2, P + 3.9, P + 4.7, .03, 0x4c5a62); for (let k = 1; k < 3; k++) panel(b, f, u, u + 3.2, P + 3.9 + k * .27 - .02, P + 3.92 + k * .27, .045, pale); } }
}

// Escalator hall: white frame, two glass strips in the sloping roof, open lobby canopy.
{
  const x0 = -15.7, x1 = -4.1, z1 = 59.5, z0 = ZG, zc = 68, G1 = 6.35, yl = 10, yh = 15.6, L = z1 - z0, roof = z => yl + (yh - yl) * (z1 - z) / L, sill = z => Math.min(F, G1 + .5 + (F - G1) * Math.max(0, z1 - 3 - z) / (L - 6));
  const strips = [[x0 - .3, x0 + 1.1, white], [x0 + 1.1, x0 + 4.1, glass], [x0 + 4.1, x1 - 4.1, white], [x1 - 4.1, x1 - 1.1, glass], [x1 - 1.1, x1 + .3, white]], n = 9;
  for (const [a, c, h] of strips) { const g = h === glass, d = g ? -.06 : .1; for (let k = 0; k < (g ? n : 1); k++) { const m = g ? n : 1, p = z1 - 1 + (z0 - z1 + 4) * k / m, q = z1 - 1 + (z0 - z1 + 4) * (k + 1) / m; addQuad(b, [a, roof(p) + d, p], [c, roof(p) + d, p], [c, roof(q) + d, q], [a, roof(q) + d, q], g ? jitter(b, h, .12) : h, g && k % 3 === 1 ? GLOW : 0); if (g) addStrut(b, [a, roof(p) + .02, p], [c, roof(p) + .02, p], .06, white); } }
  for (const [p, q] of [[z1, z1 - 1], [z0 + 3, z0 - 3]]) addQuad(b, [x0 - .3, roof(p) + .1, p], [x1 + .3, roof(p) + .1, p], [x1 + .3, roof(q) + .1, q], [x0 - .3, roof(q) + .1, q], p === z1 ? white : 0xb9ad98);
  for (const s of BOTH) {
    const x = s < 0 ? x0 : x1, q = (y0, y1, za, zb, hex, d = 0, k = 0) => { const v = [[x + s * d, y0(za), za], [x + s * d, y0(zb), zb], [x + s * d, y1(zb), zb], [x + s * d, y1(za), za]]; addQuad(b, ...(s > 0 ? v : v.reverse()), hex, k); };
    for (let k = 0; k < 10; k++) { const a = z1 - k * L / 10, c = z1 - (k + 1) * L / 10; q(() => 0, z => sill(z), a, c, jitter(b, stone, .05)); q(z => sill(z), z => roof(z) - .55, a, c, jitter(b, glass, .15), 0, k % 3 === 1 ? GLOW : 0); addStrut(b, [x + s * .04, sill(a), a], [x + s * .04, roof(a) - .5, a], .07, white); addStrut(b, [x + s * .04, (sill(a) + roof(a)) / 2, a], [x + s * .04, (sill(c) + roof(c)) / 2, c], .04, frame); }
    q(z => roof(z) - .6, z => roof(z) + .1, z1, z0, white, .3); const v = [[x + s * .3, roof(z1) - .6, z1], [x + s * .3, roof(z0) - .6, z0], [x, roof(z0) - .6, z0], [x, roof(z1) - .6, z1]]; addQuad(b, ...(s > 0 ? v.reverse() : v), pale); q(z => sill(z) - .1, z => sill(z) + .1, z1, z0, white, .06);
  }
  // Lobby: doors under a flat stone-coloured canopy, name on its edge.
  const g = wallFrame('front', z1, CX), U = (x1 - x0) / 2; curtainWall(b, g, -U, U, G1, yl - .5, { cols: 8, rows: 2, glass, frame, lit: .7, depth: .12, bar: .07 }); for (const u of [-3.9, 0, 3.9]) doors(g, u, G1, 1.3, .13);
  addBox(b, x0 - .3, x1 + .3, yl - .55, yl + .12, z1 + .02, zc, 0xb9ad98, 0, { bottom: true }); const h = wallFrame('front', zc, CX); bar(b, h, -U - .32, U + .32, yl - .6, yl + .2, -.05, .12, white);
  bar(b, h, -5.6, 5.6, yl + .2, yl + 2.1, -.3, -.1, blue); signText(b, h, '정읍역', 0, yl + .48, 1.35, { d: -.08, bucket: GLOW, hex: 0xe6e8e2, gap: .55 }); panel(b, wallFrame('back', -zc + .3, CX), -5.6, 5.6, yl + .2, yl + 2.1, 0, frame);
  for (const x of [x0 + .3, x0 + 4, x1 - 4, x1 - .3]) addBox(b, x - .28, x + .28, 0, yl - .5, zc - .95, zc - .4, stone);
  for (const x of [-13, -10, -7]) for (const z of [62, 65]) addBox(b, x - .7, x + .7, yl - .6, yl - .55, z - .12, z + .12, lamp, GLOW, { bottom: true, top: false });
  addBox(b, x0 - .5, x1 + .5, 0, G1 - .01, z1 - .5, zc + 1.2, base); paving(b, x0 - .45, x1 + .45, z1, zc + 1.15, G1 + .01, { size: 2, hex: 0xa29b90, bed: false }); addBox(b, x0 + .6, x1 - .6, G1, G1 + .03, zc + .5, zc + .8, 0xa9883e);
}

// Passage over all tracks along the south-west side, with a lift end at the west street.
const A0 = -44.8, A1 = -38, AC = (A0 + A1) / 2, AW = (A1 - A0) / 2, PT = F + 3.4, Q0 = -76.5, Q1 = 24;
{
  const L = (Q1 - Q0) / 2, cz = (Q0 + Q1) / 2;
  addBox(b, A0, A1, S + .1, F, Q0, Q1, pale, 0, { bottom: true });
  for (const s of ['left', 'right']) { const f = wallFrame(s, AW, AC, cz); curtainWall(b, f, -L, L, F, PT, { cols: 26, rows: 1, glass, frame, lit: .35, depth: .1, spandrel: .28 }); bar(b, f, -L, L, S + .05, F + .5, 0, .14, white); bar(b, f, -L, L, PT, PT + .35, 0, .24, white); }
  for (const s of ['front', 'back']) { const f = wallFrame(s, L, AC, cz); curtainWall(b, f, -AW, AW, F, PT, { cols: 4, rows: 2, glass, frame, lit: .5, depth: .1 }); bar(b, f, -AW, AW, S + .05, F + .2, 0, .14, white); bar(b, f, -AW - .24, AW + .24, PT, PT + .35, 0, .24, white); }
  for (let k = 0; k < 10; k++) { const p = Q1 + .2 - k * 10.09, q = p - 10.09; addQuad(b, [A0 - .2, PT + .35, p], [A1 + .2, PT + .35, p], [A1 + .2, PT + .35, q], [A0 - .2, PT + .35, q], jitter(b, 0xbdbdb6, .03)); }
  for (const z of [17.5, 2.1, -11, -25.5, -41.5, -52.7]) { for (const x of [A0 + 1.1, A1 - 1.1]) addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: S - .5, r0: .42, r1: .42, sides: 8, hex: conc, capTop: false }); addBox(b, A0 + .3, A1 - .3, S - .6, S + .12, z - .5, z + .5, soffit, 0, { bottom: true }); }
  // Short link into the hall.
  addBox(b, A1, CX - X, S + .1, F, -4, 8, pale, 0, { bottom: true }); addBox(b, A1, CX - X, PT - .2, PT + .2, -4.2, 8.2, white, 0, { bottom: true }); for (const s of ['front', 'back']) { const f = wallFrame(s, s === 'front' ? 8 : 4, -35.5, 0); curtainWall(b, f, -2.5, 2.5, F, PT, { cols: 3, rows: 1, glass, frame, lit: .4 }); }
  // West stair and lift block with the name to the street.
  const y0 = 3.4, T = PT + .9; addBox(b, A0 - .3, A1 + 2, 0, T, Q0 - .5, -66, stoneD); const U = 4.55, uc = (A0 + A1 + 1.7) / 2, w = wallFrame('back', -(Q0 - .5), uc);
  for (const [f, h] of [[w, U], [wallFrame('right', U, uc, -71.5), 5.5], [wallFrame('left', U, uc, -71.5), 5.5]]) { clad(f, -h, h, y0 + .3, T - .5, { w: 2.2, h: 1.6 }); bar(b, f, -h - .1, h + .1, T - .5, T + .3, -.2, .15, white); bar(b, f, -h, h, 0, y0 + .4, 0, .08, base); }
  curtainWall(b, w, -3.4, 3.4, y0 + 3.4, T - 2.7, { cols: 5, rows: 3, glass, frame, lit: .4, depth: .12, d: .05 }); doors(w, 0, y0, 1.4, .06); bar(b, w, -2.6, 2.6, y0 + 2.95, y0 + 3.2, 0, 1.8, white); bar(b, w, -2.8, 2.8, T - 2.5, T - .8, .05, .2, blue); signText(b, w, '정읍역', 0, T - 2.2, 1.1, { d: .23, bucket: GLOW, hex: 0xe6e8e2, gap: .4 });
  const r = wallFrame('right', U, uc, -71.5); curtainWall(b, r, -3.6, 0, y0 + 1, T - 1.4, { cols: 2, rows: 6, glass, frame, lit: .3, depth: .12, d: .05 });
}
// Covered stairs from the passage to the platforms: level, slope, then canopy.
function flight(z, s, len, yp, w = 1.9) {
  const x = s < 0 ? A0 : A1, pts = [[0, F], [3, F], [16, yp], [len, yp]], H = 3;
  for (let i = 0; i < 3; i++) { const [a, p] = pts[i], [c, q] = pts[i + 1], xa = x + s * a, xc = x + s * c, open = i === 2;
    const face = (y0, y1, k, hex, g = 0) => { const zz = z + k * w, v = [[xa, p + y0, zz], [xc, q + y0, zz], [xc, q + y1, zz], [xa, p + y1, zz]]; addQuad(b, ...(k * s > 0 ? v : v.reverse()), hex, g); };
    for (const k of BOTH) { face(H - .4, H + .1, k, white); if (!open) { face(-.4, .95, k, pale); face(.95, H - .4, k, jitter(b, glass, .12), i === 0 ? GLOW : 0); if (i) for (let j = 1; j < 5; j++) { const t = j / 5, xx = xa + (xc - xa) * t, y = p + (q - p) * t; addStrut(b, [xx, y + .95, z + k * w], [xx, y + H - .4, z + k * w], .05, frame); } } else for (const t of [.06, .5, .94]) { const xx = xa + (xc - xa) * t; addStrut(b, [xx, yp - .6, z + k * (w - .2)], [xx, yp + H - .35, z + k * (w - .2)], .09, pale); } }
    const t = [[xa, p + H + .1, z + w + .2], [xc, q + H + .1, z + w + .2], [xc, q + H + .1, z - w - .2], [xa, p + H + .1, z - w - .2]]; addQuad(b, ...(s > 0 ? t : t.reverse()), jitter(b, 0xc9cac6, .03));
    const u = [[xa, p + H - .4, z + w], [xc, q + H - .4, z + w], [xc, q + H - .4, z - w], [xa, p + H - .4, z - w]]; addQuad(b, ...(s < 0 ? u : u.reverse()), soffit); if (!open) { const d = u.map(v => [v[0], v[1] - H, v[2]]); addQuad(b, ...(s < 0 ? d : d.reverse()), conc); } }
  const e = wallFrame(s < 0 ? 'left' : 'right', 0, x + s * len, z); bar(b, e, -w - .2, w + .2, yp + H - .4, yp + H + .1, -.05, .08, white);
  for (let i = 0; i < 6; i++) { const xx = x + s * (16.4 - i * .4), y = yp + i * .2; addBox(b, xx - .2, xx + .2, yp - .6, y + .02, z - w + .1, z + w - .1, conc); }
}
for (const z of [19.3, -11.4, -25.6, -41.9]) flight(z, -1, 27, z > 0 ? 4.4 : 3.5);
for (const z of [-25.6, -41.9]) flight(z, 1, 31, 3.5);

// Railway office on the west side: green waterproof roof, white parapet, roof room.
{
  const x0 = -7.4, x1 = 19.6, z0 = -80, z1 = -67, y0 = 1.9, T = y0 + 7.2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, U = (x1 - x0) / 2, V = (z1 - z0) / 2;
  addBox(b, x0, x1, 0, T, z0, z1, 0xb7b3a6); addBox(b, x0 + .3, x1 - .3, T, T + .02, z0 + .3, z1 - .3, 0x2f7258);
  for (const [s, d, h] of [['front', V, U], ['back', V, U], ['left', U, V], ['right', U, V]]) { const f = wallFrame(s, d, cx, cz); bar(b, f, -h - .06, h + .06, T - .15, T + .75, -.25, .06, white); const n = Math.round(h * 2 / 4.4);
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const u = -h + (i + .5) * 2 * h / n, y = y0 + 1.1 + j * 3.4; if (s === 'back' && !j && i === 2) { bar(b, f, u - 1.1, u + 1.1, y - 1.1, y + 1.4, 0, .08, frame); bar(b, f, u - 1.7, u + 1.7, y + 1.6, y + 1.8, 0, 1.4, white); continue; } panel(b, f, u - 1.5, u + 1.5, y, y + 1.6, .02, 0x3a444a); for (const k of BOTH) panel(b, f, u + (k < 0 ? -1.42 : .04), u + (k < 0 ? -.04 : 1.42), y + .08, y + 1.52, .03, jitter(b, glass, .15), (i + j) % 3 === 1 && k > 0 ? GLOW : 0); } }
  addBox(b, -5.4, 3.4, T, T + 2.7, -79.6, -75.4, white); addBox(b, -5, 3, T + 2.7, T + 2.72, -79.2, -75.8, 0x2f7258);
}
await finishModel(b, id, { quantum: .004, fine: 1 });
