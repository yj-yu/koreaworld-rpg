// What stands at the edge of an allotment: a hut for tools, a tank or tub for water, a board without words, a bin for compost.
// ESTIMATED: all of it, the map only has the outline.
import { hash, tint } from '../../nature/kit.js';
import { DARK, STEEL, WOOD, gable, gableEnds, panel } from '../../countryside/field/parts.js';
import { strip } from '../barriers/lay.js';

const WALLS = [[.78, .78, .74], [.55, .6, .52], [.6, .48, .36]];
const ROOFS = [[.3, .4, .52], [.45, .27, .22], [.36, .38, .38]];
const BLUE = [.2, .36, .55];

/** Highest and lowest ground under a rectangle in the middle of the site */
function level(f, w, d) {
  const all = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([a, b]) => f.ground(a * w / 2, b * d / 2));
  return [Math.max(...all), Math.min(...all)];
}

export function* shed(site, f, env, { far, near, solid }) {
  const [w, d, h] = [2.6, 2, 2];
  const [y, low] = level(f, w, d);
  if (y - low > .8) return;
  const wall = WALLS[site.look % WALLS.length];
  for (const S of [far, near]) f.put(S, 0, 0, Math.PI / 2, y - f.ground(0, 0));
  far.box(0, low - y - .1, 0, d, h + y - low + .1, w, wall);
  gable(far, 0, h, 0, d, w, .45, .18, ROOFS[site.look % ROOFS.length], tint(wall, .7));
  gableEnds(far, 0, h, 0, d, w, .45, wall);
  panel(near, 1, d / 2 + .04, -.3, .05, .8, 1.75, tint(wall, .72));
  panel(near, 1, d / 2 + .05, -.02, .85, .05, .16, DARK);
  panel(near, 1, d / 2 + .04, .75, 1.05, .55, .5, [.26, .32, .35]);
  // tools lean beside the door
  for (let k = 0; k < 2; k++) near.bar([d / 2 + .3, low - y, .3 - .18 * k], [d / 2 + .05, 1.35, .32 - .2 * k], .016, .016, 4, WOOD);
  yield;
  for (const u of [-.75, 0, .75]) {
    const [x, z] = f.world(u, 0);
    solid(x, z, .85, y + h);
  }
}

export function* butt(site, f, env, { far, near, solid }) {
  for (const S of [far, near]) f.put(S, 0, 0);
  if (site.look % 2) {
    far.bar([0, -.05, 0], [0, .92, 0], .3, .3, 9, BLUE, 1); // a 200 litre drum, 58 cm across
    far.bar([0, .3, 0], [0, .33, 0], .31, .31, 9, tint(BLUE, .8), 1);
    near.bar([0, .925, 0], [0, .935, 0], .26, .26, 9, [.17, .22, .24], 1);
    near.bar([.28, .15, .1], [.42, .13, .14], .02, .02, 5, STEEL, 1);
  } else {
    far.bar([0, -.05, 0], [0, .48, 0], .4, .46, 10, [.42, .19, .15], 1); // the wide red rubber tub of every kitchen garden
    near.bar([0, .485, 0], [0, .49, 0], .4, .4, 10, [.2, .26, .27], 1);
  }
  near.box(.62, 0, -.2, .2, .24, .13, [.3, .5, .32], { taper: .85 }); // watering can
  near.bar([.72, .06, -.2], [.92, .3, -.2], .015, .012, 4, [.3, .5, .32]);
  const [x, z] = f.world(0, 0);
  solid(x, z, .42, f.ground(0, 0) + .8);
}

export function* board(site, f, env, { far, near, solid }) {
  for (const S of [far, near]) f.put(S, 0, 0);
  const wood = tint(WOOD, .95 + .2 * hash(site.seed, 1, 131));
  for (const u of [-.42, .42]) far.bar([u, -.25, 0], [u, 1.45, 0], .04, .04, 5, wood, 1);
  far.box(0, .75, .02, 1.05, .6, .05, tint(wood, 1.2), { bottom: true });
  strip(near, [-.5, 1.38, .02], [.5, 1.38, .02], .09, [0, 0, 1], tint(wood, .8));
  const [x, z] = f.world(0, 0);
  solid(x, z, .45, f.ground(0, 0) + 1.3);
}

export function* compost(site, f, env, { far, near, solid }) {
  for (const S of [far, near]) f.put(S, 0, 0);
  for (const e of [-1, 1]) {
    far.box(e * .56, -.15, 0, .06, .85, 1.05, tint(WOOD, .9));
    far.box(0, -.15, e * .5, 1.1, .85, .05, WOOD);
  }
  far.rock(0, .2, 0, .52, .4, .46, [.3, .23, .16], { seed: site.seed, sides: 7, rows: 2, rough: .2, sunk: .4 });
  for (let k = 0; k < 12; k++) near.blade(.8 * (hash(site.seed, k, 132) - .5), .45, .7 * (hash(site.seed, k, 133) - .5), .1, .06, k, .08, tint([.5, .48, .25], .7 + .5 * hash(k, 1, 134)));
  const [x, z] = f.world(0, 0);
  solid(x, z, .6, f.ground(0, 0) + .7);
}
