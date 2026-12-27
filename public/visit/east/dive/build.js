// The shapes of a drop zone: the aircraft, the square parachute, and (from ../para/build.js) the board, the windsock, the cross on the
// field and the instructor. Each is bound to one bone of the mesh (../../rig.js); z of a bone looks ahead.
// Drawn from general knowledge of jump aircraft and tandem parachutes, not from this operator's: sizes and colours are ESTIMATES.
import { wing } from '../para/build.js';
import { CHUTE } from './plan.js';
const WHITE = 0xf2f2ee, BLUE = 0x2c5f9e, DARK = 0x2a3036, GLASS = 0x7fa6c4;

/** a single engine high wing jump aircraft, about 11 m long with a 15 m wing; the origin is the cabin floor by the door, the nose looks along +z */
export function plane(T, b) {
  T.box(b, WHITE, 0, 1.0, .6, 1.6, 1.7, 7.2).box(b, WHITE, 0, 1.05, -4.3, 1.1, 1.2, 3.2, { rx: .08 }).box(b, BLUE, 0, .55, .6, 1.62, .25, 7.22).box(b, WHITE, 0, .95, 4.9, 1.2, 1.2, 1.6).box(b, DARK, 0, .95, 5.85, .5, .5, .4);
  T.box(b, DARK, 0, .95, 6.1, 2.7, .16, .05, { rz: .5 }).box(b, DARK, 0, .95, 6.1, 2.7, .16, .05, { rz: -1.07 });
  T.box(b, WHITE, 0, 1.95, 1.2, 15.4, .16, 1.9).box(b, BLUE, 0, 1.96, 1.2, 15.42, .05, .5);
  for (const s of [-1, 1]) T.box(b, DARK, s * 1.9, 1.3, 1.2, .07, 1.5, .1, { rz: s * 1.05 }).box(b, GLASS, s * .81, 1.35, 3.1, .02, .55, 1.3).box(b, GLASS, s * .81, 1.3, 1.0, .02, .45, .5).box(b, DARK, s * 1.3, -.35, 1.6, .25, .6, .6).box(b, DARK, s * 1.0, .1, 1.6, .6, .08, .12, { rz: s * .5 });
  T.box(b, GLASS, 0, 1.5, 4.25, 1.3, .6, .05, { rx: -.6 }).box(b, DARK, 0, -.35, 4.6, .2, .6, .55);
  T.box(b, WHITE, 0, 1.45, -5.6, 5.0, .12, 1.3).box(b, BLUE, 0, 2.35, -5.5, .12, 1.9, 1.5, { rx: -.3 });
  // the open door on the left side
  T.box(b, DARK, -.815, 1.0, -.6, .02, 1.3, 1.3);
}
/** the tandem parachute: nearly square, nine cells, shorter lines than a paraglider */
export const canopy = (T, b) => wing(T, b, 0x2c5f9e, 0xf2f2ee, CHUTE, 9, 3.4, .12);
