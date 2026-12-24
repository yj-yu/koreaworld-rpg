// Seonyudo Park (선유도공원) and its footbridge Seonyugyo (선유교). What stands still near the player: planks, posts, stairs, the walkable ways, the
//   gardens in the old water works, the river pavilion, the concrete bank. The bridge as a whole is one light mesh of ../sights/seonyudo.js, made
//   from structure() below, so that it is seen across the river and lit at night.
// SOURCES. Lines and outlines: OpenStreetMap contributors, ODbL (bridge way 270322121, view deck 304321897, its stairs 270320115, theatre 304321896,
//   playground 304321898, water plant garden 304321893, purification garden 304321885, pavilion 338579979, island 270316591). Bridge: arch of 120 m,
//   1.3 m deep, pi shaped section of ultra high performance concrete, deck 4.30 m, April 2002 (structurae.net page "Seonyu footbridge", Korea
//   Concrete Institute 2001); 2023 full repair with LED lights in the rails (mediahub.seoul.go.kr 2008055). What each garden was (ko.wikipedia.org
//   선유도공원, mediahub 1127524): water works 1978 to 2000, park since 26 April 2002. Look: photographs on Wikimedia Commons, only looked at.
// ESTIMATES: every height (deck 16.9 m, foot of the arch 5 m, rise 15 m), columns, struts, rails, both ways down in the south park and their places, the
//   fittings on the view deck, walls, basins, nozzles, plants, the shape of the pavilion, height and course of the bank wall. The basins really lie
//   sunk in the ground; the game's ground is a 10 m grid, so their walls stand up from it.
// The five hand wheels are a game device, they do not stand in the park.
import { hash, tint, mix } from './kit.js';
export const id = 'seonyudo', R = 150, FINE = 46;
const { hypot, sin, cos, PI, max, min, atan2, round, ceil, abs } = Math;
const CONC = [.60, .595, .57], OLD = [.43, .415, .385], WOOD = [.49, .405, .32], BROWN = [.33, .205, .135], STEEL = [.70, .715, .72], WHITE = [.80, .81, .80], RED = [.52, .20, .145], DARK = [.20, .19, .18], WATER = [.10, .135, .125], BRICK = [.47, .39, .33], TILE = [.225, .235, .245], LAMP = [1, .82, .55];

