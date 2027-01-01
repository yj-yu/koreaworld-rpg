// Sosu Museum (소수박물관, opened 2004) beside Sosuseowon, and the youth centre of Yeongju behind it.
// Published: museum 2 buildings of 4,358.75 m2, two storeys; Heunggyeongnu pavilion 109.35 m2 (www.yeongju.go.kr/open_content/sosuseowon,
// KOGL type 1, whose court view gives the looks); youth centre: photo on www.yeongju.go.kr/open_content/tour. For reference only.
// Plans: map outlines. ESTIMATED: heights, windows, the paving, backs, the wing and the link along the north of the court, which the outline leaves out.
// Metres of the place: x east, z south of 36.9258 N, 128.5803 E.
import { createLeveled } from '../leveled-kit.mjs';
import { site, houses } from '../yeongju-houses.mjs';
import { facing } from '../north11/frame.mjs';
import { hall } from '../north11/hall.mjs';

export const S = site('so', 191, 17.5);
/** Floor of the youth centre over the museum court, from the terrain of the game */
export const YOUTH = 257.4 - S.y0;
const K = [.121, .993]; // along the long side of the museum, southward
export const EDGE = [[151, -10], [213, -3], [211, 48], [170, 46], [147, 42]];
export const EDGE2 = [[320, -28], [357, -28], [357, -4], [344, -4], [344, 32], [320, 32]];
const WHITE = 0xc2c0ba, GREY = 0x8b8c8a, GLASS = 0x4b6570, DARK = 0x3d4246, TIMBER = 0x9a5a30, POST = 0xd9a873, BRICK = 0x7f3f33;

