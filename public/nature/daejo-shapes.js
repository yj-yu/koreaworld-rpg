// What only 힐스테이트 메디알레 (Daejo 1) has: the winged gate, the tea house by the rock garden, piled rock with falls, the turning ring, flamingos, vegetable beds, a wide tree.
//   After the words of a press report on the finished estate (scripts/daejo-estate/ground.py); every size and detail is an estimate. All else comes from imun-shapes.js.
import { hash, mix, tint, UNWORN } from './kit.js';
import { REACH as COMMON, SHAPES as SHARED, builder, circle, lump, season, two } from './imun-shapes.js';
const { abs, cos, max, min, PI, round, sin } = Math;
const WHITE = [.86, .86, .84], STONE = [.60, .595, .57], UMBER = [.31, .24, .195], GOLD = [.84, .66, .34], IRON = [.17, .175, .18], TIMBER = [.50, .37, .25], WARM = [1, .88, .66], PANE = [.30, .36, .39], GLASS = [.64, .72, .74], PINK = [.90, .47, .54], STEEL = [.70, .72, .73];
export { season };
export const REACH = { ...COMMON, wing: 13.5, house: 7, rockery: 9, kinetic: 2, flamingo: 5, plots: 4.5, tree: 5 };

const SHAPES = {
  ...SHARED,
  // a wall of dark brown with the name in gold, a lane on either side, and a roof over it all that lifts at both ends like a pair of wings
  *wing(K, s, { text }) {
    const { f, n } = K, w = s.size[0] / 2, N = 18, foot = max(K.g(-w, 0), K.g(0, 0), K.g(w, 0)), Y = x => foot + 4.9 + 1.5 * (abs(x) / w) ** 1.7, D = x => 1.9 - .95 * (abs(x) / w) ** 1.4, H = .55;
    for (let i = 0; i < N; i++) {
      const a = -w + 2 * w * i / N, b = a + 2 * w / N, P = (x, y, e) => [x, Y(x) + y * (1 - .6 * abs(x) / w), e * D(x)], m = i % 2 ? UMBER : tint(UMBER, 1.07);
      f.quad(P(a, H, 1), P(b, H, 1), P(b, H, -1), P(a, H, -1), m); f.quad(P(a, 0, -1), P(b, 0, -1), P(b, 0, 1), P(a, 0, 1), TIMBER);
      f.quad(P(a, 0, 1), P(b, 0, 1), P(b, H, 1), P(a, H, 1), m); f.quad(P(b, 0, -1), P(a, 0, -1), P(a, H, -1), P(b, H, -1), m);
      if (i % 3 === 1) { n.mark(0, .9); n.quad([a, Y(a) - .02, -.09], [b, Y(b) - .02, -.09], [b, Y(b) - .02, .09], [a, Y(a) - .02, .09], WARM); n.mark(0, UNWORN); }
      if (i % 6 === 5) yield;
    }
    for (const e of [-1, 1]) { const x = e * w; f.quad([x, Y(x), -e * D(x)], [x, Y(x), e * D(x)], [x, Y(x) + H * .4, e * D(x)], [x, Y(x) + H * .4, -e * D(x)], UMBER); }
    // the wall: blades of ceramic that step back from the middle
    for (let k = 0; k < 9; k++) { const x = (k - 4) * 1.02, h = Y(x) - K.g(x, 0) + .15, d = 1.05 - abs(k - 4) * .07; f.box(x, K.g(x, 0) - .15, 0, .98, h + .1, d, k % 2 ? UMBER : tint(UMBER, 1.12)); K.block(x, 0, .55, 5); }
    n.mark(0, .75); for (const e of [-1, 1]) n.box(e * 4.68, .3, 0, .03, 4.2, .5, WARM); n.mark(0, UNWORN);
    f.box(0, K.g(0, 0) - .1, 0, 10.4, .32, 2.1, STONE);
    for (const e of [-1, 1]) for (const q of [-.55, .55]) { const x = e * (w - .55); f.bar([x, K.g(x, q) - .1, q], [x - e * .35, Y(x) + .05, q], .12, .09, 8, UMBER); K.block(x, q, .2, 5); }
    // two lanes with barriers, a booth for the guard leaning on the wall
    for (const e of [-1, 1]) { const x = e * 5.45, z = e * 1.7, g = K.g(x, z); n.box(x, g - .05, z, .34, 1.05, .34, [.80, .80, .78], { top: IRON }); n.bar([x, g + .86, z], [x + e * 3.5, g + .9, z], .045, .035, 6, WHITE, 1); for (let k = 0; k < 4; k++) n.bar([x + e * (.6 + k * .85), g + .87, z], [x + e * (.95 + k * .85), g + .875, z], .05, .05, 6, [.72, .17, .14]); K.block(x, z, .25, 1); }
    const name = '힐스테이트 메디알레'; for (const k of [1, -1]) { const p = K.w(0, k * .54); text(name, p[0], p[1], sin(K.yaw) * k, cos(K.yaw) * k, 3.5, K.y + 2.7, .74, GOLD); }
  },
  // two storeys of glass between white slabs, a terrace with a glass rail on the upper one
  *house(K) {
    const { f, n } = K, a = 4.6, b = 3, y = max(K.g(-a, -b), K.g(a, b), K.g(-a, b), K.g(a, -b)), lo = min(K.g(-a, -b), K.g(a, b), K.g(-a, b), K.g(a, -b)), R = (u, v, k) => { const P = []; for (const [x, z, t] of [[u - k, v - k, 0], [k - u, v - k, 1], [k - u, k - v, 2], [u - k, k - v, 3]]) for (let i = 0; i <= 3; i++) { const q = (t + i / 3) * PI / 2; P.push([x + cos(q) * k, z + sin(q) * k]); } return P; };
    f.slab(R(a + .5, b + .5, 1.2), lo - .2, y + .12, STONE);
    const glass = (x0, x1, z0, z1, g, h) => { f.mark(0, .22); for (const [p, q] of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]]) f.quad([p[0], g, p[1]], [q[0], g, q[1]], [q[0], g + h, q[1]], [p[0], g + h, p[1]], mix(PANE, WARM, .18)); f.mark(0, UNWORN);
      for (let i = 0; i <= 4; i++) for (const z of [z0, z1]) n.box(x0 + (x1 - x0) * i / 4, g, z, .07, h, .07, IRON); for (let i = 1; i < 3; i++) for (const x of [x0, x1]) n.box(x, g, z0 + (z1 - z0) * i / 3, .07, h, .07, IRON); };
    glass(-a + .7, a - .7, -b + .6, b - .6, y + .12, 2.9); f.slab(R(a, b, 1.2), y + 3.02, y + 3.34, WHITE, { top: TIMBER }); yield;
    glass(-a + .7, .9, -b + .6, b - .6, y + 3.34, 2.7); f.slab(R(a, b, 1.2), y + 6.04, y + 6.34, WHITE);
    f.slab(R(a - .25, b - .25, 1), y + 6.02, y + 6.05, TIMBER); for (const z of [-b + .5, b - .5]) { f.bar([a - .6, y + 3.3, z], [a - .6, y + 6.05, z], .07, .07, 8, WHITE); f.bar([a - .6, y + .1, z], [a - .6, y + 3.05, z], .07, .07, 8, WHITE); }
    const rail = [[1.1, b - .12], [a - .9, b - .12], [a - .12, b - .9], [a - .12, .9 - b], [a - .9, .12 - b], [1.1, .12 - b]]; rail.slice(1).forEach((q, i) => { const p = rail[i]; two(n, [p[0], y + 3.34, p[1]], [q[0], y + 3.34, q[1]], [q[0], y + 4.4, q[1]], [p[0], y + 4.4, p[1]], GLASS); n.bar([p[0], y + 4.42, p[1]], [q[0], y + 4.42, q[1]], .03, .03, 5, STEEL); });
    // stairs up the side
    for (let i = 0; i < 16; i++) { const x = a - 1 - i * .3, h = y + .12 + (i + 1) * .2; n.box(x, h - .06, b + .55, .32, .06, 1.05, STONE, { bottom: true }); } for (const z of [b + .05, b + 1.06]) n.bar([a - .9, y + .2, z], [a - 5.7, y + 3.3, z], .05, .05, 4, IRON);
    yield;
    for (const [x, z] of [[2.3, -1.2], [2.3, 1.2]]) { n.bar([x, y + 3.34, z], [x, y + 4.05, z], .04, .04, 6, IRON); n.bar([x, y + 4.05, z], [x, y + 4.1, z], .4, .4, 12, WHITE, 1); for (const q of [0, PI]) n.box(x + cos(q) * .75, y + 3.34, z, .4, .43, .4, TIMBER); }
    for (let x = -a + 1.2; x < a; x += 1.5) for (const z of [-1.3, 1.3]) K.block(x, z, 1.1, 6.3);
  },
  // grey rock piled in tiers with water coming down the middle
  *rockery(K, s) {
    const { f, n } = K, l = s.size[0], rows = l > 10 ? 6 : 4;
    for (let r = 0; r < rows; r++) { const m = max(3, round(l / 1.15 * (1 - r / rows * .7))), span = l * (1 - r / rows * .7); for (let i = 0; i < m; i++) { const k = s.seed * 77 + r * 13 + i, x = (i + .5) / m * span - span / 2 + (hash(k, 9) - .5) * .5, big = .72 + hash(k, 4) * .42; f.skin('stone').rock(x, K.g(x, 0) + r * .62 - .1, -.5 - r * .5 + (r > rows - 3 ? (hash(k, 6) - .5) * .8 : 0), big, big * (.75 + hash(k, 5) * .5), big * .85, tint([.50, .505, .51], .82 + hash(k, 2) * .34), { seed: k, rough: .55, sunk: .3, sides: 7, rows: 3 }).skin(); if (r < 2) K.block(x, -.5 - r * .55, .95, 2.2); } yield; }
    const drops = rows - 1, top = rows * .62; if (!season().cold) f.skin('water'); for (let r = 0; r < drops && !season().cold; r++) { const y = top - r * top / drops, z = -.4 - (drops - r) * .5 + .7, w = .45 + r * .14; f.quad([-w - .1, y - top / drops, z + .55], [w + .1, y - top / drops, z + .55], [w, y, z + .1], [-w, y, z + .1], [.76, .81, .82]); } f.skin();
    for (let i = 0; i < 9; i++) { const k = s.seed * 31 + i, x = (hash(k, 1) - .5) * l, z = 1.2 + hash(k, 2) * 1.3; lump(n, x, K.g(x, z), z, .28 + hash(k, 3) * .3, k); }
  },
  // rings of polished metal one within the other, turned out of each other's plane
  kinetic(K) {
    const { f, n } = K, y = K.g(0, 0); n.bar([0, y - .1, 0], [0, y + .28, 0], .75, .7, 16, STONE, 1); f.bar([0, y + .2, 0], [0, y + .75, 0], .09, .06, 8, IRON);
    [[1.42, 0], [1.08, .62], [.74, 1.25], [.4, 1.9]].forEach(([r, t], k) => { const P = i => { const a = i / 24 * 2 * PI; return [cos(a) * r * cos(t), y + 2.15 + sin(a) * r, cos(a) * r * sin(t)]; }; for (let i = 0; i < 24; i++) f.bar(P(i), P(i + 1), .055 - k * .006, .055 - k * .006, 5, k % 2 ? GOLD : STEEL); });
    f.rock(0, y + 2.15, 0, .17, .17, .17, GOLD, { rough: 0, sunk: 0, sides: 10, rows: 3, smooth: true }); K.block(0, 0, .8, 3);
  },
  // tall pink birds of painted steel among the grass
  *flamingo(K, s) {
    const { f, n } = K;
    for (let i = 0; i < s.size[0]; i++) {
      const a = i * 2.4 + .3, d = .6 + 3.4 * Math.sqrt((i + .4) / s.size[0]), x = cos(a) * d, z = sin(a) * d * .7, g = K.g(x, z), t = hash(s.seed, i) * 6.28, h = 1.05 + hash(s.seed, i, 2) * .35, c = tint(PINK, .9 + hash(s.seed, i, 3) * .22), W = (u, y, v) => [x + cos(t) * u + sin(t) * v, g + y, z - sin(t) * u + cos(t) * v], low = i % 3 === 2;
      n.bar(W(.02, 0, .05), W(0, h, .04), .014, .018, 5, tint(c, .8)); if (i % 2) n.bar(W(.02, 0, -.06), W(0, h, -.04), .014, .018, 5, tint(c, .8)); else { n.bar(W(.17, h * .52, -.05), W(0, h, -.04), .014, .018, 5, tint(c, .8)); n.bar(W(.17, h * .52, -.05), W(0, h * .48, -.05), .013, .013, 4, tint(c, .8)); }
      const p = W(0, h + .14, 0); f.rock(p[0], p[1], p[2], .3, .19, .2, c, { rough: .05, sunk: 0, sides: 10, rows: 3, smooth: true }); f.bar(W(-.16, h + .16, 0), W(-.46, h + .06, 0), .13, .02, 7, tint(c, .92), 1);
      const neck = low ? [[.22, .2], [.42, .22], [.5, -.05], [.46, -.38], [.52, -.56]] : [[.2, .2], [.36, .34], [.32, .58], [.24, .78], [.34, .95], [.46, .9]]; for (let k = 0; k + 1 < neck.length; k++) f.bar(W(neck[k][0], h + neck[k][1], 0), W(neck[k + 1][0], h + neck[k + 1][1], 0), .05 - k * .004, .046 - k * .004, 7, c);
      const e = neck.at(-1), q = W(e[0], h + e[1], 0); n.rock(q[0], q[1], q[2], .07, .06, .05, c, { rough: 0, sunk: 0, sides: 8, rows: 2, smooth: true }); n.bar(W(e[0] + .04, h + e[1], 0), W(e[0] + .15, h + e[1] - .1, 0), .032, .008, 6, IRON, 1);
      K.block(x, z, .22, 1.6); if (i % 3 === 2) yield;
    }
  },
  // raised beds of boards with rows of greens, a can and a tap beside them
  plots(K, s) {
    const { f, n } = K, C = season().cold ? [[.33, .31, .18], [.38, .35, .22], [.29, .29, .17]] : [[.25, .40, .14], [.34, .46, .18], [.20, .33, .15]];
    for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * 2.7, z = i < 3 ? -1.5 : 1.5, g = K.g(x, z) - .08; f.box(x, g, z, 2.1, .46, 1.5, TIMBER, { top: [.25, .20, .15] }); for (const e of [-1, 1]) n.box(x + e * 1.07, g, z, .06, .52, 1.56, tint(TIMBER, .85)); f.skin('leaf', { at: [x, .4, z] }); for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { const q = .17 + hash(s.seed, i, r * 4 + k) * .12; f.rock(x - .75 + k * .5, g + .5, z - .48 + r * .48, q, q * (i % 2 ? 1.3 : .7), q, C[i % 3], { seed: i * 20 + r * 4 + k, rough: .3, sunk: .3, sides: 6, rows: 2 }); } f.skin(); for (const e of [-.6, .6]) K.block(x + e, z, .75, .5); }
    n.bar([4.1, -.1, 0], [4.1, .95, 0], .05, .05, 8, STEEL, 1); n.bar([4.1, .85, 0], [3.9, .8, 0], .02, .02, 6, STEEL);
  },
  // the wide tree on the lawn hill, a round seat about its foot
  tree(K, s, { crown }) {
    const { n } = K, O = circle(16, 1.5), I = circle(16, 1.05); crown('zelk', K.x, K.y - .05, K.z, 9.5, 1.15, s.seed % 6, 0, 0);
    for (let i = 0; i < 16; i++) { const j = (i + 1) % 16, p = (q, y) => [q[0], K.g(0, 0) + y, q[1]]; n.quad(p(I[i], .44), p(I[j], .44), p(O[j], .44), p(O[i], .44), TIMBER); n.quad(p(O[j], 0), p(O[i], 0), p(O[i], .44), p(O[j], .44), tint(TIMBER, .8)); if (i % 2) K.block((O[i][0] + I[i][0]) / 2, (O[i][1] + I[i][1]) / 2, .3, .45); } K.block(0, 0, .35, 4);
  },
};
export const build = builder(SHAPES);
export { SHAPES, builder };
export const KINDS = Object.keys(SHAPES);
