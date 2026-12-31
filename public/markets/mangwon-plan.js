// Mangwon market and Mangwon-dong World Cup market: where everything stands. No THREE here, so that the test can read it.
//   s: metres along the middle of the street, off: metres to its right side (west), seen in the direction of the line. Lines and mouths of the side streets: ../props-ext/market-lanes.js.
import { LANES } from '../props-ext/market-lanes.js';
import { REAL } from './mangwon-signs.js';
const { hypot, min, max, floor } = Math, frames = new Map();
/** The middle of a street with its corners rounded over 5 m: at(s, off) gives { x, z, ux, uz (along), nx, nz (to the right), yaw } */
export function frame(id) {
  if (frames.has(id)) return frames.get(id);
  const { line } = LANES.find(l => l.id === id), at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const L = at.at(-1), raw = s => { let i = 1; while (i < line.length - 1 && at[i] < s) i++; const t = (s - at[i - 1]) / (at[i] - at[i - 1]); return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]; };
  const P = []; for (let s = 0; s <= floor(L) + 1; s++) { let x = 0, z = 0, r = min(5, s, L - s); if (r < 0) r = 0; for (let k = -5; k <= 5; k++) { const q = raw(min(L, s) + k / 5 * r); x += q[0] / 11; z += q[1] / 11; } P.push([x, z]); }
  const pos = s => { const i = max(0, min(P.length - 2, floor(s))), t = s - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t]; };
  const F = { id, length: L, at(s, off = 0) { const [x, z] = pos(s), a = pos(s - 1), b = pos(s + 1), d = hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uz = (b[1] - a[1]) / d; return { s, x: x - uz * off, z: z + ux * off, ux, uz, nx: -uz, nz: ux, yaw: Math.atan2(ux, uz) }; } };
  frames.set(id, F); return F;
}
/** Where side streets come in: spans [from, to] along the street, right side (west), then left side. Free of shops. Read off the map of the game. */
export const MOUTHS = {
  mangwon: [[[34.4, 38.6], [54.4, 58.6], [74.6, 80], [96.4, 106.2], [130.6, 135.6], [173.6, 182.4], [213.4, 219.4]], [[37.8, 41], [52.4, 57.8], [76, 78.6], [97, 104.2], [152, 156.2], [173.8, 181.6], [213.9, 217.9]]],
  'mangwon-worldcup': [[[0, 4.6], [18.2, 23.8], [38.6, 44], [57.6, 65.4], [96.4, 104.4], [134, 138]], [[0, 2], [23.6, 26.6], [40.4, 45.6], [56.4, 65.5], [96.2, 104.2], [138, 140.4]]],
};
/** Crossings with a high roof: Mangwon [s] a round glass dome in the cream ceiling, World Cup an eight sided tower with louvres. Satellite pictures and road view. */
export const DOMES = { mangwon: [101.3, 177.8], 'mangwon-worldcup': [61.5, 100.2] };
/** The house walls behind the shops, piece by piece: [s of the middle, negative on the left side, width, metres from the middle of the street to the back wall, 1 where no tall house stands behind]. From the house walls of the game's map. */
export const SHOPS = {
  'mangwon': [[2.9,3.32,4.2,0], [6.2,3.32,4.2,0], [9.5,3.32,4.2,0], [12.8,3.32,4.2,0], [16.1,3.32,4.2,1], [19.5,3.32,3.54,0], [22.8,3.32,3.62,0], [26.1,3.32,3.74,0], [29.4,3.32,3.86,0], [32.7,3.32,3.9,0], [40.2,3.16,3.82,0], [43.3,3.16,3.95,0], [46.5,3.16,4.08,0], [49.7,3.16,4.2,0], [52.8,3.16,4.2,0], [60.2,3.2,4.17,0], [63.4,3.2,4.2,0], [66.6,3.2,4.2,0], [69.8,3.2,4.2,0], [73,3.2,4.2,0], [81.6,3.28,4.2,0], [84.9,3.28,4.2,0], [88.2,3.28,4.2,0], [91.5,3.28,4.2,0], [94.8,3.28,4.2,1], [107.9,3.49,4.2,0], [111.4,3.49,4.16,0], [114.9,3.49,4.12,0], [118.4,3.49,4.2,1], [121.9,3.49,4.2,0], [125.4,3.49,4.2,0], [128.9,3.49,4.2,0], [137.2,3.17,4.15,0], [140.3,3.17,4.16,0], [143.5,3.17,4.17,0], [146.7,3.17,4.19,1], [149.8,3.17,4.2,0], [153,3.17,4.2,0], [156.2,3.17,4.2,1], [159.3,3.17,4.2,0], [162.5,3.17,4.2,0], [165.7,3.17,4.2,1], [168.8,3.17,4.2,1], [172,3.17,4.2,1], [184.1,3.44,4.2,1], [187.6,3.44,4.2,1], [191,3.44,4.2,1], [194.5,3.44,4.2,1], [197.9,3.44,4.2,1], [201.3,3.44,4.2,1], [204.8,3.44,4.2,1], [208.2,3.44,4.2,1], [211.7,3.44,4.2,1], [221,3.14,4.2,1], [224.1,3.14,4.15,1], [227.3,3.14,4.12,0], [230.4,3.14,4.08,0], [233.6,3.14,4.07,1], [236.7,3.14,4.2,1], [239.8,3.14,4.14,0], [243,3.14,4.14,0], [246.1,3.14,4.14,0], [-2.9,3.33,4.05,0], [-6.2,3.33,4.04,0], [-9.5,3.33,4.04,0], [-12.8,3.33,4.04,1], [-16.2,3.33,3.96,1], [-19.5,3.33,4.03,0], [-22.8,3.33,4.15,0], [-26.2,3.33,4.2,1], [-29.5,3.33,4.07,1], [-32.8,3.33,4.07,0], [-36.1,3.33,4.06,0], [-42.9,3.8,4.06,0], [-46.7,3.8,3.95,0], [-50.5,3.8,3.84,0], [-59.3,3.03,4.2,0], [-62.3,3.03,4.2,0], [-65.4,3.03,4.2,0], [-68.4,3.03,4.02,0], [-71.5,3.03,4.08,0], [-74.5,3.03,4.14,0], [-80.1,3.07,3.88,1], [-83.2,3.07,3.78,1], [-86.3,3.07,3.7,1], [-89.3,3.07,4.2,1], [-92.4,3.07,4.2,0], [-95.5,3.07,4.2,0], [-105.9,3.41,4.09,0], [-109.3,3.41,3.96,0], [-112.7,3.41,4.11,0], [-116.2,3.41,4.2,1], [-119.6,3.41,4.2,0], [-123,3.41,4.2,0], [-126.4,3.41,4.2,1], [-129.8,3.41,3.97,0], [-133.2,3.41,3.96,0], [-136.6,3.41,3.96,1], [-140.1,3.41,4.2,0], [-143.5,3.41,4.11,0], [-146.9,3.41,4.03,0], [-150.3,3.41,3.94,0], [-158,3.52,3.95,1], [-161.5,3.52,3.95,0], [-165,3.52,4.03,0], [-168.5,3.52,4.1,0], [-172,3.52,4.18,0], [-183.2,3.23,3.19,0], [-186.4,3.23,3.25,0], [-189.7,3.23,3.33,0], [-192.9,3.23,4.2,1], [-196.1,3.23,4.2,1], [-199.4,3.23,4.13,0], [-202.6,3.23,4.18,0], [-205.8,3.23,4.2,0], [-209.1,3.23,4.2,1], [-212.3,3.23,4.04,0], [-219.6,3.31,3.91,0], [-222.9,3.31,4.2,1], [-226.2,3.31,4.2,0], [-229.5,3.31,4.2,0], [-232.8,3.31,4.2,0], [-236.1,3.31,4.2,1], [-239.4,3.31,4.2,0], [-242.7,3.31,4.19,0], [-246,3.31,4.11,0]],
  'mangwon-worldcup': [[6.3,3.4,3.18,0], [9.7,3.4,3.19,0], [13.1,3.4,3.23,0], [16.5,3.4,3.27,0], [25.7,3.7,4.7,0], [29.4,3.7,4.69,0], [33,3.7,4.68,0], [36.8,3.7,4.67,0], [45.7,3.4,4.7,0], [49.1,3.4,4.7,0], [52.5,3.4,4.7,0], [55.9,3.4,4.7,0], [67.1,3.44,4.7,0], [70.6,3.44,4.7,0], [74,3.44,4.7,0], [77.5,3.44,4.7,1], [80.9,3.44,4.39,1], [84.3,3.44,4.49,1], [87.8,3.44,4.59,1], [91.2,3.44,4.69,1], [94.7,3.44,4.7,1], [106,3.29,4.7,1], [109.3,3.29,4.59,1], [112.6,3.29,4.58,1], [115.9,3.29,4.56,1], [119.2,3.29,4.7,1], [122.5,3.29,4.56,1], [125.8,3.29,4.61,0], [129.1,3.29,4.7,0], [132.4,3.29,4.7,0], [139.8,3.61,4.68,0], [143.4,3.61,4.7,0], [147,3.61,4.7,0], [-3.5,3.09,4.7,0], [-6.6,3.09,4.7,0], [-9.7,3.09,4.7,0], [-12.8,3.09,4.7,1], [-15.9,3.09,4.7,0], [-19,3.09,4.7,0], [-22.1,3.09,4.7,0], [-28.3,3.45,4.7,0], [-31.8,3.45,4.7,0], [-35.2,3.45,4.7,0], [-38.7,3.45,4.7,1], [-47.4,3.6,4.7,1], [-51,3.6,4.7,1], [-54.6,3.6,4.7,1], [-105.9,3.38,3.56,1], [-109.3,3.38,3.1,1], [-112.7,3.38,3.16,1], [-116,3.38,3.27,1], [-119.4,3.38,4.41,1], [-122.8,3.38,4.36,0], [-126.2,3.38,4.33,0], [-129.6,3.38,4.22,1], [-132.9,3.38,4.15,0], [-136.3,3.38,4.08,0], [-141.8,2.81,4.01,1], [-144.6,2.81,3.97,1], [-147.4,2.81,3.92,1],[-67.2,3.41,4.7,1],[-70.61,3.41,4.7,1],[-74.03,3.41,4.7,1],[-77.44,3.41,4.7,1],[-80.84,3.41,4.7,1],[-84.25,3.41,4.7,1],[-87.66,3.41,4.7,1],[-91.08,3.41,4.7,1],[-94.48,3.41,4.7,1]],
};

