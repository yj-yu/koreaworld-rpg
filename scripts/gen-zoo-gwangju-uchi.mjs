// Uchi Park zoo, Gwangju (677 Uchi-ro), at its real group of round houses: a
// pool enclosure with a rock island inside a ring walk and a crescent keepers'
// house, a drum-shaped glasshouse with its round yard, a hexagonal house, a small
// arena with a wedge of seats and the green-roofed hall on the road. Plans were
// read from the mapped outlines and the view from above, heights are estimated.
import { GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, finishModel, jitter, mulberry32, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1992, [.64, .52, .34]), id = 'zoo-gwangju-uchi', G = 3, rng = mulberry32(11), TAU = Math.PI * 2;
const pave = 0x9a968c, wall = 0xb3aa98, white = 0xc6c7c1, roofG = 0x8d9496, rock = 0x87796a, sand = 0xa08a6b, timber = 0x7e5546, glass = 0x4c6970, teal = 0x4b7986, steel = 0x7f888b, dark = 0x4a4743;
const DEM = { x0: -80, z0: -90, s: 10, rows: [[5.74,6.41,7.06,7.69,8.26,8.66,9.16,9.82,10.48,10.83,10.83,10.83,10.55,9.79,8.62,6.96,4.63], [5.22,5.67,5.82,6.1,6.54,6.66,6.92,7.45,7.98,8.26,8.26,8.26,8.06,7.43,6.33,4.53,2.09], [4.92,5.05,5.09,5.12,5.25,5.29,5.31,5.45,5.67,5.69,5.69,5.69,5.67,5.39,4.38,2.68,0.52], [4.89,4.81,4.61,4.29,4.07,4,4,4,4,4,4,4,3.93,3.49,2.45,0.86,-1.14], [4.99,4.78,4.29,3.65,3,2.78,2.72,2.72,2.62,2.55,2.55,2.55,2.38,1.78,0.69,-0.88,-2.66], [5.32,4.83,4.21,3.35,2.33,1.73,1.43,1.38,1.02,0.71,0.71,0.71,0.67,0.34,-0.68,-2.13,-3.54], [5.53,4.87,4.21,3.2,2,1.23,0.75,0.53,0.12,-0.11,-0.16,-0.33,-0.48,-0.62,-1.46,-2.51,-3.51], [5.53,4.87,4.21,3.2,2,1.23,0.64,0.13,-0.05,-0.11,-0.16,-0.55,-0.92,-1.05,-1.5,-2.08,-2.67], [5.53,4.87,4.21,3.2,2,1.23,0.57,0.02,-0.11,-0.11,-0.13,-0.3,-0.67,-0.97,-0.94,-0.92,-1.08], [5.53,4.87,4.21,3.33,2.2,1.33,0.69,0.22,0,0.01,0.14,0.19,0.02,-0.31,0.09,0.51,0.82], [5.53,4.87,4.21,3.53,2.71,1.61,0.92,0.69,0.28,0.19,0.69,0.83,0.81,0.79,1.34,1.97,2.67], [5.53,4.87,4.21,3.55,2.86,1.97,1.25,0.93,0.64,0.78,1.33,1.47,1.47,1.6,2.39,3.42,4.5], [5.53,4.87,4.21,3.66,3.06,2.3,1.65,1.18,0.97,1.17,1.72,1.86,1.86,2.05,3.18,4.71,6.28], [5.53,4.87,4.21,3.87,3.57,2.58,1.89,1.66,1.25,1.22,1.76,1.89,1.91,2.17,3.58,5.63,8.02], [5.53,4.87,4.21,3.89,3.73,2.92,2.2,1.92,1.59,1.52,1.82,1.89,2.03,2.55,4.12,6.5,9.46], [5.53,4.87,4.21,3.89,3.77,3.2,2.6,2.15,1.94,1.84,1.88,1.89,2.17,3.14,4.89,7.48,10.94], [5.53,4.87,4.21,3.89,3.77,3.23,2.86,2.62,2.13,1.89,1.89,1.89,2.34,3.73,5.93,8.87,12.7]] };
const ground = (x, z) => {
  const R = DEM.rows, u = Math.min(R[0].length - 1.001, Math.max(0, (x - DEM.x0) / DEM.s)), v = Math.min(R.length - 1.001, Math.max(0, (z - DEM.z0) / DEM.s)), i = Math.floor(u), j = Math.floor(v), a = u - i, c = v - j;
  return G + (R[j][i] * (1 - a) + R[j][i + 1] * a) * (1 - c) + (R[j + 1][i] * (1 - a) + R[j + 1][i + 1] * a) * c;
};
const walk = (x, z) => ground(x, z) + .12;
const area = p => p.reduce((a, v, i) => { const w = p[(i + 1) % p.length]; return a + v[0] * w[1] - w[0] * v[1]; }, 0);
function flat(p, y, hex, k = 0) {
  const q = area(p) < 0 ? p : [...p].reverse(), at = v => [v[0], typeof y === 'function' ? y(...v) : y, v[1]];
  if (q.length === 4) return addQuad(b, ...q.map(at), hex, k);
  for (let i = 1; i < q.length - 1; i++) addTri(b, at(q[0]), at(q[i]), at(q[i + 1]), hex, k);
}
const along = (p, q) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l;
  return { l, f: (u, y, d = 0) => [p[0] + dx * u - dz * d, y, p[1] + dz * u + dx * d] };
};
const face = (f, u0, u1, y0, y1, d, hex, k = 0) => addQuad(b, f(u0, y0, d), f(u1, y0, d), f(u1, y1, d), f(u0, y1, d), hex, k);
const pt = (c, r, a) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
// Curved wall between two angles, facing out (s = 1) or in (s = -1).
function arc(c, r, a0, a1, n, y0, y1, hex, s = 1, k = 0) {
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * i / n, e = a0 + (a1 - a0) * (i + 1) / n, { l, f } = along(...(s > 0 ? [pt(c, r, e), pt(c, r, a)] : [pt(c, r, a), pt(c, r, e)]));
    face(f, 0, l, typeof y0 === 'function' ? y0(...pt(c, r, (a + e) / 2)) : y0, y1, 0, typeof hex === 'function' ? hex(i) : jitter(b, hex, .05), k);
  }
}
function ringFloor(c, r0, r1, a0, a1, n, y, hex) {
  for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, e = a0 + (a1 - a0) * (i + 1) / n; flat([pt(c, r1, a), pt(c, r1, e), pt(c, r0, e), pt(c, r0, a)], y, typeof hex === 'function' ? hex(i) : jitter(b, hex, .06)); }
}
const disc = (c, r, n, y, hex) => flat(Array.from({ length: n }, (_, i) => pt(c, r, i / n * TAU)), y, hex);
// Parapet or kerb: two faces and a cap.
function rim(c, r, t, a0, a1, n, y0, y1, hex) { arc(c, r + t, a0, a1, n, y0, y1, hex); arc(c, r, a0, a1, n, y0, y1, shade(hex, .85), -1); ringFloor(c, r, r + t, a0, a1, n, y1, shade(hex, 1.12)); }
function rail(c, r, a0, a1, n, y, h = 1.1) {
  for (let i = 0; i <= n; i++) { const p = pt(c, r, a0 + (a1 - a0) * i / n), q = pt(c, r, a0 + (a1 - a0) * (i + 1) / n), Y = v => typeof y === 'function' ? y(...v) : y; addStrut(b, [p[0], Y(p), p[1]], [p[0], Y(p) + h, p[1]], .035, steel); if (i < n) for (const k of [.5, 1]) addStrut(b, [p[0], Y(p) + h * k, p[1]], [q[0], Y(q) + h * k, q[1]], k === 1 ? .04 : .022, steel); }
}
function boulder(x, z, y, r, h) { addPolyFrustum(b, { cx: x, cz: z, y0: y - .3, y1: y + h, r0: r, r1: r * (.35 + rng() * .3), sides: 6, hex: jitter(b, rock, .16), altHex: 0x75695c, angleOff: rng() * 6 }); }

