// Dongdaemun: the fabric market (동대문종합시장), the toy and stationery street (종로52길) and the wholesale shoe arcade (신발도매상가).
// Places, hours, prices and goods in one table, without anything of the browser, so that a test reads the same numbers as the game.
//   Read from: Kakao road view June and July 2026 (looked at, nothing stored), Seoul's mediahub 1305202 (December 2020), 2017366 (March 2026),
//   2018452 (June 2026) and 2001468 (April 2021), building outlines of the game.
//   Known: about 120 shops in the toy street, over 4,300 in the fabric market, which floor sells what, fabric and trims 8 to 18, accessory parts 9:30 to 19, Sundays closed.
//   Estimates (추정): hours of the toy street and the shoe arcade, every price, which shop stands where, all people. No sign carries the name of a real shop.
const { hypot, atan2, floor, max, min, round } = Math;
export const FACTS = { toyShops: 120, clothShops: 4300, opened: 1970 };

// ---- hours: [from, to], sun: open on Sundays
export const HOURS = {
  toys: { from: 9, to: 19, sun: true, estimate: true }, cloth: { from: 8, to: 18, sun: false }, beads: { from: 9.5, to: 19, sun: false },
  yarn: { from: 8, to: 19, sun: false }, shoes: { from: 8, to: 18, sun: false, estimate: true },
};
export const isOpen = (key, hour, day) => { const h = HOURS[key]; return hour >= h.from && hour < h.to && (h.sun || day !== 0); };

// ---- the toy street: the middle of the lane, and every wall that faces it as [x0, z0, x1, z1, metres to the middle, metres along the lane, wall height]
export const LANE = [[3057.2, -617.1], [3061.7, -609.8], [3063.6, -606.8], [3074.8, -594.2], [3121.8, -565.2], [3140.1, -560.5], [3154.8, -556.4], [3185.2, -549], [3236.1, -536.9], [3255.4, -535.1]];
export const GREEN = 1.45; // half the width of the green lane
import { FRONTS } from './dongdaemun-signs.js';
export const WALLS = [
  [3072.2,-601.6,3066.4,-607.7,2.7,17.5,10.5], [3087.5,-589.8,3073.2,-600,2.7,33.3,3.5], [3100.3,-582.6,3090.8,-588.4,3.5,51.2,7],
  [3109.7,-579.4,3102.7,-583.3,5.4,62.7,14], [3115.2,-573.9,3109.4,-576.6,3.2,70.8,7], [3130.2,-566.8,3116.7,-571.9,3.1,85,3.5],
  [3134.4,-565.7,3130.5,-566.7,3.6,94.5,3.5], [3145.6,-562.4,3137.5,-564.3,3,103.9,3.5], [3155.2,-560.5,3146.4,-562.4,3.5,113.4,3.5],
  [3160.9,-559.5,3156.1,-560.2,4,121.3,3.5], [3166,-558.7,3161.2,-559.5,4.5,126.5,3.5], [3173.2,-557.2,3167.1,-558.6,5,132.9,3.5],
  [3178.4,-555.5,3173.6,-556.6,4.6,139.3,3.5], [3191.6,-552.6,3189.2,-555.1,5.1,153.8,9.5], [3203,-549.4,3193.7,-551.3,4.2,162.1,3.5],
  [3210,-547.4,3203.5,-549.3,4.2,171,3.5], [3218.5,-545.5,3210.9,-546.9,3.9,179,3.5], [3228.5,-543.1,3221,-544.3,3.7,189.6,3.5],
  [3237.4,-540.8,3228.6,-542.1,3.3,198.1,3.5], [3243.6,-540,3237.9,-540.8,3.8,206.5,7], [3249,-539.8,3243.6,-540,3.8,211.9,7],
  [3256.2,-538.6,3250.4,-538.7,3.1,219.1,3.5], [3059.6,-606.7,3064.3,-596.5,3.5,14.7,17.5], [3065.8,-596,3074.1,-590.1,3.7,26.6,8.5],
  [3074.5,-590.5,3083.7,-584.6,3.3,36.1,7], [3085.8,-582.4,3096,-575.4,4.3,50.5,14], [3097,-574.4,3104.9,-569,5.2,63.1,3.5],
  [3107.1,-566.7,3115.7,-562.5,5.5,75.7,7], [3116.5,-562.3,3128.6,-559.3,4,86,3.5], [3132.5,-558.2,3137.9,-556.6,4.1,98.9,3.5],
  [3147.2,-551.4,3160.8,-549.3,5.5,118.8,14], [3163,-549.9,3168.2,-549,4,130.5,14], [3168.2,-549,3180,-546.2,4,139,14],
  [3188.9,-544.1,3199.3,-542.4,3.2,159.4,3.5], [3200.8,-541.2,3208.9,-539.5,3.8,170.6,3.5], [3211.8,-536.9,3216.3,-536.3,5.2,180.6,14],
  [3216.3,-535,3225.4,-533.2,6.1,187.8,14], [3227.5,-533.1,3239.3,-531.1,5.2,200.5,7], [3239.9,-531.2,3246.4,-530.9,5,209.3,3.5],
  [3249.8,-530.5,3254.9,-529.9,5.1,218.6,9.5],
];
export function along(pts) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { length: L.at(-1), at(s) { let i = 1; while (i < pts.length - 1 && L[i] < s) i++; const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = L[i] - L[i - 1], k = (s - L[i - 1]) / l, tx = (bx - ax) / l, tz = (bz - az) / l; return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, tx, tz }; } };
}
/** metres from a point to a line of points */
export function off(pts, x, z) { let best = 1e9; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); best = min(best, hypot(x - ax - dx * t, z - az - dz * t)); } return best; }