// ---- the line of the bridge: s metres from the island (0) to the levee road (246.6), x metres to its left hand side going south (east)
export const DECK = 16.9, FOOT = 5, RISE = 15, ARCH = [10, 130], END = 249, START = -3.8;
const A = [-7116, 2493.8], DB = [-.5949, .8038], DD = [-.580, .8146], D0 = [-7111.95, 2492.1], LD = 110.7, HD = 6.9;
export const bp = (s, x = 0) => [A[0] + DB[0] * s + DB[1] * x, A[1] + DB[1] * s - DB[0] * x];
export const dp = (t, x = 0) => [D0[0] + DD[0] * t + DD[1] * x, D0[1] + DD[1] * t - DD[0] * x];
export const alongBridge = (x, z) => [(x - A[0]) * DB[0] + (z - A[1]) * DB[1], (x - A[0]) * DB[1] - (z - A[1]) * DB[0]];
export const archY = s => FOOT + RISE * (1 - ((s - (ARCH[0] + ARCH[1]) / 2) / ((ARCH[1] - ARCH[0]) / 2)) ** 2);
/** height of the walking surface at s */
export const deckY = s => s > ARCH[0] && s < ARCH[1] ? max(DECK, archY(s)) : DECK;
export const HUMP = 60 * Math.sqrt(1 - (DECK - FOOT) / RISE), S0 = 70 - HUMP, S1 = 70 + HUMP; // where the deck runs on the arch itself
const W = 2.15, RX = 2.2, STAIR = [198.5, 201.5], RAMP = [204.5, 207.5], ISLE = [-61.9, -57.9], G_ST = 7.5, G_RA = 7.55, G_IS = 10.65;
const three = (f, a, x, y) => { const [X, Z] = f(a, x); return [X, y, Z]; };
const ST_X = 3.7 + (DECK - G_ST) * 1.9, IS_X = 8.1 + (DECK - G_IS) * 2.2, RY = 12.2, R1 = 152, R2 = 201;
// ---- every way to walk on: middle line and half width. Every rail: line, kind (0 brown timber, 1 steel), 1 if it only shows
export const FLOORS = [
  ...[[START, S0], [S1, 146], [146, STAIR[1] - 6], [STAIR[1] - 6, END]].map(([a, b]) => ['b', [three(bp, a, 0, DECK), three(bp, b, 0, DECK)], W]),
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
  [line(bp, [[S1, RX, DECK], [STAIR[0], RX, DECK]]), 0], [line(bp, [[STAIR[1], RX, DECK], [END - .6, RX, DECK]]), 0], [line(bp, [[S1, -RX, DECK], [RAMP[0], -RX, DECK]]), 0], [line(bp, [[RAMP[1], -RX, DECK], [END - .6, -RX, DECK]]), 0],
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
      const s = a + (b - a) * i / n, t = a + (b - a) * (i + 1) / n, p = (x, y, e) => [x, DECK + y, e ? t : s], c = tint(WOOD, .97 + .05 * hash(i, 3)), low = a < 0 ? s < 34 : t > 106;
      face(S, p(-W, 0, 0), p(W, 0, 0), p(W, 0, 1), p(-W, 0, 1), c, up); face(S, p(-W, -.3, 0), p(W, -.3, 0), p(W, -.3, 1), p(-W, -.3, 1), tint(WHITE, .8), dn);
      for (const e of [-1, 1]) { face(S, p(e * W, -.3, 0), p(e * W, -.3, 1), p(e * W, 0, 1), p(e * W, 0, 0), WHITE, [e, 0, 0]); if (low) face(S, p(e * .8, -1.25, 0), p(e * .8, -1.25, 1), p(e * .95, -.3, 1), p(e * .95, -.3, 0), WHITE, [e, 0, 0]); }
      if (low) face(S, p(-.8, -1.25, 0), p(.8, -1.25, 0), p(.8, -1.25, 1), p(-.8, -1.25, 1), tint(WHITE, .8), dn);
    }
  }
  // columns; beside the feet of the arch white tubes lean out to carry the ends of the spans
  for (const s of [0, 137, 160, 184, 214, 236]) { const c = s === 0 || s === 137 ? WHITE : tint(CONC, 1.02); S.bar([0, 2, s], [0, DECK - 2, s], .72, .72, 8, c).box(0, DECK - 2.1, s, 1.5, .9, 1.5, c, { taper: 1.35, bottom: true }); }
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
  const cuts = []; for (const s of [16, 56, 96, 126, 158, 190, 226]) cuts.push(bp(s)); for (const t of [-94, -58, -20]) cuts.push(dp(t)); cuts.push(dp(-59.9, 14), bp(200, 14), bp(178, -6));
  const kit = cuts.map(() => ({ floors: [], rails: [] })), near = q => { let b = 0, d = 1e9; cuts.forEach((c, i) => { const e = hypot(c[0] - q[0], c[1] - q[2]); if (e < d) { d = e; b = i; } }); return kit[b]; };
  const cutUp = (P, len) => { const o = []; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = max(1, ceil(hypot(b[0] - a[0], b[2] - a[2]) / len)); for (let j = 0; j < n; j++) o.push([0, 1].map(e => a.map((v, k) => v + (b[k] - v) * (j + e) / n))); } return o; };
  const mid = s => s[0].map((v, k) => (v + s[1][k]) / 2);
  for (const [w, P, hw] of FLOORS) for (const s of cutUp(P, 12)) near(mid(s)).floors.push([w, s, hw]);
  for (const [P, kind, show] of RAILS) for (const s of cutUp(P, 12)) near(mid(s)).rails.push([s, kind, show]);
  cuts.forEach((c, i) => put('w' + i, 'ways', c[0], c[1], 78, kit[i]));
  [-93, -56, -18].forEach((t, i) => { const [x, z] = dp(t); put('v' + i, 'view', x, z, 80, { at: t }); });
  for (const e of [0, 1]) { const [x, z] = frame(LILY)(11 + 22 * e, 19.5); put('l' + e, 'lily', x, z, 85, { e }); const [a, b] = frame(TIME)(21 + 41 * e, 15.5); put('t' + e, 'time', a, b, 95, { e }); }
  put('drum', 'drum', DRUM[0], DRUM[1], 85); put('play', 'play', PLAY[0], PLAY[1], 65); { const [x, z] = frame(PURE)(23, 10); put('pure', 'pure', x, z, 80); }
  put('pav', 'pav', PAV.x, PAV.z, 130); WHEELS.forEach(([x, z, yaw], i) => put('g' + i, 'wheel', x, z, 45, { yaw, i }));
  BANK.forEach((B, q) => { const P = []; for (let i = 0; i + 3 < B.length; i += 2) { const l = hypot(B[i + 2] - B[i], B[i + 3] - B[i + 1]), n = max(1, round(l / 6)); for (let j = 0; j < n; j++) P.push([B[i] + (B[i + 2] - B[i]) * j / n, B[i + 1] + (B[i + 3] - B[i + 1]) * j / n]); } for (let i = 0; i + 1 < P.length; i += 7) { const pts = P.slice(max(0, i - 1), i + 9), m = P[min(P.length - 1, i + 4)]; put(`b${q}_${i}`, 'bank', m[0], m[1], 135, { pts, from: i ? 1 : 0 }); } });
  return L;
}
export const sites = (L, x, z, r) => L.filter(s => hypot(s.x - x, s.z - z) < r + s.r);
export function* build(s, env, out) { yield* KIND[s.t](s, env, out); }

