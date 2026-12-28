// Dull colours of concrete, stone, steel and turf of dams. ESTIMATED: the map names none
import { hash, mix, tint } from '../../nature/kit.js';
import { turf } from '../../countryside/hill/seasons.js';

export const CONCRETE = [.62, .61, .57];
export const PALE = [.7, .69, .65];
export const WET = [.4, .41, .37];
export const TRACK = [.58, .55, .47];
export const ASPHALT = [.33, .33, .33];
export const STEEL = [.6, .62, .63];
export const DARK = [.27, .28, .29];
export const GLASS = [.22, .29, .33];
export const LAMP = [.96, .93, .82];
export const RED = [.68, .16, .13];
export const WHITE = [.86, .86, .83];
export const ORANGE = [.86, .4, .12];
export const FOAM = [.78, .82, .82];
export const GATES = [[.3, .43, .5], [.42, .5, .46], [.34, .37, .4], [.5, .42, .3]];
const STONES = [[.53, .51, .47], [.49, .48, .45], [.56, .53, .47], [.5, .5, .5]];

/** Rubble laid by hand or tipped: every patch a little different */
export const stone = (look, ...at) => tint(mix(STONES[look % STONES.length], [.45, .46, .36], .1 + .08 * hash(at[0], at[1], 5)), .95 + .09 * hash(at[0] * 31 + look, at[1], 6));
/** Grass of the slope: rougher and browner than a lawn */
export const grass = (day, look, ...at) => tint(mix(turf(day), [.45, .42, .29], .34 + .08 * hash(at[0], at[1], 7)), .93 + .07 * hash(at[0] * 17 + look, at[1], 8));
/** Concrete poured block by block */
export const poured = (look, ...at) => tint(CONCRETE, .9 + .14 * hash(at[0] * 13 + look, at[1], 9));
export const gateColour = look => GATES[look % GATES.length];
