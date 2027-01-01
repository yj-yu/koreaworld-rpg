// The shapes of a drop zone: the aircraft, the square parachute, and (from ../para/build.js) the board, the windsock, the cross on the
// field and the instructor. Each is bound to one bone of the mesh (../../rig.js); z of a bone looks ahead.
// Drawn from general knowledge of jump aircraft and tandem parachutes, not from this operator's: sizes and colours are ESTIMATES.
import { wing, figure, HANG } from '../para/build.js';
import { CHUTE } from './plan.js';
const WHITE = 0xf2f2ee, BLUE = 0x2c5f9e, DARK = 0x2a3036, GLASS = 0x7fa6c4, TYRE = 0x1b1c1e, STEEL = 0xa9b0b5;
const { sin, cos, PI } = Math;

/** how high the bone of the aircraft (its thrust line) is over the wheels, and over the cabin floor */
export const WHEELS = 1.55, FLOOR = .65;
/** A single engine high wing jump aircraft with a turbine nose, about 13 m long with a 15 m wing: round hull, tapered wing on struts,
    fixed gear, the door open on the left. The origin is on the thrust line beside the door, the nose looks along +z. */
export function plane(T, b) {
  const tube = (pts, sides) => T.skin(b, pts, sides, false);
  tube([[0, .45, -7.0, .03, .06, WHITE], [0, .42, -6.2, .16, .3], [0, .3, -4.2, .42, .56], [0, .15, -2.2, .74, .8], [0, .1, -.8, .8, .85], [0, .1, 2.6, .8, .85], [0, .05, 3.7, .72, .72], [0, 0, 4.7, .54, .54], [0, 0, 5.45, .4, .4, DARK], [0, 0, 5.6, .2, .2, DARK], [0, 0, 5.62, .17, .17, STEEL], [0, 0, 6.05, .02, .02, STEEL]], 14);
  // wing, tailplane and fin: flat skins with a rounded edge
  tube([[-7.65, 1.03, 1.22, .02, .4, BLUE], [-7.4, 1.03, 1.28, .07, .58, BLUE], [-6.7, 1.02, 1.32, .085, .66, BLUE], [-6.69, 1.02, 1.32, .085, .66, WHITE], [0, .98, 1.4, .13, .98, WHITE], [6.69, 1.02, 1.32, .085, .66, WHITE], [6.7, 1.02, 1.32, .085, .66, BLUE], [7.4, 1.03, 1.28, .07, .58, BLUE], [7.65, 1.03, 1.22, .02, .4, BLUE]], 10);
  tube([[-2.6, .5, -6.45, .015, .28, WHITE], [-2.4, .5, -6.4, .04, .36], [0, .5, -6.15, .07, .58], [2.4, .5, -6.4, .04, .36], [2.6, .5, -6.45, .015, .28]], 8);
  T.skin(b, [[0, .55, -5.75, .08, .95, BLUE], [0, 1.5, -6.4, .055, .56], [0, 2.3, -6.85, .035, .34], [0, 2.36, -6.87, .005, .1]], 8);
  for (const s of [-1, 1]) {
    tube([[s * .76, -.5, 1.5, .03, .075, WHITE], [s * 3.3, .93, 1.4, .025, .065, WHITE]], 6);
    tube([[s * .55, -.68, .9, .05, .1, WHITE], [s * 1.5, -1.25, .9, .04, .08, WHITE]], 6); wheel(T, b, s * 1.55, -1.27, .9, .28);
    T.box(b, GLASS, s * .775, .5, 2.75, .03, .46, 1.0, { rz: s * .28 }).box(b, GLASS, s * .775, .5, 1.45, .03, .42, .5, { rz: s * .28 }).box(b, BLUE, s * .8, .08, 1.85, .03, .13, 3.1);
    if (s > 0) T.box(b, GLASS, s * .775, .5, .1, .03, .42, .5, { rz: s * .28 }).box(b, BLUE, s * .8, .08, -1.4, .03, .13, 2.2);
  }
  T.box(b, GLASS, 0, .6, 3.62, 1.12, .62, .04, { rx: -.95 });
  tube([[0, -.5, 4.3, .045, .06, WHITE], [0, -1.3, 4.45, .035, .045, WHITE]], 6); wheel(T, b, 0, -1.33, 4.45, .22);
  // the open door on the left side, and the step under it
  T.box(b, DARK, -.8, .02, -.45, .03, 1.3, 1.25).box(b, STEEL, -1.0, -.72, -.45, .35, .04, .9);
}
function wheel(T, b, x, y, z, r) { T.skin(b, [[x - .1, y, z, .02, .02, TYRE], [x - .09, y, z, r, r], [x + .09, y, z, r, r], [x + .1, y, z, .02, .02]], 12, false); }
/** the propeller on a bone of its own that sits on the bone of the aircraft and rolls: three blades before the nose */
export function prop(T, b) { for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; T.box(b, DARK, -sin(a) * .62, cos(a) * .62, 5.8, .15, 1.05, .03, { rz: a }); } }
/** the instructor under the open parachute, and in the fall: belly to the earth and arched over the passenger's back, the small
    drogue parachute that holds a tandem pair at the speed of one jumper trailing above */
export const mate = (T, b) => figure(T, b, { ...HANG, shoulder: [.13, .79, -.4] }, { suit: 0x8a1f24, helm: 0x23262d });
export const ARCH = { hip: [0, .3, -.5], chest: [0, .4, -.02], neck: [0, .46, .16], head: [0, .54, .3], face: [0, -.35, .94], back: [0, 1, 0], toe: [0, .35, -.94],
  shoulder: [.123, .42, .06], elbow: [.46, .46, .16], hand: [.56, .5, .5], knee: [.265, .3, -.98], foot: [.29, .62, -1.3] };
export function fall(T, b) {
  figure(T, b, ARCH, { suit: 0x8a1f24, helm: 0x23262d });
  // Four short risers and metal links between the two harnesses, at the shoulders and hips.
  for (const k of [-1, 1]) for (const [h, z] of [[.3, -.49], [.4, -.05]]) {
    T.skin(b, [[k * .118, h - .29, z + .038, .022, .017, DARK], [k * .15, h - .16, z, .022, .017, DARK], [k * .12, h, z - .04, .022, .017, DARK]], 4);
    T.box(b, STEEL, k * .15, h - .16, z, .048, .033, .038);
  }
  T.skin(b, [[0, .5, -.3, .012, .012, WHITE], [0, 4.4, -1.1, .012, .012, WHITE]], 4, false).skin(b, [[0, 4.4, -1.1, .02, .02, BLUE], [0, 4.75, -1.17, .62, .62, BLUE], [0, 4.86, -1.19, .5, .5, WHITE], [0, 4.92, -1.2, .02, .02, WHITE]], 10, false);
}
/** the tandem parachute: nearly square, nine cells, shorter lines than a paraglider */
export const canopy = (T, b) => wing(T, b, 0x2c5f9e, 0xf2f2ee, CHUTE, 9, 3.4, .12);
