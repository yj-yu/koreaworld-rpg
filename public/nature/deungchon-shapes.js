// What only 힐스테이트 등촌역 (Deungchon 1) has: the flat gates over its two entrances, the doors of the blocks, tall pines. All else comes from imun-shapes.js.
//   The gates stood as bare steel frames in the road view of July 2026 (scripts/deungchon-estate/ground.py): place and outline follow them, cladding, lettering and doors are estimates.
import { tint, UNWORN } from './kit.js';
import { REACH as COMMON, SHAPES as SHARED, builder, season } from './imun-shapes.js';
const { cos, max, min, PI, sin } = Math;
const WHITE = [.86, .86, .84], STONE = [.70, .655, .58], BRONZE = [.30, .255, .215], IRON = [.17, .175, .18], WARM = [1, .88, .66], PANE = [.24, .29, .32], GOLD = [.84, .66, .34], RED = [.72, .17, .14];
export { season };
export const REACH = { ...COMMON, portal: 13.5, porch: 3.4, pine: 3 };

const SHAPES = {
  ...SHARED,
  // a long flat beam on piers, dark below and light above; size: length, 1 = with a booth and barriers for the cars that go down to the garage
  *portal(K, s, { text }) {
    const { f, n } = K, [L, cars] = s.size, w = L / 2, foot = max(K.g(-w, 0), K.g(0, 0), K.g(w, 0)), y = foot + 4.7, t = 1.05, d = 1.7;
    f.box(0, y, 0, L, t, d * 2, BRONZE, { bottom: true }); f.box(0, y + t, 0, L + .3, .14, d * 2 + .3, WHITE, { bottom: true });
    for (const e of [-1, 1]) { f.box(0, y - .002, e * (d + .01), L + .04, .1, .05, GOLD); for (let x = -w + 1.5; x < w; x += 1.5) n.box(x, y + .12, e * (d + .01), .03, t - .14, .03, tint(BRONZE, .6)); }
    f.mark(0, .8); for (const z of [-.8, .8]) f.box(0, y - .03, z, L - 2, .03, .12, WARM, { bottom: true }); f.mark(0, UNWORN); yield;
    for (const x of cars ? [-w + .55, w - .55, -w * .42] : [-w + .5, w - .5]) for (const z of [-d + .4, d - .4]) { const g = K.g(x, z) - .3; f.box(x, g, z, x === -w * .42 ? .5 : .9, y - g, .7, STONE); n.box(x, K.g(x, z) - .1, z, .98, .35, .78, tint(STONE, .7)); K.block(x, z, .5, y); }
    if (cars) {
      // a wall of stone with the door of the guard's room, then the two lanes
      const x = -w * .42 + 1.9, g = K.g(x, 0); f.box(x, g - .2, 0, 2.4, 2.9, 2.1, STONE); f.box(x, g + 2.7, 0, 2.7, .14, 2.4, IRON, { bottom: true });
      n.mark(0, .45); for (const e of [-1, 1]) n.box(x, g + 1, e * 1.06, 1.9, 1.3, .02, PANE); n.box(x + 1.21, g + 1, 0, .02, 1.3, 1.6, PANE); n.mark(0, UNWORN); for (const e of [-.6, .6]) K.block(x + e, 0, .8, 2.9);
      for (const e of [0, 1]) { const u = x + 1.9 + e * 7.2, k = e ? -1 : 1, z = e ? .9 : -.9, h = K.g(u, z); n.box(u, h - .05, z, .34, 1.05, .34, WHITE, { top: IRON }); n.bar([u, h + .86, z], [u + k * 3.3, h + .9, z], .045, .035, 6, WHITE, 1); for (let i = 0; i < 4; i++) n.bar([u + k * (.5 + i * .8), h + .867, z], [u + k * (.85 + i * .8), h + .872, z], .05, .05, 6, RED); K.block(u, z, .25, 1); }
    }
    const name = '힐스테이트 등촌역'; for (const k of [1, -1]) { const p = K.w(cars ? w * .3 : 0, k * (d + .05)); text(name, p[0], p[1], sin(K.yaw) * k, cos(K.yaw) * k, cars ? 3 : 2.5, K.y + y + .22, .62, GOLD); }
  },
  // door of a block: stone piers, glass and a canopy. Its middle stands on the wall, +z looks out
  porch(K) {
    const { f, n } = K, g = max(K.g(-1.5, .6), K.g(1.5, .6), K.g(0, 2)), lo = min(K.g(-2, .3), K.g(2, .3)) - .2;
    f.box(0, lo, .32, 4.6, g + 3.1 - lo, .5, tint(STONE, .9)); f.box(0, g + 2.95, 1.25, 4.9, .28, 2.5, WHITE, { bottom: true });
    for (const e of [-1, 1]) { f.box(e * 2.1, lo, 1.2, .42, g + 2.95 - lo, 2, STONE); K.block(e * 2.1, .8, .3, 3); K.block(e * 2.1, 1.7, .3, 3); }
    f.mark(0, .3); f.quad([-1.5, g + .02, .59], [1.5, g + .02, .59], [1.5, g + 2.5, .59], [-1.5, g + 2.5, .59], [.44, .47, .46]); f.mark(0, UNWORN);
    for (const x of [-1.5, -.75, 0, .75, 1.5]) n.box(x, g, .61, .06, 2.5, .06, IRON); n.box(0, g + 2.2, .61, 3, .06, .06, IRON); n.box(0, g + 2.5, .61, 3.1, .07, .08, IRON);
    n.box(1.12, g + .95, .66, .03, .5, .05, WHITE); n.box(1.72, g + 1.1, .6, .2, .34, .06, IRON); n.mark(0, .8); n.box(0, g + 2.92, 1.4, 1.5, .03, .14, WARM, { bottom: true }); n.mark(0, UNWORN);
    f.box(0, lo, 1.25, 3.8, g + .03 - lo, 1.7, tint(STONE, .82));
  },
  // a tall pine held by three poles, as they are in the first years
  pine(K, s, { crown }) {
    const { n } = K, h = s.size[0], lean = [.026 * h, .014 * h].map(v => v * 1.7 / h); crown('pine', K.x, K.y - .05, K.z, h, .95 + (s.seed % 5) * .05, s.seed * 1.7, 0, 0);
    for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI + s.seed, x = cos(a) * 1.05, z = sin(a) * 1.05; n.bar([x, K.g(x, z) - .1, z], [lean[0] + cos(a) * .1, 1.75, lean[1] + sin(a) * .1], .04, .04, 5, [.50, .40, .29]); } K.block(0, 0, .25, 4);
  },
};
export const build = builder(SHAPES);
export const KINDS = Object.keys(SHAPES);
