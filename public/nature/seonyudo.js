// Seonyudo Park (선유도공원) and its footbridge Seonyugyo (선유교). What stands still near the player: planks, posts, stairs, the walkable ways, the
//   gardens in the old water works, the river pavilion, the concrete bank. The bridge as a whole is one light mesh of ../sights/seonyudo.js, made
//   from structure() below, so that it is seen across the river and lit at night.
// SOURCES. Lines and outlines: OpenStreetMap contributors, ODbL (bridge way 270322121, view deck 304321897, its stairs 270320115, theatre 304321896,
//   playground 304321898, water plant garden 304321893, purification garden 304321885, pavilion 338579979, island 270316591). Bridge: arch of 120 m,
//   1.3 m deep, pi shaped section of ultra high performance concrete, deck 4.30 m, April 2002 (structurae.net page "Seonyu footbridge", Korea
//   Concrete Institute 2001); 2023 full repair with LED lights in the rails (mediahub.seoul.go.kr 2008055). What each garden was (ko.wikipedia.org
//   선유도공원, mediahub 1127524): water works 1978 to 2000, park since 26 April 2002. Look: photographs on Wikimedia Commons, only looked at.
// Garden layout: OSM 304310856, 304321886, Esri World Imagery and Seoul's park guide. Materials and planting:
// VisitKorea 7758e38f-e6e8-413f-9ec0-9502fc80d06c, Hankyoreh 2026-04-29, Konest 1227/347221, Lady Kyunghyang 2020-07-23.
// ESTIMATES: every height (deck 16.9 m, foot of the arch 5 m, rise 15 m), columns, struts, rails, both ways down in the south park and their places, the
//   fittings on the view deck, walls, basins, nozzles, plants, the shape of the pavilion, height and course of the bank wall. The basins really lie
//   sunk in the ground; the game's ground is a 10 m grid, so their walls stand up from it.
// The five hand wheels are a game device, they do not stand in the park.
import { hash, tint, mix } from './kit.js';
// nature/index.js subtracts s.r from the distance for BOTH ranges. Keep it non-negative
// for the gardens so the close parts actually appear, even with the small pool.
export const id = 'seonyudo', R = 76, FINE = 27;
const { hypot, sin, cos, PI, max, min, atan2, round, ceil, abs } = Math;
const CONC = [.60, .595, .57], OLD = [.43, .415, .385], WOOD = [.49, .405, .32], BROWN = [.33, .205, .135], STEEL = [.70, .715, .72], WHITE = [.80, .81, .80], RED = [.52, .20, .145], DARK = [.20, .19, .18], WATER = [.10, .135, .125], BRICK = [.47, .39, .33], TILE = [.225, .235, .245], LAMP = [1, .82, .55];

// ---- the line of the bridge: s metres from the island (0) over Olympic-daero (254 to 300, at 12.0 m) and Nodeul-ro (322 to 351, at 14.6 m)
// to the footpath of Yangpyeong-dong. The roads are surveyed (NGII HD map), the far part follows the footbridge of OpenStreetMap. Its height, piers and stair are estimates.
//  x metres to its left hand side going south (east)
export const DECK = 16.9, FOOT = 5, RISE = 15, ARCH = [10, 130], END = 354, START = -3.8;
/** the climb that lifts the deck over the lorries of Nodeul-ro, and the foot of the stair behind it */
export const CLIMB = [215, 318, 3.5], FOOT_S = [365.4, 14.2];
const A = [-7116, 2493.8], DB = [-.5949, .8038], DD = [-.580, .8146], D0 = [-7111.95, 2492.1], LD = 110.7, HD = 6.9;
export const bp = (s, x = 0) => [A[0] + DB[0] * s + DB[1] * x, A[1] + DB[1] * s - DB[0] * x];
export const dp = (t, x = 0) => [D0[0] + DD[0] * t + DD[1] * x, D0[1] + DD[1] * t - DD[0] * x];
export const alongBridge = (x, z) => [(x - A[0]) * DB[0] + (z - A[1]) * DB[1], (x - A[0]) * DB[1] - (z - A[1]) * DB[0]];
export const archY = s => FOOT + RISE * (1 - ((s - (ARCH[0] + ARCH[1]) / 2) / ((ARCH[1] - ARCH[0]) / 2)) ** 2);
/** height of the walking surface at s */
export const deckY = s => s > ARCH[0] && s < ARCH[1] ? max(DECK, archY(s)) : DECK + CLIMB[2] * min(1, max(0, (s - CLIMB[0]) / (CLIMB[1] - CLIMB[0])));
export const HUMP = 60 * Math.sqrt(1 - (DECK - FOOT) / RISE), S0 = 70 - HUMP, S1 = 70 + HUMP; // where the deck runs on the arch itself
const W = 2.15, RX = 2.2, STAIR = [198.5, 201.5], RAMP = [204.5, 207.5], ISLE = [-61.9, -57.9], G_ST = 7.5, G_RA = 7.55, G_IS = 10.65;
const three = (f, a, x, y) => { const [X, Z] = f(a, x); return [X, y, Z]; };
const ST_X = 3.7 + (DECK - G_ST) * 1.9, IS_X = 8.1 + (DECK - G_IS) * 2.2, RY = 12.2, R1 = 152, R2 = 201;
// ---- every way to walk on: middle line and half width. Every rail: line, kind (0 brown timber, 1 steel), 1 if it only shows
export const FLOORS = [
  ...[[START, S0], [S1, 146], [146, STAIR[1] - 6], [STAIR[1] - 6, CLIMB[0]], [CLIMB[0], CLIMB[1]], [CLIMB[1], END]].map(([a, b]) => ['b', [three(bp, a, 0, deckY(a)), three(bp, b, 0, deckY(b))], W]),
  ['s', [three(bp, END - .1, 0, deckY(END)), three(bp, FOOT_S[0], 0, FOOT_S[1]), three(bp, FOOT_S[0] + .8, 0, FOOT_S[1] - .3)], 1.8],
  ['b', Array.from({ length: 15 }, (_, i) => { const s = S0 + (S1 - S0) * i / 14; return three(bp, s, 0, deckY(s)); }), W],
  ...[0, 1, 2].map(i => ['d', [three(dp, -LD + LD / 3 * i, 0, DECK), three(dp, -LD + LD / 3 * (i + 1), 0, DECK)], HD]),
  ['i', [three(dp, -59.9, HD - .1, DECK), three(dp, -59.9, 8.1, DECK), three(dp, -59.9, IS_X, G_IS), three(dp, -59.9, IS_X + 1, G_IS - .35)], 2],
  ['s', [three(bp, 200, W - .1, DECK), three(bp, 200, 3.7, DECK), three(bp, 200, ST_X, G_ST), three(bp, 200, ST_X + .8, G_ST - .3)], 1.5],
  ['r', [three(bp, 206, -W + .1, DECK), three(bp, 206, -8, DECK)], 1.5], ['r', [three(bp, RAMP[0] + .1, -4.5, DECK), three(bp, R1, -4.5, RY)], 1.1],
  ['r', [three(bp, R1 - 1.5, -3.3, RY), three(bp, R1 - 1.5, -8, RY)], 1.55], ['r', [three(bp, R1 - .1, -6.9, RY), three(bp, R2, -6.9, G_RA), three(bp, R2 + 1.6, -6.9, G_RA - .1)], 1.1],
];
const line = (f, L) => L.map(q => three(f, ...q));
export const RAILS = [
  ...[-RX, RX].flatMap(x => [[line(bp, [[START, x, DECK], [S0, x, DECK]]), 0], [Array.from({ length: 11 }, (_, i) => { const s = S0 + (S1 - S0) * i / 10; return three(bp, s, x, deckY(s)); }), 1],
    ...[[12, S0 - 1], [S1 + 1, 128]].map(([a, b]) => [Array.from({ length: 6 }, (_, i) => { const s = a + (b - a) * i / 5; return three(bp, s, x * .93, archY(s)); }), 1, 1])]),
  [line(bp, [[S1, RX, DECK], [STAIR[0], RX, DECK]]), 0], [line(bp, [[STAIR[1], RX, DECK], [CLIMB[0], RX, DECK], [CLIMB[1], RX, deckY(END)], [END, RX, deckY(END)]]), 0], [line(bp, [[END, RX, deckY(END)], [FOOT_S[0], RX, FOOT_S[1]]]), 1], [line(bp, [[S1, -RX, DECK], [RAMP[0], -RX, DECK]]), 0], [line(bp, [[RAMP[1], -RX, DECK], [CLIMB[0], -RX, DECK], [CLIMB[1], -RX, deckY(END)], [END, -RX, deckY(END)]]), 0], [line(bp, [[END, -RX, deckY(END)], [FOOT_S[0], -RX, FOOT_S[1]]]), 1],
  [line(dp, [[-LD, -HD, DECK], [0, -HD, DECK]]), 0], [line(dp, [[-LD, HD, DECK], [ISLE[0], HD, DECK]]), 0], [line(dp, [[ISLE[1], HD, DECK], [0, HD, DECK]]), 0], [line(dp, [[-LD, -HD, DECK], [-LD, HD, DECK]]), 0], [line(dp, [[0, -HD, DECK], [0, -4.6, DECK]]), 0], [line(dp, [[0, -.1, DECK], [0, HD, DECK]]), 0],
  ...ISLE.map(t => [line(dp, [[t, HD, DECK], [t, 8.1, DECK], [t, IS_X, G_IS]]), 1]), ...STAIR.map(s => [line(bp, [[s, RX, DECK], [s, 3.7, DECK], [s, ST_X, G_ST]]), 1]),
  [line(bp, [[RAMP[1], -RX, DECK], [RAMP[1], -8, DECK], [RAMP[0], -8, DECK], [RAMP[0], -5.6, DECK], [R1, -5.6, RY]]), 1], [line(bp, [[RAMP[0], -RX, DECK], [RAMP[0], -3.4, DECK], [R1, -3.4, RY]]), 1],
  [line(bp, [[R1, -3.4, RY], [R1 - 3, -3.4, RY], [R1 - 3, -8, RY], [R1, -8, RY], [R2, -8, G_RA]]), 1], [line(bp, [[R1, -5.6, RY], [R1, -5.8, RY], [R2, -5.8, G_RA]]), 1],
];

