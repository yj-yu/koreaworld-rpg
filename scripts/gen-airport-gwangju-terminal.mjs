// Gwangju Airport passenger terminal. The plan is the mapped outline at
// 35.13994 N, 126.81076 E: 90.6 x 55.4 m, long side to the car park, apron
// behind. The roof (green coating, pale parapet, two raised frames, long
// skylight), the forecourt canopies and the two boarding bridges follow a
// satellite view; the front follows a public photograph: cream panels, a blue
// glass band, a curved glazed bay in the middle and blue roof letters.
// Heights, the side and rear walls and all fine detail are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1994, [.6, .52, .38]), id = 'airport-gwangju-terminal', G = 3.8;   // floor 1.2 m under the pivot terrain, yOff -5: the ground falls up to 5 m on the apron side
const cream = 0xbdb39c, creamD = 0x8f8775, metal = 0xaeb3b4, metalD = 0x858c8f, white = 0xc9ccca, stoneD = 0x6f695f, frame = 0x4f5960, glass = 0x3b5a68, blueG = 0x2b557c, blue = 0x2560a8, green = 0x2c655c, asphalt = 0x4e4f51;
const X = 45.2, ZF = 27.6, ZB = -27.6, H1 = G + 4.9, T = G + 13;
const run = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l]; return [l, (u, y, d = 0) => [x0 + t[0] * u - t[1] * d, y, z0 + t[1] * u + t[0] * d]]; };
// Cream cladding: a dark joint sheet with separate panels in front.
const clad = (f, u0, u1, y0, y1, { w = 2, h = 1.85 } = {}) => { const n = Math.max(1, Math.round((u1 - u0) / w)), m = Math.max(1, Math.round((y1 - y0) / h)), p = (u1 - u0) / n, q = (y1 - y0) / m;
  panel(b, f, u0, u1, y0, y1, 0, creamD); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) panel(b, f, u0 + i * p + .025, u0 + (i + 1) * p - .025, y0 + j * q + .025, y0 + (j + 1) * q - .025, .04, jitter(b, cream, .035)); };

// Glass band with flat glazing lines, for walls seen from farther away.
const glazing = (f, u0, u1, y0, y1, { cols, rows, hex = glass, lit = .3, d = .02 }) => { const w = (u1 - u0) / cols, h = (y1 - y0) / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) panel(b, f, u0 + i * w, u0 + (i + 1) * w, y0 + j * h, y0 + (j + 1) * h, d, jitter(b, hex, .13), b.rng() < lit ? GLOW : 0);
  for (let i = 0; i <= cols; i++) panel(b, f, u0 + i * w - .035, u0 + i * w + .035, y0, y1, d + .03, frame); for (let j = 0; j <= rows; j++) panel(b, f, u0, u1, y0 + j * h - .035, y0 + j * h + .035, d + .035, frame); };

// Side and rear walls: cream panels, one window band a storey.
function wall(x0, z0, x1, z1, { shutter = false, lit = .25 } = {}) {
  const [l, f] = run(x0, z0, x1, z1), n = Math.round(l / 5.5), w = l / n;
  bar(b, f, 0, l, 0, G + .9, 0, .1, stoneD);
  clad(f, 0, l, G + .9, G + 1.9, { w: 2.75 }); clad(f, 0, l, H1 - .8, H1 + 2.1, { w: 2.75, h: 3 }); clad(f, 0, l, T - 2.6, T, { w: 2.75, h: 2.6 });
  for (let k = 0; k < n; k++) { const a = k * w, c = a + w;
    for (const [p, q] of [[a, a + .5], [c - .5, c]]) { panel(b, f, p, q, G + 1.9, H1 - .8, .04, cream); panel(b, f, p, q, H1 + 2.1, T - 2.6, .04, cream); }
    if (shutter && k % 2) { panel(b, f, a + .5, c - .5, G, H1 - .8, .11, 0x858b8c); for (let y = G + .35; y < H1 - 1; y += .4) panel(b, f, a + .5, c - .5, y, y + .05, .12, 0x676d6f); bar(b, f, a + .4, c - .4, H1 - .8, H1 - .65, 0, .5, 0xa98d3b); }
    else curtainWall(b, f, a + .5, c - .5, G + 1.9, H1 - .8, { cols: 3, rows: 1, glass, frame, lit, d: .01, bar: .06, depth: .07 });
    glazing(f, a + .5, c - .5, H1 + 2.1, T - 2.6, { cols: 4, rows: 2, hex: blueG, lit }); }
}
wall(X, ZF, X, ZB); wall(-X, ZB, -X, ZF); wall(X, ZB, -X, ZB, { shutter: true, lit: .35 });