// Ring walk and paths, laid over the ground.
const O = [0, 1.4], C = [2.9, 1.5], deg = Math.PI / 180;
for (const [r0, r1] of [[17.4, 22], [22, 27.4]]) ringFloor(O, r0, r1, 0, TAU, 32, walk, pave);
const path = (p, q, w, n) => { const { l, f } = along(p, q); for (let i = 0; i < n; i++) flat([f(i * l / n, 0, w / 2), f((i + 1) * l / n, 0, w / 2), f((i + 1) * l / n, 0, -w / 2), f(i * l / n, 0, -w / 2)].map(v => [v[0], v[2]]), walk, jitter(b, pave, .07)); };
path([-2, -45], [-2.6, -25.5], 8.4, 5); path([27, 1], [43, 2.4], 6, 4); path([-16, 23], [-23, 38.6], 6, 4); path([43, 2.4], [60, -9], 7, 4);
for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) flat([[30 + i * 2, -1 + j * 2.1], [31.7 + i * 2, -1 + j * 2.1], [31.7 + i * 2, .8 + j * 2.1], [30 + i * 2, .8 + j * 2.1]], (x, z) => ground(x, z) + .17, 0xaba698);

// 1. Pool enclosure: kerb wall, moat edge, green water, sand beach and rocks.
{
  const Y = G + 1, W = G + .85;
  rim(C, 17, .45, 0, TAU, 32, 0, G + 2.3, wall); rail([C[0], C[1]], 17.2, -88 * deg, 150 * deg, 26, G + 2.3, .6);
  ringFloor(C, 11.4, 17, 0, TAU, 24, (x, z) => Y + .5 + .5 * Math.sin(x * .7 + z), i => jitter(b, i > 17 || i < 6 ? sand : 0x6f6a50, .1));
  disc(C, 11.6, 24, Y - .1, 0x72664f);
  flat([[-13, -2], [-10.8, -7], [-6, -11.6], [2, -12.2], [7.6, -8.4], [8.8, -3], [8.4, 3.6], [6, 8], [0, 9.4], [-5, 11.8], [-10.8, 8], [-13, 3]], W + .25, 0x3c5344);
  flat([[-10, 0], [-6, -8], [0, -9.6], [4, -5], [0, 4], [-5, 7]], W + .27, 0x435c4b);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, p = pt([1.7, 2.2], 1.9 + rng() * 1.3, a); boulder(...p, W, 1 + rng() * .7, .7 + rng() * 1.3); }
  boulder(1.7, 2.2, W, 2.2, 2.6);
  addPolyFrustum(b, { cx: 2, cz: 1.4, y0: W, y1: G + 5.6, r0: .22, r1: .13, sides: 6, hex: timber }); addStrut(b, [2, G + 4.1, 1.4], [4.2, G + 5.3, .4], .1, timber); addStrut(b, [2, G + 4.7, 1.4], [.2, G + 5.7, 2.6], .09, timber);
  for (let i = 0; i < 5; i++) boulder(4.6 + i * 1.3, 1 - i * .55, W, .9, .35);
  for (let i = 0; i < 20; i++) { const a = (-75 + i * 9.5) * deg, p = pt(C, 13.4 + rng() * 2.6, a); boulder(...p, Y + .4, .5 + rng() * .9, .4 + rng() * 1.2); }
  // Basking terraces on the west shore.
  for (let k = 0; k < 3; k++) { const r = 12.6 + k * 1.3; arc(C, r, 165 * deg, 238 * deg, 7, G, G + 1.5 + k * .45, wall, -1); ringFloor(C, r, r + 1.3, 165 * deg, 238 * deg, 7, G + 1.5 + k * .45, wall); }
}
// Crescent house on the west side: glazed bays inwards, plain wall outwards, roof with glass panels.
{
  const a0 = 160 * deg, a1 = 249 * deg, n = 12, r0 = 19, r1 = 25.6, H = G + 4.9, L = G + 5.6;
  arc(O, r1, a0, a1, n, 0, L, wall); arc(O, r0, a0, a1, n, 0, G + 1.2, wall, -1); arc(O, r0, a0, a1, n, H - .7, H, white, -1);
  for (let i = 0; i < n; i++) {
    const A = a0 + (a1 - a0) * i / n, E = a0 + (a1 - a0) * (i + 1) / n, { l, f } = along(pt(O, r0, A), pt(O, r0, E)), m = (A + E) / 2;
    face(f, 0, l, G + 1.2, H - .7, -.12, i % 3 === 1 ? shade(0x7f9296, 1) : jitter(b, glass, .14), i % 3 === 1 ? GLOW : 0);
    face(f, -.14, .14, G, H, .1, white); face(f, l / 2 - .05, l / 2 + .05, G + 1.2, H - .7, .02, steel);
    const q = (r, a, y) => { const p = pt(O, r, a); return [p[0], y, p[1]]; };
    const y = r => H + .15 + (L - H - .15) * (r - r0) / (r1 - r0), put = (ra, rb, s, e, up, hex) => addQuad(b, q(ra, s, y(ra) + up), q(ra, e, y(ra) + up), q(rb, e, y(rb) + up), q(rb, s, y(rb) + up), hex);
    put(r0 - .5, r1, A, E, 0, jitter(b, roofG, .05));
    if (i % 4 !== 3) { put(r0 + .7, r0 + 3, A + .015, E - .015, .1, 0x5d7d8c); put(r0 + 3.4, r1 - .8, A + .015, m - .004, .1, jitter(b, 0x647a86, .08)); }
    else { const p = pt(O, r0 + 3.6, m); addPolyFrustum(b, { cx: p[0], cz: p[1], y0: y(r0 + 2), y1: H + 2.1, r0: .9, r1: .7, sides: 8, hex: steel }); }
    const { l: t, f: g } = along(pt(O, r1, E), pt(O, r1, A)); if (i % 2) for (const u of [t * .3, t * .7]) face(g, u - .5, u + .5, G + 3.1, G + 4.1, .03, shade(glass, .8));
    face(g, 0, t, L - .35, L + .1, .1, white);
  }
  for (const [a, s] of [[a0, 1], [a1, -1]]) { const p = pt(O, r0, a), q = pt(O, r1, a), { l, f } = along(...(s > 0 ? [p, q] : [q, p])); face(f, 0, l, 0, H + .1, 0, s > 0 ? timber : wall); face(f, l * .35, l * .6, G, G + 2.3, .04, dark); }
}

