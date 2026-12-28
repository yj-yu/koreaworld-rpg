// Amusement parks, water parks, luge tracks and sledge slopes outside Seoul, a site module of public/countryside (see public/nature/index.js). What rises over the trees,
// coasters, wheels, slides, is another one with a longer reach: skyline.js.
//   Which and where: public/data/grounds/rides_*.bin, scripts/bake-grounds-rides.mjs. When they are open: season.js.
//   MEASURED (OpenStreetMap through Overture, ODbL): the outlines of the places, the lines of luge tracks and coasters, many pools. ESTIMATED: what stands in a park and
//   where, all heights, sizes, colours. No ride, sign or colour is that of a real park. What moves: public/grounds/motion.
//   park/ rides    coaster/ station and train    luge/ tracks and sheds, sliding centre    water/ pools and what is beside them    snow/ slopes
import { framed } from '../stand.js';
import { cars, station } from './coaster/station.js';
import { chute } from './luge/chute.js';
import { ice } from './luge/ice.js';
import { shed } from './luge/shed.js';
import { gate, lights, stall } from './park/front.js';
import { bumper, carousel, cups, train } from './park/small.js';
import { away, listed, load } from './real.js';
import { carpet, slope } from './snow/slope.js';
import { pool } from './water/pool.js';
import { play, shades } from './water/shore.js';

export const id = 'rides';
export const R = 190;
export const FINE = 24;
export { away, load };
export const sites = (_, x, z, r, env) => listed(x, z, r, env, false);

const PLACED = { carousel, cups, bumper, train, gate, stall, lights, station, cars, shed, shades, play, slope, carpet, pool };
const LINES = { chute, ice };

export function* build(site, env, out) {
  if (LINES[site.kind]) yield* LINES[site.kind](site, env, out);
  else yield* PLACED[site.kind](site, framed(site, env), out);
}