const face = (S, a, b, c, d, col, to) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = (u[1] * v[2] - u[2] * v[1]) * to[0] + (u[2] * v[0] - u[0] * v[2]) * to[1] + (u[0] * v[1] - u[1] * v[0]) * to[2]; return n >= 0 ? S.quad(a, b, c, d, col) : S.quad(d, c, b, a, col); };
const both = (S, a, b, y, h, col) => { const p = [a[0], a[1] + y, a[2]], q = [b[0], b[1] + y, b[2]], r = [b[0], b[1] + y + h, b[2]], t = [a[0], a[1] + y + h, a[2]]; S.quad(p, q, r, t, col); return S.quad(q, p, t, r, col); };
const yawB = atan2(...DB), yawD = atan2(...DD);

/** Origin, direction and half width of the bridge and of the view deck, for the planks in the shader of public/sights/seonyudo.js */
export const PLANKS = [[A, DB, W], [D0, DD, HD]], PANEL = LD / 16;
/** The whole bridge and view deck for a mesh that stands at (ox, 0, oz). mark(colour light, warm light) for the night */
export function structure(S, ox, oz) {
  const fb = () => S.at(A[0] - ox, 0, A[1] - oz, yawB), fd = () => S.at(D0[0] - ox, 0, D0[1] - oz, yawD), up = [0, 1, 0], dn = [0, -1, 0], E = [1, 0, 0], Q = [-1, 0, 0];
  fb(); // the arch: a thin slab on two deep webs
  const N = 40, f = s => archY(s);
  for (let i = 0; i < N; i++) {
    const s = ARCH[0] + i * 3, t = s + 3, a = f(s), b = f(t), on = s > S0 - 2 && t < S1 + 2, c = tint(CONC, 1.1 + .05 * hash(i, 1)), p = (x, dy, e) => [x, (e ? b : a) + dy, e ? t : s];
    S.mark(0, 0); face(S, p(-W, 0, 0), p(W, 0, 0), p(W, 0, 1), p(-W, 0, 1), on ? RED : c, up);
    for (const e of [-1, 1]) {
      S.mark(1, 0); face(S, p(e * W, -.24, 0), p(e * W, -.24, 1), p(e * W, 0, 1), p(e * W, 0, 0), tint(c, 1.05), [e, 0, 0]);
      face(S, p(e * 1.7, -1.3, 0), p(e * 1.7, -1.3, 1), p(e * 1.8, -.24, 1), p(e * 1.8, -.24, 0), c, [e, 0, 0]); face(S, p(e * 1.4, -1.3, 0), p(e * 1.4, -1.3, 1), p(e * 1.3, -.24, 1), p(e * 1.3, -.24, 0), tint(c, .85), [-e, 0, 0]);
      face(S, p(e * 1.7, -1.3, 0), p(e * 1.4, -1.3, 0), p(e * 1.4, -1.3, 1), p(e * 1.7, -1.3, 1), c, dn); face(S, p(e * W, -.24, 0), p(e * 1.8, -.24, 0), p(e * 1.8, -.24, 1), p(e * W, -.24, 1), tint(c, .9), dn);
    }
    face(S, p(-1.3, -.24, 0), p(1.3, -.24, 0), p(1.3, -.24, 1), p(-1.3, -.24, 1), tint(c, .8), dn);
  }
  S.mark(0, 0); for (const s of [ARCH[0] - 1.2, ARCH[1] + 1.2]) S.box(0, 1, s, 6, FOOT - .1, 5.6, tint(CONC, .92), { taper: .86 });
  // approach spans: planks on a steel box beam with ribs out to the edge
  for (const [a, b] of [[START, S0], [S1, END]]) {
    const n = ceil((b - a) / 6);
    for (let i = 0; i < n; i++) {
      const s = a + (b - a) * i / n, t = a + (b - a) * (i + 1) / n, p = (x, y, e) => [x, deckY(e ? t : s) + y, e ? t : s], c = tint(WOOD, .97 + .05 * hash(i, 3)), low = a < 0 ? s < 34 : t > 106;
      face(S, p(-W, 0, 0), p(W, 0, 0), p(W, 0, 1), p(-W, 0, 1), c, up); face(S, p(-W, -.3, 0), p(W, -.3, 0), p(W, -.3, 1), p(-W, -.3, 1), tint(WHITE, .8), dn);
      for (const e of [-1, 1]) { face(S, p(e * W, -.3, 0), p(e * W, -.3, 1), p(e * W, 0, 1), p(e * W, 0, 0), WHITE, [e, 0, 0]); if (low) face(S, p(e * .8, -1.25, 0), p(e * .8, -1.25, 1), p(e * .95, -.3, 1), p(e * .95, -.3, 0), WHITE, [e, 0, 0]); }
      if (low) face(S, p(-.8, -1.25, 0), p(.8, -1.25, 0), p(.8, -1.25, 1), p(-.8, -1.25, 1), tint(WHITE, .8), dn);
    }
  }
  // columns; beside the feet of the arch white tubes lean out to carry the ends of the spans
  for (const s of [0, 137, 160, 184, 214, 236, 251.5, 276.3, 304, 319, 335.8, 353]) { const top = deckY(s); const c = s === 0 || s === 137 ? WHITE : tint(CONC, 1.02); S.bar([0, 2, s], [0, top - 2, s], .72, .72, 8, c).box(0, top - 2.1, s, 1.5, .9, 1.5, c, { taper: 1.35, bottom: true }); }
  for (const k of [0, 1]) { const m = s => k ? 140 - s : s; for (const x of [-2.75, 2.75]) S.bar([x, 4.5, m(7)], [x * .62, DECK - .5, m(27)], .36, .36, 7, WHITE).bar([x * .62, DECK - .6, m(4)], [x * .82, 10.6, m(16.9)], .28, .28, 6, WHITE); }
  // view deck: panels of planks laid across each other
  fd(); const n = 16;
  for (let i = 0; i < n; i++) for (const e of [0, 1]) { const s = -LD + LD * i / n, t = s + LD / n, x = e ? 0 : -HD; face(S, [x, DECK, s], [x + HD, DECK, s], [x + HD, DECK, t], [x, DECK, t], tint(WOOD, i + e & 1 ? .97 : 1.03), up); }
  face(S, [-HD, DECK - .5, -LD], [HD, DECK - .5, -LD], [HD, DECK - .5, 0], [-HD, DECK - .5, 0], tint(WHITE, .8), dn);
  for (const e of [-1, 1]) { face(S, [e * HD, DECK - .5, -LD], [e * HD, DECK - .5, 0], [e * HD, DECK, 0], [e * HD, DECK, -LD], CONC, [e, 0, 0]); const z = e < 0 ? -LD : 0; face(S, [-HD, DECK - .5, z], [HD, DECK - .5, z], [HD, DECK, z], [-HD, DECK, z], CONC, [0, 0, e]); }
  for (let i = 0; i < 12; i++) { const z = -LD + 3 + i * 9.5; S.box(0, DECK - 1.2, z, 13, .75, .7, tint(CONC, .95), { bottom: true }); for (const x of [-4.6, 4.6]) S.bar([x, 3, z], [x, DECK - 1.1, z], .42, .42, 7, CONC); }
  // stairs and ramps
  const flight = (fr, x0, x1, y0, y1, z, hw, k) => { fr(); for (let i = 0; i < k; i++) { const xa = x0 + (x1 - x0) * i / k, xb = x0 + (x1 - x0) * (i + 1) / k, y = y0 + (y1 - y0) * (i + .5) / k, r = (y0 - y1) / k; face(S, [xa, y, z - hw], [xb, y, z - hw], [xb, y, z + hw], [xa, y, z + hw], tint(CONC, 1.05 + .06 * (i & 1)), up); face(S, [xb, y, z - hw], [xb, y, z + hw], [xb, y - r, z + hw], [xb, y - r, z - hw], tint(CONC, .72), E); } };
  const slab = (L, hw, col = CONC, th = .35) => { // [[x, y, z], ...] in the frame of the bridge or deck
    for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], l = hypot(b[0] - a[0], b[2] - a[2]), nx = -(b[2] - a[2]) / l * hw, nz = (b[0] - a[0]) / l * hw, p = (q, e, y) => [q[0] + nx * e, q[1] + y, q[2] + nz * e]; face(S, p(a, -1, 0), p(a, 1, 0), p(b, 1, 0), p(b, -1, 0), col, up); face(S, p(a, -1, -th), p(a, 1, -th), p(b, 1, -th), p(b, -1, -th), tint(col, .6), dn); for (const e of [-1, 1]) face(S, p(a, e, -th), p(b, e, -th), p(b, e, 0), p(a, e, 0), tint(col, .9), [nx * e, 0, nz * e]); } };
  flight(fd, 8.1, IS_X, DECK, G_IS, -59.9, 2, 20); slab([[HD, DECK, -59.9], [8.1, DECK, -59.9]], 2, WOOD); for (const e of [-1, 1]) slab([[8.1, DECK - .1, -59.9 + e * 1.9], [IS_X, G_IS - .1, -59.9 + e * 1.9]], .1, CONC, .7);
  flight(fb, 3.7, ST_X, DECK, G_ST, 200, 1.5, 28); slab([[W, DECK, 200], [3.7, DECK, 200]], 1.5, WOOD); for (const e of [-1, 1]) slab([[3.7, DECK - .1, 200 + e * 1.4], [ST_X, G_ST - .1, 200 + e * 1.4]], .1, STEEL, .6); S.bar([10, 3, 200], [10, 13.2, 200], .3, .3, 7, CONC);
  slab([[-W, DECK, 206], [-8, DECK, 206]], 1.5); slab([[-4.5, DECK - .01, RAMP[0]], [-4.5, RY, R1]], 1.1); slab([[-3.4, RY, R1 - 1.5], [-8, RY, R1 - 1.5]], 1.5); slab([[-6.9, RY - .01, R1], [-6.9, G_RA, R2]], 1.1);
  for (const s of [206, 192, 178, 164, 150.5]) { const y = s > 204 ? DECK : s < R1 ? RY : RY + (DECK - RY) * (s - R1) / (RAMP[0] - R1); S.bar([-5.7, 3, s], [-5.7, y - .3, s], .32, .32, 7, CONC); if (s < 180) S.box(-5.7, y - .75, s, 2.6, .4, .5, CONC, { bottom: true }); }
  // the stair down to Yangpyeong-dong, along the bridge
  fb(); { const k = 36, y0 = deckY(END), l = FOOT_S[0] - END, h = (y0 - FOOT_S[1]) / k; for (let i = 0; i < k; i++) { const a = END + l * i / k, b = END + l * (i + 1) / k, y = y0 - h * (i + .5); face(S, [-1.8, y, a], [1.8, y, a], [1.8, y, b], [-1.8, y, b], tint(CONC, 1.05 + .06 * (i & 1)), up); face(S, [-1.8, y, b], [1.8, y, b], [1.8, y - h, b], [-1.8, y - h, b], tint(CONC, .9), [0, 0, 1]); }
    for (const e of [-1, 1]) slab([[e * 1.95, y0 - .1, END], [e * 1.95, FOOT_S[1] - .1, FOOT_S[0]]], .2, CONC, .8); face(S, [-1.8, y0 - .7, END], [1.8, y0 - .7, END], [1.8, FOOT_S[1] - .7, FOOT_S[0]], [-1.8, FOOT_S[1] - .7, FOOT_S[0]], tint(CONC, .6), dn); }
  // rails; the timber ones carry the light band of 2023 under the hand rail
  S.at(-ox, 0, -oz, 0); for (const [L, kind] of RAILS) for (let i = 1; i < L.length; i++) {
    const a = L[i - 1], b = L[i], l = hypot(b[0] - a[0], b[2] - a[2]), nx = -(b[2] - a[2]) / l, nz = (b[0] - a[0]) / l; if (l < .3) continue;
    const c = tint(BROWN, .95 + .1 * hash(i, round(l), 7)), v = kind ? .035 : .09, p = (q, e, y) => [q[0] + nx * e * v, q[1] + y, q[2] + nz * e * v];
    if (kind) { both(S, a, b, .38, .035, STEEL); both(S, a, b, .72, .035, STEEL); } else for (const [y, h] of [[.16, .2], [.44, .18], [.7, .16]]) both(S, a, b, y, h, c);
    const y = 1.1; face(S, p(a, -1, y), p(a, 1, y), p(b, 1, y), p(b, -1, y), kind ? STEEL : tint(c, 1.15), up); for (const e of [-1, 1]) { S.mark(0, 1); face(S, p(a, e, y - .07), p(b, e, y - .07), p(b, e, y), p(a, e, y), kind ? STEEL : [.62, .5, .36], [nx * e, 0, nz * e]); S.mark(0, 0); }
  }
  return S;
}

