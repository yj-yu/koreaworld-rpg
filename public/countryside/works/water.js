// A water purification plant: raw water settles in long open basins, runs through the filter building and waits in the covered clear water tank.
// ESTIMATED: all sizes. A common form is a row of basins side by side with a walkway across, wall tops about a metre over the yard.
import { hash, tint } from '../../nature/kit.js';
import { handWheel } from '../field/parts.js';
import { CONCRETE, DARK, PIPE, RAIL, STEEL, block, ladder, panel, rail, railRound, sheet, silo, walls } from './parts.js';

const RIM = 1.1;
const LEVEL = .78;
const CLEAR = [.2, .42, .44];

/** Settling basins side by side; the water comes in at the back and leaves over the troughs in front */
export function* basin({ far, near, seed, drop, block: solid }, { w, d, cells }) {
  const thick = .35;
  walls(far, 0, 0, w, d, thick, drop, RIM, CONCRETE);
  const wide = (w - thick) / cells;
  for (let k = 0; k < cells; k++) {
    const x = (k + .5 - cells / 2) * wide;
    const c = tint(CLEAR, .94 + .12 * hash(seed, k));
    // murky where it comes in, clear at the outlet
    sheet(far, x, LEVEL, -d * .33, wide, d * .34, tint([.3, .43, .38], .95 + .1 * hash(seed, k, 1)));
    sheet(far, x, LEVEL, d * .17, wide, d * .66, c);
    if (k) far.box(x - wide / 2, -.1, 0, thick, RIM + .1, d - thick, CONCRETE, { top: tint(CONCRETE, 1.08) });
    for (const e of [-.25, .25]) far.box(x + e * wide, LEVEL - .06, d * .37, .4, .2, d * .22, tint(CONCRETE, .8), { top: tint(CLEAR, 1.25) });
    // slow mixers over the inlet, with their motors
    near.box(x, RIM, -d * .4, .5, .75, .5, PIPE);
    near.bar([x, LEVEL - .3, -d * .4], [x, RIM, -d * .4], .06, .06, 5, STEEL);
    yield;
  }
  far.box(0, RIM, -d * .4, w, .12, 1, STEEL, { bottom: true });
  far.box(0, RIM, d * .12, w, .12, 1.1, STEEL, { bottom: true });
  for (const z of [d * .12 - .5, d * .12 + .5]) rail(near, [[-w / 2, RIM + .12, z], [w / 2, RIM + .12, z]]);
  railRound(near, 0, RIM, 0, w - thick, d - thick, 3.5);
  yield;
  for (let k = 0; k < cells; k++) {
    const x = (k + .5 - cells / 2) * wide;
    near.bar([x, RIM, d / 2 - .17], [x, RIM + .8, d / 2 - .17], .04, .04, 5, STEEL);
    handWheel(near, x, RIM + .8, d / 2 - .17, .22, [.62, .16, .12]);
  }
  for (let k = 0; k < 4; k++) near.box(w / 2 - 1.2, -drop, d / 2 + 1.3 - k * .32, 1, drop + .28 * (k + 1), .32, tint(CONCRETE, .94));
  solid(0, 0, w, d, RIM);
}

/** Filter building: tall ground floor with a long band of windows, pipes along its foot */
export function* filters({ far, near, drop, block: solid }, { w, d }) {
  const h = 6.2;
  block(far, near, w, d, h, drop, [.8, .79, .74], { door: -w / 2 + 2, sill: 2.4, band: 2.1 });
  far.box(0, h + .35, -d * .1, w * .3, 1.7, d * .4, [.74, .74, .7]);
  yield;
  for (const y of [.5, 1.1]) near.bar([-w / 2 + 3.6, y, d / 2 + .35], [w / 2 - .4, y, d / 2 + .35], .16, .16, 7, PIPE, 2);
  for (let k = 0; k < 3; k++) near.bar([(k - 1) * w * .3, h + .35, d * .3], [(k - 1) * w * .3, h + 1, d * .3], .3, .3, 8, STEEL, 1);
  solid(0, 0, w, d, h);
}

/** Clear water tank: a covered box half in the ground, turf on top, with its vents and hatch */
export function* clearwater({ far, near, drop, block: solid }, { w, d }) {
  const h = 1.5;
  far.box(0, -drop, 0, w, drop + h, d, CONCRETE, { top: tint(CONCRETE, 1.06) });
  far.box(0, h, 0, w - 1, .14, d - 1, [.42, .5, .27]);
  yield;
  for (const [a, b] of [[-.3, -.25], [.3, -.25], [-.3, .25], [.3, .25]]) {
    far.bar([a * w, h, b * d], [a * w, h + .8, b * d], .14, .14, 6, RAIL);
    far.bar([a * w, h + .75, b * d], [a * w, h + 1, b * d], .34, .12, 8, RAIL, 1);
  }
  near.box(0, h + .14, 0, 1.2, .25, 1.2, STEEL);
  near.box(0, h + .39, .45, .3, .06, .08, DARK);
  railRound(near, 0, h, 0, w - .4, d - .4, 3.5);
  ladder(near, w * .2, d / 2 + .06, -drop, h + .9);
  solid(0, 0, w, d, h);
}

/** Chemical house with the silos of coagulant and lime at its side */
export function* chemicals(h, { w, d }) {
  const { far, near, drop, block: solid } = h;
  const house = w - 7;
  h.sub(-3.5, 0);
  block(far, near, house, d, 4.2, drop, [.77, .76, .7], { door: 0, wide: 2.6 });
  h.sub(0, 0);
  yield;
  for (const [k, col] of [[0, [.84, .85, .83]], [1, [.76, .8, .82]]]) silo(far, near, w / 2 - 5.2 + k * 3.5, 0, 1.35, 2.6, 7.4, drop, col);
  near.bar([w / 2 - 6.6, 1, 0], [w / 2 - 1.7, 1, 0], .07, .07, 5, [.8, .7, .2]);
  panel(near, 0, d / 2 + .06, -w / 2 + 1.6, 1.5, .7, .5, [.88, .72, .16]); // hazard board
  solid(-3.5, 0, house, d, 4.2);
  solid(w / 2 - 3.45, 0, 6.2, 2.8, 7.4);
}
