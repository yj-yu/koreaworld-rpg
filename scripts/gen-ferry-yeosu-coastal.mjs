// Yeosu coastal passenger terminal, 17 Yeogaekseonteomineol-gil. The plan is
// the 27 by 51 m building record beside this address in public/korea/m_4_19.bin.
// The street front follows the Korea Tourism Organization photo: grey tiles and
// a large window below a white band, blue glass panels above, a ribbed name
// board, a folded blue canopy on white splayed columns and a dark box over the
// far end. The green deck, the blue barrel roofs with one running out to the
// street and the covered walk along the quay follow the satellite picture.
// Heights, ends and the harbour front are estimated.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const id = 'ferry-yeosu-coastal', b = startModel(17, [.62, .54, .4]);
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

const G = 3, X = 25.5, Z = 13.5, F2 = G + 4.3, W = G + 9.2;   // ground, half plan, white band, roof deck
const white = 0xc8cac7, pale = 0xa5aaab, frame = 0x6d797e, glass = 0x32505c, tile = 0x82817d, panelBlue = 0x2b6e94, vault = 0x4e5c9c, green = 0x4c7c62, dark = 0x2c3236, stone = 0x7e7a73;
const [L, f] = run([-X, Z], [X, Z]), [, r] = run([X, -Z], [-X, -Z]), F = (x, y, d = 0) => f(x + X, y, d), R = (x, y, d = 0) => r(X - x, y, d);
// Blue glass panels, five courses, with a few top-hung windows.
function blues(g, u0, u1, y0, y1, open = []) {
  const n = Math.round((u1 - u0) / 1.95), w = (u1 - u0) / n, h = (y1 - y0) / 5; panel(b, g, u0, u1, y0, y1, 0, 0x17455f);
  for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const lit = open.includes(i + ':' + j); panel(b, g, u0 + i * w + .025, u0 + (i + 1) * w - .025, y0 + j * h + .025, y0 + (j + 1) * h - .025, .03, lit ? 0x274a5a : jitter(b, panelBlue, .09), lit ? GLOW : 0); if (lit) for (const v of [y0 + j * h, y0 + (j + 1) * h - .08]) panel(b, g, u0 + i * w, u0 + (i + 1) * w, v, v + .08, .06, dark); }
}
const tiles = (g, u0, u1, y0, y1) => { panel(b, g, u0, u1, y0, y1, 0, shade(tile, .62)); const n = Math.max(1, Math.round((u1 - u0) / 1.9)), w = (u1 - u0) / n, h = (y1 - y0) / 4; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) panel(b, g, u0 + i * w + .015, u0 + (i + 1) * w - .015, y0 + j * h + .015, y0 + (j + 1) * h - .015, .015, jitter(b, tile, .05)); };
// Street front.
panel(b, f, 0, L, 0, G + .15, .05, stone); tiles(f, 0, 4.4, G + .1, F2 - .45); glaze(f, 4.4, 16.4, G + .45, F2 - .75, 5, 2, { lit: .25, d: .04, post: 5, line: 0x2f3a3e }); panel(b, f, 4.4, 16.4, G + .1, G + .45, .02, tile); panel(b, f, 4.4, 16.4, F2 - .75, F2 - .45, .02, tile);
tiles(f, 16.4, 24.4, G + .1, F2 - .45); glaze(f, 24.4, L - 3.4, G + .15, F2 - .6, 12, 1, { lit: .55, post: 3, line: 0x59646a }); tiles(f, L - 3.4, L, G + .1, F2 - .45); for (const u of [28.2, 34, 39.8, 44.4]) doors(f, u, G + .1, .1, 2.7);
blues(f, 0, L, F2 + .3, W - .7, ['6:1', '8:1', ...[13, 14, 15, 16, 17, 18, 19].map(i => i + ':1'), '22:2', '24:2']);
for (const [g, l] of [[f, L], [r, L]]) { bar(b, g, -.2, l + .2, F2 - .45, F2 + .3, 0, .55, white); for (let u = 2; u < l; u += 2.9) panel(b, g, u, u + .03, F2 - .45, F2 + .3, .56, pale); }
addTri(b, F(-X, F2 + .3, .07), F(-X + 2.2, F2 + .3, .07), F(-X, W - .8, .07), white); addTri(b, F(-X, F2 + 2.4, .08), F(-X + .75, F2 + 2.4, .08), F(-X, W - .8, .08), pale);
// Ribbed name board on the left half.
{ const a = -20.6, c = -5, y0 = F2 + 1.05, y1 = W - 1.05; bar(b, F, a, c, y0, y1, .02, .2, 0xaeb1af); for (let u = a + .3; u < c - .2; u += .3) panel(b, F, u, u + .12, y0 + .15, y1 - .15, .215, 0x8d9191); for (const [p, q, s, t] of [[a, c, y0 - .1, y0 + .06], [a, c, y1 - .06, y1 + .1], [a - .1, a + .06, y0, y1], [c - .06, c + .1, y0, y1]]) bar(b, F, p, q, s, t, .02, .3, white);
  signText(b, F, '여수연안여객선터미널', (a + c) / 2, y0 + .62, 1.24, { d: .34, hex: 0x3b3833, gap: .14, w: .17, wide: .94 }); for (const s of BOTH) addBox(b, (a + c) / 2 + s * 6 - .2, (a + c) / 2 + s * 6 + .2, y1 + .1, y1 + .2, Z + .3, Z + .8, 0xffeccb, GLOW, { bottom: true }); }