// ---- places on the island
/** the five hand wheels, in the order the water ran: x, z, facing */
export const WHEELS = [[-6929.5, 2462.6, 2.6], [-6949.5, 2496.5, 2.6], [-6868, 2539.5, -.55], [-6838.2, 2535.6, .6], [-6770.6, 2561.8, 1.05]];
export const wheelSpot = ([x, z, yaw]) => ({ x: x + sin(yaw) * .13, z: z + cos(yaw) * .13, y: 1.06 });
export const PAV = { x: -6745.45, z: 2530.85, yaw: atan2(-.5150, .8572), a: 4.1, b: 3 }; // local z looks inland, the river is behind
export function pavFloor(H) { let hi = -1e9; for (const u of [-3.6, 0, 3.6]) for (const v of [-2.6, 0, 2.6]) { const [x, z] = frame(PAV)(u, v); hi = max(hi, H(x, z)); } return hi + .35; }
const frame = ({ x, z, yaw }) => (u, v) => [x + cos(yaw) * u + sin(yaw) * v, z - sin(yaw) * u + cos(yaw) * v];
export const pavSeat = (u, v) => frame(PAV)(u, v);
export const DECKSEATS = [-96, -72, -40, -16].flatMap(t => [[t, 2.2]]); // benches on the view deck: t, x
const garden = (ox, oz, ux, uz) => ({ x: ox, z: oz, yaw: atan2(-uz, ux) });
const LILY = garden(-6877.4, 2518.8, .8432, .5376), TIME = garden(-6958.4, 2484.3, .8413, .5406), PURE = garden(-6725.5, 2637.6, .5437, -.8393), DRUM = [-6992.4, 2500.6, 12.1], PLAY = [-7009.2, 2524.3, 11.2];
// bank of the island as mapped, from the west point along the south side and round by the north
const BANK = [[-7187.8, 2460.4, -7167.1, 2477, -6800.6, 2714.3, -6732.9, 2748.8, -6659.2, 2774.3], [-6663.7, 2569.4, -6680.4, 2553, -6696.6, 2541.2, -6711.8, 2532.8, -6728.7, 2530.9, -6762.3, 2514.3, -6758.5, 2495.1, -6803.3, 2473.8, -6817.2, 2487.4, -6877.2, 2462.2, -6923.6, 2423.7, -6951.8, 2413, -6976.4, 2417.1, -7039.8, 2392.7, -7150, 2350.3]];

export function load() {
  const L = [], put = (k, t, x, z, reach, o) => L.push({ k, t, x, z, r: reach - R, ...o });
  // ways: every floor and rail goes to the nearest of these places, whole pieces only
  const cuts = []; for (const s of [16, 56, 96, 126, 158, 190, 226, 262, 298, 334, 362]) cuts.push(bp(s)); for (const t of [-94, -58, -20]) cuts.push(dp(t)); cuts.push(dp(-59.9, 14), bp(200, 14), bp(178, -6));
  const kit = cuts.map(() => ({ floors: [], rails: [] })), near = q => { let b = 0, d = 1e9; cuts.forEach((c, i) => { const e = hypot(c[0] - q[0], c[1] - q[2]); if (e < d) { d = e; b = i; } }); return kit[b]; };
  const cutUp = (P, len) => { const o = []; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = max(1, ceil(hypot(b[0] - a[0], b[2] - a[2]) / len)); for (let j = 0; j < n; j++) o.push([0, 1].map(e => a.map((v, k) => v + (b[k] - v) * (j + e) / n))); } return o; };
  const mid = s => s[0].map((v, k) => (v + s[1][k]) / 2);
  for (const [w, P, hw] of FLOORS) for (const s of cutUp(P, 12)) near(mid(s)).floors.push([w, s, hw]);
  for (const [P, kind, show] of RAILS) for (const s of cutUp(P, 12)) near(mid(s)).rails.push([s, kind, show]);
  cuts.forEach((c, i) => put('w' + i, 'ways', c[0], c[1], 78, kit[i]));
  [-93, -56, -18].forEach((t, i) => { const [x, z] = dp(t); put('v' + i, 'view', x, z, 80, { at: t }); });
  for (let e = 0; e < 4; e++) {
    const [a, b] = frame(TIME)(12.25 + 20.5 * e, 15.7); put('t' + e, 'time', a, b, 95, { e });
    if (e < 2) {
      const [x, z] = frame(LILY)(11 + 22 * e, 19.5); put('l' + e, 'lily', x, z, 89, { e });
      const [u, v] = frame(PURE)(10 + 22 * e, 9.7); put('p' + e, 'pure', u, v, 88, { e });
    }
  }
  put('planks', 'planks', ...frame(LILY)(22.3, 28.2), 98);
  put('court', 'court', -6823.975, 2584.425, 96);
  put('drum', 'drum', DRUM[0], DRUM[1], 93); put('play', 'play', PLAY[0], PLAY[1], 65);
  put('pav', 'pav', PAV.x, PAV.z, 130); WHEELS.forEach(([x, z, yaw], i) => put('g' + i, 'wheel', x, z, 96, { yaw, i }));
  BANK.forEach((B, q) => { const P = []; for (let i = 0; i + 3 < B.length; i += 2) { const l = hypot(B[i + 2] - B[i], B[i + 3] - B[i + 1]), n = max(1, round(l / 6)); for (let j = 0; j < n; j++) P.push([B[i] + (B[i + 2] - B[i]) * j / n, B[i + 1] + (B[i + 3] - B[i + 1]) * j / n]); } for (let i = 0; i + 1 < P.length; i += 7) { const pts = P.slice(max(0, i - 1), i + 9), m = P[min(P.length - 1, i + 4)]; put(`b${q}_${i}`, 'bank', m[0], m[1], 135, { pts, from: i ? 1 : 0 }); } });
  return L;
}
export const sites = (L, x, z, r) => L.filter(s => hypot(s.x - x, s.z - z) < r + s.r);
export function* build(s, env, out) { yield* KIND[s.t](s, env, out); }

const G0 = () => globalThis.__game;
const pathOf = (out, a, b, hw, rail = 0) => { const l = hypot(b[0] - a[0], b[2] - a[2]); if (l > .05) out.path(a[0], a[2], a[1], atan2(-(b[2] - a[2]), b[0] - a[0]), [[0, 0], [l, b[1] - a[1]]], hw, rail); };
const wall = (out, a, b, top, r) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, ceil(l / (r * 1.8))); for (let i = 0; i <= n; i++) out.solid(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, r, top); };
const clearAt = (env, x, z, r) => env.cover(x, z) !== 3 && env.free(x, z, r);
const TEAK = [.51, .33, .23], IRON = [.24, .23, .22], BLUE = [.21, .44, .51], GLASS = [.31, .48, .48];
const point = (F, u, v, y) => { const [x, z] = F(u, v); return [x, y, z]; };

