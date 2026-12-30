// Colours of the surfaces and of the paint on them. ESTIMATED: the map names a surface at best, never its colour.
import { mix } from '../../nature/kit.js';
import { turf } from '../../countryside/hill/seasons.js';

export const WHITE = [.93, .93, .9];
export const YELLOW = [.88, .76, .25];
export const STEEL = [.62, .64, .65];
export const NET = [.8, .81, .8];
export const FENCE = [.2, .4, .29];
export const DIRT = [.66, .55, .41]; // masato, weathered granite
export const TRACK = [.62, .27, .21];

const RED = [.58, .27, .21];
const GREEN = [.22, .43, .31];
const BLUE = [.2, .36, .55];
const GREY = [.5, .5, .49];

/** Court and its surround, by the variant of the pitch */
const PAIRS = [[GREEN, RED], [BLUE, GREEN], [GREEN, [.27, .5, .36]], [BLUE, [.28, .47, .6]]];
export const CLAY = [.6, .38, .26];

/** Colour of a whole surface */
export function groundOf(surface, variant, env) {
  if (surface === 'dirt') return DIRT;
  if (surface === 'sand') return [.78, .7, .54];
  if (surface === 'turf') return [[.23, .44, .2], [.26, .47, .22], [.2, .41, .21], [.25, .43, .24]][variant];
  if (surface === 'grass') return mix(turf(env.day), [.3, .5, .22], .35);
  if (surface === 'hard') return GREY;
  return PAIRS[variant][1];
}

/** Colour between the lines of a court, or null where it is the same as round it */
export function courtOf(surface, variant) {
  if (surface === 'urethane') return PAIRS[variant][0];
  return surface === 'hard' && variant === 1 ? GREEN : null;
}

/** Lines on sand and dirt are tapes or lime, on hard ground paint */
export const lineOn = surface => (surface === 'dirt' ? [.87, .84, .77] : WHITE);
