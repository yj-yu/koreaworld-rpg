// Gable roofs whose tip is cut by a short hip, as on small offices of the 1930s to 1950s, and gables that stand across them.
// Frames are Kit frames, ridge along x. Slopes and covers come from modern-east.
import { slope } from '../modern-east/parts-roofs.mjs';

const REST = .17, THICK = .14; // as in modern-east: surface above the wall top, thickness of a slope
const ridge = (k, p, q, c, s = 1) => k.beam([p[0], p[1] + c.rh * s * .35, p[2]], [q[0], q[1] + c.rh * s * .35, q[2]], c.rw * s, c.rh * s, c.ridge, { ends: 'both', under: false });

/**
 * Roof over a wall rectangle X, Z (half sizes) whose walls end at `top`. cut: half width of the hip at the tip of each gable
 * (0: plain gable), hipPitch its slope, ends: which gables are built ('l', 'r').
 * Returns the ridge height y, height(z) of the surface and the line [[u, y], ...] that the gable walls follow below it.
 */
export function cutGable(k, { X, Z, top, pitch = .5, over = .6, end = .4, cut = 0, hipPitch = .9, cover, board, ends = 'lr', ridgeScale = 1 }) {
  const x = X + end, z = Z + over, y = top + REST - pitch * over, Y = top + REST + pitch * Z, yc = Y - pitch * cut, r = cut ? x - (Y - yc) / hipPitch : x;
  const xl = ends.includes('l') ? r : x, xr = ends.includes('r') ? r : x;
  for (const s of [1, -1]) {
    const a = s > 0 ? -x : x, b = -a, ra = s > 0 ? -xl : xr, rb = s > 0 ? xr : -xl;
    slope(k, [a, y, z * s], [b, y, z * s], [a, yc, cut * s], [b, yc, cut * s], cover);
    if (cut) slope(k, [a, yc, cut * s], [b, yc, cut * s], [ra, Y, 0], [rb, Y, 0], cover);
  }
  ridge(k, [-xl, Y, 0], [xr, Y, 0], cover, ridgeScale);
  for (const [name, e] of [['l', -1], ['r', 1]]) if (ends.includes(name)) {
    if (cut) {
      slope(k, [e * x, yc, e * cut], [e * x, yc, -e * cut], [e * r, Y, 0], [e * r, Y, 0], cover);
      k.beam([e * (x + .02), yc - .1, -cut], [e * (x + .02), yc - .1, cut], .08, .22, board, { ends: 'both' });
      for (const s of [1, -1]) ridge(k, [e * r, Y, 0], [e * x, yc, s * cut], cover, .8);
    }
    for (const s of [1, -1]) k.beam([e * (x - .02), yc - .1, cut * s], [e * (x - .02), y - .1, z * s], .08, .26, board, { ends: 'q' });
  }
  for (const s of [1, -1]) k.beam([-x, y - .08, s * (z + .02)], [x, y - .08, s * (z + .02)], .06, .2, board, { ends: 'both' });
  const flat = cut ? yc + hipPitch * end - THICK - .02 : Y - THICK, b = (Y - THICK - flat) / pitch, low = top + REST - THICK;
  return { y: Y, eave: y, cutAt: yc, height: d => Y - pitch * Math.abs(d), line: b > .01 ? [[-Z, low], [-b, flat], [b, flat], [Z, low]] : [[-Z, low], [0, flat], [Z, low]] };
}

/** Outline of the wall between `top` and the line of a gable, for face() of civic-west. */
export const gableField = (line, top) => [[line[0][0], top], [line.at(-1)[0], top], ...[...line].reverse()];
