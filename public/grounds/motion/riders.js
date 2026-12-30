// Those who ride: plain seated figures of stiff parts, fixed to what carries them. The people of the countryside (public/countryside/people) have joints and their own mesh; one
// sees riders only from outside and in motion. No faces, no real clothing brands. ESTIMATED: how many seats are taken.
import { hash } from '../../nature/kit.js';

const TOPS = [[.62, .24, .2], [.22, .36, .55], [.8, .78, .72], [.28, .44, .32], [.72, .55, .22], [.3, .3, .34], [.58, .4, .52]];
const LEGS = [[.2, .23, .32], [.28, .27, .26], [.42, .38, .32]];
const SKIN = [.78, .6, .48];
const HAIR = [.12, .1, .09];
const HELMETS = [[.78, .2, .16], [.85, .85, .82], [.2, .4, .62], [.85, .68, .18]];

const pick = (list, seed, n) => list[Math.floor(hash(seed, n, 71) * list.length)];

/** Is seat n of thing `seed` taken? share: of all seats */
export const taken = (seed, n, share = .6) => hash(seed, n, 73) < share;

/**
 * Somebody who sits with the seat at (x, y, z) and looks along +z. helmet: on a luge. back: metres that the shoulders are behind the hips (one leans or lies back).
 * Seen from afar: body and head, from near by the legs too
 */
export function rider(far, near, x, y, z, seed, { helmet = false, back = .08, size = 1 } = {}) {
  const top = pick(TOPS, seed, 1);
  const h = size;
  const up = Math.sqrt(Math.max(.04, .5 ** 2 - back ** 2)) * h;
  const b = back * h;
  const at = (u, v, w) => [x + u, y + v, z + w];
  // the body as a prism that leans back
  const [w, d] = [.19 * h, .12 * h];
  const P = [at(-w, 0, d), at(w, 0, d), at(w, 0, -d), at(-w, 0, -d)];
  const Q = [at(-w, up, d - b), at(w, up, d - b), at(w, up, -d - b), at(-w, up, -d - b)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    far.quad(P[i], P[j], Q[j], Q[i], top);
  }
  far.quad(Q[0], Q[1], Q[2], Q[3], top);
  far.box(x, y + up + .02, z - b * 1.1, .18 * h, .23 * h, .19 * h, helmet ? pick(HELMETS, seed, 2) : SKIN, { top: helmet ? pick(HELMETS, seed, 2) : HAIR });
  if (!helmet) near.box(x, y + up + .12 * h, z - b * 1.1 - .03, .2 * h, .15 * h, .17 * h, HAIR);
  near.box(x, y, z + .28 * h, .34 * h, .15 * h, .5 * h, pick(LEGS, seed, 3), { bottom: true });
  for (const e of [-1, 1]) near.box(x + e * .23 * h, y + up * .45, z + .1 * h - b * .5, .08 * h, .1 * h, .42 * h, top, { bottom: true });
}
