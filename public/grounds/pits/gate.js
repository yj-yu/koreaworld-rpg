// What stands at the way in: the weighbridge every lorry drives over, the hut beside it, and a water cannon against dust.
//   ESTIMATED: sizes (a weighbridge for lorries of 50 t is 18 by 3 m), colours. 계량대, weighbridge, is all that is written there.
import { tint } from '../../nature/kit.js';
import { CONCRETE, DARK, GLASS, STEEL, panel } from '../../countryside/works/parts.js';

const YELLOW = [.8, .66, .2];
const HUT = [[.84, .85, .82], [.7, .76, .78], [.78, .74, .64]];

/** Platform along z with a ramp at both ends */
export function* scale(h, env) {
  const { far, near, drop } = h;
  const [w, long, high] = [3, 18, .35];
  far.box(0, -drop, 0, w, drop + high, long, tint(STEEL, .75), { top: tint(STEEL, .85) });
  for (const e of [-1, 1]) {
    const z = e * (long / 2 + 2.9);
    const y = env.H(...h.f.at(0, z)) - h.y;
    const [a, b] = [e * long / 2, z];
    const P = [[-w / 2, high, a], [w / 2, high, a], [w / 2, y, b], [-w / 2, y, b]];
    far.quad(...(e > 0 ? [P[3], P[2], P[1], P[0]] : P), CONCRETE);
    for (const s of [-1, 1]) {
      const side = [[s * w / 2, high, a], [s * w / 2, y, b], [s * w / 2, -drop, a]];
      far.tri(...(s * e > 0 ? side : [side[0], side[2], side[1]]), tint(CONCRETE, .85));
    }
    yield;
  }
  for (const e of [-1, 1]) {
    far.box(e * (w / 2 - .08), high, 0, .12, .16, long, YELLOW);                      // guides for the wheels
    for (let k = 0; k < 6; k++) near.box(0, high, (k - 2.5) * 3 + e * .3, w - .5, .012, .05, tint(STEEL, .55));
    for (const z of [-long / 2, long / 2]) near.bar([e * (w / 2 + .2), -drop, z], [e * (w / 2 + .2), 1.1, z], .06, .06, 6, YELLOW, 1);
  }
}

/** Hut of a container, its window towards +z */
export function* hut(h) {
  const { far, near, look, drop } = h;
  const colour = HUT[look % HUT.length];
  const [w, d, high] = [6, 2.4, 2.6];
  far.box(0, -drop, 0, w, drop + high, d, colour, { top: tint(colour, .75) });
  far.box(0, high, .2, w + .1, .09, d + .5, tint(colour, .6), { bottom: true });
  panel(far, 0, d / 2 + .05, -1.2, 1, 2.4, 1.1, GLASS);
  panel(far, 0, d / 2 + .05, 1.9, .05, .85, 2, tint(colour, .6));
  h.text('계량대', 0, d / 2 + .07, .75, 2.18, .32, [.16, .24, .32]);
  yield;
  for (let k = 0; k < 14; k++) panel(near, 2, d / 2 + .04, (k - 6.5) * .42, .1, .05, high - .2, tint(colour, .85));
  for (const u of [-2.42, -1.2, .02]) panel(near, 0, d / 2 + .09, u, 1, .06, 1.1, tint(colour, .9));
  near.box(1.9, -drop, d / 2 + .5, 1.2, drop + .14, .8, CONCRETE);
  near.box(2.3, 1.3, -d / 2 - .25, .8, .6, .35, [.8, .8, .77], { bottom: true });
  h.block(0, 0, w, d, high);
}

/** Water cannon on a post with its tank and pump */
export function* cannon(h) {
  const { far, near, drop } = h;
  far.box(0, -drop, 0, 1.2, drop + .25, 1.2, CONCRETE);
  far.bar([0, .25, 0], [0, 2.6, 0], .07, .07, 6, [.3, .42, .52]);
  far.bar([-.1, 2.6, -.35], [.1, 3.2, .95], .09, .05, 6, [.6, .3, .2], 2);
  near.bar([-.35, .3, 0], [.35, .3, 0], .16, .16, 8, [.3, .42, .52], 2);
  near.bar([0, 2.55, 0], [0, 2.75, 0], .13, .13, 8, DARK, 1);
  near.bar([-.05, 2.95, .1], [-.3, 2.7, .1], .02, .02, 4, DARK);
  h.solid(0, 0, .6, 2.6);
}
