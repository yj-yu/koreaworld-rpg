// Pictures on road signs from a few flat pieces each. A picture is a list of convex outlines in a box one wide and one high, x to the right, y up.
// They follow the figures of the Korean signs loosely (a leaping deer for wild animals, a slope with falling stones, a tractor, two old people walking).
// ESTIMATED: every outline is drawn by eye.
import { face, polygon } from './signs.js';

const DEER = [
  [[-.2, .04], [.2, -.06], [.27, .06], [.14, .15], [-.17, .2]], // body
  [[-.2, .04], [-.17, .2], [-.31, .37], [-.37, .31]], // neck
  [[-.37, .3], [-.3, .38], [-.34, .42], [-.5, .33], [-.49, .29]], // head
  [[-.33, .4], [-.3, .4], [-.19, .5], [-.21, .5]], // antlers
  [[-.31, .39], [-.28, .37], [-.1, .43], [-.11, .45]],
  [[-.2, .05], [-.12, .03], [-.34, -.12], [-.38, -.09]], // front legs
  [[-.38, -.09], [-.34, -.12], [-.26, -.24], [-.3, -.25]],
  [[-.13, .03], [-.06, .01], [-.2, -.2], [-.24, -.18]],
  [[.12, -.03], [.24, .01], [.38, -.17], [.34, -.2]], // hind legs
  [[.34, -.2], [.38, -.17], [.5, -.36], [.47, -.38]],
  [[.08, -.02], [.17, -.03], [.29, -.27], [.25, -.28]],
  [[.25, .06], [.24, .1], [.33, .14], [.34, .11]], // tail
];

const TRACTOR = [
  polygon(9, .23, .2, .2, -.2), // rear wheel
  polygon(8, .13, .2, -.3, -.3), // front wheel
  [[-.42, -.17], [.02, -.17], [.02, .06], [-.4, .02]], // bonnet
  [[.02, .03], [.42, .03], [.42, .09], [.02, .09]], // seat and mudguard
  [[.02, .09], [.06, .09], [.1, .4], [.06, .4]], // cab
  [[.36, .09], [.4, .09], [.4, .4], [.36, .4]],
  [[.02, .4], [.46, .4], [.46, .46], [.02, .46]],
  [[-.3, .02], [-.26, .02], [-.26, .26], [-.3, .26]], // exhaust
];

const STONES = [
  [[.5, -.42], [.5, .5], [.22, .3], [.1, -.05], [-.02, -.42]], // slope
  polygon(5, .1, .3, -.02, .26),
  polygon(5, .085, 1, -.17, .02),
  polygon(6, .1, .2, -.3, -.28),
  polygon(5, .06, .8, -.12, -.26),
];

/** One walker: head, leaning back, stepping legs, a stick in the hand; x0 moves them along */
const walker = (x0, k) => [
  polygon(7, .085, 0, -.05, .4),
  [[-.12, .3], [.02, .31], [.12, .04], [-.06, .02]],
  [[-.06, .03], [.04, .04], [-.06, -.4], [-.14, -.4]],
  [[.02, .04], [.12, .04], [.18, -.38], [.1, -.4]],
  [[-.11, .26], [-.05, .22], [-.2, .02], [-.25, .06]],
  [[-.26, .06], [-.23, .06], [-.26, -.4], [-.29, -.4]],
].map(L => L.map(([x, y]) => [x0 + x * k, y * k - .4 * (1 - k)]));
const ELDERS = [...walker(-.12, 1), ...walker(.27, .9)];

/** An arrow head pointing to -x (way -1) or +x (way 1), as on chevron boards */
export const chevron = way => [
  [[-.14, 0], [.14, 0], [-.14, .5], [-.42, .5]],
  [[-.14, 0], [.14, 0], [-.14, -.5], [-.42, -.5]],
].map(L => L.map(([x, y]) => [(x + .14) * way, y]));

export const PICTURES = { deer: DEER, tractor: TRACTOR, stones: STONES, elders: ELDERS };

/** Draws a picture w by h metres round (cx, cy) in the plane z, looking along +z or, with front false, along -z */
export function picture(S, shapes, cx, cy, z, w, h, col, front = true) {
  for (const L of shapes) face(S, L.map(([x, y]) => [cx + x * w, cy + y * h]), z, col, front);
  return S;
}