// Front: cream ends, a blue glass band that is one row shorter at both ends.
const f = wallFrame('front', ZF), A = 39.2, B = 33.2, Y3 = G + 5.2, Y2 = G + 8.9, Y1 = T - .55;
for (const s of BOTH) { const o = (p, q) => s < 0 ? [-q, -p] : [p, q];
  clad(f, ...o(A, X), G, T); clad(f, ...o(B, A), G, Y2); clad(f, ...o(A - 13, B), G, G + 3.9);
  for (const u of [35.2, 36.7, 38.6, 40.1, 41.9]) { const e = o(u, u + 1.2); bar(b, f, e[0], e[1], G + 6.55, G + 7.05, .02, .06, frame); panel(b, f, e[0] + .06, e[1] - .06, G + 6.6, G + 7, .07, 0x2c3a44); } }
glazing(f, -A, A, Y2, Y1, { cols: 40, rows: 2, hex: blueG });
glazing(f, -B, B, Y3, Y2 - .03, { cols: 34, rows: 2, hex: 0x274b6b });
bar(b, f, -A, A, Y1, T, 0, .14, white); clad(f, -B, B, G + 3.9, Y3, { w: 3.9, h: 1.3 });
curtainWall(b, f, 13 - A, A - 13, G, G + 3.9, { cols: 26, rows: 1, glass, frame, lit: .6, d: -.6, bar: .06, depth: .09 });
for (let k = -4; k <= 4; k++) bar(b, f, k * 6.5 - .35, k * 6.5 + .35, 0, G + 3.9, -.6, .12, cream);
for (const u of [-19.5, -6.5, 6.5, 19.5].map(u => u + 3.25)) {
  bar(b, f, u - 2.3, u + 2.3, G, G + 3, -.55, .7, frame);
  for (const [p, q] of [[-2.1, -1.08], [-1.02, -.03], [.03, 1.02], [1.08, 2.1]]) { const e = Math.abs(p + q) > 2; panel(b, f, u + p, u + q, G + .08, G + 2.45, .72, e ? 0x55707b : 0x8fa4a8, e ? 0 : GLOW); }
  for (const p of [-1.05, 0, 1.05]) bar(b, f, u + p - .03, u + p + .03, G, G + 2.5, .7, .77, 0xa7adad); }

// Roof: green coating inside a pale parapet, curved bays in both long sides.
const RY = T - .7, lip = (x0, x1, z0, z1, y0, y1, t = .55) => { addBox(b, x0, x1, y0, y1, z1 - t, z1, 0xcac6b6); addBox(b, x0, x1, y0, y1, z0, z0 + t, 0xcac6b6); addBox(b, x0, x0 + t, y0, y1, z0 + t, z1 - t, 0xcac6b6); addBox(b, x1 - t, x1, y0, y1, z0 + t, z1 - t, 0xcac6b6); };
for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) { const w = 2 * X / 12, d = 2 * ZF / 7, x = -X + i * w, z = ZB + j * d; addQuad(b, [x, RY, z + d], [x + w, RY, z + d], [x + w, RY, z], [x, RY, z], jitter(b, green, .05)); }
lip(-X - .1, X + .1, ZB - .1, ZF + .1, T - .75, T + .18);
for (const s of BOTH) { const R = 10.2, n = 10, a0 = Math.asin(5.6 / R), P = (i, y, r = R) => { const a = -a0 + 2 * a0 * i / n; return [s * r * Math.sin(a), y, s * (ZF + 1.6 - R + r * Math.cos(a))]; }, y0 = G + 10.7, y1 = T + 1.45;
  for (let i = 0; i < n; i++) { const q = (u, v, r, h, k = 0) => addQuad(b, P(i, u, r), P(i + 1, u, r), P(i + 1, v, r), P(i, v, r), h, k);
    q(y0, y0 + .2, R + .05, white); for (let j = 0; j < 2; j++) q(y0 + .2 + j * 1.75, y0 + .2 + (j + 1) * 1.75, R, jitter(b, blueG, .15), i % 3 === 1 ? GLOW : 0);
    q(y0 + 1.9, y0 + 2, R + .04, frame); q(y1 - .1, y1 + .3, R + .12, white); addQuad(b, P(i, y1 + .3, R + .12), P(i + 1, y1 + .3, R + .12), P(i + 1, y1 + .3, R - .5), P(i, y1 + .3, R - .5), white);
    addQuad(b, P(i + 1, RY, R - .5), P(i, RY, R - .5), P(i, y1 + .3, R - .5), P(i + 1, y1 + .3, R - .5), cream); addQuad(b, P(i + 1, y0, R + .1), P(i, y0, R + .1), P(i, y0, R - 1.8), P(i + 1, y0, R - 1.8), creamD);
    if (i) addStrut(b, P(i, y0 + .2, R + .03), P(i, y1, R + .03), .035, frame); }
  for (const i of [0, n]) { const p = P(i, 0, R), z0 = p[2] - s * 1.7; addBox(b, p[0] - .15, p[0] + .15, RY, y1 + .3, Math.min(z0, p[2]), Math.max(z0, p[2]), cream); } }
