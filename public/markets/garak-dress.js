// What Garak Market (가락시장) wears close by: ribs and canvas of the arched sheds, curtains, roof trusses, pipes and banners of the big hall, umbrellas and
//   parked carts of the lane, the whole inside of Garak Mall. The plain shapes far off are drawn by structs/garak-halls.js; this lies on them.
//   After road view of June 2026 and press photos; places of single things are estimates (추정). Mall: MALL in garak-plan.js.
import { BAYS, HALL, MALL } from '../structs/garak-plan.js';
import { frontOf } from '../structs/garak-halls.js';
import { MALL as SHOPS } from '../structs/garak-fascia.js';
import { plate } from './garak-signs.js';
import { ecart, jack, parasol, auctionCart, butcher, fishmonger, grocer, laneBoard, forklift } from './garak-models.js';
const { sin, cos, PI, min, max, floor, abs, sqrt, asin, round } = Math, rnd = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
const CANVAS = [0x2c8c79, 0x349683, 0x277f6f, 0x3f9c8a], CLOTH = [0x1f7358, 0x1b6650, 0x2a7f66], BEAM = 0x4a5450;

/** where umbrellas, carts and forklifts stand, for the solids and the test as well: [s, t, r] */
export const UMBRELLAS = BAYS.filter(b => b.row.id === 'C').flatMap((b, n) => { const m = (b.s0 + b.s1) / 2, t = b.row.t1; return [[m - 2.9, t + 4.2, 1.75, rnd(n, 61)], [m + 1.1, t + 4.45, 1.6, rnd(n, 62)], ...rnd(n, 63) < .55 ? [[m + 4.1, t + 4.1, 1.45, rnd(n, 64)]] : []].filter((_, i) => rnd(n, 65 + i) < .86); }).concat([[-80.4, 100.4, 1.5, .2], [-77.2, 100.7, 1.45, .5], [-73.6, 100.3, 1.5, .8], [59, 100.4, 1.6, .35], [98, 101.6, 1.6, .4]]);
export const PARKED = [[-94.6, 101.5, .1, 'lift', 0], [-91.8, 101.6, -.15, 'lift', 0], [-86.5, 101.2, .2, 'lift', 0], [-66, 101.4, .05, 'cart', 1], [-62, 101.3, -.1, 'cart', 1], [44, 101.4, .1, 'lift', 0], [86.5, 101.3, .1, 'lift', 0], [92.4, 101.4, -.1, 'lift', 0], [100, 101.5, .15, 'lift', 0], [134, 101.3, -.1, 'lift', 0], [182, 101.4, .1, 'lift', 0], [198, 101.4, 0, 'cart', 1], [-139, -101.5, PI, 'lift', 0], [96, -101.3, 3, 'lift', 0], [91, -101.4, PI, 'cart', 1], [88, -101.4, 3.2, 'cart', 1], [-128, 104.5, 1.4, 'cart', 1], [-126, 104.6, 1.5, 'cart', 0], [-124, 104.5, 1.62, 'cart', 1], [24.5, 104.6, -.1, 'cart', 1], [160, 104, .4, 'lift', 0], [-170, 181.6, 1.5, 'cart', 1], [-20, 182.4, 1.6, 'cart', 0], [64, 181.8, 1.55, 'lift', 0], [170, 182, 1.6, 'cart', 1], [-100, -123, 1.6, 'lift', 0], [0, -122.5, .1, 'cart', 1], [2, -122.6, .2, 'cart', 0], [110, -123, 1.5, 'lift', 0], [-30, -102.2, 1.6, 'cart', 1], [70, -102.4, 1.5, 'cart', 0]];

