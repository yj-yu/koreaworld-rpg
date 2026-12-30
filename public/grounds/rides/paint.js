// Colours of the rides: bright paint that has been in the sun for some years. ESTIMATED, no ride is painted after a real one.
export const WHITE = [.85, .84, .8];
export const STEEL = [.58, .6, .61];
export const DARK = [.2, .21, .23];
export const CONCRETE = [.63, .62, .59];
export const ASPHALT = [.36, .36, .36];
export const WOOD = [.52, .39, .27];
export const GLASS = [.24, .32, .37];
export const LAMP = [.95, .84, .56];
export const BULBS = [[.95, .8, .45], [.9, .45, .35], [.5, .75, .85], [.9, .88, .8]];
export const RED = [.67, .23, .19];
export const YELLOW = [.82, .66, .26];
export const BLUE = [.24, .41, .56];
export const GREEN = [.29, .49, .37];
/** Pairs that go together: body and trim */
export const PAINT = [
  [RED, WHITE], [BLUE, YELLOW], [GREEN, WHITE], [[.72, .43, .23], BLUE], [[.47, .33, .52], YELLOW], [[.27, .52, .54], WHITE], [[.75, .5, .53], WHITE], [YELLOW, RED],
];
export const pick = (list, look) => list[look % list.length];