for (const x of [-2, 0, 2]) { addStrut(b, [x, T + 1.6, ZF + 1.1], [x, T + 5.2, ZF + 1.1], .035, 0xc3c6c6); }
const ring = (x0, x1, z0, z1, top) => { for (const [s, d, c, z, w] of [['front', z1, (x0 + x1) / 2, 0, x1 - x0], ['back', -z0, (x0 + x1) / 2, 0, x1 - x0], ['right', x1, 0, (z0 + z1) / 2, z1 - z0], ['left', -x0, 0, (z0 + z1) / 2, z1 - z0]]) clad(wallFrame(s, d, c, z), -w / 2, w / 2, RY, top - .3, { w: 3.6, h: 4 });
  addQuad(b, [x0, top - .45, z1], [x1, top - .45, z1], [x1, top - .45, z0], [x0, top - .45, z0], green); lip(x0 - .08, x1 + .08, z0 - .08, z1 + .08, top - .5, top, .75); };
ring(-37.3, -20, -10.5, 9, T + 3); ring(-44.6, -37.2, 0, 4.6, T + 2.2); ring(17.3, 34.4, -10.5, 9, T + 3); ring(34.3, 42.2, 4.2, 8.9, T + 2.2);
{ const [x0, x1, z0, z1] = [-9, 8.4, 9, 15.4], y = RY + 1.5; lip(x0, x1, z0, z1, RY, RY + .7, .35);   // long skylight under an open steel frame
  for (let i = 0; i < 7; i++) { const w = (x1 - x0 - .8) / 7, a = x0 + .4 + i * w; addQuad(b, [a + .05, RY + .35, z1 - .4], [a + w - .05, RY + .35, z1 - .4], [a + w - .05, RY + .35, z0 + .4], [a + .05, RY + .35, z0 + .4], jitter(b, 0x39474d, .15)); }
  for (const z of [z0 + .1, z1 - .1]) { addStrut(b, [x0, y, z], [x1, y, z], .1, white); for (let i = 0; i <= 5; i++) { const x = x0 + .1 + i * (x1 - x0 - .2) / 5; addStrut(b, [x, RY, z], [x, y, z], .07, white); if (z < 11) addStrut(b, [x, y, z], [x, y, z1 - .1], .06, white); } } }
addBox(b, 21, 24.5, T + 2.5, T + 4, -5, -2.5, 0x959b9b); addBox(b, -33, -29.5, T + 2.5, T + 3.9, -4, -1.5, 0x959b9b); addStrut(b, [-34, T + 2.5, 2], [-34, T + 8, 2], .06, metal); addStrut(b, [27, T + 2.5, 2], [27, T + 8, 2], .06, metal);