// 2. Glasshouse: a drum with teal glass sectors round a raised lantern, and its yard.
{
  const c = [65.9, 4.7], y = c => ground(c[0], c[1]), B = y(c), n = 24, R = 9.8, T = B + 4.6;
  arc(c, R, 0, TAU, n, 0, B + .8, wall);
  arc(c, R - .1, 0, TAU, n, B + .8, T, i => i % 6 === 2 ? shade(0x7f9296, 1) : jitter(b, glass, .12), 1);
  arc(c, R + .1, 0, TAU, n, T - .4, T + .25, white); 
  for (let i = 0; i < n; i++) { const p = pt(c, R, i / n * TAU); addStrut(b, [p[0], B + .8, p[1]], [p[0], T, p[1]], .08, white); }
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, e = (i + 1) / n * TAU, q = (r, t, h) => { const p = pt(c, r, t); return [p[0], h, p[1]]; }, door = i === 4 || i === 5;
    addQuad(b, q(4.6, a, T + 1.9), q(4.6, e, T + 1.9), q(R + .1, e, T + .25), q(R + .1, a, T + .25), door ? 0x9aa3a5 : jitter(b, teal, .1));
    addStrut(b, q(4.6, a, T + 1.95), q(R, a, T + .32), .07, white);
  }
  for (const r of [6.4, 8.2]) { const h = T + .3 + (R - r) * .305; for (let i = 0; i < n; i++) { const p = pt(c, r, i / n * TAU), q = pt(c, r, (i + 1) / n * TAU); addStrut(b, [p[0], h, p[1]], [q[0], h, q[1]], .05, white); } }
  arc(c, 4.6, 0, TAU, 16, T + 1.6, T + 3, 0xbfd0d0, 1, GLOW); ringFloor(c, 3.4, 4.8, 0, TAU, 16, T + 3, white);
  addPolyFrustum(b, { cx: c[0], cz: c[1], y0: T + 2.95, y1: T + 4, r0: 3.4, r1: .4, sides: 16, hex: teal, altHex: 0x5e8b96 });
  const d = along([c[0] - 1.4, c[1] - R], [c[0] + 1.4, c[1] - R]); // entrance to the road side
  addBox(b, c[0] - 1.8, c[0] + 1.8, 0, B + 2.9, c[1] - R - 1.4, c[1] - R + 1, white); addBox(b, c[0] - 1.3, c[0] + 1.3, B + .1, B + 2.4, c[1] - R - 1.44, c[1] - R, shade(glass, .9));
  const v = [54.5, 12.6], Y = y(v), s0 = 20 * deg, s1 = 292 * deg;
  ringFloor(v, 5, 13.4, 0, TAU, 20, (x, z) => ground(x, z) + .1, 0x8b7a60); disc(v, 5, 12, (x, z) => ground(x, z) + .1, 0x7c7554);
  rim(v, 13.4, .3, s0, s1, 22, 0, Y + 1.3, wall); rail(v, 13.55, s0, s1, 22, Y + 1.3, 1);
  for (let i = 0; i < 9; i++) { const a = (182 + i * 11) * deg, p = pt(v, 10.8, a), q = pt(v, 13.8, a); for (const w of [p, q]) addStrut(b, [w[0], Y, w[1]], [w[0], Y + 2.9, w[1]], .1, timber); addStrut(b, [p[0], Y + 3, p[1]], [q[0], Y + 3, q[1]], .11, timber); if (i < 8) for (let k = 0; k < 4; k++) { const e = pt(v, 10.9 + k * .95, a), g = pt(v, 10.9 + k * .95, a + 11 * deg); addStrut(b, [e[0], Y + 3.15, e[1]], [g[0], Y + 3.15, g[1]], .08, 0x8f6452); } }
  for (const [x, z, w, e] of [[48, 17, 3, 2], [52, 20.5, 3.6, 1.6], [57, 10, 4, .5]]) addBox(b, x, x + w, 0, Y + .9, z, z + e, 0x80604d);
  for (let i = 0; i < 7; i++) boulder(52 + rng() * 9, 8 + rng() * 9, Y, .5 + rng() * .7, .5 + rng() * .8);
}

