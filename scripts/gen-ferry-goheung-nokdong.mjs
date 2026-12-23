// Nokdong New Port ferry terminal, Goheung. The new port was built from 1995 to
// 2001 and sends ferries to Jeju and Geomundo. The long hall stands on the 88 by
// 23 m mapped outline. Everything else is read from the satellite picture: a
// white roof that slopes along both sides of a grey deck, a tall white hollow
// crest shaped like a bow, a second curved white building on the street side,
// the link between both, the round garden terrace and the covered quay walk.
// Storeys, heights, facades, doors and signs are estimated.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const id = 'ferry-goheung-nokdong', b = startModel(2001, [.62, .54, .4]);
// Straight wall from p to q; the outside is on the left of a walk towards q (z runs south).
const run = ([x0, z0], [x1, z1]) => { const l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l]; return [l, (u, y, d = 0) => [x0 + t[0] * u - t[1] * d, y, z0 + t[1] * u + t[0] * d]]; };
const turn = P => P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? [...P].reverse() : P;
const sides = P => turn(P).map((p, i, a) => [p, a[(i + 1) % a.length]]);
// Horizontal face; y may be a number or a height function of (x, z).
const cap = (P, y, hex, down = false) => { const v = P.map(p => new Vector2(p[0], p[1])), h = typeof y === 'function' ? y : () => y;
  for (const t of ShapeUtils.triangulateShape(v, [])) { const q = t.map(i => [P[i][0], h(...P[i]), P[i][1]]), up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0; if (up === down) q.reverse(); addTri(b, ...q, hex); } };
const prism = (P, y0, y1, hex, top = hex, soffit = false) => { for (const [p, q] of sides(P)) { const [l, f] = run(p, q); panel(b, f, 0, l, y0, y1, 0, hex); } cap(P, y1, top); if (soffit) cap(P, y0, shade(hex, .8), true); };
// Parapet along open lines: outer face, inner face, coping.
const parapet = (p, q, y0, y1, hex, w = .3) => { const [l, f] = run(p, q); panel(b, f, 0, l, y0, y1, .02, hex); addQuad(b, f(l, y0, -w), f(0, y0, -w), f(0, y1, -w), f(l, y1, -w), shade(hex, .85)); addQuad(b, f(0, y1, .02), f(l, y1, .02), f(l, y1, -w), f(0, y1, -w), shade(hex, 1.04)); };
// Glazing: panes, thin flat mullions, optional deeper posts every `post` panes.
function glaze(f, u0, u1, y0, y1, cols, rows, { lit = .25, d = .02, tint = glass, line = frame, post = 0, t = .045, tr = .04 } = {}) {
  const w = (u1 - u0) / cols, h = (y1 - y0) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const on = b.rng() < lit; panel(b, f, u0 + i * w, u0 + (i + 1) * w, y0 + j * h, y0 + (j + 1) * h, d, on ? shade(HUE.glassPale, .62 + b.rng() * .28) : jitter(b, tint, .12), on ? GLOW : 0); }
  for (let i = 0; i <= cols; i++) if (post && i % post === 0) bar(b, f, u0 + i * w - .09, u0 + i * w + .09, y0, y1, d, d + .2, line); else panel(b, f, u0 + i * w - t, u0 + i * w + t, y0, y1, d + .04, line);
  for (let j = 0; j <= rows; j++) panel(b, f, u0, u1, y0 + j * h - tr, y0 + j * h + tr, d + .05, line);
}
// Clad wall with joints and window bands: bands = [[y0, y1, panes a bay]].
function wall(p, q, y0, y1, { hex = white, bands = [], bay = 6, joint = 1.6, lit = .22, gap = .5, skip = [] } = {}) {
  const [l, f] = run(p, q), n = Math.max(1, Math.round(l / bay)), w = l / n;
  for (let k = 0; k < n; k++) { panel(b, f, k * w, (k + 1) * w, y0, y1, 0, jitter(b, hex, .025)); if (joint) panel(b, f, k * w - .015, k * w + .015, y0, y1, .012, shade(hex, .66)); }
  if (joint) for (let y = y0 + joint; y < y1 - .2; y += joint) panel(b, f, 0, l, y, y + .03, .01, shade(hex, .7));
  bands.forEach(([a, c, m = 3], j) => { for (let k = 0; k < n; k++) { if (skip.includes(k + ':' + j)) continue; const s = k * w + gap, e = (k + 1) * w - gap; glaze(f, s, e, a, c, m, 1, { lit, d: .03 }); bar(b, f, s - .08, e + .08, a - .12, a, 0, .14, shade(hex, .8)); } });
  return [l, f];
}
// Two-leaf glass doors.
function doors(f, u, y, d = .05, w = 2.6) {
  bar(b, f, u - w / 2, u + w / 2, y, y + 2.6, 0, d + .1, frame);
  for (const s of BOTH) { panel(b, f, u + (s < 0 ? -w / 2 + .1 : .04), u + (s < 0 ? -.04 : w / 2 - .1), y + .06, y + 2.3, d + .115, 0x8ca0a5, GLOW); panel(b, f, u + s * .2 - .03, u + s * .2 + .03, y + .85, y + 1.5, d + .14, 0xb6b9b7); }
  panel(b, f, u - w / 2 + .1, u + w / 2 - .1, y + 1.1, y + 1.17, d + .125, 0xb9bcba);
}
const post = (x, z, y0, y1, r, hex, n = 8) => addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0: r, r1: r, sides: n, hex, capTop: false });
const plant = (x, z, y, w = 1.4, d = 1, h = 1.4) => { addBox(b, x - w, x + w, y, y + h, z - d, z + d, 0x959b9b); for (const v of [.3, .6, .9]) addBox(b, x - w - .03, x + w + .03, y + v * h - .1, y + v * h, z - d - .03, z + d + .03, 0x747b7b); };