const WALK = 11.6, G0 = () => globalThis.__game; // height of the walk above the garden of time
const pathOf = (out, a, b, hw, rail = 0) => { const l = hypot(b[0] - a[0], b[2] - a[2]); if (l > .05) out.path(a[0], a[2], a[1], atan2(-(b[2] - a[2]), b[0] - a[0]), [[0, 0], [l, b[1] - a[1]]], hw, rail); };
const wall = (out, a, b, top, r) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, ceil(l / (r * 1.8))); for (let i = 0; i <= n; i++) out.solid(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, r, top); };
const clearAt = (env, x, z, r) => env.cover(x, z) !== 3 && env.free(x, z, r);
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
  // water plant garden in the old filter beds: concrete tanks, some still water, reeds and lotus
  * lily({ e }, env, out) {
    const { far: S, near: N } = out, W2 = frame(LILY), G = env.H; for (let c = 0; c < 2; c++) for (const [v0, v1] of [[1, 12], [18.6, 27.4], [29, 38]]) {
      const u0 = 1 + (c + e * 2) * 11, u1 = u0 + 9.6, m = W2((u0 + u1) / 2, (v0 + v1) / 2), hs = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(q => G(...W2(...q))), hi = max(...hs), lo = min(...hs); yield; if (hi - lo > 1.2 || !clearAt(env, m[0], m[1], 2.5)) continue;
      const w = u1 - u0, d = v1 - v0, seed = c * 7 + e * 31 + round(v0), top = hi - lo + .5, col = tint(OLD, 1.12 + .15 * hash(seed, 1)); S.at(m[0], lo, m[1], LILY.yaw); N.at(m[0], lo, m[1], LILY.yaw);
      for (const k of [-1, 1]) { S.box(0, -.4, k * (d / 2 - .15), w, top + .4, .3, col); S.box(k * (w / 2 - .15), -.4, 0, .3, top + .4, d - .6, tint(col, .95)); }
      const y = top - .22, ice = env.winter; S.quad([-w / 2 + .3, y, d / 2 - .3], [w / 2 - .3, y, d / 2 - .3], [w / 2 - .3, y, -d / 2 + .3], [-w / 2 + .3, y, -d / 2 + .3], ice ? [.38, .43, .44] : WATER);
      for (let i = 0; i < 26; i++) { const a = (hash(seed, i, 2) - .5) * (w - 1.2), b = (hash(seed, i, 3) - .5) * (d - 1.2), reed = v0 < 5 || seed & 1; yield* leafy(N, i, a, y, b, reed, env, seed); if (reed && i < 14) for (let q = 0; q < 2; q++) S.blade(a, y, b, 1.1 + hash(seed, i, 4) * .7, .22, hash(i, q, 6) * 6, .3, env.bare ? [.52, .43, .28] : [.27, .40, .15]); }
      for (const a of [-.27, .27]) for (const b of [-.27, .27]) { const q = W2((u0 + u1) / 2 + a * w, (v0 + v1) / 2 + b * d); out.solid(q[0], q[1], min(w, d) * .23, lo + top); }
    }
    { const a = W2(e * 22, 28.2), b = W2(e * 22 + 22, 28.2), y0 = G(...a) + .55, y1 = G(...b) + .55; if (abs(y0 - y1) < .6 && clearAt(env, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .5)) { const q = W2(e * 22 + 11, 28.2); S.at(q[0], (y0 + y1) / 2, q[1], LILY.yaw).box(0, -.1, 0, 22, .1, 1.5, WOOD, { top: WOOD }); pathOf(out, [a[0], y0, a[1]], [b[0], y0, b[1]], .75); } }
  },
  // garden of time in the old settling basin: stained walls with dead pipes, columns that carry a walk above, bamboo
  * time({ e }, env, out) {
    const { far: S, near: N } = out, F = frame(TIME), G = env.H, u0 = 2 + e * 41, bay = 6.8;
    for (let i = 0; i < 6; i++) {
      const u = u0 + i * bay, m = u + bay / 2; yield;
      for (const [v, k] of [[4, 1], [27.5, -1]]) { // walls, open every third bay
        if ((i + e) % 3 === 1) continue; const q = F(m, v); if (!clearAt(env, q[0], q[1], .4)) continue; const y = min(G(...F(u, v)), G(...F(u + bay, v))) - .1, h = 2.5 + (hash(i, e, v) < .3 ? -.7 : 0), c = tint(OLD, .9 + .2 * hash(i, e, 9 + v)); S.at(q[0], y, q[1], TIME.yaw).box(0, -.3, 0, bay - .1, h + .3, .4, c, { top: tint(c, .8) }); N.at(q[0], y, q[1], TIME.yaw);
        for (let a = 0; a < 6; a++) for (let b = 0; b < 2; b++) N.box(-2.6 + a * 1.05, .7 + b * .55, k * .27, .13, .13, .18, [.13, .12, .11], { bottom: true }); // stubs of the old pipes
        for (let g = 0; g < 7; g++) { const x = (hash(i, g, 11 + e) - .5) * 6, L = .8 + 1.4 * hash(i, g, 12), w = env.bare ? .05 : .5; N.quad([x - w, h - L, k * .215], [x + w * .6, h - L * .9, k * .215], [x + w * .8, h, k * .215], [x - w * .7, h, k * .215], env.bare ? [.27, .22, .17] : [.2, .33, .13]); N.quad([x - w * .7, h, k * .215], [x + w * .8, h, k * .215], [x + w * .6, h - L * .9, k * .215], [x - w, h - L, k * .215], env.bare ? [.27, .22, .17] : [.2, .33, .13]); }
        wall(out, F(u + .3, v), F(u + bay - .3, v), y + h, .35);
      }
      for (const v of [13.2, 18.2]) { const q = F(u, v); if (!clearAt(env, q[0], q[1], .4)) continue; const y = G(...q); S.at(q[0], y - .3, q[1], TIME.yaw).box(0, 0, 0, .5, WALK - .25 - y, .5, tint(OLD, 1.05 + .1 * hash(i, v))); out.solid(q[0], q[1], .3, WALK - .4); }
      { const q = F(m, 15.7); S.at(q[0], WALK, q[1], TIME.yaw).box(0, -.55, 0, bay, .55, 5.4, tint(OLD, 1.05 + .06 * (i & 1)), { bottom: true, top: tint(CONC, .9) }); const a = F(u, 15.7), b = F(u + bay, 15.7); pathOf(out, [a[0], WALK, a[1]], [b[0], WALK, b[1]], 2.7);
        for (const v of [13.05, 18.35]) { const p = F(u, v), r = F(u + bay, v), P = [p[0], WALK, p[1]], Q = [r[0], WALK, r[1]]; S.at(0, 0, 0, 0); for (const y of [.4, .72, 1.04]) both(S, P, Q, y, .035, STEEL); N.at(p[0], WALK, p[1], TIME.yaw).box(0, 0, 0, .05, 1.07, .05, tint(STEEL, .7)); pathOf(out, P, Q, .04, 1.05); }
        const g = F(m, 15.7), y = G(...g); N.mark(1).at(g[0], y + .05, g[1], TIME.yaw).quad([-bay / 2, 0, 1.5], [bay / 2, 0, 1.5], [bay / 2, 0, -1.5], [-bay / 2, 0, -1.5], tint(BRICK, .95 + .1 * (i & 1))).mark(); }
      if ((i + e) % 3 === 0) { for (let g = 0; g < 20; g++) { const q = F(u + hash(i, g, 20) * bay, 21.5 + hash(i, g, 21) * 3.6); if (!clearAt(env, q[0], q[1], .1)) continue; const h = 3.6 + 2 * hash(i, g, 22), y = G(...q), T = g < 12 ? S : N; T.at(q[0], y, q[1], g).bar([0, -.1, 0], [.25, h, 0], .025, .012, 3, [.33, .38, .16]); for (let b = 0; b < 4; b++) T.blade(.12, h * (.4 + .13 * b), 0, .35, .3, b * 2 + g, .8, tint([.27, .37, .14], .8 + .4 * hash(g, b, 23))); } } // bamboo keeps its leaves all winter
    }
    const end = e ? 84 : 2, dir = e ? 1 : -1, n = 20, yv = 15.7, f = F(end + dir * 7.2, yv), g = G(...f); { // stairs up at either end
      const q = F(end, yv); S.at(q[0], 0, q[1], TIME.yaw + (dir > 0 ? 0 : PI)); const D = WALK - g; for (let i = 0; i < n; i++) S.box(7.2 * (i + .5) / n, WALK - D * (i + 1) / n - .25, 0, 7.2 / n, .25 + D / n * .5, 2.4, tint(CONC, .95 + .08 * (i & 1)), { bottom: true });
      pathOf(out, [q[0], WALK, q[1]], [f[0], g + .05, f[1]], 1.2); for (const v of [-2, 2]) { const p = F(end, yv + v), r = F(end, yv + v * 1.35); pathOf(out, [p[0], WALK, p[1]], [r[0], WALK, r[1]], .04, 1.05); S.at(0, 0, 0, 0); for (const y of [.4, .72, 1.04]) both(S, [F(end, yv + v * .6)[0], WALK, F(end, yv + v * .6)[1]], [r[0], WALK, r[1]], y, .035, STEEL); } }
  },
  // round theatre in a sludge tank: ring wall, timber stage, rows of stone in the grass, a steel foot bridge over it
  * drum(s, env, out) {
    const { far: S, near: N } = out, [x, z, r] = DRUM, g = env.H(x, z), n = 28, top = g + 2.6, F = 11.1, by = max(top + .15, min(F, g + 3.4));
    for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, gap = i === 3 || i === 4 || i === 17 || i === 18; if (!(i % 4)) yield; if (gap) continue; const P = (t, q, y) => [sin(t) * q, y, cos(t) * q], c = tint(OLD, .95 + .2 * hash(i, 3, 41)), m = (a + b) / 2, to = [sin(m), 0, cos(m)], lo = min(env.H(x + sin(a) * r, z + cos(a) * r), g) - .4; S.at(x, 0, z);
      face(S, P(a, r, lo), P(b, r, lo), P(b, r, top), P(a, r, top), c, to); face(S, P(a, r - .4, lo), P(b, r - .4, lo), P(b, r - .4, top), P(a, r - .4, top), tint(c, 1.1), to.map(v => -v)); face(S, P(a, r, top), P(b, r, top), P(b, r - .4, top), P(a, r - .4, top), tint(c, .8), [0, 1, 0]);
      for (let j = 0; j < 3; j++) { const t = a + (b - a) * (j + .5) / 3; out.solid(x + sin(t) * (r - .2), z + cos(t) * (r - .2), .45, top); } }
    S.at(x, g, z, .54); const st = []; for (let i = 0; i <= 10; i++) { const a = PI * i / 10 - PI / 2; st.push([sin(a) * 6.2, 3.4 + cos(a) * 6.2]); } S.slab(st, -.2, .4, tint(WOOD, .8), { top: WOOD }); // stage
    N.at(x, g, z, .54); for (let k = 0; k < 4; k++) for (let i = 0; i < 11; i++) { const a = PI + (i - 5) * .19, q = 3.6 + k * 1.9; N.box(sin(a) * q, -.1, 3 + cos(a) * q, .95, .22 + k * .12, .42, tint(CONC, .95 + .12 * hash(i, k, 43)), { yaw: a }); } yield;
    const f = (u, v = 0) => [x + .0788 * u + .9969 * v, z + .9969 * u - .0788 * v], P = u => { const [a, b] = f(u); return [a, by, b]; }; S.at(0, 0, 0, 0); // the foot bridge runs north to south
    { const a = f(-r - .6, -1), b = f(-r - .6, 1), c = f(r + .6, 1), d = f(r + .6, -1), q = (p, y) => [p[0], y, p[1]]; face(S, q(a, by), q(b, by), q(c, by), q(d, by), WOOD, [0, 1, 0]); face(S, q(a, by - .3), q(b, by - .3), q(c, by - .3), q(d, by - .3), DARK, [0, -1, 0]); face(S, q(a, by - .3), q(d, by - .3), q(d, by), q(a, by), DARK, [-1, 0, 0]); face(S, q(b, by - .3), q(c, by - .3), q(c, by), q(b, by), DARK, [1, 0, 0]); }
    pathOf(out, P(-r - .6), P(0), 1); pathOf(out, P(0), P(r + .6), 1); S.at(x, 0, z).bar([0, g - .1, 0], [0, by - .3, 0], .28, .28, 8, DARK); out.solid(x, z, .3, by - .5);
    S.at(0, 0, 0, 0); for (const v of [-1, 1]) { const a = f(-r - .6, v), b = f(r + .6, v), A3 = [a[0], by, a[1]], B3 = [b[0], by, b[1]]; for (const y of [.35, .7, 1.05]) both(S, A3, B3, y, .04, STEEL); pathOf(out, A3, B3, .04, 1.05); for (let i = 0; i <= 10; i++) N.at(a[0] + (b[0] - a[0]) * i / 10, by, a[1] + (b[1] - a[1]) * i / 10).box(0, 0, 0, .05, 1.08, .05, tint(STEEL, .7)); }
    for (const e of [-1, 1]) { const a = f(e * (r + .6)), gy = u => env.H(...f(e * (r + .6 + u))); let L = .5; while (L < 9 && (by - gy(L)) > L * .52) L += .25; const b = f(e * (r + .6 + L)), y1 = gy(L) + .05, m = max(1, ceil((by - y1) / .17)); S.at(a[0], 0, a[1], atan2(b[0] - a[0], b[1] - a[1])); for (let i = 0; i < m; i++) S.box(0, by - (by - y1) * (i + 1) / m - .2, L * (i + .5) / m, 2, .28, L / m, tint(CONC, .95 + .08 * (i & 1)), { bottom: true }); pathOf(out, [a[0], by, a[1]], [b[0], y1, b[1]], 1); yield; }
  },
  // playground in the other round tank: low ring, cobbled mounds, boulders
  * play(s, env, out) {
    const { far: S, near: N } = out, [x, z, r] = PLAY, n = 24;
    for (let i = 0; i < n; i++) { if (i % 8 === 2 || i % 8 === 3) continue; const a = (i + .5) / n * 2 * PI, X = x + sin(a) * r, Z = z + cos(a) * r; if (!(i % 6)) yield; if (!clearAt(env, X, Z, .3)) continue; const y = env.H(X, Z); S.at(X, y, Z, a).box(0, -.4, 0, 2.95, 1.35, .35, tint(OLD, 1.05 + .15 * hash(i, 51))); for (const u of [-1, 0, 1]) out.solid(X + cos(a) * u, Z - sin(a) * u, .4, y + .95); }
    for (const [u, v, q, h] of [[-3.5, 1, 3.4, .9], [3.6, -3, 2.9, .75], [2, 5, 2.4, .6]]) { yield; S.at(x + u, env.H(x + u, z + v), z + v).rock(0, 0, 0, q, h, q, tint(CONC, .88), { rough: .03, sunk: .5, sides: 14, rows: 4, smooth: true }); }
    for (let i = 0; i < 9; i++) { const u = -1 + hash(i, 1, 52) * 3.4, v = -5 + i * 1.1, q = .3 + .5 * hash(i, 2, 52); N.at(x + u, env.H(x + u, z + v), z + v, i).rock(0, 0, 0, q * 1.3, q, q, [.60, .52, .44], { seed: i, sides: 8, smooth: true, rough: .2 }); }
  },
  // purification garden: a stair of tanks, the water falls from one to the next
  * pure(s, env, out) {
    const { far: S, near: N } = out, F = frame(PURE); for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) { const u = 3.6 + j * 8.6, v = 5 + i * 9.4, m = F(u, v), hs = [[-3.6, -4], [3.6, -4], [3.6, 4], [-3.6, 4], [0, 0]].map(([a, b]) => env.H(...F(u + a, v + b))), hi = max(...hs), lo = min(...hs); yield; if (hi - lo > 1.8 || ![[0, 0], [-2.6, -3], [2.6, 3], [2.6, -3], [-2.6, 3]].every(([a, b]) => clearAt(env, ...F(u + a, v + b), 1))) continue;
      const top = hi - lo + .55, c = tint(CONC, .82 + .12 * hash(j, i, 61)); S.at(m[0], lo, m[1], PURE.yaw); N.at(m[0], lo, m[1], PURE.yaw); for (const k of [-1, 1]) { S.box(0, -.4, k * 4, 7.4, top + .4, .3, c); S.box(k * 3.55, -.4, 0, .3, top + .4, 7.7, tint(c, .94)); } const y = top - .18; S.quad([-3.4, y, 3.85], [3.4, y, 3.85], [3.4, y, -3.85], [-3.4, y, -3.85], env.winter ? [.38, .43, .44] : WATER);
      for (let q = 0; q < 26; q++) yield* leafy(N, q, (hash(j * 9 + i, q, 62) - .5) * 6, y, (hash(j * 9 + i, q, 63) - .5) * 7, (i + j) & 1, env, j * 5 + i); for (const a of [-1.8, 1.8]) for (const b of [-2, 2]) { const p = F(u + a, v + b); out.solid(p[0], p[1], 1.8, lo + top); } }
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
  * wheel({ x, z, yaw, i }, env, { near: N, solid, text }) {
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
function* leafy(N, i, x, y, z, reed, env, seed) {
  if (reed) { for (let q = 0; q < 3; q++) N.blade(x + .1 * q, y, z, .9 + hash(seed, i, q) * .9, .05, i * 2 + q * 2.1, .25, env.bare ? [.56, .47, .31] : [.29, .43, .16]); return; }
  if (i > 17) return; const h = .25 + .4 * hash(seed, i, 8); if (env.bare) { N.bar([x, y, z], [x + .08, y + h, z], .012, .01, 3, [.30, .24, .17]).bar([x + .08, y + h, z], [x + .2, y + h * .7, z + .1], .01, .02, 3, [.27, .21, .15]); return; } // lotus: bent stalks and seed heads in winter
  const r = .25 + .2 * hash(seed, i, 9), c = tint([.23, .38, .19], .85 + .3 * hash(seed, i, 10)), P = k => [x + sin(k * 1.1) * r, y + .02, z + cos(k * 1.1) * r]; for (let k = 0; k < 5; k++) N.tri([x, y + .02, z], P(k), P(k + 1), c);
}