// The two water gardens share narrow timber walks. Both the rail guards and the floor
// follow the actual grade, including the run down to the path at either end.
function board(out, a, b, w, { rails = true, stone = false, join = false } = {}) {
  const { far: S, near: N } = out, l = hypot(b[0] - a[0], b[2] - a[2]), h = b[1] - a[1], yaw = atan2(a[2] - b[2], b[0] - a[0]);
  const p = (x, z, y = 0) => [x, h * x / l + y, z], c = stone ? CONC : TEAK, d = stone ? .38 : .19;
  S.at(a[0], a[1], a[2], yaw); N.at(a[0], a[1], a[2], yaw);
  pathOf(out, a, b, w, rails ? 1.04 : 0);
  S.quad(p(0, w), p(l, w), p(l, -w), p(0, -w), c);
  S.quad(p(0, -w, -d), p(l, -w, -d), p(l, w, -d), p(0, w, -d), tint(c, .68));
  for (const z of [-w, w]) {
    face(S, p(0, z), p(l, z), p(l, z, -d), p(0, z, -d), tint(c, .87), [0, 0, z]);
    if (!rails) continue;
    if (!stone && z < 0) for (let j = 0; j < l; j += 5) {
      const x = j + min(2.5, (l - j) / 2);
      S.box(x, h * x / l - 1.61, 0, .19, 1.46, w * 1.6, IRON);
    }
    const n = ceil(l / 2.25), metal = stone ? STEEL : IRON;
    S.bar(p(0, z, 1.04), p(l, z, 1.04), .04, .04, 5, stone ? STEEL : BROWN, 2);
    for (let j = join ? 1 : 0; j <= n; j++) {
      const x = j * l / n;
      S.bar(p(x, z, -.08), p(x, z, 1.04), .031, .031, 4, metal);
    }
    for (const y of [.25, .5, .75]) both(N, p(0, z), p(l, z), y, .017, STEEL);
  }
  if (!stone) for (let i = 1; i < 10; i++) {
    const z = (i / 5 - 1) * w;
    N.quad(p(0, z, .007), p(l, z, .007), p(l, z - .011, .007), p(0, z - .011, .007), BROWN);
  }
}