export const rand = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// cloth of the awnings as in the street: green, pink and thin stripes, plain sheets in turquoise, blue, yellow, pink and red
const AWN = ['awn0', '#1fa79c', 'awn1', '#2b86cf', '#f0bf2e', 'awn0', '#1f8a78', '#e8708c', 'awn2', '#c9303f', '#23b3b5', 'awn3', '#8f8780'];
/** The bays of the toy street: { x, z, yaw (out of the wall), w, d, depth of the stand and of the awning, trade, colours, closed for good } */
export function bays() {
  const out = [], r = rand(52);
  WALLS.forEach(([x0, z0, x1, z1, d, s, h], w) => {
    const l = hypot(x1 - x0, z1 - z0), n = max(1, round(l / 4.1)), tx = (x1 - x0) / l, tz = (z1 - z0) / l; let nx = -tz, nz = tx; const m = along(LANE).at(s); if ((m.x - (x0 + x1) / 2) * nx + (m.z - (z0 + z1) / 2) * nz < 0) { nx = -nx; nz = -nz; }
    for (let i = 0; i < n; i++) {
      const k = (i + .5) / n, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k, t = (r(), FRONTS[w].t.split(' ')), sold = t[min(t.length - 1, floor((n - 1 - i) * t.length / n))], a = floor(r() * AWN.length), dd = min(off(LANE, x + tx * l / n / 2, z + tz * l / n / 2), off(LANE, x - tx * l / n / 2, z - tz * l / n / 2), off(LANE, x, z));
      // the stand is as deep as leaves the green lane and a step beside it free, at both of its corners
      let D = min(1.65, dd - 1.6); const clear = q => [-.5, 0, .5].every(e => off(LANE, x + tx * (l / n - .16) * e + nx * q, z + tz * (l / n - .16) * e + nz * q) > GREEN + .22); while (D > .3 && !clear(D)) D -= .05;
      out.push({ id: `${w}-${i}`, x, z, yaw: atan2(nx, nz), w: l / n, d: dd, h, s, trade: sold === 'none' ? 'toy' : sold, stand: D - .35, roof: max(1.3, min(2.5, dd - .95)), awn: AWN[a], shut: (r() < .1 && s > 45) || sold === 'none', look: r() });
    }
  });
  return out;
}
export const TOYS = [
  { id: 'bubble', name: '비눗방울 총', won: 3000 }, { id: 'top', name: '줄팽이', won: 2000 }, { id: 'pen', name: '색연필 열두 색', won: 2500 },
];
export const CAPSULE = { won: 1000, prizes: ['공룡 피규어', '미니카', '반짝 스티커', '탱탱볼', '딱지', '요요', '고양이 열쇠고리', '무지개 스프링'] };
/** what falls out of the machine: every prize as likely as any other */
export const prize = v => CAPSULE.prizes[min(CAPSULE.prizes.length - 1, floor(v * CAPSULE.prizes.length))];

