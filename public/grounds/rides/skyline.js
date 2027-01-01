// What is seen of the rides from far: coasters on their supports, great wheels, drop towers, swing rides, the ship, slides on their towers. The second site module of the
// group beside theme.js: only its reach differs, so that a wheel stands over the roofs of a town while a stall is not built there.
//   coaster/track.js    park/wheel.js    park/tall.js    water/slide.js
import { framed } from '../stand.js';
import { track } from './coaster/track.js';
import { drop, ship, swing } from './park/tall.js';
import { wheel } from './park/wheel.js';
import { away, listed, load } from './real.js';
import { slide, tower } from './water/slide.js';

export const id = 'rides-skyline';
export const R = 480;
export const FINE = 28;
export { away, load };
export const sites = (_, x, z, r, env) => listed(x, z, r, env, true);

const PLACED = { wheel, drop, ship, swing, tower };
const LINES = { track, slide };

export function* build(site, env, out) {
  if (LINES[site.kind]) yield* LINES[site.kind](site, env, out);
  else yield* PLACED[site.kind](site, framed(site, env), out);
}
