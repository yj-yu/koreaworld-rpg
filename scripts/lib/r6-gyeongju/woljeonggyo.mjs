// Woljeonggyo, the rebuilt Silla covered bridge over Namcheon, with both two-storey gate pavilions.
// Published: 66.15 m long without the gatehouses, bridge structure 2008 to 2013, gatehouses 2016 to
// 2018 (en.wikipedia.org/wiki/Woljeonggyo); four ship-shaped stone piers about 13.9 m long and 2.7 m
// wide, 12.7 m apart (koreascience.kr JAKO200731235451692). Roof outlines: OpenStreetMap (ODbL).
// Two visitor photos (viewed only) gave the tiled pent roof along the deck edge, the dark stepped
// timber on block-stone piers, the red gate storeys with white panels and the stone rail on the
// terrace. Estimated: heights, bay sizes, bracket and lattice patterns, step count.
import { createLeveled, addBox, addPolyFrustum, edge, GLOW } from '../leveled-kit.mjs';
import { C, giwaRoof, place, at, boxPts, outEdges, tone } from './hanok.mjs';
import { P, brackets, posts, rail } from './parts.mjs';

const DECK = 4, RY = .0085, FRAME = { ry: RY }, GN = -44.6, GS = 44.7;
const OX = [-9, -5.7, -2.2, 2.2, 5.7, 9], GD = 3.9, OZ = [-GD, -1.3, 1.3, GD], WOOD = 0x5d3b31, WOODD = 0x472d27;