// Roof letters on steel racks at the front edge: Korean left, Latin right.
const sf = wallFrame('front', ZF - .5), LAT = { G: [[1, .8, .8, 1, .2, 1, 0, .8, 0, .2, .2, 0, .8, 0, 1, .2, 1, .5, .55, .5]], W: [[0, 1, .25, 0, .5, .85, .75, 0, 1, 1]], A: [[0, 0, .5, 1, 1, 0], [.2, .36, .8, .36]], N: [[0, 0, 0, 1, 1, 0, 1, 1]], J: [[.9, 1, .9, .2, .7, 0, .25, 0, .05, .2, .05, .35]], U: [[0, 1, 0, .2, .2, 0, .8, 0, 1, .2, 1, 1]] };
const latin = (text, u, y, h, w, adv, t, hex) => [...text].forEach((c, i) => { const x = u + (i - (text.length - 1) / 2) * adv - w / 2;
  for (const p of LAT[c]) for (let k = 0; k + 3 < p.length; k += 2) { const A = [x + p[k] * w, y + p[k + 1] * h], B = [x + p[k + 2] * w, y + p[k + 3] * h], l = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / l * t, (B[1] - A[1]) / l * t], q = (e, s, r) => sf(e[0] + r * d[0] * .8 - s * d[1], e[1] + r * d[1] * .8 + s * d[0], 0);
    addQuad(b, q(A, -1, -1), q(B, -1, 1), q(B, 1, 1), q(A, 1, -1), hex, GLOW); } });
signText(b, sf, '광', -31.6, T + .45, 2.3, { d: 0, hex: blue, bucket: GLOW, w: .17 }); signText(b, sf, '주', -26.4, T + .45, 2.3, { d: 0, hex: blue, bucket: GLOW, w: .17 });
latin('GWANGJU', 28.4, T + .6, 1.9, 1, 1.32, .17, blue);
for (const [u0, u1, n] of [[-33.4, -24.6, 6], [23.4, 33.4, 7]]) { for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; addStrut(b, sf(u, RY, -.12), sf(u, T + 2.9, -.12), .035, frame); if (i % 2 === 0) addStrut(b, sf(u, T + 2.4, -.12), sf(u, RY, -1.7), .035, frame); } for (const y of [.5, 1.6, 2.7]) bar(b, sf, u0, u1, T + y, T + y + .07, -.16, -.08, frame); }

// Kerb canopies against the front, in three lengths.
const truss = (p, q, y0, y1, n, r, hex) => { const at = (i, y) => [p[0] + (q[0] - p[0]) * i / n, y, p[1] + (q[1] - p[1]) * i / n]; for (let i = 0; i < n; i++) { addStrut(b, at(i, y1), at(i + .5, y0), r, hex); addStrut(b, at(i + .5, y0), at(i + 1, y1), r, hex); } addStrut(b, at(.5, y0), at(n - .5, y0), r * 1.3, hex); };
for (const [x0, x1] of [[-45, -31.2], [-9.4, 11], [31.6, 45]]) { const y = G + 4.6, n = Math.round((x1 - x0) / 2);
  addBox(b, x0, x1, y, y + .14, ZF + .2, 33, metalD, 0, { bottom: true }); const g = wallFrame('front', 33); bar(b, g, x0, x1, y - .05, y + .32, -.2, .08, white);
  for (let i = 0; i < n; i++) { const w = (x1 - x0) / n, a = x0 + i * w; addQuad(b, [a + .04, y + .3, 32.9], [a + w - .04, y + .3, 32.9], [a + w - .04, y + .85, 31.4], [a + .04, y + .85, 31.4], i % 2 ? 0xb9bebd : 0xaeb4b4); addQuad(b, [a, y + .85, 31.4], [a + w, y + .85, 31.4], [a + w, y + .85, ZF + .2], [a, y + .85, ZF + .2], 0x9ba3a4); }
  for (const x of [x0, x1]) addBox(b, x - .05, x + .05, y, y + .84, ZF + .2, 31.4, white);
  truss([x0, 32.6], [x1, 32.6], y - .75, y, n, .04, metal);
  for (let i = 0, m = Math.round((x1 - x0) / 6.8); i <= m; i++) { const x = x0 + .4 + i * (x1 - x0 - .8) / m; addPolyFrustum(b, { cx: x, cz: 32, y0: G, y1: y, r0: .15, r1: .15, sides: 10, hex: metal, capTop: false }); }
  for (let x = x0 + 2; x < x1 - 2; x += 4) addBox(b, x, x + 1.6, y - .06, y - .01, 30.2, 30.4, 0xe9dcc0, GLOW, { bottom: true, top: false }); }
signText(b, wallFrame('front', 33.1), '광주공항', .8, G + 5.05, 1.1, { d: .1, hex: blue, bucket: GLOW, gap: .35, w: .15 }); bar(b, wallFrame('front', 33.05), -2.6, 4.2, G + 4.9, G + 6.3, -.1, .05, white);

