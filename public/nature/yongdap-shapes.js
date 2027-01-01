// What only 성동자이 리버뷰 (Yongdap-dong) has: the slim portal over its entrances, the cloth fence that still closes them before people move in, and the rocks of the water garden.
//   Shapes, sizes and places are estimates; the fence follows the one seen along Cheonho-daero in July 2026. All else comes from imun-shapes.js.
import { hash, mix, tint, UNWORN } from './kit.js';
import { REACH as COMMON, SHAPES as SHARED, builder, lump, season } from './imun-shapes.js';
const { cos, max, PI, round, sin } = Math;
const WHITE = [.86, .86, .84], SAND = [.70, .635, .53], BRONZE = [.30, .255, .21], IRON = [.17, .175, .18], GREY = [.60, .61, .62], WARM = [1, .88, .66], DIM = [.34, .385, .41], NAVY = [.12, .19, .42], STONE = [.60, .595, .57];
export { season };
export const REACH = { ...COMMON, portal: 13, shut: 4.5, rock: 6, unlet: 19 };

const SHAPES = {
  ...SHARED,
  // a long flat roof of bronze on a broad stone wall and two thin frames, the name on the wall, lit from under the roof
  *portal(K, s, { text }) {
    const { f, n } = K, L = s.size[0], w = L / 2, big = L > 21, y = max(K.g(-w, 0), K.g(0, 0), K.g(w, 0)) + 5.1, D = 3.2, wall = big ? 5.6 : 4.2;
    f.box(0, y, 0, L, .55, D, BRONZE, { bottom: true, top: tint(BRONZE, .9) }); n.box(0, y + .2, 0, L + .04, .07, D + .04, [.62, .52, .38]);
    for (let x = -w + .5; x < w - .3; x += 1) n.box(x, y - .07, 0, .12, .07, D - .3, tint(BRONZE, 1.35), { bottom: true });
    n.mark(0, .85); for (const e of [-1, 1]) n.box(0, y - .02, e * (D / 2 - .25), L - 1, .03, .1, WARM, { bottom: true }); n.mark(0, UNWORN);
    yield;
    f.box(0, K.g(0, 0) - .3, 0, wall, y - K.g(0, 0) + .3, 1.1, SAND); for (let h = .75; h < 5; h += .75) n.box(0, h, 0, wall + .015, .018, 1.115, tint(SAND, .66)); for (const e of [-1, 1]) n.box(e * (wall / 2 + .06), K.g(0, 0) - .1, 0, .12, y + .1 - K.g(0, 0), 1.3, BRONZE);
    for (let x = -wall / 2 + .5; x < wall / 2; x += .9) K.block(x, 0, .6, y);
    for (const e of [-1, 1]) { const x = e * (w - .3); for (const z of [-D / 2 + .2, D / 2 - .2]) { const g = K.g(x, z) - .2; f.box(x, g, z, .3, y - g, .3, BRONZE); K.block(x, z, .25, y); } n.box(x, K.g(x, 0) + .0, 0, .1, .5, D - .5, STONE); }
    // barrier and card post on either lane
    for (const e of [-1, 1]) { const x = e * (wall / 2 + .75), z = e * 1.5, g = K.g(x, z); n.box(x, g - .05, z, .34, 1.1, .34, GREY, { top: IRON }); n.bar([x, g + .9, z], [x + e * (w - wall / 2 - 2), g + .93, z], .045, .035, 6, WHITE, 1); for (let k = 0; k < 4; k++) { const q = x + e * (.7 + k * 1.1); n.bar([q, g + .905, z], [q + e * .4, g + .907, z], .05, .05, 6, [.72, .17, .14]); } K.block(x, z, .25, 1.1); }
    for (const k of [1, -1]) { const p = K.w(0, k * .58); text('성동자이 리버뷰', p[0], p[1], sin(K.yaw) * k, cos(K.yaw) * k, wall - .8, K.y + 3.1, .62, [.95, .92, .84]); }
  },
  // panels of cloth on steel pipes, white above and navy below with a wave between, on feet of concrete
  shut(K, s) {
    const { f, n } = K, L = s.size[0], N = max(1, round(L / 2)), d = L / N, both = (a, b, c, e, col) => { f.quad(a, b, c, e, col); f.quad(e, c, b, a, tint(col, .84)); };
    for (let i = 0; i <= N; i++) { const x = -L / 2 + i * d, g = K.g(x, 0); n.bar([x, g, 0], [x, g + 1.85, 0], .025, .025, 5, GREY, 1); n.box(x, g - .02, 0, .22, .14, .6, STONE); }
    for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) {
      const a = -L / 2 + (i + k / 4) * d, b = a + d / 4, q = x => K.g(x, 0) + .72 + .1 * sin(x * 3.1), P = (x, y) => [x, y, .03];
      both(P(a, K.g(a, 0) + .12), P(b, K.g(b, 0) + .12), P(b, q(b)), P(a, q(a)), NAVY); both(P(a, q(a)), P(b, q(b)), P(b, K.g(b, 0) + 1.78), P(a, K.g(a, 0) + 1.78), [.84, .85, .86]);
    }
    for (let x = -L / 2 + .4; x < L / 2; x += .7) K.block(x, 0, .36, 1.8);
  },
  // a row of finished shops nobody has rented yet: glass from the floor to a blank board, dark rooms behind, a double door in every second bay
  unlet(K, s) {
    const { f, n } = K, L = s.size[0], N = max(1, round(L / 4)), d = L / N, top = max(K.g(-L / 2, 0), K.g(0, 0), K.g(L / 2, 0)) + 3.3;
    for (let i = 0; i < N; i++) { const a = -L / 2 + i * d, b = a + d; f.quad([a, K.g(a, 0) - .1, .02], [b, K.g(b, 0) - .1, .02], [b, top, .02], [a, top, .02], tint(DIM, .9 + hash(i, 5) * .25)); n.box((a + b) / 2, K.g((a + b) / 2, 0) + 2.45, .05, d, .06, .07, IRON); if (i % 2) for (const e of [-.95, 0, .95]) n.box((a + b) / 2 + e, K.g((a + b) / 2, 0) - .05, .06, .06, 2.5, .06, GREY); }
    for (let i = 0; i <= N; i++) { const x = -L / 2 + i * d, g = K.g(x, 0) - .1; f.box(x, g, .06, .22, top - g, .2, IRON); }
    f.box(0, top, .14, L, .7, .4, BRONZE, { bottom: true });
  },
  // flat grey rocks in three steps with shrubs between them
  *rock(K, s) {
    const { f } = K, l = s.size[0];
    for (let r = 0; r < 3; r++) { const m = round(l / 1.3) - r * 2; for (let i = 0; i < m; i++) { const k = s.seed * 61 + r * 17 + i, x = ((i + .5) / m - .5) * l * (1 - r * .2), z = -r * .85 + (hash(k, 7) - .5) * .4, big = .7 + hash(k, 4) * .35; f.skin('stone').rock(x, K.g(x, z) + r * .5 - .1, z, big, big * .7, big * .8, mix([.52, .525, .53], [.44, .42, .39], hash(k, 2)), { seed: k, rough: .4, sunk: .3, sides: 7, rows: 3 }).skin(); K.block(x, z, .8, .8 + r * .5); } yield; }
    for (let i = 0; i < 6; i++) { const k = s.seed * 29 + i, x = (hash(k, 1) - .5) * l, z = 1 + hash(k, 2); lump(f, x, K.g(x, z), z, .22 + hash(k, 3) * .25, k); }
  },
};
export const build = builder(SHAPES);
export const KINDS = Object.keys(SHAPES);