// Folded canopy on white splayed columns.
{ const x0 = -2.4, x1 = 21, n = 6, w = (x1 - x0) / n, y = F2 - .1, zo = Z + 5.4; for (let i = 0; i < n; i++) { const a = x0 + i * w, m = a + w / 2, c = a + w;
    for (const [p, q, yp, yq] of [[a, m, y - .5, y + .02], [m, c, y + .02, y - .5]]) { const T = (x, z, h) => [x, h - (z > Z + 1 ? .25 : 0), z]; addQuad(b, T(p, zo, yp), T(q, zo, yq), T(q, Z, yq), T(p, Z, yp), 0x42698a); addQuad(b, T(q, zo, yq - .34), T(p, zo, yp - .34), T(p, Z, yp - .34), T(q, Z, yq - .34), 0x5d7f98); addQuad(b, T(p, zo, yp - .34), T(q, zo, yq - .34), T(q, zo, yq), T(p, zo, yp), jitter(b, 0x2f668f, .05)); for (let k = 1; k < 4; k++) { const e = p + (q - p) * k / 4, ye = yp + (yq - yp) * k / 4 - .35; addQuad(b, T(e + .04, zo, ye), T(e - .04, zo, ye), T(e - .04, Z, ye), T(e + .04, Z, ye), 0x3e5a6e); } }
    addBox(b, m - .3, m + .3, y - .32, y - .27, Z + 2.4, Z + 2.8, 0xffeccb, GLOW, { bottom: true }); }
  for (const s of BOTH) { const x = s < 0 ? x0 : x1, q = [[x, y - .55 - .34 - .25, zo], [x, y - .89, Z], [x, y - .55, Z], [x, y - .8, zo]]; addQuad(b, ...(s < 0 ? q.reverse() : q), 0x2f668f); }
  for (let i = 0; i <= n; i++) { const x = x0 + .5 + i * (x1 - x0 - 1) / n, z = Z + 4.5, V = (dx, dz, h) => [x + dx * (h ? .62 : .36), h ? y - .95 : G, z + dz * (h ? .34 : .28) + (h ? .5 : 0)]; for (const [p, q] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) addQuad(b, V(...p, 0), V(...q, 0), V(...q, 1), V(...p, 1), white); addBox(b, x - .42, x + .42, 0, G + .22, z - .34, z + .34, stone); }
  addBox(b, x0, x1, 0, G + .14, Z, Z + 5.2, 0x8f8b84); for (let i = 0; i < 3; i++) addBox(b, x0 - .7 - i * .8, x0 - i * .8, 0, G + .14 - .04 * (i + 1), Z + 1, Z + 4.4, 0x99958d); addBox(b, x0 - 2.6, x0, 0, G + .5, Z + 4.4, Z + 4.7, 0x9d9a93); handrail(b, [[x0 - 2.5, G + .5, Z + 4.55], [x0, G + .5, Z + 4.55]], { h: .55, step: 1.2, rails: 2 }); }
// Dark box at the street end of the long blue vault, open towards the left.
{ const a = 11.2, c = 19.6, y0 = F2 + .9, y1 = W + 2.1, z1 = Z + 2.2; addBox(b, a, c, y1 - .7, y1, 6, z1, dark, 0, { bottom: true }); addBox(b, c - .5, c, y0, y1, 6, z1, dark); addBox(b, a, c, y0, y0 + .5, Z, z1, dark, 0, { bottom: true }); glaze((u, y, d = 0) => [a + u, y, z1 - .25 + d], 0, c - a - .5, y0 + .5, y1 - .7, 4, 4, { lit: .1, tint: 0x25343b, line: dark }); addBox(b, a, a + .3, y0, y1, z1 - .3, z1, dark); for (let k = 0; k < 7; k++) addBox(b, a, a + .1, y0 + 1 + k * .6, y0 + 1.1 + k * .6, Z, z1, 0x6e777b);
  signText(b, (u, y, d = 0) => [c + d, y, z1 - 4 - u], '여수항', 0, y1 - 1.6, .8, { d: .02, hex: 0xd6d8d4, gap: .2 }); }