// 3. Hexagonal house with a gravel roof and a raised middle light.
{
  const c = [-57.8, 5.4], B = ground(...c), T = B + 5, P = r => Array.from({ length: 6 }, (_, i) => pt(c, r, (i * 60 + 8) * deg)), o = P(14.8), m = P(6.2);
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6, { l, f } = along(o[j], o[i]);
    face(f, 0, l, 0, T, 0, jitter(b, 0x948a7a, .05)); face(f, 0, l, T - .5, T + .3, .15, white);
    for (let k = 0; k < 4; k++) { const u = l * (k + .5) / 4; face(f, u - 1.3, u + 1.3, B + 1.1, B + 3.7, .04, (i + k) % 5 === 1 ? 0x7f9296 : jitter(b, glass, .14), (i + k) % 5 === 1 ? GLOW : 0); face(f, u - .05, u + .05, B + 1.1, B + 3.7, .07, white); }
    flat([o[i], o[j], m[j], m[i]], T + .1, jitter(b, 0x77706a, .06));
    const g = along(m[j], m[i]); face(g.f, 0, g.l, T, T + 1.5, 0, glass); face(g.f, 0, g.l, T + 1.2, T + 1.6, .1, white);
    const t = P(1.6); addQuad(b, [m[j][0], T + 1.6, m[j][1]], [m[i][0], T + 1.6, m[i][1]], [t[i][0], T + 3, t[i][1]], [t[j][0], T + 3, t[j][1]], i % 2 ? 0x5a5751 : 0x67635c);
    addStrut(b, [m[i][0], T + .3, m[i][1]], [o[i][0], T + .3, o[i][1]], .2, 0x8b857b);
  }
  flat(P(1.6), T + 3, 0x7a949a, GLOW);
  addBox(b, c[0] - 2, c[0] + 2.2, T, T + 2, c[1] - 12, c[1] - 8, 0x8b857b); addBox(b, c[0] + 3, c[0] + 4.6, T, T + .8, c[1] + 8, c[1] + 9.6, white);
}

