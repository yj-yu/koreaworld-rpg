// Resort marina at Donam, Tongyeong: round red roofed club house on the paved point, floating jetties and yachts.
// Plan, quay line, jetties, berths and roofs follow public aerial imagery (viewed only); the marina opened in 1995
// (https://www.seoul.co.kr/news/1995/04/27/19950427014001); height 11 m from OpenStreetMap (ODbL).
// Estimated: facade, storeys, boat types and colours. y = 0 is the paved point, the sea lies at -6 m.
import { createLeveled, addBox, addStrut, ribbon, tube, lathe, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, facet, loft, rail, lampPost, TAU } from './parts.mjs';

const WHITE = 0xd8d6d0, NAVY = 0x36566f, WOOD = 0x9d8162, STEEL = 0xaab1b4, DARK = 0x3f4a50, PANE = 0x5f808d, CONC = 0xb0aba0, ALU = 0xc4c8c9;

/** Sailing boat, bow toward local +x, waterline at y = 0. */
function yacht(L, x, z, ry, len, { hull = WHITE, band = NAVY, cover = NAVY, wood = false } = {}) {
  const Y = placedL(L, { x, z, ry }), { b, d } = Y, w = len * .155, S = [[-.5, .72, .95], [-.2, 1, .9], [.15, .9, .95], [.36, .52, 1.05], [.52, .02, 1.2]];
  const p = (i, s, k) => { const [t, m, h] = S[i], f = k === 0 ? .55 : k === 1 ? .93 : 1; return [t * len - (i === 4 ? (1 - k / 2) * .7 : 0), k === 0 ? -.6 : k === 1 ? .22 : h * len * .095, s * w * m * f]; };
  for (let i = 0; i < 4; i++) { for (const s of [1, -1]) { const c = [0, .3, 0]; facet(b, [p(i, s, 0), p(i + 1, s, 0), p(i + 1, s, 1), p(i, s, 1)], c, band); facet(b, [p(i, s, 1), p(i + 1, s, 1), p(i + 1, s, 2), p(i, s, 2)], c, hull); } facet(b, [p(i, -1, 2), p(i + 1, -1, 2), p(i + 1, 1, 2), p(i, 1, 2)], [0, -3, 0], wood ? WOOD : 0xcac7bd); }
  facet(b, [p(0, -1, 0), p(0, 1, 0), p(0, 1, 2), p(0, -1, 2)], [0, 0, 0], hull);
  const D = len * .088;
  // Coach roof with a dark window line, cockpit well, wheel.
  loft(b, [[-.12 * len, D, w * .62], [.2 * len, D, w * .5], [.2 * len, D, -w * .5], [-.12 * len, D, -w * .62]], [[-.12 * len, D + .5, w * .55], [.12 * len, D + .42, w * .42], [.12 * len, D + .42, -w * .42], [-.12 * len, D + .5, -w * .55]], WHITE);
  for (const s of [1, -1]) facet(b, [[-.09 * len, D + .16, s * w * .612], [.1 * len, D + .16, s * w * .545], [.08 * len, D + .34, s * w * .51], [-.09 * len, D + .36, s * w * .585]], [0, 0, 0], 0x2c3b43);
  addBox(b, -.42 * len, -.14 * len, D + .02, D + .06, -w * .45, w * .45, 0x8f8a7e); addBox(d, -.42 * len, -.14 * len, D, D + .3, w * .45, w * .55, WHITE); addBox(d, -.42 * len, -.14 * len, D, D + .3, -w * .55, -w * .45, WHITE);
  tube(d, Array.from({ length: 10 }, (_, i) => [-.35 * len, D + .85 + Math.cos(i / 10 * TAU) * .42, Math.sin(i / 10 * TAU) * .42]), .025, STEEL, { sides: 4, closed: true }); addStrut(d, [-.35 * len, D, 0], [-.35 * len, D + .9, 0], .05, WHITE);
  if (len > 10.5) loft(b, [[-.16 * len, D + 1.25, w * .6], [-.08 * len, D + .5, w * .56], [-.08 * len, D + .5, -w * .56], [-.16 * len, D + 1.25, -w * .6]], [[-.2 * len, D + 1.32, w * .55], [-.1 * len, D + 1.3, w * .5], [-.1 * len, D + 1.3, -w * .5], [-.2 * len, D + 1.32, -w * .55]], cover); // spray hood
  // Mast, boom with the covered sail, furled jib and stays.
  const m = .1 * len, H = len * 1.32; addStrut(b, [m, D, 0], [m, H, 0], .075, ALU); addStrut(b, [m, D + 1.35, 0], [-.34 * len, D + 1.4, 0], .06, ALU);
  loft(b, [[m - .1, D + 1.4, .12], [m - .1, D + 1.4, -.12], [-.33 * len, D + 1.42, -.08], [-.33 * len, D + 1.42, .08]], [[m - .1, D + 1.95, .04], [m - .1, D + 1.95, -.04], [-.33 * len, D + 1.62, -.03], [-.33 * len, D + 1.62, .03]], cover);
  addStrut(b, [.5 * len, len * .12, 0], [m + .1, H - 1, 0], .06, 0xd3d1ca);
  ribbon(b, [[-.49 * len, len * .09, 0], [m, H, 0]], .035, STEEL, { across: [1, 0, 0] });
  for (const s of [1, -1]) { ribbon(d, [[m - .1, len * .09, s * w * .9], [m, H * .56, s * .55], [m, H - .3, 0]], .035, STEEL, { across: [1, 0, 0] }); addStrut(d, [m, H * .56, 0], [m, H * .56, s * .55], .03, ALU); ribbon(d, [[-.48 * len, D + .62, s * w * .7], [-.2 * len, D + .6, s * w * .97], [.15 * len, D + .62, s * w * .87], [.36 * len, D + .72, s * w * .5], [.5 * len, D + .95, s * w * .06]], .03, STEEL); for (const [t, k] of [[-.2, .97], [.15, .87], [.36, .5]]) addStrut(d, [t * len, D, s * w * k], [t * len, D + .65, s * w * k], .02, STEEL); }
  for (const s of [1, -1]) for (const t of [-.25, .05]) tube(d, [[t * len, .75, s * w * 1.06], [t * len, .2, s * w * 1.06]], .11, 0xd9d7cf, { sides: 5 });
}
/** Motor cruiser with a flying bridge. */
function cruiser(L, x, z, ry, len) {
  const { b, d } = placedL(L, { x, z, ry }), w = len * .17, R = (k, y, o = 0) => [[-.5, .85], [.12, 1], [.36, .6], [.52, .03], [.36, -.6], [.12, -1], [-.5, -.85]].map(([t, s]) => [t * len + (t > .3 ? o : 0), y + (t > .2 ? (t - .2) * o * 1.2 : 0), s * w * k]);
  loft(b, R(.7, -.5, -.6), R(.95, .3, -.2), NAVY, { top: false }); loft(b, R(.95, .3, -.2), R(1, 1.25, .35), WHITE);
  loft(b, [[-.3 * len, 1.25, w * .78], [.24 * len, 1.35, w * .6], [.24 * len, 1.35, -w * .6], [-.3 * len, 1.25, -w * .78]], [[-.3 * len, 2.45, w * .72], [.08 * len, 2.5, w * .55], [.08 * len, 2.5, -w * .55], [-.3 * len, 2.45, -w * .72]], 0x33454f, { bucket: GLASS });
  addBox(b, -.44 * len, .1 * len, 2.45, 2.62, -w * .82, w * .82, WHITE, 0, { bottom: true }); loft(b, [[-.2 * len, 2.62, w * .6], [.05 * len, 2.62, w * .5], [.05 * len, 2.62, -w * .5], [-.2 * len, 2.62, -w * .6]], [[-.2 * len, 3.1, w * .62], [.01 * len, 3.2, w * .5], [.01 * len, 3.2, -w * .5], [-.2 * len, 3.1, -w * .62]], WHITE);
  for (const s of [1, -1]) { addStrut(b, [-.26 * len, 2.6, s * w * .6], [-.2 * len, 4.1, s * w * .5], .06, WHITE); addStrut(b, [-.43 * len, 1.2, s * w * .75], [-.43 * len, 2.5, s * w * .75], .04, STEEL); ribbon(d, [[-.05 * len, 2.0, s * w * 1.0], [.2 * len, 2.1, s * w * .9], [.38 * len, 2.35, s * w * .5], [.5 * len, 2.5, 0]], .035, STEEL); } addBox(b, -.24 * len, -.17 * len, 4.05, 4.2, -w * .55, w * .55, WHITE, 0, { bottom: true });
}

