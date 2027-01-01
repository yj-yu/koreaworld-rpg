// Golf courses and driving ranges outside Seoul, a site module of public/countryside.
//   Which and where: public/data/grounds/golf_*.bin, scripts/bake-grounds-golf.mjs. Fairways and rough are part of the ground: scripts/paint-golf-ground.mjs.
//   course.js greens, tees, bunkers, water, stakes    range.js nets and bays    surface.js outlines on the ground
//   The park golf on river meadows is another thing: public/countryside/stream/golf.js.
import { frame } from '../../countryside/hill/frame.js';
import { bunker, green, stake, tee, water } from './course.js';
import { bays, net } from './range.js';
import { store as real } from './real.js';

export const id = 'golf';
export const R = 240;
export const FINE = 35;

export const load = () => real;
export const away = store => {
  store.clear();
  return [];
};
export const sites = (store, x, z, r) => store.near(x, z, r);

const BUILD = { green, tee, bunker, water, stake, net, bays };

export function* build(site, env, out) {
  yield* BUILD[site.kind](site, frame(site, env), env, out);
}