/** Pier with a pointed bow at both ends, x along the stream. */
function pier(b, z) {
  const ring = (k, h) => [[-7.2 * k, 0], [-5.2 * k, -1.45 * h], [5.2 * k, -1.45 * h], [7.2 * k, 0], [5.2 * k, 1.45 * h], [-5.2 * k, 1.45 * h]];
  const ys = [-3, -.9, -.1, .7, 1.5, 2.3], tones = [0xb3a78f, 0xa79c88, 0xbda582, 0xa39a8a, 0xb7ab95, 0xad9270, 0xaea491];
  for (let i = 0; i + 1 < ys.length; i++) {
    const a = ring(1 - .008 * i, 1 - .012 * i);
    a.forEach((p, j) => { const q = a[(j + 1) % 6]; const n = j === 1 || j === 4 ? 3 : 1, f = (t, y) => [p[0] + (q[0] - p[0]) * t, y, z + p[1] + (q[1] - p[1]) * t]; for (let k = 0; k < n; k++) { const s = t => Math.max(0, Math.min(1, t + (n > 1 && t > 0 && t < 1 && i % 2 ? .08 : 0))); b.pushQuad(0, f(s(k / n), ys[i]), f(s((k + 1) / n), ys[i]), f(s((k + 1) / n), ys[i + 1]), f(s(k / n), ys[i + 1]), tones[(i * 3 + j + k * 4) % 7]); } });
  }
  const t = ring(.97, .96); for (let i = 1; i < 5; i++) b.pushTri(0, [t[0][0], 2.3, z + t[0][1]], [t[i][0], 2.3, z + t[i][1]], [t[i + 1][0], 2.3, z + t[i + 1][1]], P.granite, [0, 1, 0]);
}
function gallery(L) {
  const { b, d } = L, z0 = -36.6, z1 = 36.8, xs = [-5.6, -2.5, 2.5, 5.6];
  for (const z of [-19.1, -6.37, 6.37, 19.1]) {
    pier(b, z);
    // Stepped timber cushions that carry the deck beams.
    for (const [w, y, l] of [[1.1, 2.3, 6], [1.8, 2.6, 6.15], [2.5, 2.9, 6.3]]) addBox(b, -l, l, y, y + .3, z - w, z + w, y > 2.5 && y < 2.8 ? WOOD : WOODD, 0, { bottom: true, top: false });
  }
  // Deck: edge beam, underside and boards.
  addBox(b, -6.35, 6.35, 3.2, DECK, z0, z1, WOOD, 0, { bottom: true, top: false });
  b.pushQuad(0, [-6.35, DECK, z0], [-6.35, DECK, z1], [6.35, DECK, z1], [6.35, DECK, z0], 0x9a7d5f, [0, 1, 0]);
  for (let i = 0; i < 7; i++) { const x = -5.4 + i * 1.8; d.pushQuad(0, [x - .015, DECK + .01, z0], [x + .015, DECK + .01, z0], [x + .015, DECK + .01, z1], [x - .015, DECK + .01, z1], 0x6f5842, [0, 1, 0]); }
  // Tiled pent roof that shelters the beams on both sides, green rafters below.
  for (const s of [-1, 1]) { const q = (x0, y0, x1, y1, hex, n, k = 0) => b.pushQuad(k, [s * x0, y0, z0], [s * x0, y0, z1], [s * x1, y1, z1], [s * x1, y1, z0], hex, n);
    q(6.2, 4.02, 7.75, 3.36, C.tile, [s * .4, 1, 0]); q(7.75, 3.36, 7.75, 3.2, C.rib, [s, 0, 0]); q(7.7, 3.2, 7.7, 3.02, P.teal, [s, 0, 0]); q(6.35, 3.3, 7.7, 3.04, P.tealDark, [0, -1, 0]);
    for (const [z, o] of [[z0, -1], [z1, 1]]) b.pushQuad(0, [s * 6.2, 4.02, z], [s * 7.75, 3.36, z], [s * 7.7, 3.02, z], [s * 6.35, 3.2, z], P.redDark, [0, 0, o]);
    for (let i = 0; i < 50; i++) { const z = z0 + .75 + i * 1.468; d.pushQuad(0, [s * 6.2, 4.09, z - .08], [s * 6.2, 4.09, z + .08], [s * 7.77, 3.43, z + .08], [s * 7.77, 3.43, z - .08], C.rib, [s * .4, 1, 0]); if (i % 4 === 1) d.pushQuad(0, [s * 7.72, 3.05, z - .1], [s * 7.72, 3.05, z + .1], [s * 7.72, 3.17, z + .1], [s * 7.72, 3.17, z - .1], P.ochre, [s, 0, 0]); } }
  const n = 22, bay = (z1 - z0 - 1) / n, zs = Array.from({ length: n + 1 }, (_, i) => z0 + .5 + i * bay);
  posts(L, zs.flatMap(z => [[xs[0], z], [xs[3], z]]), DECK, 8.1, .24, { sides: 4 });
  posts({ b, d: { ...d, pushQuad() {}, pushTri() {} } }, zs.flatMap(z => [[xs[1], z], [xs[2], z]]), DECK, 8.6, .24, { sides: 3 });
  for (const x of xs) { const o = Math.abs(x) > 4; addBox(b, x - .15, x + .15, o ? 7.45 : 8.2, o ? 7.9 : 8.6, z0, z1, o ? P.teal : P.tealDark, 0, { bottom: true, top: false }); }
  // Cross beams, brackets on the outer posts.
  zs.forEach((z, i) => {
    if (i % 2 === 0) addBox(d, -5.6, 5.6, 7.9, 8.25, z - .14, z + .14, P.tealDark, 0, { bottom: true, top: false });
    for (const s of [-1, 1]) {
      b.pushQuad(0, [s * 5.9, 7.9, z - .5], [s * 5.9, 7.9, z + .5], [s * 6.5, 8.35, z + .75], [s * 6.5, 8.35, z - .75], P.teal, [s, -.5, 0]);
      if (i % 2) d.pushQuad(0, [s * 6.56, 8.02, z - .12], [s * 6.56, 8.02, z + .12], [s * 6.56, 8.24, z + .12], [s * 6.56, 8.24, z - .12], P.ochre, [s, 0, 0]);
    }
  });
  for (const s of [-1, 1]) {
    b.pushQuad(0, [s * 5.75, 7.9, z0], [s * 5.75, 7.9, z1], [s * 5.75, 8.5, z1], [s * 5.75, 8.5, z0], P.tealDark, [s, 0, 0]);
    rail(L, [s * 6.05, z0], [s * 6.05, z1], DECK, { gap: 73.4 / 22 });
    // Lamp strip on the inner beams, the warm ceiling light seen at night.
    b.pushQuad(GLOW, [s * 2.7, 8.2, z0 + 1], [s * 2.7, 8.2, z1 - 1], [s * 2.7, 8.6, z1 - 1], [s * 2.7, 8.6, z0 + 1], 0xe8c890, [s, 0, 0]);
    b.pushQuad(GLOW, [s * 5.78, 7.96, z0 + 1], [s * 5.78, 7.96, z1 - 1], [s * 5.78, 8.16, z1 - 1], [s * 5.78, 8.16, z0 + 1], 0xd9b078, [s, 0, 0]);
  }
  b.pushQuad(0, [-5.6, 8.62, z0], [-5.6, 8.62, z1], [5.6, 8.62, z1], [5.6, 8.62, z0], 0x77745a, [0, -1, 0]);
  b.pushQuad(GLOW, [-2.3, 8.58, z0 + 1], [-2.3, 8.58, z1 - 1], [2.3, 8.58, z1 - 1], [2.3, 8.58, z0 + 1], 0xb98d58, [0, -1, 0]);
  place(L, { ry: Math.PI / 2, z: .1 }, () => giwaRoof(L, { X: 37.2, Z: 7.5, y: 8.75, h: 3.7, kind: 'matbae', lift: 0, ridgeLift: 0, wx: 37, wz: 5.7, nu: 4, gap: 2.2, flat: true, soffit: P.teal, rafter: P.redDark, rafters: 0, gable: P.white, ornament: 0, ridgeH: .5, ribW: .11 }));
}

