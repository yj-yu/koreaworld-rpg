// Gyeongui Line Forest Park (경의선숲길) through Sinsu, Daeheung and Yeomni: where everything stands. Read by forestpath.js (what stands there) and
//   ../sights/forestpath.js (who sits and walks there). The Yeonnam stretch is ../places/forest-park.js.
//   (t, o): t metres along the park from Sogang University station (0) toward Gongdeok (1420), o metres to the right of its middle line (south).
//   SOURCES. Footpaths, tap, toilets: OpenStreetMap contributors, ODbL 1.0. Facts: the Daeheung stretch opened in 2012, the Sinsu stretch in 2016 with a girl
//   on the rail and a boy who listens at it; a walk of metasequoias, a tunnel of cherries and zelkovas in Yeomni (parks.seoul.go.kr, ko.wikipedia.org 경의선숲길).
//   Order of the plantings, paving, hedges, pergolas, toilets, screens and fences: looked at on street level pictures of June 2026, none of them kept.
//   ESTIMATES: every size, the exact spots (good to about 4 m), number of trees, and the map on the boards. The two figures, the halt, the basin and the map board: after
//   photographs of the city's newsroom (mediahub.seoul.go.kr/archives/2013972 and 2004009), looked at only.
const { hypot, max, min } = Math;
export const LINE = [[-3620, 1710], [-3573.7, 1763.5], [-3546.2, 1807.9], [-3515, 1863], [-3470, 1932], [-3433, 1989], [-3385, 2054], [-3344, 2096], [-3305, 2130], [-3259, 2163], [-3208.7, 2188], [-3153, 2213], [-3057.9, 2243.4], [-2981.7, 2270.4], [-2932, 2291], [-2878, 2317], [-2830, 2344], [-2737, 2400], [-2640, 2455], [-2468, 2549]];
const RUN = []; { let t = 0; for (let i = 0; i + 1 < LINE.length; i++) { const a = LINE[i], b = LINE[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]); RUN.push([t, a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, l]); t += l; } }
const seg = t => { let i = 0; while (i + 1 < RUN.length && t >= RUN[i + 1][0]) i++; return RUN[i]; };
const mid = t => { const s = seg(t), d = t - s[0]; return [s[1] + s[3] * d, s[2] + s[4] * d]; };
/** place and direction at (t, o): [x, z, yaw]. In a frame turned by yaw, +x runs along the park and +z to its south side */
export function spot(t, o = 0) {
  const a = mid(max(0, t - 9)), b = mid(t + 9), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, p = mid(t);
  return [p[0] - uz * o, p[1] + ux * o, Math.atan2(-uz, ux)];
}
/** value of a table [[t, v], ...] at t */
export const at = (T, t) => { if (t <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (t <= T[i][0]) { const [a, p] = T[i - 1], [b, q] = T[i]; return p + (q - p) * (t - a) / (b - a); } return T.at(-1)[1]; };

/** the walks: from, to, middle line, width, kind: 'block' light concrete block, 'earth' rolled brown earth, 'slab' large stone slabs */
export const PATHS = [
  { a: 184, b: 432, w: 3.4, kind: 'block', o: [[184, -7], [210, -7.3], [225, -8.3], [240, -9.3], [255, -9.4], [270, -7.9], [300, -6.3], [330, -5.4], [360, -6.8], [405, -7.8], [432, -7.9]] },
  { a: 184, b: 432, w: 2.8, kind: 'earth', o: [[184, 5.3], [210, 3.9], [225, 3.1], [255, 2.5], [285, 2.5], [330, 3.7], [360, 5.8], [390, 5.2], [432, 4.1]] },
  { a: 432, b: 574, w: 3.4, kind: 'block', o: [[432, -5.6], [470, -4.6], [520, -4.2], [574, -4.8]] },
  { a: 606, b: 677, w: 4.2, kind: 'block', o: [[606, 1.6], [677, 3.2]] },
  { a: 688, b: 878, w: 5, kind: 'block', o: [[688, 5.8], [740, 6.4], [800, 5.6], [850, 5.2], [878, 6.2]] },
  { a: 890, b: 1164, w: 3.4, kind: 'earth', o: [[890, 11.4], [945, 11.8], [1000, 12.6], [1060, 11.4], [1110, 11], [1164, 10.4]] },
  { a: 890, b: 1164, w: 3.6, kind: 'block', o: [[890, -4], [940, -1], [1010, -3], [1064, 0], [1105, 1], [1164, 0]] },
  { a: 1182, b: 1408, w: 4.6, kind: 'slab', o: [[1182, 2], [1230, 4], [1300, 2], [1360, 5], [1408, 4]] },
  { a: 1182, b: 1408, w: 3, kind: 'earth', o: [[1182, -7], [1240, -6], [1300, -7.4], [1408, -6]] },
];
/** open floors: t from and to, o from and to, kind */
export const FLOORS = [[184, 226, -11.2, 2.2, 'block'], [560, 574, -10, 6, 'block'], [606, 614, -3, 7, 'block'], [1096, 1164, 2.8, 8.4, 'slab'], [1140, 1164, -9, 2.8, 'slab'], [1182, 1206, -10, 15, 'slab'], [1384, 1408, -10, 16, 'slab']];
/** planted ground: t from and to, o from and to, 'lawn' or 'soil' (leaf litter under trees) */
export const BEDS = [
  [184, 226, 6.8, 9.4, 'soil'], [226, 250, -11.2, -10, 'lawn', 12], [250, 432, -14, -10, 'lawn', 12], [226, 432, -5, 1.6, 'lawn', 12], [226, 432, 5.6, 10, 'soil', 12],
  [432, 560, -12.5, -6.6, 'soil', 12], [432, 560, -2.4, 6.6, 'soil', 12],
  [614, 677, -3.6, -.6, 'soil', 12], [614, 677, 5.6, 8.2, 'soil', 12], [688, 878, -4, 3, 'soil', 12], [688, 878, 8.9, 11, 'soil', 12],
  [890, 1140, -10.6, -6.2, 'soil', 12], [890, 1096, 1.6, 9.4, 'soil', 12], [890, 1164, 13.4, 15.6, 'soil', 12],
  [1206, 1384, -10.6, -8.8, 'soil', 12], [1206, 1384, -4.4, -.6, 'soil', 12], [1206, 1384, 7.8, 16, 'lawn', 12],
];
/** clipped hedges (철쭉, 회양목, 사철나무): t from and to, o, width, height */
export const HEDGES = [
  [188, 222, 8, 1.7, .8], [228, 430, 8.6, 2.2, .95], [251, 430, -11.6, 1.2, .7], [436, 556, 5.6, 1.5, .7], [436, 556, -7.6, 1.1, .55],
  [616, 676, -2.6, 1.3, .7], [616, 676, 7.2, 1.3, .7], [690, 876, -3, 1.5, .75], [690, 876, 1.8, 1.4, .5], [700, 860, 9.6, 1, .6],
  [892, 1138, -9.6, 1.8, .9], [892, 1092, 7.8, 1.8, .7], [900, 1092, 3, 1.5, .6], [892, 1162, 14.8, 1.3, .7],
  [1210, 1382, -9.8, 1.3, .8], [1210, 1382, -2.6, 1.6, .6], [1210, 1382, 8.8, 1.2, .5], [1210, 1382, 15.2, 1.2, .8],
];
/** rows of trees: kind, t from and to, o, step, height, spread, scatter in o and t */
export const ROWS = [
  ['meta', 232, 430, 7.2, 6.2, 18, 1, .4], ['pine', 188, 216, 6.6, 4.6, 13, .55, 1.2], ['zelk', 236, 428, -3, 9, 8.2, 1.05, 1.6], ['zelk', 252, 428, -11.8, 8, 9, 1, .5],
  ['zelk', 438, 556, .6, 5.6, 9, 1.05, 1.4], ['zelk', 442, 556, 4.2, 6.5, 8.6, 1.05, .8], ['zelk', 438, 556, -9.8, 6, 9.4, 1, 1],
  ['zelk', 618, 674, -1.6, 5.5, 9.4, 1.1, .4], ['zelk', 618, 674, 6.6, 6, 9, 1.1, .3],
  ['zelk', 691, 876, -.8, 6.4, 10.2, 1.05, .8], ['zelk', 694, 876, 2.4, 9.5, 9.4, 1.1, .4], ['zelk', 692, 876, 9.6, 7, 9.8, 1.05, .3],
  ['gink', 892, 1160, 14.2, 6.4, 15, .6, .3], ['meta', 894, 1010, 9.2, 8, 16, .9, .4], ['zelk', 894, 1092, 5.2, 6.4, 10, 1.05, 1.6], ['zelk', 896, 1136, -8.4, 6.6, 10.6, 1.05, 1], ['pine', 940, 1090, 2.6, 17, 12, .7, .5],
  ['zelk', 1106, 1160, 4.4, 8, 8.4, 1.05, .2], ['zelk', 1142, 1162, -5, 7, 8.4, 1.05, .2],
  ['zelk', 1212, 1382, -9.4, 6.4, 10, 1.1, .5], ['zelk', 1212, 1382, -2.8, 7, 9, 1, .9], ['zelk', 1212, 1382, 11.6, 10, 7.2, .95, 2.4], ['zelk', 1186, 1204, 10.6, 7, 8.4, 1, .2],
];
/** benches: t, o, looks to the south (1) or north (-1), 'back' timber with a back, 'stone' granite block */
export const BENCHES = [
  [196, -9.6, 1, 'stone'], [203, -9.6, 1, 'stone'], [210, -9.6, 1, 'stone'], [252, -6.6, 1, 'back'], [276, -5.2, 1, 'back'], [312, -3, 1, 'back'], [338, -2.8, 1, 'back'], [372, -4.2, 1, 'back'], [418, -5.4, 1, 'back'],
  [452, -2.2, -1, 'back'], [490, -1.8, -1, 'back'], [528, -1.6, -1, 'back'], [636, 4.9, -1, 'back'], [716, 3, 1, 'back'], [748, 3.4, 1, 'back'], [782, 2.8, 1, 'back'], [822, 2.4, 1, 'back'], [856, 2.3, 1, 'back'],
  [912, -.4, -1, 'back'], [952, 1.6, -1, 'back'], [1000, 0, -1, 'back'], [1032, .8, -1, 'back'], [1112, 7, -1, 'stone'], [1122, 7, -1, 'stone'], [1150, -4, 1, 'stone'],
  [1230, -4.8, -1, 'back'], [1262, -4.9, -1, 'back'], [1298, -5.3, -1, 'back'], [1304, -5.3, -1, 'back'], [1340, 1, 1, 'back'], [1392, 9, -1, 'stone'],
];
/** one of a kind: name, t, o, turn against the park */
export const THINGS = [
  ['rails', 206, -2.6, 0], ['girl', 207, -2.6, Math.PI], ['boy', 204.6, -2.6, 0], ['trough', 208, -4.35, 0], ['trough', 207.2, -2.45, 0], ['gate', 213, -2.6, 0], ['pergola', 218, -9.4, 0], ['pergola', 398, -2.2, 0], ['board', 192, 3.4, Math.PI], ['board', 570, -8.7, Math.PI / 2], ['board', 1190, -3.2, Math.PI], ['halt', 566, -4.4, 0], ['sheet', 571, -6, Math.PI / 2], ['daisies', 572.4, -4.4, Math.PI / 2],
  ['gym', 466, 1.6, 0], ['gym', 1070, 5.4, 0], ['slats', 742, 10.3, 0], ['pavilion', 1052, 5.6, 0], ['dome', 1101, 6.6, 0], ['fins', 1246, -9.6, 0], ['rails', 1218, 1, 0], ['pots', 1396, -8, 0], ['round', 1194, 6, 0],
];
/** the shallow basin of 선통물천, a stream now under the road: t from and to, o, width of the water */
export const BASIN = [203, 247, -12.6, 2];
/** iron fence along a road: from, to, o */
export const FENCES = [[440, 556, 6.7], [890, 1010, -10.8]];
/** bollards across the ends of the park: t, o from and to */
export const BOLLARDS = [[183, -13, 8], [575.5, -10, 6], [605, -3, 7], [889, -5, 14], [1166, -9, 14], [1181, -10, 15], [1409, -10, 16]];
/** lamp posts: t, o */
export const LAMPS = [...[190, 222, 254, 286, 318, 350, 382, 414].map(t => [t, -4.8]), ...[446, 478, 510, 542].map(t => [t, -2.4]), ...[622, 654].map(t => [t, -.3]), ...[700, 732, 764, 796, 828, 860].map(t => [t, 8.6]), ...[900, 932, 964, 996, 1028, 1060].map(t => [t, 1.2]), ...[1092, 1124, 1156].map(t => [t, -2.2]), ...[1192, 1224, 1256, 1288, 1320, 1352, 1384].map(t => [t, -1])];
export const STEP = 24, FROM = 182, TO = 1410;
/** nothing is planted here: the park's crossings, the floors and the one-off pieces */
export function clear(t, o, r = 0) {
  for (const [a, b, c, d] of FLOORS) if (t > a - r && t < b + r && o > c - r && o < d + r) return false;
  for (const p of PATHS) if (t > p.a - r && t < p.b + r && Math.abs(o - at(p.o, t)) < p.w / 2 + r) return false;
  for (const [k, a, c] of THINGS) if (k !== 'board' && k !== 'daisies' && k !== 'sheet' && k !== 'girl' && k !== 'boy' && k !== 'trough' && Math.abs(t - a) < 3.6 + r && Math.abs(o - c) < 2.6 + r) return false;
  return true;
}
/** the way of those who walk through: metres t and the walk they are on */
export const ofWalk = (i, t) => at(PATHS[i].o, t);
