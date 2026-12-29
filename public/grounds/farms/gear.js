// What stands between the greenhouses: tank for the drip lines, heater with its fuel, crates, rolls of film and hoops, the roof where one comes to pick strawberries.
// All are drawn with a hand of ../../countryside/works/ground.js. ESTIMATED: sizes, colours, that they stand there. No name or price is on anything.
import { hash, tint } from '../../nature/kit.js';
import { CONCRETE, DARK, STEEL, WHITE, field, prism } from '../../countryside/town/forms.js';
import { gable } from '../../countryside/field/parts.js';
import { lathe } from '../../countryside/yard/parts.js';

const TANKS = [[.2, .34, .55], [.78, .73, .5], [.24, .3, .28]];
const CRATES = [[.72, .3, .18], [.2, .42, .3], [.76, .65, .22]];
const PIPE = [.62, .64, .64];
export const PICKING = day => day >= 350 || day < 150;

export function* tank(h) {
  const { far, near, look, drop } = h;
  const colour = TANKS[look % 3];
  const [r, high] = [1.1, 1.9 + (look >> 2) * .1];
  far.box(0, -drop, 0, 2.5, drop + .12, 2.5, CONCRETE);
  lathe(far, 0, .12, 0, [[r, 0], [r, high], [r * .4, high + .22], [r * .4, high + .3], [0, high + .3]], 10, colour);
  yield;
  for (let y = .5; y < high; y += .45) near.bar([0, y, 0], [0, y + .06, 0], r + .02, r + .02, 10, tint(colour, .85));
  near.bar([0, .3, r - .05], [0, .3, r + .22], .04, .04, 5, PIPE);
  near.bar([0, .3, r + .2], [0, -.1, r + .2], .04, .04, 5, PIPE);
  near.bar([-.08, .4, r + .12], [.08, .4, r + .12], .02, .02, 4, [.7, .16, .12]);
  h.solid(0, 0, r, high);
}

export function* heater(h) {
  const { far, near, look, drop } = h;
  const wall = [[.72, .73, .7], [.5, .57, .52], [.62, .6, .55]][look % 3];
  far.box(-1.1, -drop, 0, 2.7, drop + 2.1, 2.2, wall);
  gable(far, -1.1, 2.1, 0, 2.7, 2.2, .35, .15, [.36, .42, .46], tint(wall, .7));
  for (const e of [-1, 1]) far.tri(...(e > 0 ? [[-2.45, 2.1, 1.1], [.25, 2.1, 1.1], [-1.1, 2.45, 1.1]] : [[.25, 2.1, -1.1], [-2.45, 2.1, -1.1], [-1.1, 2.45, -1.1]]), wall);
  far.bar([-1.9, 2, -.5], [-1.9, 3.5, -.5], .11, .11, 6, STEEL, 1); // flue
  yield;
  // the fuel lies in a drum on legs within a low wall that would hold it
  far.bar([.95, 1.25, 0], [2.45, 1.25, 0], .52, .52, 9, look & 4 ? [.75, .74, .68] : [.43, .5, .48], 2);
  for (const u of [1.2, 2.2]) far.box(u, -drop, 0, .1, drop + .8, .8, STEEL);
  far.box(1.7, -drop, 0, 1.75, drop + .28, 1.6, CONCRETE);
  yield;
  field(near, -1.3, 0, 1.14, .95, 1.8, tint(wall, .7));
  field(near, -.35, 1.1, 1.14, .5, .5, DARK);
  near.bar([-1.9, 3.5, -.5], [-1.9, 3.6, -.5], .2, .05, 6, tint(STEEL, .8), 1);
  near.bar([.95, .8, .1], [.2, .8, .1], .03, .03, 4, DARK);
  near.box(1.7, 1.76, 0, .2, .14, .2, STEEL);
  h.block(-1.1, 0, 2.7, 2.2, 2.3);
  h.block(1.7, 0, 1.75, 1.6, 1.8);
}