function gate(L) {
  const { b, d } = L, W = 9, D = GD, lamp = 0xe8c890;
  // Stone terrace.
  addBox(b, -11.6, 11.6, -3, DECK - .22, -8.3, 8.3, 0x8f8676, 0, { top: false });
  addBox(b, -11.75, 11.75, DECK - .22, DECK, -8.45, 8.45, 0xb9b3a7);
  // Courses of mixed granite blocks on the three open sides of the terrace.
  const G = [0xb3a78f, 0xa1978a, 0xbda582, 0x9a9184, 0xb7ab95, 0xab9374, 0xa8a090];
  for (const [t, e] of outEdges(-11.6, 11.6, -8.3, 8.3).entries()) { const n = Math.round(e.len / 4.6), Y = [-1, .3, 1.45, 2.6, DECK - .22]; for (let r = 0; r < 4; r++) for (let k = 0; k < n; k++) { const f = v => e.len * Math.max(0, Math.min(1, (v + (r % 2 ? .4 : 0) * (v > 0 && v < n)) / n)); if (f(k + 1) - f(k) > .1) (r ? b : d).pushQuad(0, e.p(f(k) + .03, Y[r] + .03, .02), e.p(f(k + 1) - .03, Y[r] + .03, .02), e.p(f(k + 1) - .03, Y[r + 1] - .02, .02), e.p(f(k) + .03, Y[r + 1] - .02, .02), G[(k * 3 + r * 5 + t) % 7]); } }
  // Pale stone rail round the terrace, open at the bridge and at the steps.
  const stone = (p, q) => { const e = edge(p, q), n = Math.max(1, Math.round(e.len / 2)); for (const [y, h] of [[.28, .14], [.68, .16]]) { for (const o of [-.07, .07]) e.quad(b, 0, e.len, DECK + y, DECK + y + h, o, 0xc4beb1); e.quad(d, 0, e.len, DECK + y, DECK + y + h, 0, 0xc4beb1); } b.pushQuad(0, e.p(0, DECK + .84, -.07), e.p(0, DECK + .84, .07), e.p(e.len, DECK + .84, .07), e.p(e.len, DECK + .84, -.07), 0xcfc9bc, [0, 1, 0]);
    for (let k = 0; k <= n; k++) { const [x, , z] = e.p(e.len * k / n, 0); addPolyFrustum(k % 2 ? d : b, { cx: x, cz: z, y0: DECK, y1: DECK + 1.08, r0: .17, r1: .13, sides: 4, hex: 0xc9c3b6 }); } };
  for (const s of [-1, 1]) { stone([s * 11.5, -8.2], [s * 11.5, 8.2]); stone([s * 11.5, 8.2], [s * 5.6, 8.2]); stone([s * 11.5, -8.2], [s * 6.9, -8.2]); }
  // Ground storey: red posts, white plaster with small lattice windows, open passage in the middle.
  posts(L, OX.flatMap(x => OZ.map(z => [x, z])).filter(([x, z]) => Math.abs(z) > 3 || Math.abs(x) > 8), DECK, 8.3, .27, { sides: 4 });
  const panel = (e, s0, s1) => { e.quad(b, s0, s1, DECK, 7.8, -.06, 0xd9d5ca); for (const [y, h] of [[DECK, .24], [5.3, .2], [6.75, .2]]) e.quad(b, s0, s1, y, y + h, -.02, P.red); const m = (s0 + s1) / 2, w = (s1 - s0) * .26; e.quad(b, m - w, m + w, 5.5, 6.75, 0, P.red); for (const k of [-.4, .4]) e.quad(d, m + w * k - .16, m + w * k + .16, 5.62, 6.66, .02, 0x4d2620); };
  for (const e of outEdges(-W, W, -D, D)) {
    if (e.len < 10) for (let i = 0; i < 3; i++) panel(e, e.len * i / 3 + .2, e.len * (i + 1) / 3 - .2); else for (const [p, q] of [[.2, 3.1], [e.len - 3.1, e.len - .2]]) panel(e, p, q);
    e.bar(b, 0, e.len, 7.8, 8.3, -.14, .14, P.teal); e.quad(b, 0, e.len, 7.8, 8.3, -.14, P.teal); e.quad(d, 0, e.len, 7.95, 8.13, .15, P.ochre); e.quad(b, .6, e.len - .6, 7.7, 7.8, -.1, lamp, GLOW);
  }
  addBox(b, -W, W, 8.3, 8.45, -D, D, 0x6f7a63, 0, { bottom: true, top: false });
  brackets(L, -W, W, -D, D, 8.3, 9.3, { gap: 3.8, out: 1.05, near: false });
  // Balcony on the brackets: painted frieze, red floor beam and rail.
  addBox(b, -W - 1.15, W + 1.15, 9.3, 9.75, -D - 1.15, D + 1.15, P.red, 0, { bottom: true });
  for (const e of outEdges(-W - 1.15, W + 1.15, -D - 1.15, D + 1.15)) {
    for (const o of [0, -.1]) { e.quad(b, 0, e.len, 9.75, 10.2, o, 0x8f8b58); e.quad(b, 0, e.len, 10.55, 10.66, o, P.red); }
    const m = Math.round(e.len / 1.6); for (let i = 0; i <= m; i++) { const s = Math.min(e.len - .06, Math.max(.06, e.len * i / m)); e.quad(i % 2 ? d : b, s - .06, s + .06, 9.75, 10.66, .02, P.redDark); if (i < m) e.quad(d, s + .2, s + 1.05, 9.84, 10.03, .02, P.tealDark); }
  }
  // Upper storey: red boards with barred windows between the posts.
  const U = 8.3, V = 3.5;
  for (const e of outEdges(-U, U, -V, V)) { const n = e.len > 10 ? 5 : 3;
    e.quad(b, 0, e.len, 9.75, 12.7, 0, 0x7c382c); e.quad(b, 0, e.len, 12.55, 13.1, .08, P.teal); e.quad(d, 0, e.len, 12.72, 12.9, .1, P.ochre);
    for (let i = 0; i < n; i++) { const a = e.len * i / n + .4, c = e.len * (i + 1) / n - .4; e.quad(b, a, c, 10.75, 12.3, .03, n === 5 && i % 2 === 0 ? 0xa9774f : 0x51271f, n === 5 && i % 2 === 0 ? GLOW : 0); const m = Math.round((c - a) / .5); for (let k = 0; k <= m; k++) e.quad(d, a + (c - a) * k / m - .05, a + (c - a) * k / m + .05, 10.75, 12.3, .05, P.red); }
    for (let i = 0; i <= n; i++) e.quad(b, Math.max(0, e.len * i / n - .22), Math.min(e.len, e.len * i / n + .22), 9.75, 13.1, .14, P.red); }
  brackets(L, -U, U, -V, V, 13.1, 14.1, { gap: 3.6, out: 1.1, near: false });
  giwaRoof(L, { X: 11.2, Z: 7.4, y: 14.1, h: 3.7, g: .46, lift: .8, wx: U, wz: V, nu: 5, gap: 1.9, flat: true, soffit: P.teal, rafter: P.redDark, rafters: 2.6, gable: P.red, ornament: .7, ridgeH: .5 });
  // Blank name board under the eave.
  const e = outEdges(-U, U, -V, V).find(q => q.p(0, 0, 1)[2] > 4); e.quad(b, 6.85, 9.75, 12.9, 14, 1.35, 0x2f3431); e.quad(d, 6.7, 9.9, 12.75, 14.15, 1.33, P.ochre);
}