export function* dress(K, ink, carts) {
  // ---- the arched sheds
  for (const [n, b] of BAYS.entries()) {
    const { row, s0, s1, i } = b, w = s1 - s0, m = (s0 + s1) / 2, { t0, t1, eave, crown } = row, rise = crown - eave, R = (w * w / 4 + rise * rise) / (2 * rise), cy = crown - R, under = x => cy + sqrt(max(0, (R - .34) ** 2 - x * x));
    for (const side of [0, 1]) {
      const t = side ? t1 : t0, kind = frontOf(b, side), y0 = eave - .5; K.place(`f${n}-${side}`, m, t, 95).at(m, t, side ? 0 : PI);
      const sg = side ? 1 : -1, ribs = round(w / .5); K.paint({ d: .7 }).sheet(ribs * 2, 1, (u, v) => { const x = (u - .5) * (w - .3), k = round(u * ribs * 2) & 1; return [x, y0 + (max(y0, under(x) - .03) - y0) * v, .03 + k * .055]; }, [0x4b665d, 0x55736a, 0x44594f][n % 3]);
      // the round plate with the number of the bay
      const ny = min(under(0) - .62, eave + .75 * rise + .1); plate(K, ink, row.id, i, !!side, ny);
      if (kind !== 'high') { const y1 = eave + .05, lo = 3.55, c = CANVAS[(i * 3 + side) % 4]; K.paint({ d: .6 }).sheet(12, 3, (u, v) => [(u - .5) * (w - .36), lo + (y1 - lo) * v, .14 + .13 * sin(v * PI) * (.6 + .4 * sin(u * 9 + i)) + .025 * sin(u * 40 + v * 9 + i)], c, { tint: (u, v) => .9 + .2 * v }); for (const u of [-.25, 0, .25]) K.tube([[u * w, lo, .26], [u * w, y1, .14]], .025, 0x9da39c, 4); K.tube([[-w / 2, lo, .14], [w / 2, lo, .14]], .035, 0x9da39c, 5); }
      const top = kind === 'high' ? eave - .5 : 3.5, south = row.id === 'C' && side, wide = south ? 1.5 : .9 + rnd(n, side + 9) * .7, c = CLOTH[(i + side) % 3];
      const drop = (a, l, tie, q) => K.paint({ d: .55 }).sheet(max(8, round(l / .15)), 4, (u, v) => { const p = tie ? 1 - .42 * Math.exp(-(((v - .42) / .16) ** 2)) : 1, x = a < 0 ? -w / 2 + .17 + u * l * p : w / 2 - .17 - (1 - u) * l * p; return [x, .05 + (top - .05) * v, .34 + (.075 + .03 * sin(u * 13 + q)) * sin(u * l / .26 * 2 * PI + q + v * .8) * (1.15 - .75 * v) + .04 * sin(v * 5 + q)]; }, c, { back: true, tint: (u, v) => .72 + .34 * v });
      drop(sg * -1, kind === 'half' ? w * .36 : wide, kind !== 'half', n); drop(sg, wide, true, n + 3); K.paint({ d: .3 }).tube([[-w / 2, top, .34], [w / 2, top, .34]], .024, 0xb9bdb6, 5);
      if (row.id === 'C') { const h0 = 3.6, h1 = 2.88, W = w - .55, T = rnd(n, side + 70); if (side || i % 5 !== 3) { K.paint({ d: .7 }).sheet(8, 3, (u, v) => { const g = 1 - abs(sin(u * PI * 4)); return [(u - .5) * W, h0 + (h1 - h0) * (1 - v) - (.16 - .1 * g) * sin(v * PI) + .02 * sin(u * 31 + v * 7), .12 + 4.35 * (1 - v)]; }, CANVAS[(i + 1 - side) % 4], { back: true, tint: (u, v) => .9 + .16 * sin(u * PI * 4) ** 2 }); K.sheet(16, 1, (u, v) => [(u - .5) * W, h1 - (1 - v) * (.12 + .2 * rnd(floor(u * 16.01), n)), 4.49 + .03 * sin(u * 50)], CANVAS[(i + 1 - side) % 4], { back: true, tint: () => .84 }); for (let k = 0; k < 5; k++) K.tube([[(k / 4 - .5) * W, h0 - .03, .1], [(k / 4 - .5) * W, h1 - .03, 4.46]], .02, 0x9da39c, 4); } }
      K.stain(0, 1.2, w * .9, 3.4, 0x0b0c0d, .34, .016); if (rnd(n, side + 80) < .5) K.stain((rnd(n, 81) - .5) * w, 3.2, 2.6, 1.7, 0x15191c, .75, .02);
    }
    const D = t1 - t0, N = round(D / 10); for (let j = 1; j < N; j++) { const t = t0 + .25 + (D - .5) * j / N; K.place(`t${n}-${j}`, m, t, 45).at(m, t).paint({ d: .4 }); const q = [-.33, -.16, 0, .16, .33].map(v => v * w), P = [[-w / 2, eave - .1, 0], ...q.map(x => [x, under(x) - .08, 0]), [w / 2, eave - .1, 0]]; K.tube(P, .045, BEAM, 4); q.forEach((x, k) => { K.tube([[x, eave - .12, 0], [x, under(x) - .08, 0]], .025, BEAM, 3); K.tube([[P[k][0], k ? eave - .12 : eave - .1, 0], [x, under(x) - .08, 0]], .02, BEAM, 3); }); for (const x of [-w * .28, w * .24]) K.tube([[x, eave - .25, -5], [x, eave - .25, 5]], .03, x < 0 ? 0x8b4a3c : 0x9aa09c, 5); }
    if (n % 6 === 5) yield;
  }
  // ---- the lane of the vegetable stands
  for (const [s, t, r, q] of UMBRELLAS) { K.place('u' + s.toFixed(1), s, t, 85).at(s, t, q * 5); parasol(K, r, 2.62 + q * .3, q); K.stain(0, 0, r * 2.3, r * 2.3, 0x0a0b0d, .42, .017); }
  yield;
  for (const [i, [s, t, a, kind, cage]] of PARKED.entries()) { K.place('p' + i, s, t, 70).at(s, t, a); if (kind === 'lift') { forklift(K, [0xc8501e, 0xc99418, 0x3f7a58][i % 3], String(i + 5)); K.stain(0, .2, 1.9, 3.2, 0x0b0c0d, .5); } else ecart(K, cage, rnd(i, 3)); }
  for (const [i, [s, t, a, q]] of carts.entries()) { K.place('c' + i, s, t, 60).at(s, t, a); ecart(K, q > .7, q); }
  for (let i = 0; i < 15; i++) { const s = -196 + i * 27.6 + rnd(i, 4) * 3, t = i % 2 ? 101.6 : 119.2; if (abs(s + 114) < 7 || abs(s - 126) < 7 || s > -36 && s < -22) continue; K.place('j' + i, s, t, 40).at(s, t, rnd(i, 5) * 6); jack(K, rnd(i, 6)); }
  yield;
  // ---- the big hall: beams, pipes, fans and banners over the dock
  const { s0, s1, t0, t1, bay, quay: dock, soffit: so, floor: f } = HALL;
  for (let i = 0; i < 35; i++) for (const side of [0, 1]) {
    const s = s0 + .7 + i * (s1 - s0 - 1.4) / 35 + bay / 2, t = side ? t1 - dock / 2 : t0 + dock / 2; K.place(`d${i}-${side}`, s, t, 80).at(s, t, side ? 0 : PI).paint({ d: .7 });
    K.block(0x656a66, -bay / 2, so - .5, 0, .42, .5, dock, .02); for (const [z, y, r, c] of [[-2.4, .34, .07, 0x9b4a3a], [-2.1, .3, .045, 0xa9aeab], [1.2, .42, .14, 0x6a716e], [2.6, .3, .04, 0x55605b]]) K.tube([[-bay / 2, so - y - .25, z], [bay / 2 + .02, so - y - .25, z]], r, c, r > .1 ? 9 : 6); K.quad([[-bay / 2, so - .52, -1.5], [-bay / 2, so - .52, -1.1], [bay / 2, so - .52, -1.1], [bay / 2, so - .52, -1.5]], 0x767d7a, { back: true });
    K.stain((rnd(i, side) - .5) * 6, 1, 7, 5, 0x0c0d0e, .5, .014); K.stain((rnd(i, side + 3) - .5) * 8, dock / 2 + 3.4, 3.2, 1.6, 0x12171a, .3, .02); if (i % 8 === 7) yield;
  }
  K.place('auction', (f.s0 + f.s1) / 2, (f.t0 + f.t1) / 2, 75).paint({ d: .6 }); const up = HALL.top - .9; for (let i = 1; i < 6; i++) { K.at(f.s0 + i * (f.s1 - f.s0) / 6, (f.t0 + f.t1) / 2).block(0x656a66, 0, up - .7, 0, .4, .7, f.t1 - f.t0, .02); }
  for (const t of [f.t0 + 18, f.t0 + 37]) K.at((f.s0 + f.s1) / 2, t).block(0x656a66, 0, up - .85, 0, f.s1 - f.s0, .85, .44, .02); for (const [t, r, c] of [[6, .06, 0x9b4a3a], [12, .2, 0xa9b0ae], [24, .06, 0x55605b], [31, .2, 0xa9b0ae], [44, .06, 0x9b4a3a]]) K.at((f.s0 + f.s1) / 2, f.t0 + t).tube([[-(f.s1 - f.s0) / 2, up - 1.1, 0], [(f.s1 - f.s0) / 2, up - 1.1, 0]], r, c, r > .1 ? 10 : 6);
  const A = [f.s0 + 6 + 4 * 7.8, f.t0 + 13]; K.at(...A); auctionCart(K);
  yield;
  // ---- Garak Mall, ground floor
  const M = MALL, y1 = M.ceil; K.place('mall', (M.s0 + M.s1) / 2, (M.t0 + M.t1) / 2, 105).at((M.s0 + M.s1) / 2, (M.t0 + M.t1) / 2).paint({ d: .3 }); const W = M.s1 - M.s0, T = M.t1 - M.t0; K.quad([[-W / 2, y1 - .02, -T / 2], [W / 2, y1 - .02, -T / 2], [W / 2, y1 - .02, T / 2], [-W / 2, y1 - .02, T / 2]], 0x17191a);
  for (const [z, [a, b]] of M.doors.entries()) {
    const c = (a + b) / 2, L0 = 235.5, L1 = M.s1 - .4, m = (L0 + L1) / 2, l = L1 - L0;
    // the ground: worn concrete, wet in the fish lane, a drain along both sides
    K.at((M.s0 + M.s1) / 2, c).paint({ d: .8, g: 5 }).sheet(4, 1, (u, v) => [(u - .5) * W, .024, (.5 - v) * T / 3], [0xb5a79f, 0x9fa39d, 0xb3aca0][z]); for (let k = 0; k < 9; k++) K.stain((k / 8 - .5) * 36 + rnd(k, z) * 3, (rnd(k, z + 3) - .5) * 5, 3 + rnd(k, 5) * 3, 1.6 + rnd(k, 8) * 1.6, z === 1 ? 0x2e3a3c : 0x3a3532, z === 1 ? .26 : .14, .03); if (z === 1) for (const e of [-2.75, 2.75]) K.at(m, c + e).paint({ d: .5 }).quad([[-l / 2, .032, .11], [l / 2, .032, .11], [l / 2, .032, -.11], [-l / 2, .032, -.11]], 0x3b4244);
    // under the black ceiling: ducts, pipes, the line of light, spots on their rails
    K.at(m, c).paint({ d: .3, g: 0 }); for (const [e, h, r, col] of [[-3.1, .55, .2, 0x7f8789], [2.4, .35, .06, 0xa23a2c], [2.7, .3, .045, 0xb08a45], [-1.6, .3, .05, 0x8c9496], [1.4, .24, .035, 0x9aa09f]]) K.tube([[-l / 2, y1 - h, e], [l / 2, y1 - h, e]], r, col, r > .1 ? 12 : 6); for (let k = 0; k < 12; k++) K.tube([[-l / 2 + (k + .5) * l / 12, y1 - .16, -6.5], [-l / 2 + (k + .5) * l / 12, y1 - .16, 6.5]], .035, 0x3a3f41, 4);
    K.block(0x33383a, 0, y1 - .52, 0, l, .07, .16, .01).paint({ g: 3, d: 0 }).block(0xf6f8ff, 0, y1 - .56, 0, l, .04, .1, .004); for (let k = 0; k < 10; k++) for (const e of [-2.5, 2.5]) K.paint({ d: .2 }).on(-l / 2 + 1.5 + k * 3.7, y1 - .95, e, 0, q => { q.tube([[0, .7, 0], [0, .1, 0]], .012, 0x2a2d2f, 4); q.tube([[0, .12, 0], [0, -.03, e < 0 ? -.13 : .13]], [.045, .07], 0xd3d7d6, 8).paint({ g: 3, d: 0 }).tube([[0, -.03, e < 0 ? -.13 : .13], [0, -.04, e < 0 ? -.138 : .138]], .058, z === 0 ? 0xffd9e2 : 0xfff2dc, 8, true); });
    for (const e of [-2.5, 2.5]) K.paint({ d: .2 }).tube([[-l / 2, y1 - .25, e], [l / 2, y1 - .25, e]], .03, 0x43494b, 4);
    // walls between the shops and behind them
    for (const side of [-1, 1]) { K.at(255.5, c + side * 7, side < 0 ? 0 : PI).paint({ d: .35, g: 5 }).quad([[-16.6, 0, .02], [16.6, 0, .02], [16.6, 2.6, .02], [-16.6, 2.6, .02]], [0xe4dedb, 0xcfd9dc, 0xd9d2c3][z]).paint({ d: .3 }).quad([[-16.6, 2.6, .02], [16.6, 2.6, .02], [16.6, y1, .02], [-16.6, y1, .02]], 0x2b2f31);
      // the end of the wall by the entrance: a rail against trolleys, the notice board, a fire hose box, empty foam boxes
      K.at(237.3, c + side * 7, side < 0 ? 0 : PI).paint({ d: .3, g: 5 }).block(0x2f3436, 0, 0, .05, 3.4, .14, .05, .01).block(0x7b8587, 0, .72, .07, 3.4, .12, .06, .02).block(0x9a7a4c, -.35, 1.2, .05, 1.5, 1.0, .05, .01).block(0xb52a24, 1.15, 1.0, .1, .62, .78, .2, .015); for (let k = 0; k < 7; k++) K.quad([[-1.0 + (k % 4) * .34, 1.28 + (k > 3 ? 0 : .44), .082], [-.74 + (k % 4) * .34, 1.28 + (k > 3 ? 0 : .44), .082], [-.74 + (k % 4) * .34, 1.64 + (k > 3 ? 0 : .44), .082], [-1.0 + (k % 4) * .34, 1.64 + (k > 3 ? 0 : .44), .082]], [0xf4f2ea, 0xe9ecf0, 0xf3e6b0, 0xdfeadd][k % 4]); K.text(ink, '소화전', 1.15, 1.42, .206, .17, 0xffffff);
      for (let k = 0; k < 9; k++) K.paint({ d: .15, g: 5 }).block(0xeceeec, -1.3 + floor(k / 4) * .68 + rnd(k, z) * .03, (k % 4) * .3, .5, .62, .29, .42, .025);
      yield; }
    const names = [['축산물', 0xb7141f, 0xffffff], ['수산물', 0xf3f4f1, 0x1f4f9e], ['건어물', 0x6d4520, 0xffffff]][z]; for (const s of [237.2, 256]) K.at(s, c, PI / 2, 3.0), laneBoard(K, ink, ...names);
    K.at(M.s1 - .12, c, -PI / 2).paint({ d: .35, g: 5 }).quad([[-3.3, 0, .02], [3.3, 0, .02], [3.3, y1, .02], [-3.3, y1, .02]], 0xc9cbc6).paint({ d: .3 }).block(0x8d9698, 0, 0, .06, 1.9, 2.15, .08, .02).tube([[-.1, .95, .16], [-.1, 1.2, .16]], .015, 0xd9dcdc, 5).tube([[.1, .95, .16], [.1, 1.2, .16]], .015, 0xd9dcdc, 5).paint({ g: 3, d: 0 }).quad([[-.5, 2.3, .06], [.5, 2.3, .06], [.5, 2.62, .06], [-.5, 2.62, .06]], 0x0f8a4a).text(ink, '비상구', 0, 2.46, .066, .26, 0xffffff);
  }
  // the shops, each by itself: from one lane those of the next are hidden behind the walls
  for (const [z, [a, b]] of M.doors.entries()) { const c = (a + b) / 2; for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) { const s = 241.4 + i * 4.7, q = rnd(i, z * 7 + side), no = String(i * 2 + (side > 0 ? 2 : 1)); K.place(`m${z}${side}${i}`, s, c + side * 4, 44, 2.4); K.at(s, c + side * 4, side < 0 ? 0 : PI); (z === 0 ? butcher : z === 1 ? fishmonger : grocer)(K, ink, i + (side > 0 ? 3 : 0), no, q, SHOPS[z][i + (side > 0 ? 7 : 0)], z === 2 && i > 3); K.paint({ d: .3, g: 5 }).block([0xd9d3cf, 0xc3d0d4, 0xcfc6b4][z], 2.33, 0, -1.5, .1, 2.5, 3, .01); }
  } yield; }
  K.paint();
}
