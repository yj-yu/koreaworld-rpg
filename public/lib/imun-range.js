// Where the ground of new estates lies (public/nature/imun-ground.js), world metres: x0, z0, x1, z1. PLOTS: Imun and Hwigyeong, DAEJO: Daejo 1, DEUNGCHON: Deungchon 1, YONGDAP: Yongdap-dong, TRINIONE: Banpo Jugong 1.
// Shared by the module that draws it and by props-ext/park-planting.js, which plants its beds. tests/imun-estates.mjs, tests/daejo-estate.mjs and tests/deungchon-estate.mjs, tests/yongdap-estate.mjs, tests/trinione-estate.mjs compare them with the files.
export const PLOTS = [[7019, -4110, 7407, -3440], [7281, -3111, 7709, -2752], [7325, -3814, 7733, -3240]];
export const DAEJO = [[-4990, -5204, -4519, -4730]];
export const DEUNGCHON = [[-10600, 1852, -10260, 2057]];
export const YONGDAP = [[6198, -265, 6515, 175]];
export const HAENGDANG = [[5085, 900, 5372, 1190]]; // Haengdang 7
export const TRINIONE = [[668, 7160, 1189, 7496]];
/** Metres from a point to the nearest of them, 0 inside */
export const plotGap = (x, z, plots = PLOTS) => Math.min(...plots.map(([a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d))));
export const onPlot = (x0, z0, x1, z1) => PLOTS.concat(DAEJO, DEUNGCHON, YONGDAP, HAENGDANG, TRINIONE).some(([a, b, c, d]) => x0 < c && x1 > a && z0 < d && z1 > b);
