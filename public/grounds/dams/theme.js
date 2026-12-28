// What stands on the dams outside Seoul and is seen from near: railings, lamps, stairs, the sluice on the slope, gauge, boards, ring buoy, name stone. A site module of
// public/countryside. The bodies themselves are another one with a longer reach: skyline.js, which also tells what is measured.
import { intake } from './intake.js';
import { lamp, rail, stairs } from './rail.js';
import { away, partsNear, store } from './real.js';
import { buoy, gauge, name, warning } from './signs.js';

export const id = 'dams';
export const R = 170;
export const FINE = 30;

export const load = () => store;
export { away };
export const sites = (_, x, z, r, env) => partsNear(x, z, r, env, false);

const BUILD = { rail, lamp, stairs, intake, gauge, warning, buoy, name };

export function* build(part, env, out) {
  yield* BUILD[part.kind](part, env, out);
}