/** Round club house: glazed storeys between white piers, deck, tent shaped red roof. */
function clubHouse(L) {
  const { b, d } = L, N = 16, P = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r], RED = 0xb9423a;
  lathe(b, 0, 0, [[8.6, -4], [8.6, .3], [0, .3]], CONC, { sides: 32 });
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, e = (i + 1) / N * TAU, m = (a + e) / 2, sea = Math.sin(m - .5) > -.55;
    for (const [y0, y1, r, f] of [[.3, 3.6, 7.0, 0], [3.95, 7.0, 6.6, 1]]) {
      const lo = sea ? y0 + .12 : y0 + 1, hi = y1 - .5, c = (t, y, o = 0) => { const p = P(r + o, a, y), q = P(r + o, e, y); return p.map((v, j) => v + (q[j] - v) * t); }, n = P(1, m, 0), lit = (i * 3 + f * 5) % 7 === 1;
      b.pushQuad(0, c(0, y0), c(1, y0), c(1, lo), c(0, lo), WHITE, n); b.pushQuad(0, c(0, hi), c(1, hi), c(1, y1), c(0, y1), WHITE, n);
      for (const [t, u] of [[0, .09], [.91, 1]]) b.pushQuad(0, c(t, lo), c(u, lo), c(u, hi), c(t, hi), WHITE, n);
      b.pushQuad(lit ? GLOW : GLASS, c(.09, lo, -.12), c(.91, lo, -.12), c(.91, hi, -.12), c(.09, hi, -.12), lit ? 0xffdda6 : PANE, n);
      for (const t of [.36, .64]) d.pushQuad(0, c(t - .015, lo, -.07), c(t + .015, lo, -.07), c(t + .015, hi, -.07), c(t - .015, hi, -.07), DARK, n);
      d.pushQuad(0, c(.09, hi - .7, -.07), c(.91, hi - .7, -.07), c(.91, hi - .63, -.07), c(.09, hi - .63, -.07), DARK, n);
    }
    addStrut(b, P(7.7, a, .3), P(7.7, a, 7.1), .11, WHITE); // pier line that carries deck and eave
    ribbon(d, [P(8.62, a, 7.24), P(5.2, a, 8.85), P(1.35, a, 11)], .09, 0x9a332d);
  }
  lathe(b, 0, 0, [[7.0, 3.6], [8.2, 3.6], [8.2, 3.9], [6.6, 3.95]], WHITE, { sides: 32 }); lathe(b, 0, 0, [[8.22, 3.68], [8.22, 3.82]], NAVY, { sides: 32 });
  rail(L, Array.from({ length: 25 }, (_, i) => P(8.05, i / 24 * TAU, 3.9)), { hex: WHITE, bars: 2, gap: 2.2 });
  lathe(b, 0, 0, [[6.6, 7], [8.5, 7]], 0xc9c6be, { sides: 32 }); lathe(b, 0, 0, [[8.5, 7], [8.6, 7.2]], WHITE, { sides: 32 });
  lathe(b, 0, 0, [[8.6, 7.2], [5.2, 8.8], [1.4, 10.95], [1.4, 11.35], [0, 12.1]], RED, { sides: 32 }); addStrut(b, [0, 12, 0], [0, 13.6, 0], .04, STEEL);
  const D = placedL(L, { ry: Math.PI / 2 - .39 }); // door to the plaza
  addBox(D.b, -1.6, 1.6, .3, 2.85, 6.6, 7.35, DARK); D.b.pushQuad(GLASS, [-1.45, .35, 7.37], [1.45, .35, 7.37], [1.45, 2.65, 7.37], [-1.45, 2.65, 7.37], 0x3f5a66, [0, 0, 1]); for (const x of [-.06, .06]) addBox(D.d, x - .02, x + .02, 1, 1.7, 7.37, 7.45, ALU);
  addBox(D.b, -2.1, 2.1, 2.85, 3.05, 6.6, 8.6, WHITE, 0, { bottom: true }); addBox(D.b, -1.9, 1.9, -1, .15, 7.6, 9.2, 0xa9a498);
}

