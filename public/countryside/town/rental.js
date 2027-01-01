// The yard where a county lends machines to its farmers for a day: tractor, combine, transplanter, tiller and the tools that are hung behind a tractor.
// Source: 147 cities and counties lend machines, for a day at a time; tools for dry fields are the most of them (Ministry of Agriculture, mafra.go.kr 572354; standard data on
//   machine rentals, data.go.kr 15017325). Combine, transplanter and tiller are the ones of the field and yard themes.
// ESTIMATED: which machines stand out at a time, sizes: tractor of the 50 hp class 3.6 by 1.7 by 2.5 m, rotary tiller 1.9 m wide.
import { tint } from '../../nature/kit.js';
import { combine as combineShape, transplanter as transplanterShape } from '../field/shapes-machines.js';
import { tiller as tillerShape } from '../yard/machines.js';
import { DARK, GLASS, LAYER, STEEL, WHITE, board, field, prism, rim, wheel } from './forms.js';

const PAINT = [[.72, .16, .1], [.84, .42, .1], [.18, .36, .62]];

export function combine(h) {
  combineShape(h.far, h.near, h.seed);
  for (const z of [-1.2, 0, 1.2]) h.solid(0, z, .9, 2);
}

export function transplanter(h) {
  transplanterShape(h.far, h.near, h.seed, false);
  for (const z of [-.8, .5]) h.solid(0, z, .7, 1.3);
}

/** The shape of the yard theme drives to +x and names the frame of a piece differently */
export const tiller = h => tillerShape(h.out, { ...h, world: h.point }, { draw: (h.seed % 100) / 100 }, { cargo: null });

/** +z is the way it drives */
export function tractor(h) {
  const { far, near, seed } = h;
  const col = PAINT[seed % PAINT.length];
  prism(far, [[1.72, .62], [1.76, 1.1], [1.5, 1.32], [.35, 1.42], [.35, .62]], -.33, .33, col);
  far.box(0, .5, .3, .42, .3, 2.5, DARK, { bottom: true });
  // cab: glass between a frame, roof with a lip
  prism(far, [[.42, .78], [.5, 1.5], [.3, 2.3], [-.85, 2.3], [-.98, 1.3], [-.9, .78]], -.6, .6, GLASS);
  far.box(0, 2.3, -.28, 1.36, .13, 1.42, WHITE, { bottom: true, taper: .94 });
  for (const x of [-.62, .62]) {
    near.bar([x, .8, .44], [x, 1.5, .52], .035, .035, 4, DARK).bar([x, 1.5, .52], [x, 2.3, .32], .035, .035, 4, DARK);
    near.bar([x, .8, -.92], [x, 1.3, -1], .035, .035, 4, DARK).bar([x, 1.3, -1], [x, 2.3, -.87], .035, .035, 4, DARK);
    near.bar([x, .8, -.35], [x, 2.3, -.35], .03, .03, 4, DARK);
    near.box(x * .42, .86, 1.77, .16, .14, .05, [.94, .93, .84], { bottom: true });
    near.box(x, 2.12, .5, .14, .1, .08, [.94, .93, .84], { bottom: true });
  }
  for (const x of [-.68, .68]) {
    wheel(far, x, -.5, .66, .34, 11);
    wheel(far, x * .92, 1.2, .42, .24, 9);
    rim(near, x, -.5, .66, .34, .5, [.86, .74, .2]);
    rim(near, x * .92, 1.2, .42, .24, .5, [.86, .74, .2]);
    far.box(x, 1.36, -.5, .38, .07, 1.05, col, { bottom: true });
  }
  near.box(0, .7, 1.79, .5, .3, .05, DARK, { bottom: true }); // grille
  near.bar([.24, 1.35, .9], [.24, 1.95, .9], .04, .04, 6, DARK, 1); // exhaust
  for (const x of [-.3, .3]) near.bar([x, .5, -.95], [x, .42, -1.6], .035, .035, 4, STEEL, 1);
  for (const z of [-.9, .1, 1.1]) h.solid(0, z, .8, 2.3);
}

/** Rotary tiller put down on its skids, its shaft with the blades below the hood */
export function rotavator(h) {
  const { far, near, seed } = h;
  const col = PAINT[(seed >> 1) % PAINT.length];
  prism(far, [[.42, .3], [.36, .62], [-.1, .74], [-.5, .56], [-.62, .16]], -.9, .9, col);
  near.bar([-.9, .3, 0], [.9, .3, 0], .06, .06, 6, DARK);
  for (let k = 0; k < 9; k++) {
    const x = -.8 + k * .2;
    const a = k * 1.3;
    for (const t of [a, a + Math.PI]) near.bar([x, .3, 0], [x, .3 + Math.sin(t) * .26, Math.cos(t) * .26], .025, .018, 3, STEEL);
  }
  for (const x of [-.94, .94]) far.box(x, .02, -.05, .06, .56, .8, tint(col, .7), { bottom: true });
  // three point hitch and the shaft to the tractor
  for (const x of [-.36, .36]) near.bar([x, .5, .38], [x, .55, .8], .04, .04, 4, STEEL, 1).bar([x, .68, .1], [0, 1.15, .42], .03, .03, 4, STEEL);
  far.box(0, .62, .12, .36, .34, .4, DARK);
  near.bar([0, .78, .3], [0, .5, .92], .05, .05, 6, [.9, .72, .12], 1);
  for (const x of [-.5, .5]) h.solid(x, 0, .5, .9);
}

/** Digger for potatoes, garlic and onions: a share in front and a rattling chain that lets the earth fall through */
export function trencher(h) {
  const { far, near, seed } = h;
  const col = PAINT[(seed >> 2) % PAINT.length];
  for (const x of [-.6, .6]) prism(far, [[.6, .06], [.5, .3], [-.5, .72], [-.7, .66], [-.5, .3]], x - .03, x + .03, col);
  far.quad([-.57, .14, .52], [.57, .14, .52], [.57, .6, -.56], [-.57, .6, -.56], tint(STEEL, .7));
  far.quad([.57, .1, .52], [-.57, .1, .52], [-.57, .55, -.56], [.57, .55, -.56], DARK);
  for (let k = 0; k < 8; k++) {
    const t = k / 7;
    near.bar([-.57, .19 + .46 * t, .5 - 1.02 * t], [.57, .19 + .46 * t, .5 - 1.02 * t], .018, .018, 3, STEEL);
  }
  for (const x of [-.6, .6]) wheel(near, x * 1.1, -.3, .17, .09, 7);
  near.bar([-.6, .5, .1], [0, .95, .5], .035, .035, 4, col).bar([.6, .5, .1], [0, .95, .5], .035, .035, 4, col, 1);
  for (const x of [-.4, .4]) h.solid(x, 0, .5, .7);
}

export function rentalSign(h) {
  const { far, near, drop } = h;
  for (const e of [-1, 1]) {
    far.bar([e * 1, -drop - .1, 0], [e * 1, 1.75, 0], .05, .05, 5, STEEL, 1);
    h.solid(e, 0, .12, 1.7);
  }
  board(far, 0, .95, 0, 2.2, .75, .06, [.16, .42, .3]);
  field(near, 0, .98, .03 + LAYER, 2.1, .07, [.92, .76, .2]);
  h.text('농기계임대사업소', 0, .03 + LAYER, .98, 1.26, .24, WHITE);
}
