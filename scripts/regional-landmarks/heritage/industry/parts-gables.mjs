// Gabled halls with the ridge running from front to back (along z): unequal roof sides, barge boards, gable walls that follow the
// roof line, ridge ventilators. Frames are Kit frames, front +z.
import { slope } from '../modern-east/parts-roofs.mjs';
import { lerp } from '../works/parts-site.mjs';
import { plane } from '../works/parts-masonry.mjs';

/** Roof line of a gable: left eave, ridge and right eave as [x, y]. Returns the height over x. */
export const line = (L, R, E) => x => (x <= R[0] ? lerp(L[1], R[1], (x - L[0]) / (R[0] - L[0])) : lerp(R[1], E[1], (x - R[0]) / (E[0] - R[0])));

/** Two slopes between zf (front) and zb (back). sides: which of them to build. barge: colour of the boards under both ends. */
export function pitched(k, { L, R, E, zf, zb, cover, barge = null, ends = 'fb', sides = 'lr', thick = .14, board = .24 }) {
  const p = ([x, y], z) => [x, y, z];
  if (sides.includes('l')) slope(k, p(L, zb), p(L, zf), p(R, zb), p(R, zf), cover, { t: thick });
  if (sides.includes('r')) slope(k, p(E, zf), p(E, zb), p(R, zf), p(R, zb), cover, { t: thick });
  k.beam([R[0], R[1] + cover.rh * .3, zb], [R[0], R[1] + cover.rh * .3, zf], cover.rw, cover.rh, cover.ridge, { ends: 'both', under: false });
  if (barge) for (const [e, z] of [['f', zf - .04], ['b', zb + .04]]) if (ends.includes(e)) for (const [s, Q] of [['l', L], ['r', E]]) if (sides.includes(s)) k.beam([R[0], R[1] - board * .42, z], [Q[0], Q[1] - board * .42, z], .07, board, barge, { ends: 'q' });
}

const snap = v => Math.round(v * 1024) / 1024; // exact binary fractions, so that the edges survive the arithmetic of plane()
/** Wall piece in the plane z 0 with holes. */
export const panel = (k, x0, x1, low, high, hex, opt) => plane(k, snap(x0), snap(x1), low, high, hex, opt);

/** Wall in the plane z 0 of the frame from y0 up to a roof line, with holes [x0, x1, y0, y1] and a break at the ridge. */
export function gableWall(k, x0, x1, y0, top, xr, hex, { holes = [], drop = .12 } = {}) {
  const high = x => top(x) - drop;
  if (xr > x0) panel(k, x0, Math.min(xr, x1), y0, high, hex, { holes });
  if (xr < x1) panel(k, Math.max(xr, x0), x1, y0, high, hex, { holes });
}

/** Round sheet metal ventilator on a ridge. */
export function cowl(k, x, y, z, s = 1, hex = '#8b9194') {
  k.cyl(x, z, y - .2 * s, y + .45 * s, .2 * s, .2 * s, 8, hex); k.cyl(x, z, y + .45 * s, y + .62 * s, .36 * s, .34 * s, 8, hex, { cap: true });
  k.cyl(x, z, y + .62 * s, y + .82 * s, .34 * s, .05 * s, 8, hex);
}