const G = 3, F = G + .15, D = G + 9.4;   // ground, floor, grey roof deck
const white = 0xc8cbca, pale = 0xa4abad, frame = 0x63737a, glass = 0x456470, sea = 0x2d6184, stone = 0x86817a, deckC = 0x98938b, sand = 0xa8967c, dark = 0x343d42;
// White roof rim: high over the west block, falling towards the east end.
const rim = x => x < -21.5 ? D + 2.2 : D + 2.2 - 3 * (x + 21.5) / 65.5;
const ZF = 10.6, ZB = -10.8, XA = -43.6, XB = 44;
// Long walls with sloping head: base, glazing by floor, white cladding between.
function long(p, q, bands, bay) {
  const [l, g] = run(p, q), s = q[0] > p[0] ? 1 : -1, n = Math.round(l / bay), w = l / n, H = u => rim(p[0] + s * u) - .1;
  for (let k = 0; k < n; k++) { const a = k * w, c = a + w; addQuad(b, g(a, 0), g(c, 0), g(c, H(c)), g(a, H(a)), jitter(b, white, .025)); panel(b, g, a - .015, a + .015, F, H(a), .012, shade(white, .66)); }
  for (const y of [F + 3.6, F + 4.6, F + 7.6]) panel(b, g, 0, l, y, y + .03, .012, shade(white, .68));
  panel(b, g, 0, l, 0, F + .5, .05, stone); for (const [a, c, y0, y1, cols, rows, lit] of bands) glaze(g, a, c, y0, y1, cols, rows, { lit, post: 4 });
  return [l, g];
}
const [L, f] = long([XA, ZF], [XB, ZF], [[2, 21, F + .8, F + 3.3, 10, 1, .4], [2, 21, F + 4.9, F + 7.4, 10, 1, .25], [58, 85, F + .8, F + 3.3, 14, 1, .4], [58, 78, F + 4.9, F + 7.2, 10, 1, .25]], 4.4);
const [, r] = long([XB, ZB], [XA, ZB], [[3, 27, F + .8, F + 3.3, 12, 1, .4], [30, 66, F + .5, F + 7.6, 16, 3, .3], [69, 86, F + .8, F + 3.3, 8, 1, .3], [69, 86, F + 4.9, F + 7.4, 8, 1, .2]], 4.4);
for (const [p, q] of [[[XB, ZF], [XB, ZB]], [[XA, ZB], [XA, ZF]]]) { const [l, g] = run(p, q), h = rim(p[0]) - .1; panel(b, g, 0, l, 0, h, 0, white); panel(b, g, 0, l, 0, F + .5, .05, stone); for (let u = 2.6; u < l; u += 2.65) panel(b, g, u, u + .03, F, h, .012, shade(white, .66)); for (const y of [F + 4.9, F + .9]) glaze(g, 4, l - 4, y, y + 2.3, 6, 1, { lit: .3, post: 3 }); if (p[0] < 0) glaze(g, 4, l - 4, F + 8.2, h - .7, 6, 1, { lit: .2 }); }
// White roof: west block, two sloping strips, east end; grey deck between them.
const I0 = -21.5, I1 = 39.4, J0 = -5.4, J1 = 4.2, slope = (x0, x1, z0, z1) => { const n = Math.max(1, Math.round((x1 - x0) / 6)); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n; addQuad(b, [a, rim(a + .001), z1], [c, rim(c), z1], [c, rim(c), z0], [a, rim(a + .001), z0], jitter(b, 0xc3c9ce, .015)); if (i) addBox(b, a - .04, a + .04, rim(a) - .05, rim(a) + .07, z0 + .1, z1 - .1, 0xa9b1b5); } };
slope(XA - .5, I0, ZB - .5, ZF + .5); slope(I0, I1, ZB - .5, J0); slope(I0, I1, J1, ZF + .5); slope(I1, XB + .5, ZB - .5, ZF + .5);
for (const [p, q] of sides([[XA - .5, ZF + .5], [I0, ZF + .5], [XB + .5, ZF + .5], [XB + .5, ZB - .5], [I0, ZB - .5], [XA - .5, ZB - .5]])) { const [l, g] = run(p, q); addQuad(b, g(0, rim(p[0]) - .6), g(l, rim(q[0]) - .6), g(l, rim(q[0]) + .02), g(0, rim(p[0]) + .02), 0xd0d2d0); addQuad(b, g(l, rim(q[0]) - .6), g(0, rim(p[0]) - .6), g(0, rim(p[0]) - .6, -.55), g(l, rim(q[0]) - .6, -.55), pale); }
cap([[I0, J0], [35, J0], [35, J1], [I0, J1]], D, deckC); cap([[35, J0], [I1, J0], [I1, J1], [35, J1]], D - 3, 0x33566a); for (let i = 1; i < 4; i++) addBox(b, 35 + i * 1.1 - .04, 35 + i * 1.1 + .04, D - 3, D - 2.9, J0, J1, 0x8d9b9f);
addBox(b, 34.8, 35.1, D - 3, D + .3, J0, J1, white); addBox(b, I0 - .02, I0 + .1, D, rim(I0) - .02, J0, J1, pale);
for (const [z, s] of [[J0, 1], [J1, -1]]) { const n = 8; for (let i = 0; i < n; i++) { const a = I0 + (I1 - I0) * i / n, c = I0 + (I1 - I0) * (i + 1) / n, q = [[a, D - 3, z], [c, D - 3, z], [c, Math.max(D - 2.9, rim(c)), z], [a, rim(a + .001), z]]; addQuad(b, ...(s > 0 ? q : q.reverse()), pale); } addBox(b, 8, 35, D, D + .35, z - (s > 0 ? 0 : .22), z + (s > 0 ? .22 : 0), white); }
for (const [x, z] of [[12.4, -3], [16, -1.4], [12, .6], [19.8, 1.4], [25.4, -.8], [29, -3.2]]) plant(x, z, D, .7, .5, .9);
// Tall white crest: a hollow bow open to the sky, with a square stair head behind it.
{ const y0 = D, y1 = D + 7.2, O = [[-16.6, 1.8], [-8.6, 1.7], [-6.2, 1.1], [-5.4, 0], [-6.2, -1.1], [-8.6, -1.7], [-16.6, -1.8]], N = [[-16.6, 1.25], [-8.8, 1.15], [-6.9, .6], [-6.4, 0], [-6.9, -.6], [-8.8, -1.15], [-16.6, -1.25]], T = x => y1 - 1.6 * (-5.4 - x) / 14; const at = ([x, z], y) => [x, y, z];
  for (let i = 0; i < 6; i++) { const [p, q, u, v] = [O[i], O[i + 1], N[i], N[i + 1]]; addQuad(b, at(p, y0), at(q, y0), at(q, T(q[0])), at(p, T(p[0])), white); addQuad(b, at(v, y0), at(u, y0), at(u, T(u[0])), at(v, T(v[0])), pale); addQuad(b, at(p, T(p[0])), at(q, T(q[0])), at(v, T(v[0])), at(u, T(u[0])), 0xd3d5d3); if (i === 0 || i === 5) for (const y of [2.2, 4.2]) { const [l, g] = run(p, q); panel(b, g, .3, l - .3, y0 + y, y0 + y + .06, .012, shade(white, .7)); } }
  cap(N, y0 + .5, 0x3c4548); addBox(b, -20.2, -16.4, y0, y0 + 5.9, -2.1, 2.1, white); addBox(b, -20.4, -16.2, y0 + 5.9, y0 + 6.1, -2.3, 2.3, 0xd3d5d3); const [l, g] = run([-20.2, 2.1], [-16.4, 2.1]); glaze(g, .6, l - .6, y0 + .3, y0 + 2.6, 2, 1, { lit: .3 }); }