// 4. Arena: round dark floor, rail and a wedge of stepped seats.
{
  const c = [-30.1, 52.4], B = ground(...c) + .55, a0 = 245 * deg, a1 = 354 * deg;
  ringFloor(c, 14, 18.4, 0, TAU, 22, walk, pave); rim(c, 13.6, .4, 0, TAU, 26, 0, B + 1.1, wall); rail(c, 13.8, -6 * deg, 245 * deg, 20, B + 1.1, .9);
  disc(c, 13.6, 26, B + .5, dark); ringFloor(c, 2, 3, 0, TAU, 14, B + .56, 0x77706a); disc(c, 1.4, 8, B + .57, 0x8f887c);
  for (let k = 0; k < 6; k++) { const r = 8.2 + k * .92, y = B + .9 + k * .42; arc(c, r, a0, a1, 10, B, y, 0x8b857c, -1); ringFloor(c, r, r + .92, a0, a1, 10, y, k % 2 ? 0x8d7a68 : 0x999287); }
  arc(c, 13.8, a0, a1, 10, 0, B + 3.6, wall); arc(c, 13.72, a0, a1, 10, B + 3, B + 3.6, shade(wall, .8), -1);
  for (const [a, s] of [[a0, 1], [a1, -1]]) { const e = s > 0 ? -.13 : .13, q = [pt(c, 7.4, a), pt(c, 13.9, a), pt(c, 13.9, a + e), pt(c, 7.4, a + e)], u = area(q) < 0 ? q : [...q].reverse(); u.forEach((p, i) => { const { l, f } = along(p, u[(i + 1) % 4]); face(f, 0, l, B, B + 3.7, 0, white); }); flat(q, B + 3.7, white); }
}