export function build() {
  const L = createLeveled({ flat: 'all', seed: 3, matte: { rough: .8, metal: 0 } }), { b, d } = L, solid = L.solid = [];
  // Frame of a block: middle [x, z], front to (fx, fz), y0 at the floor of the court.
  const FL = .15;
  const fr = (x, z, fx, fz, y = FL) => facing(x - S.ox, z - S.oz, fx, fz, y);
  const block = (F, u, v, h, hex, deep = 9) => { F.box(b, -u, u, -deep, h, -v, v, hex); F.box(d, -u - .12, u + .12, h, h + .35, -v - .12, v + .12, 0xc9c8c4); solid.push([[[-u, -v], [u, -v], [u, v], [-u, v]].map(([s, t]) => F.p(s, 0, t)), F.p(0, h, 0)[1]]); };
  // a band of glass with mullions on the front face
  const band = (F, u0, u1, y0, y1, v, n, hex = GLASS) => { F.quad(b, [F.p(u0, y0, v + .04), F.p(u1, y0, v + .04), F.p(u1, y1, v + .04), F.p(u0, y1, v + .04)], hex, [0, 0, 1]); for (let i = 0; i <= n; i++) { const s = u0 + (u1 - u0) * i / n; F.box(d, s - .05, s + .05, y0, y1, v + .02, v + .12, DARK, { top: false }); } };
  const E = [K[1], -K[0]]; // to the east, into the court
  // Main building: grey concrete, a leaning dark roof plate over the south half, a white wall below.
  const M = fr(163.6, 17.4, ...E); block(M, 22.6, 11, 7.2, GREY);
  for (const s of [-1, 1]) band(M, s > 0 ? 2 : -20.5, s > 0 ? 20.5 : -2, 3.4, 6.6, 11, 9);
  M.box(b, -22, 22, 0, 2.7, 11, 11.3, WHITE); band(M, -3, 3, 0, 2.9, 11.32, 4);
  { const q = (u, y, v) => M.p(u, y, v), a = -21.8, c = 1; // the plate rises toward the court
    M.quad(b, [q(a, 7.6, -7), q(c, 7.6, -7), q(c, 10, 13.6), q(a, 10, 13.6)], 0x5d6163, [0, 1, 0]); M.quad(b, [q(a, 7.3, -7), q(c, 7.3, -7), q(c, 9.7, 13.6), q(a, 9.7, 13.6)], 0x6d5a49, [0, -1, 0]);
    M.quad(b, [q(a, 9.7, 13.6), q(c, 9.7, 13.6), q(c, 10, 13.6), q(a, 10, 13.6)], 0x474b4d, [0, 0, 1]);
    for (const u of [a, c]) { M.quad(b, [q(u, 7.3, -7), q(u, 9.7, 13.6), q(u, 10, 13.6), q(u, 7.6, -7)], 0x474b4d, [u < 0 ? -1 : 1, 0, 0]); M.quad(b, [q(u * .98, 7.2, -5), q(u * .98, 7.2, 11), q(u * .98, 9.4, 11)], GREY, [u < 0 ? -1 : 1, 0, 0]); }
    for (let u = a + 1; u < c; u += 5.2) M.box(b, u - .12, u + .12, 0, 9.6, 13, 13.24, DARK, { top: false }); }
  // White wing on the east side and the link across the north end.
  const W = fr(203.2, 9.5, -E[0], -E[1]); block(W, 16.5, 4.4, 6.6, WHITE); band(W, -15.5, 15.5, 3.7, 5.9, 4.4, 15); band(W, -15.5, 15.5, .3, 2.6, 4.4, 15);
  const N = fr(190.6, -5.6, K[0], K[1]); block(N, 12.6, 3, 6, WHITE); band(N, -11.8, 3, .2, 3.2, 3, 7); F2(N);
  function F2(F) { F.box(b, -12, 12, 3.3, 3.6, 3, 5, 0xd4d3ce, { bottom: true }); }
  // Backs, seen from Seonbichon and from the stream: plain rows of windows (estimate).
  band(fr(190.6, -5.6, -K[0], -K[1]), -11.6, 11.6, 3.6, 5.2, 3, 9); band(fr(190.6, -5.6, -K[0], -K[1]), -11.6, 11.6, .5, 2.2, 3, 9);
  band(fr(163.6, 17.4, -K[0], -K[1]), -9.5, 9.5, 3.8, 6.2, 22.6, 7); band(fr(163.6, 17.4, -K[0], -K[1]), -9.5, 9.5, .3, 2.4, 22.6, 7);
  band(fr(163.6, 17.4, -E[0], -E[1]), -21, 21, 3.8, 6.2, 11, 15); band(fr(163.6, 17.4, -E[0], -E[1]), -21, 21, .3, 2.4, 11, 15);
  band(fr(203.2, 9.5, -K[0], -K[1]), -3.4, 3.4, 3.7, 5.9, 16.5, 3); band(fr(203.2, 9.5, ...E), -15.5, 6, 3.7, 5.9, 4.4, 10);
  // Heunggyeongnu: a timber hall on round concrete posts.
  { const y = 4.1, H = fr(201.6, 35.6, -E[0], -E[1]), F = fr(201.6, 35.6, -E[0], -E[1], FL + y + .35), u = 5.6, v = 4.9;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if (i % 4 === 0 || j % 3 === 0) { const s = -6.2 + 3.1 * i, t = -5.5 + 11 / 3 * j; H.box(b, s - .27, s + .27, -4, y - .3, t - .27, t + .27, POST, { top: false }); solid.push([[[-.3, -.3], [.3, -.3], [.3, .3], [-.3, .3]].map(([p, q]) => H.p(s + p, 0, t + q)), FL + y]); }
    H.box(b, -4.4, 4.4, -4, y - .3, -4.2, -.6, 0xb98f66); H.box(b, -7.2, 7.2, y - .3, y + .3, -6.5, 6.5, 0xb87a45, { bottom: true });
    for (const [s0, s1, t0, t1] of [[-7.1, 7.1, 6.4, 6.4], [-7.1, 7.1, -6.4, -6.4], [-7.1, -7.1, -6.4, 6.4], [7.1, 7.1, -6.4, 6.4]]) { for (const [p, q] of [[.42, .55], [1.05, 1.2]]) H.box(b, s0 - .06, s1 + .06, y + p, y + q, t0 - .06, t1 + .06, TIMBER); }
    for (let k = 0; k <= 12; k++) for (const t of [6.4, -6.4]) H.box(d, -7.1 + 14.2 * k / 12 - .05, -7.1 + 14.2 * k / 12 + .05, y + .3, y + 1.05, t - .05, t + .05, TIMBER, { top: false });
    const n = solid.length; hall(L, F, { u, v, h: 3, over: 2, overU: 2, kind: 'hip', split: .5, rise: 3.4, front: 'dddd', back: 'dddd', left: 'ddd', right: 'ddd', base: 0, bracket: .5, fine: 1, colours: { post: TIMBER, wall: 0xc99a63, door: 0x8a5530, paper: 0xa9784a, lattice: 0x6d4022, board: 0x9a5a30 }, roof: { tile: 0x4b5057, under: 0xa86a3a, gable: 0xa86a3a, lift: .8 } }); solid.length = n; }
  // Court: pale slabs with orange lines and dark squares at the crossings.
  { const C = fr(186, 19, K[0], K[1], 0), g = (s, t, o) => { const p = C.p(s, 0, t); return [p[0], Math.max(FL - .12, S.y(p[0] + S.ox, p[2] + S.oz) + .05) + o, p[2]]; }, sq = (s0, s1, t0, t1, hex, o = 0, k = b) => k.pushQuad(0, g(s0, t1, o), g(s1, t1, o), g(s1, t0, o), g(s0, t0, o), hex, [0, 1, 0]);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) { const s = -9 + i * 5, t = -20 + j * 5; sq(s, s + 5, t, t + 5, (i + j) % 2 ? 0xb09f88 : 0xa99882); sq(s, s + .5, t, t + 5, 0xa35c38, .012, d); sq(s, s + 5, t, t + .5, 0xa35c38, .012, d); if ((i + j) % 2) sq(s - .6, s + 1.1, t - .6, t + 1.1, 0x3d3936, .02, d); } }
  // Youth centre: three white storeys, two portals of red brick, a wall of blue-green glass between them.
  { const y = YOUTH, O = facing(333 - S.ox, 1.5 - S.oz, -1, 0, y), z = (u0, u1, v0, v1, h, hex, deep = 5) => { O.box(b, u0, u1, -deep, h, v0, v1, hex); solid.push([[[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([s, t]) => O.p(s, 0, t)), y + h]); };
    // front faces west: u runs south to north or back, taken from the frame below
    const s = Math.sign(O.p(1, 0, 0)[2] - O.p(0, 0, 0)[2]); // +1 when u grows southward
    const Z = (a, c, ...r) => z(Math.min(a * s, c * s), Math.max(a * s, c * s), ...r), win = (a, c, y0, y1, v, hex = 0x46565f) => { const [p, q] = [a * s, c * s].sort((m, n) => m - n); O.quad(b, [O.p(p, y0, v + .05), O.p(q, y0, v + .05), O.p(q, y1, v + .05), O.p(p, y1, v + .05)], hex, [0, 0, 1]); };
    Z(-9, 26.5, -9, 9, 11.4, 0xcfcfca); Z(-26, -9, -9, 9, 7.6, 0xcfcfca); Z(-26, -8.6, -21, -9, 7.6, 0xcbcbc6);
    O.box(d, -26.6 * (s > 0 ? .34 : 1), 26.6 * (s > 0 ? 1 : .34), 11.4, 11.9, -9.2, 9.2, 0xd2d2ce);
    Z(6, 13.5, 9, 11.4, 10.6, BRICK); Z(-24.5, -16, 9, 11.8, 5, BRICK); win(7.6, 11.9, .2, 3, 11.4, 0x2d3336); win(-23, -17.6, .2, 3.1, 11.8, 0x2d3336);
    for (let k = 0; k < 4; k++) win(7.3 + k * 1.5, 7.9 + k * 1.5, 6.6, 8.4, 11.4);
    win(-8, 3.5, .6, 7.4, 9, 0x4f8a90); for (let k = 0; k <= 6; k++) { const u = (-8 + 11.5 * k / 6) * s; O.box(d, u - .05, u + .05, .6, 7.4, 9, 9.12, 0xc9cfd0, { top: false }); } for (const h of [2.8, 5.1]) O.box(d, Math.min(-8 * s, 3.5 * s), Math.max(-8 * s, 3.5 * s), h - .06, h + .06, 9, 9.12, 0xc9cfd0);
    for (let f = 0; f < 3; f++) for (let k = 0; k < 4; k++) win(14.6 + k * 3, 16.7 + k * 3, 1.1 + f * 3.7, 2.9 + f * 3.7, 9); for (let k = 0; k < 4; k++) win(-7.6 + k * 3, -5.6 + k * 3, 8.5, 10.3, 9);
    for (let k = 0; k < 2; k++) win(-15 + k * 3, -13 + k * 3, 1.1, 2.9, 9); for (let k = 0; k < 5; k++) win(-24.6 + k * 3.1, -22.6 + k * 3.1, 5.2, 6.8, 9);
    for (let f = 0; f < 3; f++) for (let k = 0; k < 11; k++) { const u = (-7 + k * 3) * s; O.quad(b, [O.p(u - 1, 1.1 + f * 3.7, -9.05), O.p(u + 1, 1.1 + f * 3.7, -9.05), O.p(u + 1, 2.9 + f * 3.7, -9.05), O.p(u - 1, 2.9 + f * 3.7, -9.05)], 0x46565f, [0, 0, -1]); } }
  return L;
}
export function solids() {
  const L = build(), r = v => +v.toFixed(2);
  return { coll: L.solid.map(([P, h]) => ({ pts: P.map(q => [r(q[0]), r(q[2])]), h: r(h) })), plat: [] };
}