// Two big square canopies on tall columns: lattice under a metal roof with a raised top.
for (const [x0, x1, z0, z1, cz] of [[-31, -17.5, 30, 54, [33.4, 45.6]], [15.4, 29, 30, 45.6, [33.4, 42.4]]]) {
  const y = G + 6.5, xm = 2.1, zm = 2.1, nx = 7, nz = Math.round((z1 - z0) / 1.95);
  addBox(b, x0, x1, y, y + .12, z0, z1, metalD, 0, { bottom: true }); lip(x0, x1, z0, z1, y - .2, y + .42, .2);
  for (const [p, q, h] of [[[x0, y + .4, z1], [x1, y + .4, z1], 0], [[x1, y + .4, z1], [x1, y + .4, z0], 1], [[x1, y + .4, z0], [x0, y + .4, z0], 2], [[x0, y + .4, z0], [x0, y + .4, z1], 3]]) {
    const inn = v => [v[0] === x0 ? x0 + xm : x1 - xm, y + 1.15, v[2] === z0 ? z0 + zm : z1 - zm]; addQuad(b, p, q, inn(q), inn(p), h % 2 ? 0x8d999a : 0xa9b1b1); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const w = (x1 - x0 - 2 * xm) / 4, d = (z1 - z0 - 2 * zm) / 4, a = x0 + xm + i * w, c = z0 + zm + j * d; addQuad(b, [a + .04, y + 1.17, c + d - .04], [a + w - .04, y + 1.17, c + d - .04], [a + w - .04, y + 1.17, c + .04], [a + .04, y + 1.17, c + .04], jitter(b, 0x8b9b9a, .06)); }
  const e = .15, k = 1.6;
  for (const [p, q, pi, qi, n] of [[[x0 + e, z1 - e], [x1 - e, z1 - e], [x0 + k, z1 - k], [x1 - k, z1 - k], nx], [[x0 + e, z0 + e], [x1 - e, z0 + e], [x0 + k, z0 + k], [x1 - k, z0 + k], nx], [[x0 + e, z0 + e], [x0 + e, z1 - e], [x0 + k, z0 + k], [x0 + k, z1 - k], nz], [[x1 - e, z0 + e], [x1 - e, z1 - e], [x1 - k, z0 + k], [x1 - k, z1 - k], nz]]) {
    const at = (u, v, t, yy) => [u[0] + (v[0] - u[0]) * t, yy, u[1] + (v[1] - u[1]) * t]; for (let i = 0; i < n; i++) { const m = at(pi, qi, (i + .5) / n, y - 1.5); addStrut(b, at(p, q, i / n, y - .1), m, .045, metal); addStrut(b, m, at(p, q, (i + 1) / n, y - .1), .045, metal); }
    addStrut(b, at(pi, qi, 0, y - 1.5), at(pi, qi, 1, y - 1.5), .07, metal); }
  for (const z of cz) for (const x of [x0 + 3, x1 - 3]) { addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: y, r0: .3, r1: .3, sides: 12, hex: metal, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + .5, r0: .42, r1: .42, sides: 12, hex: stoneD }); }
  for (const z of cz) { truss([x0 + k, z], [x1 - k, z], y - 1.5, y, 5, .045, metal); addBox(b, (x0 + x1) / 2 - 1.2, (x0 + x1) / 2 + 1.2, y - .08, y - .03, z + 1.4, z + 1.7, 0xe9dcc0, GLOW, { bottom: true, top: false }); } }