// Ends and harbour side.
for (const [p, q] of [[[X, Z], [X, -Z]], [[-X, -Z], [-X, Z]]]) { const [l, g] = run(p, q); panel(b, g, 0, l, 0, G + .15, .05, stone); tiles(g, 0, l, G + .1, F2 - .45); for (let u = 3; u < l - 2; u += 5.3) glaze(g, u, u + 3, G + 1, G + 3, 3, 1, { lit: .3, d: .05 }); bar(b, g, -.5, l + .5, F2 - .45, F2 + .3, 0, .55, white); blues(g, 0, l, F2 + .3, W - .7, ['2:2', '3:2', '7:2', '8:2', '11:2']); doors(g, 14.6, G + .1, .1, 1.9); }
panel(b, r, 0, L, 0, G + .15, .05, stone); tiles(r, 0, L, G + .1, F2 - .45); for (let u = 1.6; u < 48; u += 6) glaze(r, u, u + 4.2, G + .5, F2 - .9, 4, 1, { lit: .45, d: .04 }); panel(b, r, 0, L, F2 + .3, W - .7, 0, white); glaze(r, 1, L - 1, F2 + 1.1, F2 + 3.2, 24, 1, { lit: .3, d: .03 }); for (const x of [-10.6, 15]) { doors(R, x, G + .1, .12, 3); }
// White rounded roof edge, wide at the two ends, round a green deck.
for (const [p, q] of [[[-X, Z], [X, Z]], [[X, Z], [X, -Z]], [[X, -Z], [-X, -Z]], [[-X, -Z], [-X, Z]]]) { const [l, g] = run(p, q), e = p[0] === q[0], w = e ? 2.3 : .9, i0 = e ? .9 : 2.3; for (const [d0, y0, d1, y1, k] of [[0, W - .7, .6, W - .35, .8], [.6, W - .35, .6, W + .1, 1], [.6, W + .1, 0, W + .6, 1.04], [0, W + .6, -w, W + .7, 1.06]]) { const a = d1 < 0 ? i0 : -d1, s = d0 < 0 ? i0 : -d0; addQuad(b, g(s, y0, d0), g(l - s, y0, d0), g(l - a, y1, d1), g(a, y1, d1), shade(white, k)); } addQuad(b, g(l - i0, W, -w), g(i0, W, -w), g(i0, W + .7, -w), g(l - i0, W + .7, -w), pale); for (let u = 3.4; u < l - 1; u += 3.4) addQuad(b, g(u, W - .35, .61), g(u + .03, W - .35, .61), g(u + .03, W + .1, .61), g(u, W + .1, .61), pale); }
cap([[-X + 2.3, Z - .9], [X - 2.3, Z - .9], [X - 2.3, -Z + .9], [-X + 2.3, -Z + .9]], W, green);
handrail(b, [[-X + 2.6, W + .6, Z - .5], [8, W + .6, Z - .5]], { h: 1, step: 3.2, rails: 2 });
// Blue barrel roofs: three bays over the hall and a longer one to the street.
const barrel = (x0, x1, z0, z1, y, rise, n = 8, k = 1) => { const P = i => { const t = Math.PI * i / n; return [(x0 + x1) / 2 - (x1 - x0) / 2 * Math.cos(t), y + rise * Math.sin(t)]; }, m = Math.max(2, Math.round((z1 - z0) / 4)); for (let i = 0; i < n; i++) { const [a, ya] = P(i), [c, yc] = P(i + 1); for (let j = 0; j < m; j++) { const za = z0 + (z1 - z0) * j / m, zc = z0 + (z1 - z0) * (j + 1) / m; addQuad(b, [a, ya, zc], [c, yc, zc], [c, yc, za], [a, ya, za], shade(vault, k * (j % 2 ? .97 : 1.04))); } addQuad(b, [a, y, z1], [c, y, z1], [c, yc, z1], [a, ya, z1], pale); addQuad(b, [c, y, z0], [a, y, z0], [a, ya, z0], [c, yc, z0], pale); } };
{ const y = W + 1.5; for (const [x0, x1, z0, z1] of [[-16, 9.4, -6.6, 8.8], [10.6, 18.6, -6.6, Z - 1]]) for (const [p, q] of sides([[x0, z0], [x1, z0], [x1, z1], [x0, z1]])) { const [l, g] = run(p, q); glaze(g, 0, l, W, y, Math.round(l / 2.2), 1, { lit: .2, d: 0 }); bar(b, g, -.2, l + .2, y - .1, y + .12, -.1, .3, white); }
  barrel(-16.3, -7.4, -6.9, 9.1, y, 1.1); barrel(-7.4, 5.9, -6.9, 9.1, y, 1.7, 10, 1.05); barrel(5.9, 9.7, -6.9, 9.1, y, .6, 6, .94); barrel(10.3, 18.9, -6.9, Z - .8, y, 1.5, 10); }
