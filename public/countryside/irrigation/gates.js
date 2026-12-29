// Gates of the canals with their hand wheels, metres. ESTIMATED sizes, after the plain steel gates sold for flumes of this width.
import { tint } from '../../nature/kit.js';
import { handWheel, panel } from '../field/parts.js';
import { CONCRETE, DARK, GATE, SILT, STEEL, WATER, WHEEL } from './palette.js';

/** Gate across the canal. The origin is on the rim. lift: 0 let down, 1 drawn up clear of the water */
export function checkGate(far, near, { inner, half, deep }, lift) {
  const tall = deep + .1;
  const high = tall + .35;
  for (const e of [-1, 1]) far.box(0, -deep, e * (inner + .02), .16, deep + high, .14, CONCRETE);
  far.box(0, high, 0, .24, .12, half * 2 + .1, tint(CONCRETE, 1.06), { bottom: true });
  const y = -deep + lift * (deep + .08);
  far.box(0, y, 0, .04, tall, inner * 2 - .1, GATE, { bottom: true });
  for (const e of [-1, 1]) near.box(0, y + tall * (e < 0 ? .2 : .7), 0, .09, .05, inner * 2 - .14, tint(GATE, .8), { bottom: true }); // stiffeners
  near.bar([0, y + tall, 0], [0, high + .5, 0], .022, .022, 5, STEEL, 1);
  near.box(0, high + .12, 0, .16, .12, .16, DARK);
  handWheel(near, 0, high + .42, 0, .22, WHEEL);
}

/** Outlet to a paddy in the wall on the side of +z: a small slide in its frame, and the box it opens into. The origin is on the rim, drop: metres down to the ground */
export function outlet(S, { half, deep }, lift, drop, wet) {
  const z = half + .05;
  for (const e of [-1, 1]) S.box(e * .2, -deep, z, .05, deep + .5, .06, STEEL);
  S.box(0, .46, z, .48, .05, .08, STEEL, { bottom: true });
  S.box(0, -deep + lift * .3, z, .34, .32, .03, GATE, { bottom: true });
  S.bar([0, -deep + lift * .3 + .32, z], [0, .62, z], .014, .014, 4, STEEL, 1);
  S.bar([-.1, .62, z], [.1, .62, z], .016, .016, 4, WHEEL, 2); // small ones are drawn up by a handle
  S.box(0, -drop - .3, half + .4, .72, .42, .6, tint(CONCRETE, .9), { top: wet ? WATER : SILT });
}

/** Large gate of a bank: leaf in its slots with ribs. The origin is on the sill, +z looks to the river. w, h: opening */
export function leaf(far, near, x, w, h, lift) {
  const y = lift * (h + .1);
  far.box(x, y, 0, w + .1, h + .15, .1, GATE, { bottom: true });
  for (const t of [.1, .5, .9]) near.box(x, y + t * h, .09, w - .04, .1, .08, tint(GATE, .8), { bottom: true });
  for (const u of [-.3, .3]) panel(near, 0, .1, x + u * w, y + .05, .07, h, tint(GATE, .72));
}