// Pavement, kerb road, island with the folded walkway roof, steps to the lot.
const PZ = 47.4;
addBox(b, -X - .4, X + .4, 0, G - .05, ZF, PZ, 0x79756d);
paving(b, -X, X, ZF - .5, 34, G - .005, { size: 5, hex: 0x99958a, bed: false }); paving(b, -X, X, 41.4, PZ - .4, G - .005, { size: 4.6, hex: 0x948f84, bed: false });
addQuad(b, [-X - .4, G - .04, 41.2], [X + .4, G - .04, 41.2], [X + .4, G - .04, 34.2], [-X - .4, G - .04, 34.2], asphalt);
for (const [z0, z1] of [[34, 34.2], [41.2, 41.4], [PZ - .4, PZ]]) addBox(b, -X - .4, X + .4, G - .06, G + .02, z0, z1, 0xa9a69c);
for (let x = -43; x < 43; x += 6) addQuad(b, [x, G - .025, 37.78], [x + 3, G - .025, 37.78], [x + 3, G - .025, 37.62], [x, G - .025, 37.62], 0xb5b3aa);
for (const x of [-12, 9]) for (let k = 0; k < 7; k++) addQuad(b, [x, G - .025, 34.95 + k], [x + 4, G - .025, 34.95 + k], [x + 4, G - .025, 34.45 + k], [x, G - .025, 34.45 + k], 0xb5b3aa);
for (let i = 0; i < 8; i++) addBox(b, -X - .4, X + .4, 0, G - .3 * (i + 1), PZ + i * .36, PZ + (i + 1) * .36, i % 2 ? 0x8c887e : 0x969287);
for (const x of [-38, -10, 10, 38]) for (const s of BOTH) handrail(b, [[x + s * .9, G, PZ - .1], [x + s * .9, G - 2.4, PZ + 2.8]], { h: .92, step: 1.4, rails: 2 });
{ const n = 31, w = 2 * X / n, yl = G + 3.05, yh = G + 3.85, z0 = 42.2, z1 = 46.2;
  for (let i = 0; i < n; i++) { const a = -X + i * w, m = a + w / 2, c = a + w;
    addQuad(b, [a, yl, z1], [m, yh, z1], [m, yh, z0], [a, yl, z0], 0x8f9696); addQuad(b, [m, yh, z1], [c, yl, z1], [c, yl, z0], [m, yh, z0], 0xa6adad);
    addQuad(b, [a, yl - .06, z0], [m, yh - .06, z0], [m, yh - .06, z1], [a, yl - .06, z1], 0x767c7d); addQuad(b, [m, yh - .06, z0], [c, yl - .06, z0], [c, yl - .06, z1], [m, yh - .06, z1], 0x7d8384);
    for (const [z, s] of [[z1 + .02, 1], [z0 - .02, -1]]) for (const [p, q, yp, yq] of [[a, m, yl, yh], [m, c, yh, yl]]) { const v = [[p, yp - .14, z], [q, yq - .14, z], [q, yq + .05, z], [p, yp + .05, z]]; addQuad(b, ...(s > 0 ? v : v.reverse()), white); }
    if (i % 2 === 0) for (const z of [z0 + .4, z1 - .4]) addBox(b, a - .06, a + .06, G, yl, z - .06, z + .06, frame); }
  for (const z of [z0 + .4, z1 - .4]) addBox(b, -X, X, yl - .2, yl - .08, z - .05, z + .05, frame, 0, { bottom: true }); }
let seed = 5;
for (const x of [-42.8, -23.4, 22.6, 42.8]) { addBox(b, x - 1.7, x + 1.7, G, G + .5, 29, 30.2, 0x8a867c); addBox(b, x - 1.58, x + 1.58, G + .5, G + .53, 29.1, 30.1, 0x4a4034); for (let k = 0; k < 3; k++) addBlob(b, { x: x - 1 + k, y: G + .78, z: 29.6, rx: .62, ry: .4, rz: .5, midHex: k % 2 ? 0x46573b : 0x536341, jit: .3, seed: seed += 9 }); }
for (const x of [-37, -5, 5, 37]) { for (let k = 0; k < 4; k++) addBox(b, x - 1, x + 1, G + .42, G + .46, 43.6 + k * .13, 43.71 + k * .13, 0x7c6047, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * .8 - .04, x + s * .8 + .04, G, G + .42, 43.62, 44.1, frame); }
for (const x of [-14, 13.6]) for (let k = 0; k < 4; k++) { const a = x + k * .34, z = 30; addBox(b, a - .3, a + .3, G + .18, G + .22, z, z + .55, 0x9aa1a2, 0, { bottom: true }); for (const d of [.05, .5]) addStrut(b, [a - .3, G + .2, z + d], [a - .36, G + 1.02, z + d], .018, 0x9aa1a2); addBox(b, a - .39, a - .34, G + 1, G + 1.05, z, z + .55, blue); }
for (const [x, t] of [[-14, '택시'], [13, '버스']]) { addBox(b, x - .05, x + .05, G, G + 2.7, 33.6, 33.7, frame); const g = wallFrame('front', 33.71, x); bar(b, g, -.55, .55, G + 2.2, G + 2.75, -.1, .02, blue); signText(b, g, t, 0, G + 2.31, .33, { d: .035 }); }