addBox(b, 19.8, 21.4, W, W + 2, -6.6, 6, white); for (const [x, z] of [[-20.4, 6], [-20.4, 2], [-12, 11], [-8, 11]]) plant(x, z, W, 1, .7, 1.2);
// Harbour side: terrace, two blue-roofed links and the covered walk along the quay.
addBox(b, -X - .6, X + .6, 0, G + .06, -Z - 5.6, -Z, 0x85827b); addBox(b, -33, 29, 0, G + .06, -32.2, -26.4, 0x85827b);
for (const x of [-10.6, 15]) { addBox(b, x - 3, x + 3, 0, G + .05, -26.4, -Z - 5.6, 0x85827b); const y = G + 3.5; addBox(b, x - 3.6, x + 3.6, y, y + .22, -26.2, -Z, vault, 0, { bottom: true }); for (const s of BOTH) { addBox(b, x + s * 3.5 - .06, x + s * 3.5 + .06, y - .25, y + .1, -26.2, -Z, white, 0, { bottom: true }); for (const z of [-24.6, -19.6, -15]) post(x + s * 3.2, z, G, y, .1, white, 6); handrail(b, [[x + s * 2.9, G + .06, -19.4], [x + s * 2.9, G + .06, -26.2]], { step: 3.4, rails: 2 }); } }
{ const y = G + 3.4, hue = 0x59607c; for (let i = 0; i < 20; i++) { const a = -33.2 + i * 3.12, c = a + 3.12, k = jitter(b, hue, .05); addQuad(b, [a, y + .75, -29.4], [c, y + .75, -29.4], [c, y + .15, -32.8], [a, y + .15, -32.8], k); addQuad(b, [a, y + .15, -26], [c, y + .15, -26], [c, y + .75, -29.4], [a, y + .75, -29.4], k); }
  addQuad(b, [-33.2, y, -32.8], [29.2, y, -32.8], [29.2, y, -26], [-33.2, y, -26], 0x9aa0a4); for (const s of BOTH) { const z = s < 0 ? -32.8 : -26; addBox(b, -33.2, 29.2, y - .05, y + .2, z - .06, z + .06, white, 0, { bottom: true }); for (let i = 0; i < 10; i++) post(-32.4 + i * 6.8, z - s * .5, G, y, .12, white, 6); }
  for (const x of [-33.2, 29.2]) { const q = [[x, y, -26], [x, y, -32.8], [x, y + .15, -32.8], [x, y + .75, -29.4], [x, y + .15, -26]], o = x > 0; for (let k = 1; k < 4; k++) addTri(b, ...(o ? [q[0], q[k], q[k + 1]] : [q[0], q[k + 1], q[k]]), pale); }
  handrail(b, [[-33, G + .06, -32], [-12, G + .06, -32]], { step: 3.4, rails: 2 }); handrail(b, [[-8, G + .06, -32], [13, G + .06, -32]], { step: 3.4, rails: 2 }); handrail(b, [[17, G + .06, -32], [29, G + .06, -32]], { step: 3.4, rails: 2 }); }
for (const [x, t] of [[-10.6, '타는 곳'], [15, '나오는 곳']]) { bar(b, R, x - 2.4, x + 2.4, G + 2.75, G + 3.4, .1, .3, 0x2b5f86); signText(b, R, t, x, G + 2.86, .42, { d: .32, bucket: GLOW, gap: .26 }); }
// Street paving in brick bands.
addBox(b, -X - .6, X + .6, 0, G + .05, Z, Z + 9, 0x86796f); for (let i = 0; i < 6; i++) addBox(b, -X - .5, X + .5, G + .05, G + .065, Z + 5.6 + i * .6, Z + 5.85 + i * .6, i % 2 ? 0x74504a : 0x9b958a);
await finishModel(b, id, { quantum: .002, fine: 1 });
