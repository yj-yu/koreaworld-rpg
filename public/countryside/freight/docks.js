// The loading side of a hall: numbered doors a little over a metre above the yard, each with its rubber shelter, leveller and bumpers, the canopy over them and the
// board with the plain name of the place on its edge. It stands before a wall that the map has. A cold store has white insulated panels round its doors.
// ESTIMATED: all sizes. Usual: floor of a lorry 1.1 to 1.2 m over the yard, doors of 2.8 by 2.8 m.
import { hash, tint } from '../../nature/kit.js';
import { CONCRETE, DARK, STEEL, panel } from '../works/parts.js';

const SILL = 1.15;
const WIDE = 2.7;
const SHEET = [.36, .44, .52];
const DOOR = [.84, .85, .83];
const INSULATED = [.9, .91, .9];
const YELLOW = [.88, .7, .14];
const LAMP = [1, .95, .82];

/** Canopy along a wall at z = -d / 2, on brackets every bay */
export function canopy({ far, near }, { w, d, n, up }, col = SHEET) {
  far.box(0, up, 0, w, .28, d, col, { bottom: true, top: tint(col, 1.12) });
  for (let k = 0; k <= n; k++) near.bar([(k / n - .5) * w, up - .9, -d / 2 + .05], [(k / n - .5) * w, up + .05, d / 2 - .5], .05, .05, 4, STEEL);
}

export function* docks(h, piece) {
  const { far, near, drop, seed } = h;
  const { w, d, n, first, up, open, cold } = piece;
  const wall = -d / 2; // panel() measures from the middle of the frame, its back side looks the other way: the wall is drawn as a front at -d / 2
  const tall = Math.min(2.8, up - SILL - .35);
  canopy(h, piece);
  far.box(0, -drop, wall + .06, w, drop + SILL - .06, .12, CONCRETE);
  if (cold) panel(far, 0, wall + .05, 0, SILL, w, up - SILL, INSULATED);
  for (let k = 0; k < n; k++) {
    const u = ((k + .5) / n - .5) * w;
    const up1 = open && hash(seed, k, 85) < .55; // rolled up while a lorry is worked on
    panel(far, 0, wall + .1, u, SILL - .1, WIDE + .7, tall + .4, DARK);
    panel(far, 0, wall + .15, u, SILL, WIDE, tall, up1 ? [.2, .19, .18] : DOOR);
    if (up1) {
      near.mark(0, .3);
      panel(near, 0, wall + .19, u, SILL + .1, WIDE - .3, tall * .7, [.42, .38, .3]);
      near.mark();
      panel(near, 0, wall + .23, u, SILL + tall - .35, WIDE, .35, tint(DOOR, .8));
    } else for (let q = 1; q < 6; q++) panel(near, 0, wall + .19, u, SILL + tall * q / 6, WIDE, .04, tint(DOOR, .7));
    // leveller, bumpers, wheel guides, lamp and number
    near.box(u, SILL - .1, wall + .4, 2, .1, .5, up1 ? tint(STEEL, 1.1) : YELLOW, { bottom: true });
    for (const e of [-1, 1]) {
      near.box(u + e * 1.15, SILL - .55, wall + .22, .25, .5, .2, DARK, { bottom: true });
      far.box(u + e * 1.62, -drop, wall + 2.4, .16, drop + .28, 1.8, YELLOW);
      h.block(u + e * 1.62, wall + 2.4, .16, 1.8, .28);
    }
    near.box(u + WIDE / 2 + .55, up - .7, wall + .22, .2, .16, .24, open ? LAMP : STEEL, { bottom: true });
    h.text(String(first + k + 1), u - WIDE / 2 - .62, wall + .2, .26, SILL + tall - .55, .5, [.1, .2, .42]);
    yield;
  }
}

/** The name on the edge of the canopy */
export function board({ far, near, text }, { w, up, sign }) {
  const letters = [...sign].length;
  far.box(0, up - .05, 0, w, 1, .12, [.92, .92, .89], { bottom: true });
  for (const e of [-1, 1]) near.bar([e * w * .42, up + .1, -.8], [e * w * .42, up + .85, -.06], .03, .03, 3, STEEL);
  const half = Math.min(w / 2 - .2, letters * .42);
  text(sign, 0, .1, half, up + .12, Math.min(.72, half * 2 / letters), [.12, .2, .36]);
}

/** Outdoor units of the cooling plant on their plinth, the pipes gathered at the end */
export function* condensers({ far, near, drop, block }, { w, d }) {
  const n = 3;
  far.box(0, -drop, 0, w, drop + .2, d, CONCRETE);
  for (let k = 0; k < n; k++) {
    const u = ((k + .5) / n - .5) * (w - .4);
    const wide = (w - .4) / n - .3;
    far.box(u, .2, 0, wide, 1.9, d - .8, [.78, .8, .79]);
    for (const side of [0, 2]) panel(far, side, (d - .8) / 2 + .05, side ? -u : u, .5, wide - .3, 1.3, [.3, .33, .35]);
    for (const z of [-.42, .42]) {
      far.bar([u, 2.1, z], [u, 2.35, z], .38, .38, 9, tint(STEEL, 1.1));
      near.bar([u, 2.2, z], [u, 2.24, z], .36, .36, 9, DARK, 1);
    }
    for (let q = 1; q < 6; q++) panel(near, 0, (d - .8) / 2 + .09, u, .5 + q * .22, wide - .3, .03, [.6, .62, .62]);
    yield;
  }
  for (const y of [.45, .75]) near.bar([-w / 2 + .1, y, -d / 2 + .2], [w / 2 - .1, y, -d / 2 + .2], .07, .07, 6, [.86, .87, .88]);
  block(0, 0, w, d, 2.3);
}
