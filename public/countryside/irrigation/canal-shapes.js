// Shapes of a canal of concrete flumes, metres. The frame lies on the line of the canal at height 0: x along it, y the height over the sea, +z towards the field.
// ESTIMATED: thickness of the walls, legs, headwalls and drops. Sizes of the channel: sections.js.
import { tint } from '../../nature/kit.js';
import { CONCRETE, FOAM, ICE, LEAVES, SILT, WATER } from './palette.js';

const INTO = .15; // metres the walls reach into the ground
export const SURFACE = { full: .09, low: .24 }; // metres of the water under the rim

/** One piece of the channel. water: 'dry', 'low' or 'full' */
export function channel(S, { a, b, ya, yb, lo }, sec, water, shade) {
  const { half, inner, deep, shell } = sec;
  const c = tint(CONCRETE, shade);
  const inside = tint(CONCRETE, shade * .82);
  // a wall that looks to +z where `front`, from the rim down to a depth under it, or to a height
  const wall = (z, front, da, db, col) => {
    const [l, r, p, q, dl, dr] = front ? [a, b, ya, yb, da, db] : [b, a, yb, ya, db, da];
    S.quad([l, p - dl, z], [r, q - dr, z], [r, q, z], [l, p, z], col);
  };
  const flat = (z1, z0, under, col) => S.quad([a, ya - under, z1], [b, yb - under, z1], [b, yb - under, z0], [a, ya - under, z0], col);
  const [da, db] = shell ? [shell, shell] : [ya - lo + INTO, yb - lo + INTO];
  wall(half, true, da, db, c);
  wall(-half, false, da, db, c);
  wall(inner, false, deep, deep, inside);
  wall(-inner, true, deep, deep, inside);
  flat(half, inner, 0, tint(c, 1.08));
  flat(-inner, -half, 0, tint(c, 1.08));
  if (water === 'dry') flat(inner, -inner, deep, SILT);
  else flat(inner, -inner, SURFACE[water], WATER);
  if (shell) S.quad([a, ya - shell, -half], [b, yb - shell, -half], [b, yb - shell, half], [a, ya - shell, half], inside);
}

/** Leg under a flume at t. top: height of its underside, foot: ground */
export function leg(S, t, top, foot, half) {
  S.box(t, foot - .3, 0, .22, top - foot + .3, half * 1.7, tint(CONCRETE, .88));
}

/** Block at the end of a run, where the water goes on underground. foot: lowest ground */
export function headwall(S, t, rim, foot, half) {
  S.box(t, foot - .2, 0, .24, rim - foot + .28, half * 2 + .3, tint(CONCRETE, .94), { top: tint(CONCRETE, 1.05) });
}

/** Drop between two level pieces at t: the wall it falls over, and white water at its foot. way: 1 where the water runs towards +x */
export function drop(far, near, t, high, low, foot, sec, water, way) {
  const { half, inner, deep } = sec;
  for (const e of [-1, 1]) far.box(t, foot - .2, e * (half + .06), .5, high - foot + .24, .12, tint(CONCRETE, .92));
  far.box(t, foot - .1, 0, .16, high - deep - foot + .1, inner * 2, tint(CONCRETE, .8));
  if (water === 'dry') return;
  const x = t + way * .1;
  const [y1, y0] = [high - SURFACE[water] + .01, low - SURFACE[water]];
  const sheet = [[x, y1, way * inner], [x, y1, -way * inner], [x + way * .22, y0, -way * inner], [x + way * .22, y0, way * inner]];
  far.quad(sheet[3], sheet[2], sheet[1], sheet[0], FOAM);
  const [l, r] = way > 0 ? [x + .22, x + .9] : [x - .9, x - .22];
  near.quad([l, y0 + .03, inner * .8], [r, y0 + .03, inner * .5], [r, y0 + .03, -inner * .5], [l, y0 + .03, -inner * .8], tint(FOAM, .92));
}

/** What lies on the floor of a drained canal: leaves, and frozen puddles. draws: fixed numbers 0 to 1, four for each thing */
export function litter(S, piece, sec, { ice, leaves }, draws) {
  const at = q => piece.a + .5 + (piece.b - piece.a - 1.4) * q;
  const floor = t => piece.ya + (piece.yb - piece.ya) * (t - piece.a) / (piece.b - piece.a) - sec.deep;
  if (ice) {
    const t = at(draws[0]);
    const w = sec.inner * (.55 + .4 * draws[1]);
    const l = .5 + draws[2];
    const y = Math.max(floor(t - l), floor(t + l)) + .03;
    S.slab([[t - l, 0], [t - l * .5, w], [t + l * .6, w * .8], [t + l, -w * .2], [t + l * .3, -w], [t - l * .7, -w * .7]], y - .02, y, ICE);
  }
  if (!leaves) return;
  for (let k = 0; k + 3 < draws.length; k += 4) {
    const t = at(draws[k]);
    const z = (draws[k + 1] - .5) * 1.5 * sec.inner;
    const y = floor(t) + .05;
    const [p, q] = [.07 + .06 * draws[k + 2], .05 + .05 * draws[k + 3]];
    S.quad([t - p, y, z], [t, y + .015, z + q], [t + p, y, z], [t, y + .015, z - q], LEAVES[k / 4 % LEAVES.length]);
  }
}
