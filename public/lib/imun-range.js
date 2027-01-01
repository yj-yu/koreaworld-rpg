// Where the ground of the new estates of Imun and Hwigyeong lies (public/nature/imun-ground.js), world metres: x0, z0, x1, z1.
// Shared by the module that draws it and by props-ext/park-planting.js, which plants its beds. tests/imun-estates.mjs compares it with the file.
export const PLOTS = [[7019, -4110, 7407, -3440], [7281, -3111, 7709, -2752], [7325, -3814, 7733, -3240]];
/** Metres from a point to the nearest of them, 0 inside */
export const plotGap = (x, z) => Math.min(...PLOTS.map(([a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d))));
export const onPlot = (x0, z0, x1, z1) => PLOTS.some(([a, b, c, d]) => x0 < c && x1 > a && z0 < d && z1 > b);
