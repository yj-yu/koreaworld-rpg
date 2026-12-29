// Colours of the yards, dulled by dust and sun so that they lie well beside the ground of the game. ESTIMATED
import { hash, tint } from '../../nature/kit.js';

export const STEEL = [.5, .52, .53];
export const ZINC = [.6, .62, .63];
export const DARK = [.15, .15, .16];
export const RUBBER = [.1, .1, .11];
export const GLASS = [.2, .26, .3];
export const CONCRETE = [.6, .59, .56];
export const RUST = [.42, .27, .19];
export const PRIMER = [.45, .21, .16];
export const YELLOW = [.76, .6, .2];
export const RED = [.62, .16, .12];
export const WHITE = [.8, .8, .77];
export const WOOD = [.56, .45, .31];
export const LAMP = [1, .94, .78];
export const PANELS = [[.72, .74, .73], [.42, .52, .58], [.62, .64, .58], [.35, .47, .46]]; // coated sheet

/** One of a list, with a little difference in its brightness */
export const pick = (list, seed, n = 0) => tint(list[Math.floor(hash(seed, n, 73) * list.length)], .92 + .14 * hash(seed, n, 74));