// 5. Small sand paddock with a post-and-rail fence.
{ const c = [49.5, -24]; ringFloor(c, 3.4, 7, 0, TAU, 14, (x, z) => ground(x, z) + .1, 0x94795a); disc(c, 3.4, 10, (x, z) => ground(x, z) + .1, 0x94795a); rail(c, 7.1, 0, TAU, 16, ground, 1.3); }

// 6. Hall on the road with the green waterproofed roof and a timber pergola.
{
  const p0 = [-19.8, -75.8], t = 8.4 * deg, at = (u, v) => [p0[0] + u * Math.cos(t) - v * Math.sin(t), p0[1] + u * Math.sin(t) + v * Math.cos(t)], B = ground(...at(18, 9)), T = B + 5.6;
  const sq = (u0, u1, v0, v1) => [at(u0, v1), at(u1, v1), at(u1, v0), at(u0, v0)];
  const block = (q, y, hex, rows = 0) => q.forEach((p, i) => { const { l, f } = along(p, q[(i + 1) % 4]); face(f, 0, l, 0, y, 0, hex); if (rows) { const n = Math.round(l / 3.4); for (let k = 0; k < n; k++) for (const [lo, hi] of [[B + .9, B + 2.4], [B + 3.4, B + 4.8]]) { const on = rng() < .2; face(f, (k + .18) * l / n, (k + .82) * l / n, lo, hi, .04, on ? 0x7f9296 : jitter(b, glass, .14), on ? GLOW : 0); } face(f, -.1, l + .1, T - .3, T + .5, .12, white); } });
  block(sq(0, 35.6, 0, 14.6), T, 0xa8a193, 1); flat(sq(0, 35.6, 0, 14.6), T + .2, 0x4b8168); flat(sq(.8, 34.8, 1, 13.4), T + .24, 0x528b70);
  block(sq(11, 19.6, -4.6, 3), T + 1.6, 0xa8a193); flat(sq(11, 19.6, -4.6, 3), T + 1.6, 0x4b8168);
  block(sq(14.6, 18.6, 14.5, 16.4), B + 3.1, white); flat(sq(14.6, 18.6, 14.5, 16.4), B + 3.1, white); { const { f } = along(at(14.9, 16.45), at(18.3, 16.45)); face(f, 0, 3.4, B, B + 2.6, 0, shade(glass, .9)); }
  for (let i = 0; i < 9; i++) { const p = at(-6.6, -1 + i * 2.1), q = at(-.6, -1 + i * 2.1); addStrut(b, [p[0], B + 3.3, p[1]], [q[0], B + 3.3, q[1]], .28, timber); if (i % 2 === 0) addStrut(b, [p[0], B - 1.5, p[1]], [p[0], B + 3.2, p[1]], .13, timber); }
}

// Name board at the north path, benches and lamps on the ring walk.
{
  const x = 5.6, z = -27.6, y = ground(x, z); for (const u of [-3.1, 3.1]) addBox(b, x + u - .14, x + u + .14, y - .6, y + 3.1, z - .14, z + .14, timber);
  addBox(b, x - 3.3, x + 3.3, y + 1.4, y + 2.9, z - .1, z + .1, 0x46604f, 0, { bottom: true });
  signText(b, (u, h, d = 0) => [x - u, h, z - d], '우치동물원', 0, y + 1.75, .8, { d: .13, hex: 0xe6e0cc, gap: .3 }); signText(b, (u, h, d = 0) => [x + u, h, z + d], '우치동물원', 0, y + 1.75, .8, { d: .13, hex: 0xe6e0cc, gap: .3 });
}
for (const a of [-60, -25, 15, 50, 85, 125]) {
  const p = pt(O, 25.8, a * deg), y = ground(...p), q = pt(O, 26.6, (a + 12) * deg), h = ground(...q);
  addBox(b, p[0] - .8, p[0] + .8, y, y + .5, p[1] - .3, p[1] + .3, timber);
  addStrut(b, [q[0], h, q[1]], [q[0], h + 3.6, q[1]], .06, steel); addPolyFrustum(b, { cx: q[0], cz: q[1], y0: h + 3.5, y1: h + 3.9, r0: .22, r1: .16, sides: 8, hex: 0xefe4c8, bucket: GLOW });
}
await finishModel(b, id, { quantum: .003, fine: 1 });