// Glazed concourse front with its lower steel canopy towards the garden.
{ const a = 24, c = 56.5; glaze(f, a, c, F + .1, F + 8.6, 14, 4, { lit: .35, post: 2, d: .05 }); addBox(b, XA + a - 2, XA + c + 4, G + 4.1, G + 4.35, ZF, ZF + 3.2, 0x8e999d, 0, { bottom: true }); for (let i = 0; i < 16; i++) addBox(b, XA + a - 1 + i * 2.35, XA + a - .85 + i * 2.35, G + 4.35, G + 4.6, ZF, ZF + 3.1, white); for (let i = 0; i < 8; i++) { const x = XA + a - 1.4 + i * 5; post(x, ZF + 2.9, 0, G + 4.1, .13, white); addBox(b, x + 2, x + 2.8, G + 4.06, G + 4.11, ZF + 1.4, ZF + 1.7, 0xfff0d2, GLOW, { bottom: true }); }
  for (const u of [28, 40, 52]) doors(f, u, F, .1, 3.2); addBox(b, XA, XB - 6, 0, F - .02, ZF, ZF + 3.6, 0x918c84);
  signText(b, f, '녹동신항 여객선터미널', 11.6, F + 8.35, 1.5, { d: .05, hex: sea, bucket: GLOW, gap: .16, w: .2 }); }