// ---- the fabric market
export const DOORS = [{ x: 2590.5, z: -493.9, yaw: Math.PI, name: '종로 쪽 문' }, { x: 2671.1, z: -384.5, yaw: 0, name: '청계천 쪽 문' }];
export const FLOORS = [
  { id: 'b1', name: '지하 1층 커튼, 이불, 털실', short: '지하 1층', hours: 'yarn', kinds: ['bed', 'yarn', 'yarn'] },
  { id: 'f1', name: '1층 단추, 레이스, 부자재', short: '1층', hours: 'cloth', kinds: ['button', 'lace', 'ribbon', 'button'] },
  { id: 'f2', name: '2층 원단', short: '2층', hours: 'cloth', kinds: ['cloth', 'cloth', 'cloth', 'cloth'] },
  { id: 'f5', name: '5층 액세서리 부자재', short: '5층', hours: 'beads', kinds: ['bead', 'bead', 'bead'] },
];
export const CLOTH = [ // [name, colour, won for one 마 (91 cm)]
  ['쑥색 린넨', '#7d8a5c', 6000], ['올리브 린넨', '#6d7448', 6000], ['연두 린넨', '#9aa86a', 6000], ['남색 모직', '#27324f', 12000], ['먹색 모직', '#34373d', 12000], ['잉크색 모직', '#1f3f5f', 12000],
  ['벽돌색 면', '#a2513a', 4500], ['주황 면', '#c96a35', 4500], ['팥색 면', '#7c3a3e', 4500], ['아이보리 면', '#e9e0c9', 4500], ['크림 면', '#efe3b8', 4500], ['회백색 면', '#d8d6cf', 4500],
];
export const YARD = .9144, MA = [1, 3, 8];
export const price = (won, ma) => won * ma;
export const ERRAND = { ma: 3, pay: 9000, xp: 15 };
/** the stall on the second floor that has cloth i, and what the errand of a day looks for */
export const errandOf = day => { const r = rand(day * 7919 + 13); return floor(r() * CLOTH.length); };
// the hall: three lanes with stalls on both sides, one floor at a time, metres
export const HALL = { x: 13, z0: 0, z1: 34, high: 2.95, lanes: [-8.7, 0, 8.7], wide: 2.4, cross: [[0, 2.6], [15.8, 18.2], [31.4, 34]], stall: 3.3 };
/** 48 stalls of a floor: { i, x, z (middle of the open front), yaw (out of the stall), w, d } */
export function stalls() {
  const out = [];
  for (const [front, yaw] of [[-9.9, 1], [-7.5, -1], [-1.2, 1], [1.2, -1], [7.5, 1], [9.9, -1]]) for (const z0 of [2.6, 18.2]) for (let k = 0; k < 4; k++) out.push({ i: out.length, x: front, z: z0 + (k + .5) * HALL.stall, yaw: yaw * Math.PI / 2, w: HALL.stall, d: 3.1 });
  return out;
}
export const LIFT = { x: -5.2, z: 1.1 }, START = { x: 0, z: 1.4 };
/** 0.3 m of body against stalls and walls */
export const hallHit = (x, z) => {
  const H = HALL, r = .28; if (x < -H.x + r || x > H.x - r || z < H.z0 + r || z > H.z1 - r) return true;
  if (H.cross.some(([a, b]) => z > a - (a ? .0 : 0) + (a ? r : 0) && z < b - (b < H.z1 ? r : 0))) return false;
  return !H.lanes.some(l => Math.abs(x - l) < H.wide / 2 - r);
};

// ---- the shoe arcade on Cheonggyecheon-ro: [letter, x0, z0, x1, z1] of each front, facing south
export const SHOES = [['A', 2835, -391.2, 2936, -391.7], ['B', 2949, -391.3, 3049, -392.3], ['C', 3065.8, -392.1, 3177.7, -394.9], ['D', 3191.2, -394.6, 3270.8, -395.4]];
export const SHOE = [['운동화', 25000], ['구두', 35000], ['겨울 부츠', 38000]];