// ---- who sells what follows the name of the real shop (mangwon-signs.js), the goods on the counter are an estimate (추정).
export const TRADE = {
  // key: [what the merchant is (merchants.js), picture behind the counter, goods]
  chicken: ['food', 'kitchen', ['chicken-red', 'chicken-gold', 'chicken-soy', 'chicken-red']],
  croquette: ['food', 'kitchen-warm', ['croquette', 'twist', 'croquette', 'corndog']],
  hotteok: ['food', 'kitchen-warm', ['hotteok', 'twist', 'hotteok', 'twist']],
  jeon: ['food', 'kitchen', ['bindae', 'smalljeon', 'smalljeon', 'chilli-fry']],
  bunsik: ['food', 'kitchen', ['tteokbokki', 'kimbap', 'sundae', 'mixed-fry', 'fishcake']],
  banchan: ['food', 'banchan', ['kimchi', 'namul-spinach', 'glass-noodle', 'squid-red', 'sprouts', 'anchovy', 'bracken', 'black-bean', 'lotus', 'spring-greens', 'egg-roll']],
  tteok: ['food', 'kitchen-warm', ['ricecake-half', 'ricecake-bean', 'ricecake-rolls', 'ricecake-half']],
  galbi: ['food', 'kitchen', ['patty', 'trotters', 'patty', 'sundae']],
  mandu: ['food', 'kitchen', ['dumpling', 'dumpling', 'dumpling']],
  noodle: ['food', 'noodle-room', []],
  fruit: ['fruit', 'fruit', ['apple', 'tangerine', 'pear', 'persimmon', 'strawberry', 'apple']],
  greens: ['greens', 'greens', ['cabbage', 'scallion', 'radish', 'carrot', 'onion', 'potato', 'sweetpotato', 'garlic', 'cucumber', 'greenchilli', 'redchilli', 'spinach', 'lettuce', 'mushroom']],
  fish: ['fish', 'fish', ['mackerel', 'croaker', 'hairtail', 'bream', 'squid', 'shrimp', 'clam', 'oyster', 'bluecrab']],
  meat: ['meat', 'butcher', []],
  dried: ['dried', 'dried', ['jujube', 'anchovy', 'redchilli', 'black-bean', 'garlic', 'mushroom']],
  goods: ['goods', 'goods', []],
  bedding: ['cloth', 'bedding', []],
  clothes: ['cloth', 'clothes', []],
  shoes: ['cloth', 'shoes', []],
  front: ['goods', 'goods', []], // a glass front: wine, beauty, phones, printing
};
const h32 = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
export const hash = h32;
let made = null;
/** Every shop: { id, lane, s, side, w, back, open: no house behind, trade, kind, pic, goods, name ('' if not known), sign, no, arm, dim, pen, corner, hours: [from, to], rest: closed on Mondays } */
export function shops() {
  if (made) return made; made = [];
  for (const id in REAL) for (const [k, side] of [['west', 1], ['east', -1]]) {
    const walls = SHOPS[id].filter(q => Math.sign(q[0]) === side).map(q => [Math.abs(q[0]), ...q.slice(1)]); let i = 0;
    for (const [from, to, rows] of REAL[id][k]) {
      const share = rows.reduce((a, r) => a + (r[3]?.wide || 1), 0); let at = from;
      for (const [name, trade, sign, more = {}] of rows) {
        const w = (to - from) * (more.wide || 1) / share, s = at + w / 2; at += w; const behind = walls.filter(q => Math.abs(q[0] - s) < (q[1] + w) / 2 - .3), T = TRADE[trade], key = `${id}/${side > 0 ? 'w' : 'e'}${i++}`, h = h32(key), late = T[0] === 'food';
        made.push({ id: key, lane: id, s, side, w, back: min(...behind.map(q => q[2])), open: behind.some(q => q[3]) ? 1 : 0, trade, kind: T[0], pic: more.pic || T[1], goods: T[2], name, sign, no: more.no, arm: more.arm, dim: more.dim, pen: more.pen, corner: more.corner, turn: more.turn, flag: more.flag, h,
          hours: [trade === 'tteok' || T[0] === 'fish' || T[0] === 'greens' ? 8 : 9 + (h >>> 9) % 2, late ? 20.5 + ((h >>> 11) % 2) * .5 : 19.5 + ((h >>> 11) % 3) * .5], rest: (h >>> 13) % 9 === 0 });
      }
    }
  }
  return made;
}
/** Is this shop open: hour 0 to 24, day 0 Sunday. Hours: most from 9 or 10 to 20 or 21, some closed on Mondays (articles of 2025 and 2026; which ones is made up). */
export const isOpen = (q, hour, day) => hour >= q.hours[0] && hour < q.hours[1] && !(q.rest && day === 1);
