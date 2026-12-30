// An eel farm: long low houses under dark insulated film, for eels like warm still water in the dark, and beside them what keeps the water warm and full of air:
//   boiler, tank of liquid oxygen with its evaporator, round tanks of ground water. ESTIMATED: all sizes.
import { hash, tint } from '../../nature/kit.js';
import { panel } from '../field/parts.js';
import { arch, ropes } from './parts.js';

const FILM = [[.17, .19, .2], [.22, .27, .24], [.33, .36, .37]];
const STEEL = [.62, .64, .65];
const DARK = [.12, .13, .14];
const WHITE = [.88, .89, .88];
const CONCRETE = [.62, .61, .57];
const FLUE = [.5, .5, .5];

export function* eelhouse(h, { w, d }, { open, night }) {
  const { far, near, drop, seed } = h;
  const col = FILM[seed % 3 === 2 ? 2 : seed % 2];
  const house = { w: w - .8, h: 3.7, side: 1.5, long: d - 1.2, drop };
  arch(far, { ...house, colour: (i, k) => tint(col, .86 + .16 * hash(seed, i, k) + (k > 2 && k < 5 ? .1 : 0)), end: tint(col, .8), bays: 4 });
  h.block(0, 0, w - .8, d - 1.2, 3);
  yield;
  const front = house.long / 2;
  panel(far, 0, front + .05, 0, 0, 1.8, 2.1, [.72, .74, .72]);
  panel(near, 0, front + .1, .45, .9, .07, .2, DARK);
  // fans in the ends
  for (const side of [0, 2]) for (const u of [-2.6, 2.6]) {
    panel(far, side, front + .05, u, 1, .95, .95, STEEL);
    for (let k = 0; k < 4; k++) panel(near, side, front + .1, u, 1.08 + k * .22, .82, .07, DARK);
  }
  near.box(0, 2.35, front + .12, .3, .16, .16, STEEL, { bottom: true });
  if (night) near.mark(0, .9).box(0, 2.28, front + .15, .2, .07, .1, [1, .9, .68], { bottom: true }).mark();
  yield;
  ropes(near, house, 7, [.42, .44, .44]);
  yield;
  // the outer film rolled up from the side in summer, else held down by a pipe
  for (const e of [-1, 1]) {
    const x = e * (house.w / 2 + .08);
    const y = open ? 1.3 : .12;
    far.bar([x, y, -front + .5], [x, y, front - .5], .08, .08, 5, STEEL, 2);
    if (open) panel(far, e > 0 ? 1 : 3, house.w / 2 + .04, 0, .5, house.long - 2, .7, DARK);
  }
  for (let k = 0; k < 3; k++) far.box(0, 3.62, (k - 1) * house.long / 3.4, .7, .5, .7, STEEL, { taper: .8 });
}

export function* boiler(h, { w, d }) {
  const { far, near, drop } = h;
  const [a, b] = [w - 1.8, d - .8];
  const x = .5;
  far.box(x, -drop, 0, a, drop + 2.6, b, [.72, .73, .69]);
  far.box(x, 2.6, 0, a + .4, .14, b + .4, [.38, .42, .44], { bottom: true });
  far.bar([x + 1, 2.7, -.8], [x + 1, 5, -.8], .16, .16, 8, FLUE);
  far.bar([x + 1, 5.08, -.8], [x + 1, 5.25, -.8], .3, .05, 8, tint(FLUE, .8), 2);
  for (const z of [-.8 - .13, -.8 + .13]) near.bar([x + 1, 4.95, z], [x + 1, 5.1, z], .02, .02, 3, FLUE);
  yield;
  panel(far, 0, b / 2 + .05, x - .6, 0, 1.6, 2, [.34, .42, .46]);
  for (let k = 0; k < 5; k++) panel(near, 0, b / 2 + .09, x + 1.1, 1.2 + k * .18, 1, .08, DARK);
  // oil tank on a stand beside it
  const u = -w / 2 + .75;
  far.bar([u, 1.15, -1.1], [u, 1.15, 1.1], .5, .5, 9, [.55, .57, .5], 2);
  for (const z of [-.8, .8]) far.box(u, -drop, z, .7, drop + .75, .12, STEEL);
  near.bar([u, .7, 0], [u, .3, 0], .03, .03, 4, DARK).bar([u, .3, 0], [x - a / 2, .3, 0], .03, .03, 4, DARK);
  h.block(x, 0, a, b, 2.6);
  h.block(u, 0, 1, 2.2, 1.6);
}

/** Liquid oxygen: an upright white vessel on legs, finned evaporator, fence of low posts */
export function* oxygen(h, { w, d }) {
  const { far, near, drop } = h;
  far.box(0, -drop, 0, w - .2, drop + .15, d - .2, CONCRETE);
  const [x, z, r] = [-.6, -.4, .85];
  far.bar([x, .95, z], [x, 4.5, z], r, r, 12, WHITE);
  far.bar([x, 4.5, z], [x, 4.85, z], r, r * .35, 12, tint(WHITE, .96), 1);
  far.bar([x, .7, z], [x, .95, z], r * .45, r, 12, tint(WHITE, .85), 2);
  for (let k = 0; k < 3; k++) {
    const t = k * Math.PI * 2 / 3 + .5;
    far.box(x + .62 * Math.sin(t), .15, z + .62 * Math.cos(t), .14, 1.1, .14, STEEL);
  }
  yield;
  // eight tall fins, white with frost where the cold gas passes
  for (let i = 0; i < 4; i++) for (const e of [0, .42]) far.box(1.05 + e, .3, -1 + i * .42, .06, 2.1, .3, tint(WHITE, .9 + .04 * i));
  near.bar([x + .3, .6, z], [1.05, .6, z], .04, .04, 5, STEEL).bar([1.47, 2.3, .2], [1.47, .3, 1], .04, .04, 5, STEEL);
  panel(near, 0, z + r + .06, x, 2.2, .5, .5, [.16, .4, .66]);
  const e = w / 2 - .25;
  const P = [[-e, e], [e, e], [e, -e], [-e, -e]];
  for (let i = 0; i < 4; i++) {
    const [a, b] = [P[i], P[(i + 1) % 4]];
    far.bar([a[0], .1, a[1]], [a[0], 1.2, a[1]], .04, .04, 4, [.86, .7, .16], 1);
    for (const y of [.65, 1.15]) near.bar([a[0], y, a[1]], [b[0], y, b[1]], .025, .025, 3, [.86, .7, .16]);
  }
  h.block(0, 0, w - .4, d - .4, 1.2);
  h.solid(x, z, .7, 4.8);
}

/** Two round tanks in which the ground water stands and warms */
export function* reservoir(h, { w }) {
  const { far, near, drop, seed } = h;
  for (const e of [-1, 1]) {
    const x = e * w / 4.2;
    const col = seed % 2 ? [.2, .42, .6] : [.78, .74, .56];
    far.bar([x, -drop, 0], [x, 2.2, 0], 1.25, 1.25, 12, col);
    far.bar([x, 2.2, 0], [x, 2.5, 0], 1.25, .4, 12, tint(col, 1.06), 1);
    for (const y of [.5, 1.1, 1.7]) near.bar([x, y, 0], [x, y + .08, 0], 1.29, 1.29, 12, tint(col, .82));
    h.solid(x, 0, 1.1, 2.3);
  }
  near.bar([-w / 4.2, .4, 1.36], [w / 4.2, .4, 1.36], .06, .06, 5, STEEL, 2);
}