/** Crates of plastic in stacks, more of them while there is something to pick */
export function* crates(h) {
  const { far, near, seed, look } = h;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 2; j++) {
      const n = Math.floor(6 * hash(seed, i, 441 + j));
      if (!n) continue;
      const [x, z] = [(i - 1.5) * .62, (j - .5) * .46];
      const colour = tint(CRATES[(look + (i > 2)) % 3], .85 + .2 * hash(seed, i, 443));
      far.box(x, 0, z, .56, n * .3, .4, colour);
      for (let k = 1; k <= n; k++) {
        near.box(x, k * .3 - .05, z, .6, .04, .44, tint(colour, 1.15), { bottom: true });
        near.box(x, k * .3 - .2, z + .2, .3, .07, .02, tint(colour, .5));
      }
    }
    yield;
  }
  h.block(0, 0, 2.4, .9, 1.2);
}

export function* rolls(h) {
  const { far, near, look, drop } = h;
  for (const x of [-1.1, 1.1]) far.box(x, -drop, 0, .12, drop + .16, 1.5, [.45, .36, .26]);
  const skins = [[.72, .76, .76], [.25, .26, .27], [.7, .73, .72]];
  for (const [k, [z, y]] of [[-.42, .36], [0, .36], [.42, .36], [-.21, .72], [.21, .72]].entries()) {
    if (k > 2 + look % 3) break;
    far.bar([-1.3, y, z], [1.3, y, z], .2, .2, 7, skins[(k + look) % 3], 2);
    for (const e of [-1, 1]) near.bar([e * 1.28, y, z], [e * 1.31, y, z], .05, .05, 6, DARK, 2);
  }
  yield;
  for (let k = 0; k < 7; k++) near.bar([-1.75, .06 + .05 * (k % 2), .62 + .05 * k], [1.75, .06 + .05 * (k % 2), .62 + .05 * k], .024, .024, 4, PIPE, 2);
  h.block(0, 0, 2.7, 1.2, .9);
}

/** An open pavilion of pipes with tables: here the baskets are handed out and weighed in the season. Without any lettering */
export function* stall(h, env) {
  const { far, near, look, drop } = h;
  const cloth = [[.72, .3, .27], [.33, .47, .36], [.75, .73, .68]][look % 3];
  for (const x of [-3, 3]) for (const z of [-1.8, 1.8]) far.bar([x, -drop, z], [x, 2.3, z], .05, .05, 5, STEEL);
  gable(far, 0, 2.3, 0, 6.2, 3.8, .9, .2, cloth, tint(cloth, .7));
  yield;
  for (const x of [-1.6, 1.6]) {
    far.box(x, .7, 0, 2.2, .05, .75, [.62, .52, .38], { bottom: true });
    for (const e of [-1, 1]) for (const z of [-.3, .3]) near.bar([x + e, -drop, z], [x + e, .7, z], .025, .025, 4, STEEL);
  }
  if (PICKING(env.day) && env.hour >= 9 && env.hour < 18) {
    for (let k = 0; k < 9; k++) {
      const x = -2.4 + .6 * k;
      const z = .16 * (k % 3 - 1);
      near.box(x, .75, z, .3, .1, .2, WHITE, { bottom: false });
      near.rock(x, .85, z, .13, .05, .08, [.75, .1, .09], { seed: k + 1, sides: 6, rows: 1, rough: .2, sunk: .3 });
      if (k % 3 === 2) yield;
    }
    far.box(2.3, .75, -.1, .35, .3, .3, [.3, .33, .35]); // the scales
  }
  prism(near, [[1.75, 2.2], [1.85, 2.2], [1.85, 2.5], [1.75, 2.5]], -2.4, 2.4, tint(cloth, 1.2));
  for (const x of [-3, 3]) for (const z of [-1.8, 1.8]) h.solid(x, z, .1, 2.3);
  h.block(0, 0, 5.4, .8, .8);
}
