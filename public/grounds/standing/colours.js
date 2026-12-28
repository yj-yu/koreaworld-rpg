// Dull colours of the small things of parks, roads and yards. ESTIMATED
export const STEEL = [.56, .58, .59];
export const DARK = [.22, .24, .25];
export const CONCRETE = [.63, .62, .59];
export const GRANITE = [.62, .61, .59];
export const WHITE = [.88, .88, .85];
export const RED = [.7, .2, .16];
export const YELLOW = [.83, .67, .2];
export const BLUE = [.2, .34, .52];
export const GREEN = [.24, .4, .28];
export const WOOD = [.48, .37, .27];
export const GLASS = [.45, .53, .56];
export const INK = [.13, .15, .17];
export const WATER = [.3, .45, .48];
export const pick = (list, look) => list[look % list.length];
