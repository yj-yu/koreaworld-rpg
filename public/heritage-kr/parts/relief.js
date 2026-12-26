// Low relief on the faces of stupas and lanterns: doors with a lock, guardian kings, crouching lions, clouds and the framed panels
// (ansang) of base stones. Each is a few flat plates: at 60 m and less they read as carving, further away they are not drawn.
import { tint } from '../../nature/kit.js';
import { plate, rect } from './polygon.js';
const { PI, cos, sin } = Math;

/** Door with a frame and a lock, w wide, h high, foot at y. */
export function door(S, plane, y, w, h, col) {
  plate(S, plane, rect(0, y, w, h), .012, tint(col, .82));
  plate(S, plane, rect(0, y + h * .05, w * .76, h * .86), .016, tint(col, .64), false);
  plate(S, plane, rect(0, y + h * .05, w * .03, h * .86), .019, tint(col, .45), false);
  plate(S, plane, rect(0, y + h * .45, w * .3, h * .1), .03, tint(col, .9));
}

/** Standing guardian king: halo, head, broad armoured body, a weapon held up. */
export function guardian(S, plane, y, h, col, side = 1) {
  const ring = (u, v, r, n) => Array.from({ length: n }, (_, i) => [u + cos(i / n * 2 * PI) * r, v + sin(i / n * 2 * PI) * r]);
  plate(S, plane, ring(0, y + h * .84, h * .15, 8), .008, tint(col, .84), false);
  plate(S, plane, [[-h * .17, y], [h * .17, y], [h * .13, y + h * .4], [h * .2, y + h * .66], [h * .08, y + h * .74], [-h * .08, y + h * .74], [-h * .2, y + h * .66], [-h * .13, y + h * .4]], .028, tint(col, 1.08));
  plate(S, plane, ring(0, y + h * .84, h * .085, 6), .032, tint(col, 1.12), false);
  plate(S, plane, rect(side * h * .24, y + h * .2, h * .035, h * .72), .02, tint(col, 1.05), false);
}

/** Crouching lion seen from the side, w long. dir: the way it looks. */
export function lion(S, plane, y, w, h, col, dir = 1) {
  const flip = L => dir > 0 ? L : L.map(([u, v]) => [-u, v]).reverse(), c = tint(col, 1.1);
  plate(S, plane, flip([[-w * .42, y], [w * .3, y], [w * .34, y + h * .5], [w * .1, y + h * .72], [-w * .28, y + h * .66], [-w * .46, y + h * .3]]), .035, c);
  plate(S, plane, flip([[w * .1, y + h * .4], [w * .4, y + h * .4], [w * .46, y + h * .68], [w * .32, y + h * .98], [w * .12, y + h * .9]]), .055, tint(c, 1.04));
  plate(S, plane, flip([[-w * .46, y + h * .5], [-w * .34, y + h * .55], [-w * .36, y + h * .95], [-w * .48, y + h * .85]]), .03, c, false);
}

/** Framed panel with the cusped upper edge that base stones carry. */
export function ansang(S, plane, y, w, h, col) {
  const L = [[-w * .42, y], [w * .42, y], [w * .5, y + h * .5], [w * .3, y + h * .86], [0, y + h], [-w * .3, y + h * .86], [-w * .5, y + h * .5]];
  plate(S, plane, L, .006, tint(col, .72), false);
}

/** Cloud scroll: two overlapping lobes. */
export function cloud(S, plane, y, w, h, col) {
  for (const [u, v, r] of [[-w * .22, .4, .36], [w * .2, .56, .4]]) {
    const L = Array.from({ length: 6 }, (_, i) => [u + cos(i / 6 * 2 * PI) * r * w * .75, y + h * v + sin(i / 6 * 2 * PI) * r * h]);
    plate(S, plane, L, .03, tint(col, 1.08));
  }
}
