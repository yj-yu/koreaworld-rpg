// Seoul Jungang market in Sindang, plan: where the posts, trusses, stalls, signs, benches and stairs stand, and the hours. No THREE here, tests read it.
//   Metres of the game: x to the east, z to the south. The covered street is the lane 'jungang' of ../props-ext/market-lanes.js, 276 m from Majang-ro to Toegye-ro.
//   Seen with our own eyes, nothing of it stored: city photographs of March 2025 (mediahub.seoul.go.kr/archives/2013696) and 2023 (.../2008582), road view of
//   both gates of June and July 2026. The city wants to put a timber gable in place of this roof in 2027, so this is the market of today.
//   Estimates (추정): which stall stands where, sizes, all prices that no photograph shows, how many stalls are shut.
import { joints } from '../props-ext/market-lanes.js';
export const LINE = [[3675.2, -197], [3676.3, -60], [3677.5, 0], [3679.3, 79]], HALF = 5.25, EAVE = 7;
export const midX = z => { let i = 1; while (i < LINE.length - 1 && LINE[i][1] < z) i++; const [a, b] = LINE[i - 1], [c, d] = LINE[i]; return a + (c - a) * (z - b) / (d - b); };
/** how much the street leans to the east for a metre south: the posts stand square to it */
export const leanAt = z => (midX(z + .5) - midX(z - .5));
/** Where side streets come in, kept free: [from, to] in z. West, east */
export const GAPS = { '-1': [[-173.5, -169.5], [-146.5, -142.5], [-120.5, -115.5], [-93.5, -89], [-66, -61.5], [-41, -37], [-6.8, -1.7], [29, 39]], 1: [[-175, -170], [-147, -143], [-121.5, -116.5], [-94.5, -90], [-67, -61.5], [-41.5, -37], [-18.5, -11], [15.8, 19.2], [28.5, 39], [52, 58]] };
/** Pairs of posts, on the joints of the shared roof (it has posts of its own at every second one) */
export const POSTS = joints(LINE, 8).map(p => p[1]), BAY = POSTS[1] - POSTS[0];
/** House fronts on both sides: [from, to, metres from the middle line], measured on the game's own houses. They carry the lime green band */
export const FRONTS = { '-1': [[-194.5,-184.5,8.82],[-183.5,-174.0,8.91],[-169.0,-158.0,8.81],[-157.0,-147.0,8.8],[-142.0,-132.0,10.43],[-131.5,-121.0,8.23],[-115.0,-104.0,8.86],[-103.0,-93.5,8.93],[-89.0,-78.5,7.66],[-77.0,-66.0,8.95],[-61.5,-52.5,8.98],[-51.5,-41.5,9.07],[-36.5,-26.5,9.27],[-26.0,-18.0,9.38],[-17.5,-12.5,10.06],[-12.0,-7.0,7.76],[0.0,14.5,9.1],[15.5,29.0,9.45],[39.0,49.0,9.19],[49.5,78.5,9.42]], 1: [[-195.0,-185.5,6.19],[-185.0,-175.5,6.41],[-170.0,-158.5,6.09],[-157.5,-147.5,6.11],[-143.0,-133.0,6.17],[-131.5,-122.0,6.38],[-116.0,-104.5,6.45],[-103.5,-95.0,6.55],[-89.5,-78.5,6.75],[-77.5,-67.5,6.85],[-61.5,-53.0,7.16],[-51.5,-41.5,7.23],[-37.0,-27.5,7.35],[-26.0,-19.0,7.73],[-10.5,2.0,7.03],[2.5,15.5,7.25],[19.5,28.0,7.16],[39.5,45.5,7.11],[46.0,48.5,7.26],[49.0,51.5,7.14],[58.5,68.5,7.15],[69.5,76.5,6.66]] };
const rnd = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
export { rnd as chance };
export const free = (side, a, b) => GAPS[side].every(([p, q]) => b < p - .3 || a > q + .3);
/** The ways down to the arcade below the street: middle, side */
export const STAIRS = [{ z: 24, side: 1 }, { z: -128, side: -1 }];
// what the blocks sell, from the south: food by Toegye-ro, chicken, offal and trotters, dried and half dried fish, greens and rice cakes (after the number plates)
const BLOCK = [[40, ['noodle', 'jok', 'gop', 'hen', 'rice']], [-5, ['hen', 'gop', 'jok', 'dry', 'off']], [-64, ['dry', 'jok', 'hen', 'veg', 'off']], [-118, ['dry', 'veg', 'rice', 'hen', 'noodle']], [-1e3, ['veg', 'dry', 'rice', 'gop', 'veg']]];
const last = {};
export const LONG = 3.2, AT = { '-1': 5.75, 1: 4.75 };
/** Every stall: { id, z, side, o: metres from the middle line, x, yaw towards the aisle, kind } */
export const STALLS = POSTS.slice(0, -1).flatMap((p, i) => [-1, 1].flatMap(side => [2.0, 5.88].map((d, k) => {
  const z = p + d, n = i * 4 + (side > 0 ? 2 : 0) + k, r = rnd(n), list = BLOCK.find(b => z > b[0])[1];
  if (!free(side, z - LONG / 2, z + LONG / 2) || STAIRS.some(s => s.side === side && Math.abs(s.z - z) < 5.4) || z > 74 || z < -193) return null;
  let q = Math.floor(rnd(n + 77) * list.length); if (list[q] === last[side]) q = (q + 1) % list.length; const kind = r < .1 ? 'shut' : list[q]; last[side] = kind;
  return { id: 's' + n, n, z, side, o: AT[side], x: midX(z) + side * AT[side], yaw: side > 0 ? -Math.PI / 2 : Math.PI / 2, kind };
}).filter(Boolean)));
export const TRADE = { hen: 'meat', jok: 'food', gop: 'food', off: 'food', dry: 'fish', rice: 'food', veg: 'greens', noodle: 'food', corn: 'food' };
/** The corn and chestnut seller at the south mouth, the round benches in the middle, the night tables */
export const CORN = { x: midX(70) - 1.5, z: 70 }, BENCHES = [50, 8, -30, -74, -108, -154].map((z, i) => ({ z, x: midX(z) - 1.1 + (i % 2) * .5 }));
/** hand carts left in the middle under a blue sheet, as in the photographs */
export const CARTS = [[63.5, 1.1], [-13, -1.2], [-88, 1.0], [-134, -.9]].map(([z, o]) => ({ z, o }));
export const SLOW = [58, -22, -100, -180];
export const HOURS = { open: 8, shut: 21, night: [18, 23] };
export const isOpen = h => h >= HOURS.open && h < HOURS.shut;
/** Tables on the street from 18 to 23 h, every day since 18 September 2026 (go.seoul.co.kr 2026-09-21, biz.heraldcorp.com/article/10868431) */
export const isNight = h => h >= HOURS.night[0] && h < HOURS.night[1];
export const TABLES = STALLS.filter(s => ['jok', 'gop', 'noodle', 'off'].includes(s.kind)).filter((s, i) => i % 2 === 0).map((s, i) => ({ id: 't' + i, s, x: s.x - s.side * 1.95, z: s.z, seats: [[-.62, 0], [.62, 0], [0, -.62], [0, .62]] }));
