// Two lions on their hind legs, breast to breast, that hold the fire box of a stone lantern up on their forepaws and muzzles (twin lion
// lantern, Silla, 8th to 9th century). A stout body in smooth bars, a mane, a short tail.
import { tint } from '../../nature/kit.js';

/** Both lions between the foot height y and the stone they carry at y + h, along the x axis. */
export function twinLions(far, near, y, h, col) {
  for (const e of [-1, 1]) lion(far, near, y, h, e, tint(col, e > 0 ? 1.03 : .97));
}

// e: the side it stands on. u is measured from the axis, v up as a share of the height, w sideways.
function lion(S, N, y, h, e, col) {
  const p = (u, v, w = 0) => [e * u * h, y + v * h, w * h];
  S.bar(p(.28, .26), p(.2, .7), .125 * h, .15 * h, 9, col, 1);
  S.rock(...p(.27, .28), .15 * h, .13 * h, .15 * h, col, { rough: .06, sunk: .5, sides: 7, rows: 2, smooth: true });
  for (const w of [-.1, .1]) {
    S.bar(p(.27, .3, w * .8), p(.2, .15, w), .095 * h, .07 * h, 6, col);
    S.bar(p(.2, .17, w), p(.25, 0, w), .07 * h, .06 * h, 6, col);
    N.box(e * .2 * h, y, w * h, .2 * h, .06 * h, .11 * h, col);
    S.bar(p(.17, .68, w * 1.2), p(.09, .99, w * 1.25), .058 * h, .05 * h, 6, col, 1);
  }
  // mane like a ruff, the head thrown back in it, muzzle up against the stone, ears
  S.rock(...p(.25, .77), .15 * h, .17 * h, .18 * h, tint(col, .9), { rough: .22, sunk: .5, sides: 8, rows: 3 });
  S.rock(...p(.16, .83), .12 * h, .12 * h, .115 * h, tint(col, 1.04), { rough: .08, sunk: .5, sides: 7, rows: 2 });
  S.bar(p(.14, .84), p(.045, .9), .085 * h, .065 * h, 6, tint(col, 1.06), 1);
  for (const w of [-.1, .1]) N.box(e * .2 * h, y + .92 * h, w * h, .05 * h, .07 * h, .045 * h, col, { taper: .4 });
  N.bar(p(.38, .24), p(.44, .4), .03 * h, .035 * h, 5, col);
  N.bar(p(.44, .4), p(.38, .5), .035 * h, .015 * h, 5, col, 1);
}