// Quay front: gates, canopy, covered walk beside the berths.
for (const [u, t] of [[36, '거문도'], [48, '제주'], [60, '도착']]) { doors(r, u, F, .12, 3); bar(b, r, u - 2, u + 2, F + 2.7, F + 3.4, .1, .32, sea); signText(b, r, t, u, F + 2.82, .46, { d: .34, bucket: GLOW, gap: .34, hex: 0xeee9da }); }
addBox(b, XA, 32, 0, F - .02, -20.6, ZB, 0x8f8a80); for (const [x0, x1] of [[-28, -8], [10, 32]]) { const n = Math.round((x1 - x0) / 2.5); for (let i = 0; i < n; i++) { const x = x0 + i * 2.5; for (const [z0, z1, y0, y1] of [[-20.6, -18.9, 2.7, 3.2], [-18.9, -17.2, 3.2, 2.7]]) { addQuad(b, [x, G + y1, z1], [x + 2.4, G + y1, z1], [x + 2.4, G + y0, z0], [x, G + y0, z0], i % 2 ? 0xb9aba4 : 0xc4bbb5); addQuad(b, [x, G + y0 - .05, z0], [x + 2.4, G + y0 - .05, z0], [x + 2.4, G + y1 - .05, z1], [x, G + y1 - .05, z1], 0x9f9893); } if (i % 2 === 0) for (const z of [-20.3, -17.5]) post(x + .1, z, 0, G + 2.75, .08, white, 6); } }
for (const x of [-7.6, 19.6]) { addBox(b, x - 1.5, x + 1.5, G + 3, G + 3.2, -17.2, ZB, 0x4b5a58, 0, { bottom: true }); for (const s of BOTH) post(x + s * 1.3, -14.4, 0, G + 3, .09, white, 6); }
// Second building: a white block bent along the street.
{ const Z0 = x => 27 - .25 * Math.cos((x + 39) / 53 * Math.PI) + 3.6 * Math.max(0, (x + 12) / 25.5) ** 1.6, Z1 = x => 38 + .5 * Math.sin((x + 39) / 53 * 5) + 1.4 * Math.max(0, (x + 8) / 21.5), xs = [-37, -29, -21, -13, -5, 1.5, 7.5, 13.5], H = G + 9.4, P = [...xs.map(x => [x, Z1(x)]), ...[...xs].reverse().map(x => [x, Z0(x)]), [-39.4, 29.4], [-39.4, 34.4]];
  for (const [p, q] of sides(P)) { const [l, g] = run(p, q), street = p[1] > 33 && q[1] > 33, big = l > 5; panel(b, g, 0, l, 0, H + .7, 0, jitter(b, white, .02)); panel(b, g, 0, l, 0, F + .5, .05, stone); panel(b, g, -.015, .015, F, H, .012, shade(white, .7)); for (const y of [F + 3.8, F + 7.9]) panel(b, g, 0, l, y, y + .03, .012, shade(white, .68));
    if (big) { const m = Math.max(2, Math.round(l / 2)); glaze(g, .7, l - .7, F + .8, F + 3.3, m, 1, { lit: .35, d: .03 }); if (l < 9 || !street) glaze(g, .7, l - .7, F + 4.8, F + 7.1, m, 1, { lit: .25, d: .03 }); bar(b, g, .5, l - .5, F + 7.1, F + 7.25, 0, .5, pale); }
    addQuad(b, g(l, H, -.3), g(0, H, -.3), g(0, H + .7, -.3), g(l, H + .7, -.3), pale); bar(b, g, -.05, l + .05, H + .55, H + .75, -.32, .12, 0xd2d4d2); }
  cap(P, H, 0xb9bfc1); addBox(b, -26, -22.4, H, H + .5, 31.6, 34, white); addBox(b, -25.6, -22.8, H + .5, H + .56, 31.9, 33.7, 0x3a4c50); plant(2, 33.5, H, 1.3, .9, 1.2); plant(5.6, 34, H, 1.3, .9, 1.2);
  const [l, g] = run([-29, Z1(-29)], [-13, Z1(-13)]); bar(b, g, l / 2 - 3, l / 2 + 3, F + 3.35, F + 3.6, 0, 1.8, white); doors(g, l / 2, F, .3, 3.2); signText(b, g, '고흥 녹동신항', l / 2, F + 8.15, 1.15, { d: .32, hex: sea, bucket: GLOW, gap: .22, w: .15 }); addBox(b, -26, -16, 0, F - .02, 38, 40.6, 0x918c84); }