// Boarding bridge: glazed link from the wall to a rotunda, then a telescopic
// tunnel of length L turned by a from straight out, with the cab at its end.
function bridge(x0, x1, zR, a, L, hex) {
  const y0 = G + 5, y1 = G + 7.7, link = [[x0, ZB + .4], [x1, zR]];
  const seg = (o, t, l0, l1, w, y, h, dy, c, ribs) => { const n = [-t[1], t[0]], q = (l, s, k) => [o[0] + t[0] * l + n[0] * s, y + k * h - dy * l, o[1] + t[1] * l + n[1] * s];
    addQuad(b, q(l1, w, 0), q(l0, w, 0), q(l0, w, 1), q(l1, w, 1), c); addQuad(b, q(l0, -w, 0), q(l1, -w, 0), q(l1, -w, 1), q(l0, -w, 1), c);
    addQuad(b, q(l0, w, 1), q(l0, -w, 1), q(l1, -w, 1), q(l1, w, 1), shade(c, 1.05)); addQuad(b, q(l0, -w, 0), q(l0, w, 0), q(l1, w, 0), q(l1, -w, 0), shade(c, .7));
    addQuad(b, q(l1, -w, 0), q(l1, w, 0), q(l1, w, 1), q(l1, -w, 1), shade(c, .8)); addQuad(b, q(l0, w, 0), q(l0, -w, 0), q(l0, -w, 1), q(l0, w, 1), shade(c, .8));
    const strip = (l, m, e, k0, k1, g) => { for (const s of BOTH) { const z = [q(l, s * e, k0), q(m, s * e, k0), q(m, s * e, k1), q(l, s * e, k1)]; addQuad(b, ...(s > 0 ? [z[1], z[0], z[3], z[2]] : z), g); } };
    if (ribs) for (let l = l0 + .5; l < l1 - .3; l += ribs) strip(l, l + .07, w + .02, 0, 1, shade(c, .72)); else strip(l0 + .5, l1 - 2.2, w + .02, .36, .8, glass); };
  const dx = x1 - x0, dz = zR - link[0][1], ll = Math.hypot(dx, dz), t = [Math.sin(a), -Math.cos(a)], o = [x1, zR], at = l => [x1 + t[0] * l, zR + t[1] * l];
  seg(link[0], [dx / ll, dz / ll], 0, ll, 1.35, y0, 2.7, 0, hex, 0);
  addPolyFrustum(b, { cx: x1, cz: zR, y0: y0 - .1, y1: y1 + .25, r0: 2, r1: 2, sides: 14, hex: metal, capBot: true }); addPolyFrustum(b, { cx: x1, cz: zR, y0: 0, y1: y0, r0: .5, r1: .5, sides: 10, hex: metalD, capTop: false });
  const m = L * .55; seg(o, t, 1.7, m + .4, 1.35, y0 + .02, 2.6, .04, shade(hex, .97), 1.3); seg(o, t, m, L - 1.2, 1.6, y0 - .12, 2.95, .04, shade(hex, .9), 1.3);
  const c = at(L); addPolyFrustum(b, { cx: c[0], cz: c[1], y0: y0 - 1.1, y1: y0 + 2.1, r0: 1.95, r1: 1.95, sides: 12, hex, capBot: true }); addPolyFrustum(b, { cx: c[0], cz: c[1], y0: y0 + .4, y1: y0 + 1.15, r0: 1.97, r1: 1.97, sides: 12, hex: glass, capTop: false });
  const p = at(L - 4.4); for (const s of BOTH) { const e = [p[0] - t[1] * s * 1.4, p[1] + t[0] * s * 1.4]; addBox(b, e[0] - .16, e[0] + .16, 0, y0 - .5, e[1] - .16, e[1] + .16, 0xb08d3a); addPolyFrustum(b, { cx: e[0], cz: e[1], y0: 0, y1: G + .4, r0: .45, r1: .45, sides: 10, hex: 0x3b3d3e }); }
}
bridge(-13.5, -9.5, -41, -.97, 23, white); bridge(42.6, 47.4, -41, -.9, 30, white);
await finishModel(b, id, { quantum: .004, fine: 1 });