const steps = 10;
export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .72, .4], matte: { rough: .82, metal: .02 } }), { b, d } = L;
  place(L, FRAME, () => {
    gallery(L);
    place(L, { z: GN, ry: Math.PI }, () => gate(L)); place(L, { z: GS }, () => gate(L));
    // Wide steps from each bank.
    for (const s of [-1, 1]) for (let i = 0; i < steps; i++) { const y = DECK - .17 * (i + 1), z = s * (53 + .34 * i), e = s * (53 + .34 * (i + 1)); b.pushQuad(0, [-5, y, z], [5, y, z], [5, y, e], [-5, y, e], 0xb4aea3, [0, 1, 0]); b.pushQuad(0, [-5, i === steps - 1 ? .3 : y - .17, e], [5, i === steps - 1 ? .3 : y - .17, e], [5, y, e], [-5, y, e], 0x968f84, [0, 0, s]); }
    for (const s of [-1, 1]) for (const x of [-5.35, 5.35]) { const z = s * 53, e = s * 56.4; b.pushQuad(0, [x, .3, z], [x, .3, e], [x, 2.3, e], [x, 4, z], P.granite, [Math.sign(x), 0, 0]); for (const w of [-.3, .3]) b.pushQuad(0, [x + w, .3, z], [x + w, .3, e], [x + w, 2.35, e], [x + w, 4.05, z], P.granite, [w, 0, 0]); b.pushQuad(0, [x - .3, 4.05, z], [x + .3, 4.05, z], [x + .3, 2.35, e], [x - .3, 2.35, e], 0xbab4a8, [0, 1, .4 * s]); b.pushQuad(0, [x - .3, .3, e], [x + .3, .3, e], [x + .3, 2.35, e], [x - .3, 2.35, e], P.granite, [0, 0, s]); }
  });
  return L;
}
const box = (x0, x1, z0, z1, h, low) => ({ pts: boxPts(FRAME, x0, x1, z0, z1), h, ...(low != null ? { low } : {}) });
export const coll = [
  box(-6.35, 6.35, -36.6, 36.8, DECK, 3.2),
  ...[-1, 1].map(s => box(s * 6.05 - .1, s * 6.05 + .1, -36.6, 36.8, 5, 3.2)),
  ...[-19.1, -6.37, 6.37, 19.1].map(z => box(-6.2, 6.2, z - 1.45, z + 1.45, 2.3)),
  ...[GN, GS].flatMap(z => { const o = Math.sign(z), Q = (x0, x1, a, c, h, low) => box(x0, x1, z + Math.min(a * o, c * o), z + Math.max(a * o, c * o), h, low); return [Q(-11.75, 11.75, -8.45, 8.45, DECK), ...[-1, 1].flatMap(s => { const X = (a, c) => [Math.min(s * a, s * c), Math.max(s * a, s * c)]; return [Q(...X(8.7, 9.3), -GD, GD, 8.3), ...[-GD, GD].map(q => Q(...X(5.4, 9), q - .25, q + .25, 8.3)), ...[-GD, GD].map(q => Q(...X(1.95, 2.45), q - .25, q + .25, 8.3)), Q(...X(11.35, 11.65), -8.3, 8.3, 5), Q(...X(5.6, 11.5), 8.05, 8.35, 5), Q(...X(6.9, 11.5), -8.35, -8.05, 5)]; }), Q(-10.1, 10.1, -5, 5, 17, 8.3)]; }),
];
const slope = s => { // plane y = DECK at |z| = 53 falling .17 per .34
  const c = Math.cos(RY), n = Math.sin(RY), k = -.5 * s; // local z = -x sin + z cos ... in the turned frame
  return [DECK + 53 * .5, +(k * c).toFixed(5), 0, +(k * n).toFixed(5)];
};
export const plat = [
  { pts: boxPts(FRAME, -6.35, 6.35, -36.6, 36.8), h: DECK },
  ...[GN, GS].map(z => ({ pts: boxPts(FRAME, -11.75, 11.75, z - 8.45, z + 8.45), h: DECK })),
  ...[-1, 1].map(s => ({ pts: boxPts(FRAME, -5, 5, Math.min(s * 53, s * 56.6), Math.max(s * 53, s * 56.6)), slope: slope(s) })),
];
export const site = { frame: FRAME, at, tone };