function* tank(out, env, plot, u, v, w, d, seed, reed) {
  const F = frame(plot), [x, z] = F(u, v), { far: S, near: N } = out;
  const heights = [[-w, -d], [w, -d], [w, d], [-w, d], [0, 0]].map(([i, j]) => env.H(...F(u + i, v + j)));
  const y = max(...heights) + .62, lo = min(...heights) - y - .24;
  if (lo < -2.15 || !clearAt(env, x, z, 1.5)) return;
  const c = tint(CONC, .9 + .15 * hash(seed, 1)), a = w - .28, b = d - .28, p = (i, j, h = 0) => point(F, u + i, v + j, y + h);
  S.at(x, y, z, plot.yaw); N.at(x, y, z, plot.yaw);
  for (const e of [-1, 1]) {
    S.box(0, lo, e * (d - .14), 2 * w, -lo, .28, c).box(e * (w - .14), lo, 0, .28, -lo, 2 * b, tint(c, .93));
    // Match the raised lip rather than four large axis-aligned solids encroaching on the paths.
    pathOf(out, p(-w, e * (d - .14)), p(w, e * (d - .14)), .14);
    pathOf(out, p(e * (w - .14), -b), p(e * (w - .14), b), .14);
    const X = e * (a - .009), Z = e * (b - .009), liner = [.28, .67, .67];
    face(N, [-a, -.224, Z], [a, -.224, Z], [a, -.04, Z], [-a, -.04, Z], liner, [0, 0, -e]);
    face(N, [X, -.224, -b], [X, -.224, b], [X, -.04, b], [X, -.04, -b], liner, [-e, 0, 0]);
  }
  const ice = env.winter, water = ice ? [.43, .51, .54] : [.18, .34, .33], h = -.22;
  S.quad([-a, h, b], [a, h, b], [a, h, -b], [-a, h, -b], tint(water, .84 + .22 * hash(seed, 23)));
  pathOf(out, p(-a, 0, h), p(a, 0, h), b);
  yield;
  for (let i = 0; i < 19; i++) {
    const q = (hash(seed, i, 2) * 2 - 1) * (a - .51), r = (hash(seed, i, 3) * 2 - 1) * (b - .51);
    const T = i < 7 ? S : N;
    if (i < 6) {
      const l = .12 + .28 * hash(i, seed, 9), y = h + .008;
      N.quad([q - l, y, r], [q + l, y, r], [q + l * .42, y, r - .043], [q - l * 1.12, y, r - .043], tint(water, ice ? 1.15 : 1.7));
    }
    if (reed) {
      const tall = .71 + hash(seed, i, 4) * .9, leaf = env.bare ? [.65, .53, .31] : [.35, .51, .14];
      for (let k = 0; k < 7; k++) T.blade(q + .078 * (k - 3), h, r + .23 * sin(k * 2 + i), tall * (.56 + .41 * hash(i, k)), .12, i + k * 2.4, .14 + .17 * hash(k, i), tint(leaf, .8 + hash(seed, k, i) * .45));
      if (i < 5) N.bar([q, h, r], [q + .1, h + tall, r], .018, .014, 3, leaf).bar([q + .1, h + tall, r], [q + .12, h + tall + .18, r], .035, .022, 3, [.43, .31, .19]);
    } else if (env.bare) {
      const l = .22 + .4 * hash(seed, i, 5); T.bar([q, h, r], [q + .1, h + l, r], .015, .01, 3, BROWN).bar([q + .1, h + l, r], [q + .25, h + l * .7, r], .013, .037, 3, IRON);
    } else {
      const radius = .22 + hash(i, seed) * .25, col = tint([.28, .46, .20], .85 + .32 * hash(seed, i, 10));
      const leaf = (k, l, dy) => [q + sin(k + i) * l, h + dy, r + cos(k + i) * l];
      for (let k = 0; k < 7; k++) T.tri(leaf(0, 0, .018), leaf(k * .81, radius, .045), leaf((k + 1) * .81, radius, .045), col);
      if (i < 5) {
        const base = leaf(0, 0, .17);
        N.bar([q, h, r], base, .014, .011, 3, col).bar(base, leaf(0, 0, .26), .032, .048, 5, [.96, .71, .25], 1);
        for (let k = 0; k < 6; k++) {
          const t = k * PI / 3, p = leaf(t, .145, .3), mid = leaf(t + .52, .078, .22);
          face(N, base, leaf(t - .52, .078, .22), p, mid, k & 1 ? [1, .83, .84] : [.99, .63, .74], [0, 1, 0]);
        }
      }
    }
  }
}
const KIND = {
  * ways({ floors, rails }, env, { near: S, path }) {
    for (const [w, [a, b], hw] of floors) {
      pathOf({ path }, a, b, hw); const l = hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / l, uz = (b[2] - a[2]) / l, slope = (b[1] - a[1]) / l; S.at(a[0], a[1], a[2], atan2(ux, uz)); yield;
      if (w === 'b' || w === 'd') { const red = w === 'b' && a[1] + b[1] > DECK * 2 + .1; // joints between the planks; on the arch the timber steps beside the red ramp
        if (red) { const n = round(l / .55); for (let i = 0; i < n; i++) { const z = l * (i + .5) / n, y = slope * z + .10; S.quad([1.2, y, z - .25], [1.2, y, z + .25], [2.1, y, z + .25], [2.1, y, z - .25], tint(WOOD, .9 + .2 * hash(i, round(a[0]), 9))); face(S, [1.2, y, z - .25], [1.2, y, z + .25], [1.2, y - .2, z + .25], [1.2, y - .2, z - .25], DARK, [-1, 0, 0]); } } else { S.mark(1); for (let z = .3; z < l; z += w === 'd' ? 1.15 : .6) S.quad([hw, .006, z - .012], [-hw, .006, z - .012], [-hw, .006, z + .012], [hw, .006, z + .012], DARK); S.mark(); } }
    }
    for (const [[a, b], kind, show] of rails) {
      const l = hypot(b[0] - a[0], b[2] - a[2]); if (!show) pathOf({ path }, a, b, .04, 1.1); if (l < .3) continue; yield;
      const n = max(1, round(l / (kind ? 2.2 : 1.9))); S.at(0, 0, 0, 0); for (let i = 0; i < n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; S.at(x, y, z, atan2(b[0] - a[0], b[2] - a[2])); if (kind) S.box(0, 0, 0, .07, 1.1, .05, tint(STEEL, .72)); else S.box(0, 0, 0, .13, 1.12, .1, tint(BROWN, .8)); }
    }
  },
  // on the view deck: benches under a flat roof, planters, lamp posts
  * view({ at: t }, env, { far: S, near: N, path, text }) {
    const put = (s, x) => { const [X, Z] = dp(s, x); S.at(X, DECK, Z, yawD); N.at(X, DECK, Z, yawD); return [X, Z]; };
    for (const [s, x] of DECKSEATS) { if (abs(s - t) > 20) continue; put(s, x); yield;
      for (const u of [-.9, .9]) for (const v of [-1.7, 1.7]) S.box(u, 0, v, .12, 2.5, .12, BROWN); S.box(0, 2.5, 0, 2.7, .13, 4.4, tint(BROWN, .8), { bottom: true }); for (const u of [-.5, .5]) for (let i = 0; i < 3; i++) N.box(u + (i - 1) * .17, .4, 0, .15, .05, 3, tint(WOOD, .95 + i * .05), { bottom: true }); for (const u of [-.5, .5]) for (const v of [-1.2, 1.2]) S.box(u, 0, v, .4, .4, .1, DARK); S.box(0, .45, 0, .06, .45, 3, WOOD);
      const a = dp(s - 1.5, x), b = dp(s + 1.5, x); pathOf({ path }, [a[0], DECK + .45, a[1]], [b[0], DECK + .45, b[1]], .75); }
    for (const [s, x] of [[t - 13, -3.6], [t + 2, -3.6], [t + 14, -3.6]]) { if (s > -5 || s < -LD + 4) continue; const p = put(s, x); S.box(0, 0, 0, 1.1, .7, 1.1, BROWN, { top: [.16, .13, .1] }); for (let i = 0; i < 14; i++) N.blade((hash(i, 1) - .5) * .8, .68, (hash(i, 2) - .5) * .8, .3 + .3 * hash(i, 3), .1, i, .1, env.bare ? [.35, .30, .2] : [.22, .36, .13]); pathOf({ path }, [p[0] - .4, DECK + .7, p[1]], [p[0] + .4, DECK + .7, p[1]], .5); yield; }
    for (const s of [t - 8, t + 9]) { put(s, 5.6); S.bar([0, 0, 0], [0, 4.3, 0], .07, .055, 6, STEEL).box(0, 4.25, 0, 1.1, .09, .14, tint(STEEL, .8), { bottom: true }).mark(0, 1); for (const e of [-.42, .42]) S.box(e, 4.17, 0, .32, .08, .2, LAMP, { bottom: true }); S.mark(); }
    if (t === -18) { const [x, z] = dp(-3, 3.4); S.at(x, DECK, z, yawD); for (const e of [-.55, .55]) S.box(e, 0, 0, .09, 1.6, .09, BROWN); S.box(0, .75, 0, 1.2, .8, .06, tint(BROWN, 1.3), { bottom: true }); const n = [DD[0], DD[1]]; text('선유교', x + n[0] * .05, z + n[1] * .05, n[0], n[1], .42, DECK + 1.12, .3, [.96, .93, .85]); text('仙遊橋', x + n[0] * .05, z + n[1] * .05, n[0], n[1], .3, DECK + .84, .2, [.9, .85, .75]); }
  },
  // Four columns of filter beds. Keep the wide through-way at v=14.8 and the third hand wheel clear.
  * lily({ e }, env, out) {
    for (let i = e * 2; i < e * 2 + 2; i++) for (const [a, b] of [[1, 12], [18.6, 27.4], [29, 38]]) {
      const seed = i * 17 + round(a); yield;
      yield* tank(out, env, LILY, 5.8 + i * 11, (a + b) / 2, 4.8, (b - a) / 2, seed, (seed + round(b)) & 1);
    }
  },
  * planks(s, env, out) {
    const F = frame(LILY), u = 22.3, v = 28.2, w = .68;
    const y = max(...[[0, v], [44, v], [u, v], [u, 18], [u, 38]].map(q => env.H(...F(...q)))) + .74;
    const p = (x, z) => point(F, x, z, y);
    // One open square, no invisible handrail across any branch.
    board(out, p(u - w, v), p(u + w, v), w, { rails: false });
    for (const [dx, dz, len] of [[-1, 0, u], [1, 0, 44 - u], [0, -1, v - 18], [0, 1, 39 - v]]) {
      const at = d => p(u + dx * d, v + dz * d), end = at(len), foot = at(len + 2.6); foot[1] = env.H(foot[0], foot[2]) + .04;
      board(out, at(w), end, w, { join: !!dz });
      board(out, end, foot, w, { rails: false });
      yield;
    }
  },
  // The purification tanks climb a metre across this part of the island. Keep each
  // portion of the walk at or above the adjoining tank and join it to the next.
  * pure({ e }, env, out) {
    const F = frame(PURE), at = (x, y) => point(F, x, 9.7, y), end = e ? 42 : -.4, start = e ? 25.1 : -.4;
    const level = x => max(...[-3.7, 0, 3.7].flatMap(dx => [1, 9.7, 18.5].map(z => env.H(...F(x + dx, z))))) + .71;
    for (let i = e ? 3 : 0; i < (e ? 5 : 3); i++) {
      const u = 3.6 + i * 8.6;
      for (const j of [0, 1]) { yield; yield* tank(out, env, PURE, u, 5 + j * 9.4, 3.7, 4.15, 61 + i * 5 + j, (i + j) & 1); }
    }
    const foot = end + (e ? 3.1 : -3.1);
    board(out, at(end, level(end)), at(foot, env.H(...F(foot, 9.7)) + .04), .66, { rails: false });
    yield;
    const middle = e ? 33.5 : 12.5;
    for (const [a, b] of [[start, middle], [middle, e ? end : 25.1]]) board(out, at(a, level(a)), at(b, level(b)), .66, { join: a !== -.4 });
  },
  // Time Garden. Each of the four sections owns three full bays of the high walk.
  // The ground lane and its gutter pass under the old cross walls, as does the lane
  // below the deck. No depth is excavated into the game's 10 m terrain.
  * time({ e }, env, out) {
    const { far: S, near: N } = out, F = frame(TIME), at = (x, z) => env.H(...F(x, z)), bay = 41 / 6;
    // The bays stream separately. Each needs the same level above the lower walk.
    let WALK = 11.6;
    for (let j = 0; j < 12; j++) WALK = max(WALK, at(2 + j * bay, 15.7) + 3.32);
    const moss = env.bare ? [.49, .43, .28] : [.28, .41, .15];
    for (let i = e * 3; i < e * 3 + 3; i++) {
      const u = 2 + i * bay, m = u + bay / 2, t = u + bay, slot = (i + (i < 6 ? 0 : 1)) % 3;
      yield;
      for (const [v, k] of [[4, 1], [27.5, -1]]) {
        if (slot === 1 || !clearAt(env, ...F(m, v), .4)) continue;
        // A retained tree grows through the last north panel before the middle.
        const shortened = i === 5 && k > 0, right = shortened ? t - 2.23 : t;
        const [x, z] = F(m, v), y = min(at(u, v), at(right, v)), h = 2.85 - .55 * hash(i, v), c = tint(OLD, 1.16 + .16 * hash(i, v, 3));
        S.at(x, y, z, TIME.yaw).box((right - t) / 2, -.36, 0, right - u - .08, h + .36, .42, c, { top: tint(CONC, 1.05) });
        N.at(x, y, z, TIME.yaw);
        wall(out, F(u + .3, v), F(right - .3, v), y + h, .35);
        const strip = (x0, x1, a, b, d, col) => face(N, [x0, a, k * d], [x1, a, k * d], [x1, b, k * d], [x0, b, k * d], col, [0, 0, k]);
        strip(-3.36, right - m - .05, .12, .51, .22, tint(c, .8));
        strip(-3.36, right - m - .05, 1.89, 1.935, .22, tint(c, .65));
        for (let j = 0; j < (shortened ? 4 : 6); j++) {
          const a = -2.65 + j * 1.06, q = h - 1.35 * hash(i, j, v) - .25;
          strip(a - .06, a + .19, .12, h, .215, tint(c, .83));
          for (const b of [.79, 1.34]) {
            N.bar([a, b, k * .21], [a, b, k * .32], .09, .08, 5, [.42, .27, .18]);
            // Dark mouth of the pipe just behind its rim.
            strip(a - .062, a + .062, b - .064, b + .064, .3, DARK);
          }
          const w = env.bare ? .04 : .36;
          face(N, [a, q, k * .23], [a + w * .51, q + .21, k * .23], [a + w, h, k * .23], [a - w, h, k * .23], tint(moss, .83 + .4 * hash(i, j)), [0, 0, k]);
        }
        yield;
      }
      // The cap crosses the full width of the brick lane. At the side gardens most of
      // the old cross wall has been cut away. The remaining lintels link the piers.
      const [x, z] = F(u, 0), foot = min(at(u, 13), at(u, 18));
      S.at(x, 0, z, TIME.yaw); N.at(x, 0, z, TIME.yaw);
      for (const v of [13.2, 18.2]) {
        const q = F(u, v);
        if (!clearAt(env, ...q, .27)) continue;
        S.box(0, foot - .3, v, .52, WALK - foot - .25, .52, tint(CONC, .84));
        out.solid(q[0], q[1], .29, WALK - .56);
        N.box(0, foot - .2, v, .63, .61, .63, OLD);
      }
      if (slot === 0 && i !== 0) {
        for (const [a, b] of [[4, 13.2], [18.2, 27.5]]) {
          const v = a === 4 ? a : b, p = F(u, v), y = at(u, v);
          S.box(0, WALK - .72, (a + b) / 2, .48, .72, b - a, tint(CONC, .84), { bottom: true });
          S.box(0, y - .25, v, .53, WALK - y - .47, .54, OLD); out.solid(p[0], p[1], .27, WALK - .72);
          N.box(.15, WALK - .76, (a + b) / 2, .14, .09, b - a, [.38, .28, .19], { bottom: true });
        }
      }
      // The last bay carries the eastern stair. Continuing the deck through
      // it and only then descending would put the landing *inside* a filter tank.
      if (i < 11) {
        for (let j = 0; j < 4; j++) {
          const a = bay * j / 4, y = WALK + .009;
          N.quad([a, y, 18.32], [a + .026, y, 18.32], [a + .026, y, 13.08], [a, y, 13.08], OLD);
        }
        S.box(bay / 2, WALK - .55, 15.7, bay, .55, 5.4, tint(CONC, .88 + .06 * (i & 1)), { bottom: true, top: tint(CONC, 1.04) });
        pathOf(out, point(F, u, 15.7, WALK), point(F, t, 15.7, WALK), 2.66, 1.06);
        for (const v of [13.04, 18.36]) {
          const p = [0, WALK, v], q = [bay, WALK, v];
          for (const y of [.4, .71, 1.04]) both(S, p, q, y, y > 1 ? .055 : .025, STEEL);
          for (let j = 0; j < 3; j++) S.bar([j * bay / 3, WALK, v], [j * bay / 3, WALK + 1.07, v], .035, .035, 4, STEEL);
          N.box(bay / 2, WALK - .53, v, bay, .13, .13, OLD, { bottom: true });
          const side = v < 15 ? -1 : 1, z = v + side * .053;
          for (let j = 0; j < 7; j++) {
            const a = bay * (j + .15) / 7, y = WALK - .14 - .3 * hash(j, i, 89);
            face(N, [a, y, z], [a + .12, y, z], [a + .25, WALK, z], [a, WALK, z], tint(OLD, 1 + .15 * hash(j, i)), [0, 0, side]);
          }
        }
      }
      yield;
      // The lane bends slightly at the two retained trunks. Each panel uses
      // the same ground samples as its neighbour at their shared edge.
      const bend = j => j === 4 ? .48 : j === 9 || j === 10 ? -.48 : 0;
      for (const v of [8.55, 15.7]) {
        if (i === 11 && v > 10) continue;
        const G = (a, b) => {
          const V = v + b + (v < 10 ? bend(i + (a ? 1 : 0)) : 0);
          return [a, at(u + a, V) + .075, V];
        };
        const brick = [.63, .54, .44];
        for (const [a, b, c] of [[-1.3, -1.1, OLD], [-1.1, -.92, DARK], [-.92, 1.3, brick]]) {
          S.mark(1).quad(G(0, b), G(bay, b), G(bay, a), G(0, a), tint(c, .97 + .06 * (i & 1))).mark();
        }
        const interp = (a, b) => { const p = G(0, b), q = G(bay, b); return [a, p[1] + (q[1] - p[1]) * a / bay + .012, p[2] + (q[2] - p[2]) * a / bay]; };
        for (let j = 0; j < 10; j++) {
          const a = j * bay / 10;
          N.quad(interp(a, -1.1), interp(a, -.92), interp(a + .046, -.92), interp(a + .046, -1.1), tint(STEEL, .68));
          const b = -.82 + 1.79 * hash(i, j);
          N.quad(interp(a, b), interp(a, b + .23), interp(a + .42, b + .23), interp(a + .42, b), tint(brick, .76 + .35 * hash(i, j, 4)));
        }
        if (v < 10) for (const a of [-3.25, 1.36]) {
          const c = tint(moss, .62 + .14 * (i & 1)), q = (x, z) => { const p = G(x, z); p[1] += .016; return p; };
          S.mark(1).quad(q(0, a + 1.9), q(bay, a + 1.9), q(bay, a), q(0, a), c).mark();
        }
      }
      if (!slot) for (let j = 0; j < 13; j++) {
        const p = F(u + .6 + hash(i, j, 2) * (bay - 1.2), 23.72 + hash(i, j, 4) * 1.94), h = 3.2 + 1.85 * hash(i, j, 5);
        const T = j < 8 ? S : N;
        T.at(p[0], env.H(...p), p[1], j).bar([0, -.1, 0], [.26, h, 0], .033, .012, 3, [.42, .45, .21]);
        for (let k = 0; k < 5; k++) T.blade(.16, h * (.48 + .12 * k), 0, .38, .33, k * 2 + j, .82, tint(moss, .79 + .51 * hash(i, j, k)));
      }
      for (let j = 0; j < 16; j++) {
        const dx = bay * hash(i, j, 61), x = u + dx, v = (j & 1 ? 6.17 : 10.97) + hash(i, j, 62) - .5 + bend(i) * (1 - dx / bay) + bend(i + 1) * dx / bay;
        // Leave space for the stems kept at the edges of the path.
        if (hypot(x - 59.8, v - 5.25) < .92 || hypot(x - 65.42, v - 9.61) < .92 || hypot(x - 74.98, v - 10.38) < .92) continue;
        const p = F(x, v), y = at(x, v), h = .24 + .32 * hash(i, j, 65), T = j % 3 ? N : S;
        T.at(p[0], y, p[1], j);
        if (!(j % 4)) T.box(0, -.1, 0, h * 1.6, h, h * 1.55, tint(OLD, 1 + .25 * hash(j, i)), { taper: .61 });
        for (let k = 0; k < 5; k++) T.blade(.18, .04, 0, h * (.58 + .63 * hash(i, j, k)), .39, k * 2, .54, tint(moss, .82 + .58 * hash(i, k, j)));
        if (!env.bare && j % 4 === 1) T.blade(0, .22, 0, .23, .16, i, .07, [.99, .53, .16]);
      }
      yield;
    }
    if (e === 0 || e === 3) {
      const end = e ? 2 + 11 * bay : 2, dir = e ? 1 : -1, v = 15.7, g = at(end + dir * 7.2, v) + .04;
      const p = point(F, end, v, WALK), q = point(F, end + dir * 7.2, v, g);
      S.at(p[0], WALK, p[2], TIME.yaw + (e ? 0 : PI));
      const h = (WALK - g) / 20;
      for (let j = 0; j < 20; j++) S.box(.36 * (j + .5), -h * (j + 1) - .23, 0, .36, .23 + h * .5, 2.4, tint(CONC, .93 + .12 * (j & 1)), { bottom: true });
      pathOf(out, p, q, 1.2, 1.02);
      for (const z of [-1.2, 1.2]) {
        const a = [0, 0, z], b = [7.2, g - WALK, z], r = [0, 0, z * 2.22];
        for (const y of [.43, 1]) { both(S, a, b, y, .045, STEEL); both(S, a, r, y, .045, STEEL); }
        for (let j = 0; j <= 4; j++) { const x = 1.8 * j, y = (g - WALK) * j / 4; S.bar([x, y - .18, z], [x, y + 1.03, z], .035, .035, 4, STEEL); }
        pathOf(out, point(F, end, v + z, WALK), point(F, end, v + r[2], WALK), .04, 1);
      }
    }
  },
  // Former sludge tank. OSM way 304321886 runs slightly WEST as it goes south.
  // Straight timber seat boards on grass terraces face a flat pale stage.
  * drum(s, env, out) {
    const { far: S, near: N } = out, [x, z, r] = DRUM, g = env.H(x, z), n = 28;
    const top = g + 2.6, by = max(top + .15, min(11.1, g + 3.4)), yaw = atan2(-1.9, 23.9);
    const F = frame({ x, z, yaw }), p = (u, v, y) => point(F, u, v, g + y);
    for (let i = 0; i < n; i++) {
      if (!(i % 4)) yield;
      if ([3, 4, 17, 18].includes(i)) continue; // two existing ground entrances
      const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, m = (a + b) / 2;
      const P = (t, q, y) => [sin(t) * q, y, cos(t) * q], c = tint(CONC, .86 + .2 * hash(i, 3, 41)), to = [sin(m), 0, cos(m)];
      const lo = min(env.H(x + sin(a) * r, z + cos(a) * r), g) - .4;
      S.at(x, 0, z); N.at(x, 0, z);
      face(S, P(a, r, lo), P(b, r, lo), P(b, r, top), P(a, r, top), c, to);
      face(S, P(a, r - .4, lo), P(b, r - .4, lo), P(b, r - .4, top), P(a, r - .4, top), tint(c, .91), to.map(v => -v));
      face(S, P(a, r, top), P(b, r, top), P(b, r - .4, top), P(a, r - .4, top), c, [0, 1, 0]);
      if (i === 2 || i === 5 || i === 16 || i === 19) {
        const end = i === 2 || i === 16, q = end ? b : a, e = end ? 1 : -1;
        face(S, P(q, r, lo), P(q, r - .4, lo), P(q, r - .4, top), P(q, r, top), c, [e * cos(q), 0, -e * sin(q)]);
      }
      face(N, P(a, r - .46, top - .31), P(b, r - .46, top - .31), P(b, r - .46, top), P(a, r - .46, top), tint(c, .76), to.map(v => -v));
      for (let j = 0; j < 3; j++) {
        const t = a + (b - a) * (j + .5) / 3;
        out.solid(x + sin(t) * (r - .2), z + cos(t) * (r - .2), .45, top);
      }
    }
    S.at(x, g, z, yaw); N.at(x, g, z, yaw);
    for (const [a, b, w] of [[1.3, 4.9, 9.84], [4.9, 8.7, 7.17], [8.7, 10.6, 4.35]]) {
      S.box((a + b) / 2, -.21, 0, b - a, .45, 2 * w, OLD, { top: [.76, .72, .64] });
      pathOf(out, p(a, 0, .24), p(b, 0, .24), w);
      for (let i = -3; i <= 3; i++) {
        const z = i * 2.7;
        if (abs(z) < w) N.quad([a, .247, z], [b, .247, z], [b, .247, z - .022], [a, .247, z - .022], CONC);
      }
    }
    for (const v of [-4.3, 4.3]) {
      S.box(9.38, -.12, v, 1.51, 2.42, 1.46, CONC);
      out.solid(...F(9.38, v), .78, g + 2.3);
      for (const a of [-.45, .45]) for (const b of [.54, 1.18, 1.82]) N.bar([8.63, b, v + a], [8.61, b, v + a], .032, .032, 5, OLD, 1);
    }
    for (const v of [-.85, .85]) S.box(7.52, .24, v, .47, .36, .09, IRON);
    for (let i = 0; i < 4; i++) S.box(7.28 + i * .15, .6, 0, .135, .055, 2.14, WOOD, { bottom: true });
    pathOf(out, p(7.51, -1.07, .655), p(7.51, 1.07, .655), .27);
    yield;
    for (let i = 0; i < 5; i++) {
      const u = -1.65 - i * 1.62, h = .18 + .33 * i;
      for (let j = 0; j < 2; j++) {
        const a = u - .81 * j, y = h + .165 * j;
        S.box(a - .405, -.24, 0, .81, .24 + y, 1.62, tint(CONC, .94 + .11 * j));
        pathOf(out, p(a, 0, y), p(a - .81, 0, y), .81);
      }
      for (const e of [-1, 1]) {
        const end = min(e < 0 ? 5.3 : 9.94, Math.sqrt(11.2 ** 2 - (u - 1.62) ** 2)), v = e * (end + .81) / 2, len = end - .81;
        const lawn = env.bare ? [.60, .52, .35] : [.39, .49, .21];
        S.box(u - .81, -.23, v, 1.62, h + .23, len, tint(lawn, .73), { top: tint(lawn, 1 + .08 * (i & 1)) });
        pathOf(out, p(u, v, h), p(u - 1.62, v, h), len / 2);
        for (let j = 0; j < 3; j++) S.box(u - .61 - j * .18, h, v, .163, .095, len - .26, tint([.58, .49, .4], .88 + .26 * hash(i, j, e + 1)));
        pathOf(out, p(u - .79, v - len / 2 + .13, h + .095), p(u - .79, v + len / 2 - .13, h + .095), .26);
        for (let j = 0; j < 8; j++) N.blade(u - 1.37, h, v + (hash(i, j) - .5) * len, .1, .16, j, .07, tint(lawn, 1.16));
      }
      yield;
    }
    // A single pier, two blue girders, a timber grip above the steel wires.
    const d = r + .6;
    S.at(x, 0, z, yaw).bar([0, g - .15, 0], [0, by - .34, 0], .32, .32, 10, OLD)
      .box(0, by - .4, 0, 1.94, .27, 1.25, OLD, { bottom: true })
      .box(0, by - .18, 0, 2, .18, 2 * d, BLUE, { top: WOOD, bottom: true });
    out.solid(x, z, .31, by - .42);
    pathOf(out, point(F, 0, -d, by), point(F, 0, d, by), 1, 1.06);
    N.at(x, 0, z, yaw);
    for (const e of [-1, 1]) {
      S.box(e * .92, by - .34, 0, .14, .16, 2 * d, BLUE, { bottom: true });
      S.box(e, by + 1.01, 0, .08, .065, 2 * d, BROWN, { bottom: true });
      for (const y of [.24, .46, .68, .9]) both(N, [e, by, -d], [e, by, d], y, .024, STEEL);
      for (let j = 0; j <= 12; j++) S.box(e, by - .03, (j - 6) * d / 6, .053, 1.06, .053, STEEL);
      yield;
    }
    for (const e of [-1, 1]) {
      const ground = l => env.H(...F(0, e * (d + l)));
      let l = .5; while (l < 9 && (by - ground(l)) > l * .5) l += .25;
      const a = point(F, 0, e * d, by), b = point(F, 0, e * (d + l), ground(l) + .05);
      const m = max(1, ceil((by - b[1]) / .17)), dh = (by - b[1]) / m;
      S.at(a[0], by, a[2], yaw + (e > 0 ? 0 : PI));
      for (let i = 0; i < m; i++) S.box(0, -dh * (i + 1) - .2, l * (i + .5) / m, 2, .2 + dh / 2, l / m, tint(CONC, .95 + .08 * (i & 1)), { bottom: true });
      for (const x of [-1, 1]) {
        S.bar([x, 1.04, 0], [x, 1.04 - dh * m, l], .04, .04, 5, BROWN);
        for (let j = 1; j <= 3; j++) S.box(x, -dh * m * j / 3 - .14, l * j / 3, .05, 1.19, .05, STEEL);
      }
      pathOf(out, a, b, 1, 1.06); yield;
    }
  },
  // playground in the other round tank: low ring, cobbled mounds, boulders
  * play(s, env, out) {
    const { far: S, near: N } = out, [x, z, r] = PLAY, n = 24;
    for (let i = 0; i < n; i++) { if (i % 8 === 2 || i % 8 === 3) continue; const a = (i + .5) / n * 2 * PI, X = x + sin(a) * r, Z = z + cos(a) * r; if (!(i % 6)) yield; if (!clearAt(env, X, Z, .3)) continue; const y = env.H(X, Z); S.at(X, y, Z, a).box(0, -.4, 0, 2.95, 1.35, .35, tint(OLD, 1.05 + .15 * hash(i, 51))); for (const u of [-1, 0, 1]) out.solid(X + cos(a) * u, Z - sin(a) * u, .4, y + .95); }
    for (const [u, v, q, h] of [[-3.5, 1, 3.4, .9], [3.6, -3, 2.9, .75], [2, 5, 2.4, .6]]) { yield; S.at(x + u, env.H(x + u, z + v), z + v).rock(0, 0, 0, q, h, q, tint(CONC, .88), { rough: .03, sunk: .5, sides: 14, rows: 4, smooth: true }); }
    for (let i = 0; i < 9; i++) { const u = -1 + hash(i, 1, 52) * 3.4, v = -5 + i * 1.1, q = .3 + .5 * hash(i, 2, 52); N.at(x + u, env.H(x + u, z + v), z + v, i).rock(0, 0, 0, q * 1.3, q, q, [.60, .52, .44], { seed: i, sides: 8, smooth: true, rough: .2 }); }
  },
  // Open gravel court at the feet of the ivy columns in big-parks.js. The height
  // of the Story Hall, its western face and the court share the existing chunk outline.
  * court({ x, z }, env, out) {
    const { far: S, near: N } = out, yaw = -.5711, F = frame({ x, z, yaw });
    const h = env.H(x, z) + .06, p = (u, v, y = 0) => point(F, u, v, h + y);
    if (!clearAt(env, x, z, .25)) return;
    S.at(x, h, z, yaw); N.at(x, h, z, yaw);
    const gravel = [.535, .49, .425];
    S.mark(1).box(.4, -.47, .2, 38.4, .47, 30.6, OLD, { top: gravel }).mark();
    pathOf(out, p(-18.8, .2), p(19.6, .2), 15.3);
    for (let j = 0; j < 360; j++) {
      if (!(j % 100)) yield;
      const a = hash(j, 8) * 37 - 18, b = hash(j, 9) * 23.8 - 8.6, r = .07 + hash(j, 10) * .17;
      N.tri([a, .012, b], [a + r * .4, .009, b + r * .58], [a + r, .01, b - r * .13], tint(gravel, .55 + .79 * hash(j, 11)));
    }
    // Cross the north wall of the tank on a continuous concrete incline.
    const y = 3.05, v = -11.65;
    board(out, p(-18.8, v), p(19.45, v, y), 1.55, { stone: true });
    yield;
    S.at(x, h, z, yaw); N.at(x, h, z, yaw);
    const rise = u => y * (u + 18.8) / 38.25;
    for (let i = 0; i < 12; i++) {
      const a = -18.8 + i * 38.25 / 12, b = a + 38.25 / 12, c = tint(CONC, .87 + .09 * hash(i, 7));
      for (const d of [-1, 1]) {
        const Z = v + d * 1.53;
        face(S, [a, -.12, Z], [b, -.12, Z], [b, rise(b) - .05, Z], [a, rise(a) - .05, Z], c, [0, 0, d]);
        if (i > 1) face(N, [a, 0, Z + .01 * d], [a + .035, 0, Z + .01 * d], [a + .035, rise(a) - .38, Z + .01 * d], [a, rise(a) - .38, Z + .01 * d], OLD, [0, 0, d]);
      }
    }
    // Only the garden-facing cladding, not a second building. Window reveals
    // and the brick plinth sit just west of the retained hall wall (local u=19.76).
    S.box(19.69, -.15, .1, .19, 7.77, 30.6, [.66, .41, .29]);
    const panel = (T, u, a, b, y0, y1, c) => T.quad([u, y0, a], [u, y0, b], [u, y1, b], [u, y1, a], c);
    panel(S, 19.57, -15.2, 15.4, 0, .64, OLD);
    panel(S, 19.57, -5, 15.4, 1.45, 7.62, [.46, .33, .24]);
    for (let j = 0; j < 44; j++) {
      const a = -5 + j * .46;
      panel(N, 19.55, a, a + .432, 1.45, 7.62, tint(WOOD, .8 + .27 * hash(j, 12)));
    }
    for (const [a, b, y0, y1, n] of [[-13.1, -10.2, 3.03, 5.32, 2], [-12.2, -5.9, 6.14, 7.12, 5], [-5, -.4, 1.34, 6.51, 3], [.42, 8.7, .76, 1.3, 7]]) {
      S.box(19.51, y0, (a + b) / 2, .11, y1 - y0, b - a, IRON, { bottom: true });
      const rows = y1 - y0 > 4 ? 3 : 1;
      for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
        const w = (b - a) / n, h = (y1 - y0) / rows;
        panel(S, 19.44, a + .05 + w * i, a - .05 + w * (i + 1), y0 + h * j + .055, y0 + h * (j + 1) - .055, tint(GLASS, .7 + .42 * hash(i, j)));
      }
    }
  },
  // Seonyujeong: open timber hall of three bays by two on a stone base, tiled roof with raised corners
  * pav(s, env, out) {
    const { far: S, near: N } = out, y = pavFloor(env.H), F = frame(PAV), { a, b, yaw, x, z } = PAV, lo = min(...[[-a, -b], [a, -b], [a, b], [-a, b]].map(q => env.H(...F(...q)))); if (env.free && G0()?.streamer?.collider?.kindAt?.(x, z)) return; // the closed house of the building tiles still stands here
    S.at(x, y, z, yaw).box(0, lo - y - 1, 0, 2 * a + .5, y - lo + .72, 2 * b + .5, [.52, .50, .47]).box(0, -.28, 0, 2 * a, .28, 2 * b, tint(WOOD, .85), { top: tint(WOOD, 1.02) }); yield;
    const post = [.42, .17, .115], green = [.16, .33, .27], H1 = 2.55; for (const u of [-a + .35, -1.25, 1.25, a - .35]) for (const v of [-b + .35, 0, b - .35]) { if (v === 0 && abs(u) < 2) continue; S.bar([u, 0, v], [u, H1, v], .13, .12, 8, post); const q = F(u, v); out.solid(q[0], q[1], .13, y + H1); }
    for (const v of [-b + .35, b - .35]) S.box(0, H1 - .28, v, 2 * a - .5, .28, .16, green, { bottom: true }).box(0, H1, v, 2 * a - .3, .14, .22, post, { bottom: true }); for (const u of [-a + .35, a - .35]) S.box(u, H1 - .28, 0, .16, .28, 2 * b - .5, green, { bottom: true }).box(u, H1, 0, .22, .14, 2 * b - .3, post, { bottom: true });
    // hipped roof with gables: eaves dip in the middle and rise to the corners
    const ea = a + 1.15, eb = b + 1.15, ey = H1 + .12, up = .38, ry = H1 + 2.15, my = H1 + 1.05, ma = 2.5, mb = 1.35, n = 6, c = TILE; const eave = (t, k) => k % 2 ? [(k === 1 ? 1 : -1) * ea, ey + up * abs(t) ** 2.4, t * eb * (k === 1 ? -1 : 1)] : [t * ea * (k ? -1 : 1), ey + up * abs(t) ** 2.4, (k ? -1 : 1) * eb], inn = (t, k) => k % 2 ? [(k === 1 ? 1 : -1) * ma, my, t * mb * (k === 1 ? -1 : 1)] : [t * ma * (k ? -1 : 1), my, (k ? -1 : 1) * mb];
    for (let k = 0; k < 4; k++) { yield; for (let i = 0; i < n; i++) { const t = i / n * 2 - 1, u = (i + 1) / n * 2 - 1, to = [[0, 1, 1], [1, 1, 0], [0, 1, -1], [-1, 1, 0]][k], p = eave(t, k), q = eave(u, k), g = inn(u, k), h = inn(t, k), d = v => [v[0], v[1] - .16, v[2]]; face(S, p, q, g, h, tint(c, .92 + .16 * (i & 1)), to); face(S, d(p), d(q), q, p, tint(c, 1.25), [to[0], 0, to[2]]); face(S, d(p), d(q), [g[0], H1 + .1, g[2]], [h[0], H1 + .1, h[2]], post, [0, -1, 0]); } }
    for (const e of [-1, 1]) { for (let i = 0; i < 6; i++) { const p = -ma + ma * 2 * i / 6, q = p + ma / 3; face(S, [p, my, e * mb], [q, my, e * mb], [q, ry, 0], [p, ry, 0], tint(c, .92 + .16 * (i & 1)), [0, 1, e]); } S.tri(...(e > 0 ? [[ma - .2, my, mb], [ma - .2, my, -mb], [ma - .2, ry, 0]] : [[-ma + .2, my, -mb], [-ma + .2, my, mb], [-ma + .2, ry, 0]]), [.62, .58, .5]); }
    S.box(0, ry - .08, 0, ma * 2 + .3, .28, .26, tint(c, 1.15)); for (const u of [-1, 1]) for (const v of [-1, 1]) S.bar([u * ma, my + .06, v * mb], [u * ea, ey + up + .05, v * eb], .1, .1, 5, tint(c, 1.15), 1);
    // seat along three sides with a low back rail, two steps on the fourth
    for (const [u, v, w, d] of [[0, -b + .45, 2 * a - 1.2, .42], [-a + .45, 0, .42, 2 * b - 1.6], [a - .45, 0, .42, 2 * b - 1.6]]) { S.box(u, .36, v, w, .06, d, tint(WOOD, 1.12), { bottom: true }); const f = w > d ? [[-w / 2, 0], [w / 2, 0]] : [[0, -d / 2], [0, d / 2]], p = F(u + f[0][0], v + f[0][1]), q = F(u + f[1][0], v + f[1][1]); pathOf(out, [p[0], y + .42, p[1]], [q[0], y + .42, q[1]], .2, 0); const o = w > d ? [[-w / 2, -.28], [w / 2, -.28]] : [[u > 0 ? .28 : -.28, -d / 2], [u > 0 ? .28 : -.28, d / 2]]; N.bar([u + o[0][0], .82, v + o[0][1]], [u + o[1][0], .82, v + o[1][1]], .04, .04, 5, post); for (let i = 0; i <= 8; i++) N.bar([u + o[0][0] + (o[1][0] - o[0][0]) * i / 8, .4, v + o[0][1] + (o[1][1] - o[0][1]) * i / 8], [u + o[0][0] + (o[1][0] - o[0][0]) * i / 8, .82, v + o[0][1] + (o[1][1] - o[0][1]) * i / 8], .02, .02, 4, green); }
    { const p = F(-a, 0), q = F(a, 0); pathOf(out, [p[0], y, p[1]], [q[0], y, q[1]], b); const f0 = F(0, b), g1 = F(0, b + 2.1), gy = min(env.H(...g1) + .05, y); pathOf(out, [f0[0], y, f0[1]], [g1[0], gy, g1[1]], .9); const k = max(1, ceil((y - gy) / .17)); for (let i = 0; i < k; i++) S.box(0, gy - y - .3, b + 2.1 * (i + .5) / k, 1.8, (y - gy) * (1 - (i + 1) / (k + 1)) + .3, 2.1 / k, [.55, .53, .50]); }
    const w = F(0, b - .35), nn = [sin(yaw), cos(yaw)]; S.box(0, H1 - .33, b - .24, 1.7, .5, .05, [.10, .10, .11], { bottom: true }); out.text('선유정', w[0] + nn[0] * .14, w[1] + nn[1] * .14, nn[0], nn[1], .6, y + H1 - .22, .3, [.93, .9, .8]);
  },
  // stand of a hand wheel: blue pedestal, gauge glass, number of the station. Wheel and water are drawn by the sight
  * wheel({ x, z, yaw, i }, env, { far: N, solid, text }) {
    const y = env.H(x, z), B = [.13, .27, .42]; N.at(x, y, z, yaw).box(0, -.2, 0, .6, .28, .6, CONC).bar([0, .05, 0], [0, 1.0, 0], .085, .07, 8, B).box(0, .92, 0, .22, .24, .16, B, { bottom: true }).bar([.42, .05, 0], [.42, .5, 0], .03, .03, 6, STEEL).box(.42, .48, 0, .12, .06, .12, B, { bottom: true }).box(.42, 1.44, 0, .12, .06, .12, B, { bottom: true }); for (const e of [-.05, .05]) N.bar([.42 + e, .54, -.05], [.42 + e, 1.44, -.05], .008, .008, 4, STEEL); N.box(-.42, .72, .02, .36, .3, .03, [.88, .88, .84], { bottom: true }).box(-.42, 0, 0, .05, .72, .04, STEEL);
    const c = cos(yaw), q = sin(yaw), X = x - c * .42 + q * .045, Z = z + q * .42 + c * .045; text(String(i + 1), X, Z, q, c, .05, y + .87, .13, B); text(['취수', '침전', '여과', '저장', '송수'][i], X, Z, q, c, .12, y + .75, .1, [.12, .13, .15]); solid(x, z, .22, y + 1.1);
  },
  // concrete bank of the water works: a stained wall above the green foot of the bank, level behind it
  * bank({ pts, from }, env, out) {
    const { far: S, near: N } = out, H = env.H, Q = pts.map(([x, z], i) => { const p = pts[max(0, i - 1)], q = pts[min(pts.length - 1, i + 1)], l = hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l; let t = -1e9, a = -1, b = -1; const h = d => H(x + nx * d, z + nz * d); for (let d = 0; d <= 20; d++) t = max(t, h(d)); t = min(t, 11.3); for (let d = 0; d <= 22; d += .5) { const v = h(d); if (a < 0 && v > 5.1) a = d; if (a >= 0 && v > t - .35) { b = d; break; } } return { x, z, nx, nz, t: t + .22, a, b, ok: a >= 0 && b - a > .8 && b - a < 14 && t > 6.6 && env.cover(x + nx * (a + 1), z + nz * (a + 1)) !== 3 }; });
    for (let i = 1; i + 1 < Q.length; i++) if (Q[i].ok) { const p = Q[i - 1].ok ? Q[i - 1] : Q[i], q = Q[i + 1].ok ? Q[i + 1] : Q[i]; Q[i].T = (p.t + Q[i].t * 2 + q.t) / 4; Q[i].A = (p.a + Q[i].a * 2 + q.a) / 4; } for (const i of [0, Q.length - 1]) { Q[i].T = Q[i].t; Q[i].A = Q[i].a; }
    // the ends of a piece are the second points from its ends, there both neighbours reckon the same mean
    for (let i = from; i + 2 < Q.length; i++) { const p = Q[i], q = Q[i + 1]; if (!p.ok || !q.ok || hypot(p.x - PAV.x, p.z - PAV.z) < 13 || hypot(q.x - PAV.x, q.z - PAV.z) < 13) continue; yield; const at = (o, d, y) => [o.x + o.nx * d - p.x, y, o.z + o.nz * d - p.z], mx = p.x + p.nx * (p.A + .5), mz = p.z + p.nz * (p.A + .5); if (env.road(mx, mz, 1.5) || G0()?.streamer?.collider?.kindAt?.(mx, mz)) continue;
      const fy = o => H(o.x + o.nx * o.A, o.z + o.nz * o.A) - .9, c = tint(OLD, .88 + .16 * hash(round(p.x), round(p.z), 71)), to = [-p.nx, 0, -p.nz]; S.at(p.x, 0, p.z); face(S, at(p, p.A, fy(p)), at(q, q.A, fy(q)), at(q, q.A, q.T), at(p, p.A, p.T), c, to); face(S, at(p, p.A - .05, p.T - .3), at(q, q.A - .05, q.T - .3), at(q, q.A - .05, q.T + .1), at(p, p.A - .05, p.T + .1), tint(CONC, .95), to); face(S, at(p, p.A - .05, p.T + .1), at(q, q.A - .05, q.T + .1), at(q, q.A + .35, q.T + .1), at(p, p.A + .35, p.T + .1), CONC, [0, 1, 0]); S.mark(1); face(S, at(p, p.A + .3, p.T), at(q, q.A + .3, q.T), at(q, q.b + .8, q.T), at(p, p.b + .8, p.T), env.bare ? [.43, .38, .25] : [.27, .35, .15], [0, 1, 0]); S.mark();
      face(S, at(p, p.b + .8, p.T), at(q, q.b + .8, q.T), at(q, q.b + 1.4, q.T - .7), at(p, p.b + 1.4, p.T - .7), env.bare ? [.43, .38, .25] : [.27, .35, .15], [p.nx, 1, p.nz]);
      N.at(p.x, 0, p.z); face(N, at(p, p.A - .012, fy(p)), [...at(p, p.A - .012, fy(p))].map((v, k) => v + (k === 1 ? 0 : (k ? q.z - p.z : q.x - p.x) * .01)), [...at(p, p.A - .012, p.T - .3)].map((v, k) => v + (k === 1 ? 0 : (k ? q.z - p.z : q.x - p.x) * .01)), at(p, p.A - .012, p.T - .3), DARK, to); for (let g = 0; g < 4; g++) { const k = hash(round(p.x), g, 72), x = p.x + (q.x - p.x) * k - p.x, z = p.z + (q.z - p.z) * k - p.z, d = p.A - .03, w = env.bare ? .012 : .09, L = 1 + 1.8 * hash(round(p.x), g, 73), X = x + p.nx * d, Z = z + p.nz * d; face(N, [X - p.nz * w, p.T - L, Z + p.nx * w], [X + p.nz * w, p.T - L, Z - p.nx * w], [X + p.nz * w * 2, p.T, Z - p.nx * w * 2], [X - p.nz * w * 2, p.T, Z + p.nx * w * 2], env.bare ? [.27, .22, .17] : [.2, .33, .13], to); }
      const a = [p.x + p.nx * (p.A + .4), p.z + p.nz * (p.A + .4)], b = [q.x + q.nx * (q.A + .4), q.z + q.nz * (q.A + .4)]; wall(out, a, b, min(p.T, q.T), .5); const w = (p.b - p.A + .8) / 2, m = o => [o.x + o.nx * (o.A + w), o.T, o.z + o.nz * (o.A + w)]; pathOf(out, m(p), m(q), w); }
  },
};
