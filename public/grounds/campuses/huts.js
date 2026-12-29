// Small roofs: the booth of the school keeper, the shelter of the school bus, the shed for sorted waste, the shade of a garden, the outdoor class. ESTIMATED: all of it.
import { tint } from '../../nature/kit.js';
import { field, sideField } from '../../countryside/town/forms.js';
import { frame as place } from '../../nature/play-parks.js';
import { pergola } from '../playgrounds/shapes.js';
import { blockRect, level } from '../stand.js';
import { BLUE, CONCRETE, DARK, GLASS, GREEN, STEEL, WHITE, WOOD, YELLOW, pick } from '../standing/colours.js';

const WARM = [.92, .82, .58];
const WALLS = [[.82, .8, .74], [.6, .42, .33], [.72, .75, .76]];

/** 2.2 by 2 m, windows to three sides, a flat roof that reaches over. One is there from morning to night (the keeper of a school) */
export function* booth(site, f, out) {
  const at = level(f, out, 1.1, 1);
  const { far, near, drop } = at;
  const colour = pick(WALLS, site.look);
  far.box(0, -drop, 0, 2.2, drop + 2.35, 2, colour);
  far.box(0, 2.35, 0, 2.7, .16, 2.5, tint(colour, .7), { bottom: true });
  const lit = site.version === 1;
  far.mark(0, lit ? .55 : 0);
  field(far, .25, 1, 1.012, 1.4, .95, lit ? WARM : GLASS);
  for (const e of [-1, 1]) sideField(far, e * 1.112, 1, .1, 1.3, .95, lit ? WARM : GLASS);
  far.mark();
  blockRect(f, out, 0, 0, 2.2, 2, at.high + 2.4);
  yield;
  field(near, -.75, .05, 1.016, .5, 1.95, tint(DARK, 1.6));
  for (const x of [-.45, .25, .95]) near.box(x, .97, 1.02, .05, 1, .03, WHITE, { bottom: true });
  near.box(.25, .93, 1.05, 1.5, .05, .16, WHITE, { bottom: true });
  near.box(-.9, .02, -1.2, .6, .5, .3, WHITE); // air conditioner
}

/** Two posts, a back of glass, a bench */
export function* shelter(site, f, out) {
  const at = level(f, out, 1.6, .7);
  const { far, near, drop } = at;
  const colour = pick([YELLOW, BLUE, tint(GREEN, 1.3)], site.look);
  for (const e of [-1, 1]) far.box(e * 1.45, -drop, -.55, .1, drop + 2.3, .1, DARK);
  far.box(0, 2.3, .05, 3.3, .12, 1.7, colour, { bottom: true });
  far.box(0, .4, -.55, 2.8, 1.5, .03, GLASS, { bottom: true });
  far.box(0, .4, -.28, 2.4, .06, .4, WOOD, { bottom: true });
  blockRect(f, out, 0, -.5, 3, .3, at.high + 2.3);
  yield;
  for (const e of [-1, 0, 1]) near.box(e, -drop, -.28, .06, drop + .4, .3, STEEL);
  near.box(1.75, -drop, .55, .06, drop + 2.4, .06, STEEL);
  near.box(1.75, 1.95, .55, .5, .5, .03, YELLOW, { bottom: true });
  for (const e of [-.7, .7]) near.box(e, .4, -.55, .05, 1.5, .05, DARK, { bottom: true });
}

/** Bays of steel mesh under a slanting roof, one colour of bin each */
export function* shed(site, f, out) {
  const at = level(f, out, 2.4, 1.1);
  const { far, near, drop } = at;
  far.box(0, -drop, 0, 4.9, drop + .1, 2.3, CONCRETE);
  for (const x of [-2.35, 0, 2.35]) for (const z of [-1, 1]) far.box(x, .1, z, .08, 2.1 + z * .14, .08, STEEL);
  const Q = [[-2.6, 2.34, 1.25], [2.6, 2.34, 1.25], [2.6, 2.02, -1.25], [-2.6, 2.02, -1.25]];
  far.quad(...Q, pick([[.42, .5, .54], [.36, .48, .4], [.55, .56, .55]], site.look)).quad(...[...Q].reverse().map(([x, y, z]) => [x, y - .04, z]), tint(STEEL, .6));
  far.box(0, .1, -1.05, 4.7, 1.5, .05, tint(STEEL, .85), { bottom: true });
  const bins = [BLUE, GREEN, YELLOW, [.62, .62, .6]];
  bins.forEach((c, i) => far.box(-1.75 + i * 1.17, .1, -.35, .9, .95, .8, tint(c, .9)));
  blockRect(f, out, 0, -.2, 4.8, 2, at.high + 2.1);
  yield;
  bins.forEach((c, i) => {
    near.box(-1.75 + i * 1.17, 1.05, -.35, .96, .06, .86, tint(c, .7), { bottom: true });
    field(near, -1.75 + i * 1.17, .55, .056, .5, .25, WHITE);
  });
  for (const x of [-1.17, 0, 1.17]) near.box(x, .1, -.4, .04, 1.2, 1.2, STEEL);
}

/** The pergola of the playgrounds, with its benches */
export function* shade(site, f, out, env) {
  const K = place({ f: out.far, n: out.near, x: site.x, z: site.z, yaw: site.yaw, ground: env.H, solid: (...a) => out.solid(...a) }, 0, 0, 0);
  pergola(K, pick([WOOD, [.42, .34, .27], [.52, .43, .33]], site.look));
  yield;
}

/** A class outside: three rows of benches before a board */
export function* classroom(site, f, out) {
  const board = level(f, out, 1.2, .2, 0, 2.2);
  board.far.box(0, .85, 0, 2, 1.05, .06, [.2, .33, .27], { bottom: true });
  for (const e of [-1, 1]) board.far.box(e * .95, -board.drop, 0, .09, board.drop + 2.05, .09, WOOD);
  blockRect(f, out, 0, 2.2, 2.1, .2, board.high + 1.9);
  board.near.box(0, .8, -.06, 1.9, .05, .1, WOOD, { bottom: true });
  yield;
  for (let i = 0; i < 3; i++) {
    for (const e of [-1, 1]) {
      const [u, v] = [e * 1.35, .3 - i * 1.25];
      const at = level(f, out, 1.05, .2, u, v);
      at.far.box(0, .36, 0, 2.1, .08, .34, tint(WOOD, .95 + .05 * i), { bottom: true });
      for (const k of [-.8, .8]) at.far.box(k, -at.drop, 0, .16, at.drop + .36, .26, tint(CONCRETE, .9));
      blockRect(f, out, u, v, 2.1, .34, at.high + .44);
    }
    yield;
  }
}