/** Survey grid of .178 m used for the plan, to metres from the club house. */
export const plan = (u, v) => [+(.178 * u - 45.4).toFixed(2), +(.178 * v - 45.1).toFixed(2)];
export const JETTIES = [ // from, to, width: landing stage, east walk and arm, south walks
  [plan(343, 62), plan(503, 217), 5, { hex: 0xb7b1a3 }], [plan(396, 380), plan(545, 525), 2.4], [plan(490, 600), plan(697, 395), 2.8],
  [plan(217, 535), plan(178, 785), 2.3], [plan(0, 760), plan(372, 848), 2.4], [plan(372, 848), plan(399, 684), 2.6], [plan(230, 812), plan(214, 905), 2.2], [plan(42, 768), plan(14, 905), 2.2]];
const FINGERS = [[600, 488, 542, 435], [648, 460, 693, 510], [690, 402, 740, 462], [555, 545, 603, 595], [510, 585, 560, 640], [208, 608, 295, 622], [196, 680, 268, 690]];

export function marina() {
  const L = createLeveled({ seed: 61, flat: true, emissive: [1, .87, .6], matte: { rough: .7 } }), { b, d } = L, SEA = -6;
  clubHouse(L);
  // Paved point: quay wall with a pale coping and fenders, red paving band, lawn behind.
  const Q = [[62, 140], [295, 145], [345, 196], [420, 275], [270, 420], [100, 430], [95, 540], [0, 545], [0, 142]].map(p => plan(...p));
  slab(b, Q, .1, 0xa8745f); slab(b, [[-14, -10], [-10.5, -5], [-9.5, 5], [-6, 12], [-12, 22], [-26, 24], [-34, 27], [-36, 42], [-45, 43], [-45, -15], [-30, -16]], .16, 0x6f7f52);
  for (let i = 0; i < 7; i++) { const [x, z] = Q[i], [u, v] = Q[i + 1], l = Math.hypot(u - x, v - z), n = Math.round(l / 6), nx = (v - z) / l, nz = -(u - x) / l;
    b.pushQuad(0, [x, SEA - 2, z], [u, SEA - 2, v], [u, .1, v], [x, .1, z], CONC, [nx, 0, nz]); ribbon(b, [[x - nx * .4, .24, z - nz * .4], [u - nx * .4, .24, v - nz * .4]], .85, 0xcac5b8); b.pushQuad(0, [x + nx * .03, -.35, z + nz * .03], [u + nx * .03, -.35, v + nz * .03], [u + nx * .03, .24, v + nz * .03], [x + nx * .03, .24, z + nz * .03], 0xcac5b8, [nx, 0, nz]);
    for (let k = 1; k < n; k++) { const t = k / n, X = x + (u - x) * t + nx * .18, Z = z + (v - z) * t + nz * .18; tube(k % 2 ? b : d, [[X, SEA + .1, Z], [X, -.5, Z]], .18, 0x2f3233, { sides: 6 }); if (k % 2) lathe(d, X - nx * 1.1, Z - nz * 1.1, [[.16, .1], [.14, .5], [.24, .6], [0, .68]], 0x4a4f50, { sides: 8 }); } }
  for (const p of [[310, 200], [385, 285], [300, 370], [150, 410], [80, 500], [140, 160]]) lampPost(L, ...plan(...p), 4, .1);

  // Everything afloat, measured from the sea.
  const S = placedL(L, { y: SEA }), along = (P, [x, z], [u, v]) => placedL(P, { x, z, ry: -Math.atan2(v - z, u - x) }), len = ([x, z], [u, v]) => Math.hypot(u - x, v - z);
  const pontoon = (p, q, w, { hex = WOOD, piles = 1 } = {}) => {
    const l = len(p, q), J = along(S, p, q), h = w / 2; // runs along local +x
    addBox(J.b, 0, l, .1, .55, -h, h, 0x9a978f); slab(J.b, [[.06, -h + .06], [l - .06, -h + .06], [l - .06, h - .06], [.06, h - .06]], .565, hex);
    for (let k = 1; k < l / 2; k++) ribbon(J.d, [[k * 2, .575, -h + .08], [k * 2, .575, h - .08]], .04, 0x6f6455, { across: [1, 0, 0] });
    if (piles) for (const t of l > 16 ? [.12, .95] : [.95]) { tube(J.b, [[l * t, -3, h + .22], [l * t, 3.1, h + .22]], .2, 0x5a6468, { sides: 7 }); lathe(J.d, l * t, h + .22, [[.24, 3.1], [0, 3.4]], WHITE, { sides: 7 }); }
    if (l > 12) for (let k = 4; k < l; k += 8) { addBox(J.d, k - .14, k + .14, .56, 1.5, -h + .1, -h + .38, WHITE); addBox(J.d, k - .15, k + .15, 1.5, 1.62, -h + .09, -h + .39, 0xffdda6, GLOW); }
  };
  JETTIES.forEach(j => pontoon(...j)); FINGERS.forEach(([a, c, e, f]) => pontoon(plan(a, c), plan(e, f), 1.1, { piles: 0 }));
  for (const [a, c, e, f] of [[350, 205, 404, 160], [362, 342, 400, 384]]) { const p = plan(a, c), q = plan(e, f), l = len(p, q), J = along(L, p, q), y = SEA + .62, w = .75;
    facet(J.b, [[0, .3, -w], [0, .3, w], [l, y, w], [l, y, -w]], [l / 2, -30, 0], ALU); for (const s of [1, -1]) { ribbon(J.b, [[0, .2, s * w], [l, y - .08, s * w]], .24, STEEL, { across: [0, 1, 0] }); rail(J, [[0, .3, s * w], [l, y, s * w]], { h: 1, hex: STEEL, gap: 2, bars: 1 }); } }
  // Blue tarpaulin canopies over boats.
  for (const [u, v, ry, l, w] of [[470, 350, .73, 17, 7], [405, 428, .73, 8, 6], [212, 765, -.14, 8, 7]]) { const [x, z] = plan(u, v), C = placedL(S, { x, z, ry }), h = l / 2, g = w / 2;
    for (const s of [1, -1]) { addBox(C.b, -h, h, .1, .5, s * g - .5, s * g + .5, 0xa8a295); facet(C.b, [[-h, 3.9, 0], [h, 3.9, 0], [h, 3, s * g], [-h, 3, s * g]], [0, 0, 0], 0x35508f); facet(C.b, [[-h, 3, s * g], [h, 3, s * g], [h, 2.6, s * g], [-h, 2.6, s * g]], [0, 2.8, 0], 0x2f477f); facet(C.b, [[s * h, 3.9, 0], [s * h, 3, g], [s * h, 3, -g]], [0, 3.2, 0], 0x2f477f); for (let i = 0; i < 4; i++) addStrut(C.b, [-h + .2 + i * (l - .4) / 3, .5, s * (g - .15)], [-h + .2 + i * (l - .4) / 3, 3.05, s * (g - .15)], .05, STEEL); } }
  // Boats at the berths seen from above.
  const LOOK = [{ cover: 0x8d3b36 }, { band: 0x7d3a34, cover: 0x5b6d78 }, { hull: 0x3f5d74, band: 0xb9b6ac }, { wood: true, cover: 0x4b6a58 }, {}], deg = Math.PI / 180;
  [[472, 440, 130, 8], [422, 474, 40, 9], [472, 512, 40, 11.5], [652, 362, 130, 10], [598, 418, 130, 11], [727, 432, 130, 9.5], [190, 818, -8, 9], [262, 884, -14, 11], [412, 704, 76, 9.5], [46, 746, 170, 6.5], [112, 762, 170, 7.5]].forEach(([u, v, a, l], i) => yacht(S, ...plan(u, v), a * deg, l, LOOK[i % 5]));
  for (const [u, v, a, l] of [[508, 290, 45, 11], [615, 545, -45, 12.5], [552, 602, -45, 12], [256, 588, -8, 14], [244, 650, -8, 13], [405, 782, 78, 12]]) cruiser(S, ...plan(u, v), a * deg, l);
  // Boats laid up ashore on the point.
  for (const [u, v, a] of [[203, 338, -1.4], [226, 345, -1.4], [316, 340, .7]]) { const [x, z] = plan(u, v), K = placedL(L, { x, z, ry: a }); loft(K.b, [[-3, .75, .55], [-3, .75, -.55], [2.4, .75, -.3], [2.4, .75, .3]], [[-3.1, 1.75, .95], [-3.1, 1.75, -.95], [3.5, 1.95, -.08], [3.5, 1.95, .08]], WHITE); for (const t of [-2, 1.4]) addBox(K.b, t - .08, t + .08, .1, .8, -.7, .7, 0x5a6468); }
  return L;
}