// Link with an outside stair between the two buildings.
{ addBox(b, -19.6, -15.6, G + 3.9, G + 7.6, ZF - .2, 27.2, white, 0, { bottom: true }); for (const s of [run([-15.6, 27], [-15.6, ZF]), run([-19.6, ZF], [-19.6, 27])]) glaze(s[1], .4, s[0] - .4, G + 4.7, G + 7, 8, 1, { lit: .3 }); for (const z of [15, 20.6]) for (const x of [-19, -16.2]) addBox(b, x - .2, x + .2, 0, G + 3.9, z - .2, z + .2, pale); addBox(b, -19.9, -15.3, G + 7.6, G + 7.75, ZF, 27, 0xd2d4d2);
  for (let i = 0; i < 20; i++) addBox(b, -23.2, -20, G - .3 + i * .21, G - .04 + i * .21, 26 - i * .62, 26.62 - i * .62, i % 2 ? 0xb3afa7 : 0xa29e96, 0, { bottom: true }); addBox(b, -23.2, -19.6, G + 3.9, G + 4.1, ZF, 13.7, 0xaaa69e, 0, { bottom: true }); handrail(b, [[-23.1, G + .2, 26.4], [-23.1, G + 4.1, 13.8], [-23.1, G + 4.1, ZF + .2]], { step: 1.9, rails: 2 }); }
// Round garden terrace with a pool, clipped shrubs.
{ const c = [21.4, 23.6], ring = (rx, rz, n = 20) => Array.from({ length: n }, (_, i) => [c[0] + rx * Math.cos(i / n * 2 * Math.PI), c[1] + rz * Math.sin(i / n * 2 * Math.PI)]); prism(ring(8.4, 7.2), 0, G + .45, stone, sand); prism([[19.4, 21], [25.6, 21.4], [25.4, 26.6], [19.8, 26]], G + .45, G + .8, 0x9b8c76, 0x3f545c); for (let i = 0; i < 6; i++) { const t = 2.4 + i * .5; addBox(b, c[0] + 7 * Math.cos(t) - .7, c[0] + 7 * Math.cos(t) + .7, G + .85, G + .93, c[1] + 5.8 * Math.sin(t) - .25, c[1] + 5.8 * Math.sin(t) + .25, 0x7b5d43, 0, { bottom: true }); addBox(b, c[0] + 7 * Math.cos(t) - .5, c[0] + 7 * Math.cos(t) + .5, G + .4, G + .86, c[1] + 5.8 * Math.sin(t) - .18, c[1] + 5.8 * Math.sin(t) + .18, stone); }
  for (const x of [-8, -4.4, -.8, 2.8, 6.4]) addPolyFrustum(b, { cx: x, cz: 22.6, y0: G - .6, y1: G + 1.5, r0: 1.2, r1: .7, sides: 9, hex: 0x46553c }); }
for (const x of [-38, -32]) for (const z of [17]) { addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: G + 7.6, r0: .1, r1: .05, sides: 7, hex: 0xaab0b0 }); }
await finishModel(b, id, { fine: 1, quantum: .002 });
