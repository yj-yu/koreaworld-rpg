// What is built on a mapped site and how far it is. MEASURED: the outline, and the tags construction=* (one site in five) and opening_date (one in eleven).
// ESTIMATED: the kind elsewhere, from size, shape and the buildings of the game round it, and every stage. The stage follows the opening date where the map has
// one, else a number drawn from the place of the site.
import { hash } from '../../../../public/nature/kit.js';
import { lengthOf } from '../shapes.mjs';
import { cellOf } from '../../korea-cells.mjs';

export const STAGES = ['earth', 'piles', 'foundation', 'frame', 'shell'];
export const NOW = 2026 + 11.5 / 12; // of the source, release 2026-12-16
const SEEN = 250;       // metres round a site in which its neighbours count
const TOWN = 150000;    // square metres from which a site is the building land of a whole quarter
const [FLATS, HOME, SHOP, WORKS] = [1, 2, 3, 6]; // uses of the buildings of the game, scripts/lib/korea-cells.mjs
const TALL = 24;        // metres from which a building with flats is a block of an estate

const TAGS = [
  [/^(trunk|trunk_link|tertiary|railway|rail|subway|service|path|platform|turntable|unclassified)$/, 'road'],
  [/^(park|parking|parking_space|plaza|square|farm|landfill|aerodrome|rest_area|zoo|leisure)$/, 'earth'],
  [/^(industrial.*|_building|military)$/, 'plant'],
  [/^(apartments?|residential)$/, 'flats'],
  [/./, 'house'],
];
const SAID_NOTHING = /^(yes|construction|building|ar)$/;

/** Year and share of it, or null: the map has 2027, 2027-03, 2027.03., 20270301, 2027년 3월 and worse */
export function yearOf(text) {
  const [, year, month] = /^(20\d\d)(?:[^\d]*(\d\d?))?/.exec(text || '') || [];
  if (!year) return null;
  const m = +month;
  return +year + (m >= 1 && m <= 12 ? m : 12) / 12;
}

/** Long and narrow, however it bends: a road or railway. Width of a strip with this outline, and its length for each metre of it */
export function strip(ring, size) {
  const round = lengthOf([...ring, ring[0]]);
  const wide = 2 * size / round;
  return { wide, slim: round / 2 / wide };
}

/** Buildings round a place: how many of which use, and how high they usually are */
export function neighbours([x, z], reach) {
  const r = reach + SEEN;
  const by = { flats: 0, homes: 0, shops: 0, works: 0, all: 0, high: 0 };
  const heights = [];
  for (let i = Math.floor((x - r) / 500); i <= Math.floor((x + r) / 500); i++) {
    for (let j = Math.floor((z - r) / 500); j <= Math.floor((z + r) / 500); j++) {
      const { b, bm } = cellOf(i, j);
      b.forEach((P, n) => {
        if (Math.hypot(P[0] - x, P[1] - z) > r) return;
        const [use, high] = bm[n] || [0, 0];
        by.all++;
        if (use === FLATS && high >= TALL) by.flats++;
        if (use === FLATS || use === HOME) by.homes++;
        if (use === SHOP) by.shops++;
        if (use === WORKS) by.works++;
        if (use !== HOME) heights.push(high);
      });
    }
  }
  heights.sort((p, q) => p - q);
  by.high = heights[Math.floor(heights.length * .7)] || 0;
  return by;
}

/** 'road', 'earth', 'plant', 'flats', 'house' or 'town', or null where the map says that nothing is built */
export function kindOf({ tags, points }, size, near) {
  const said = tags.construction;
  if (said === 'no' || tags.crop) return null;
  const { wide, slim } = strip(points, size);
  if (wide < 45 && slim > 9) return 'road';
  const named = said && !SAID_NOTHING.test(said) ? TAGS.find(([like]) => like.test(said))[1] : null;
  if (named === 'road') return 'earth';
  if (size > TOWN && named !== 'plant' && named !== 'earth') return 'town';
  if (named === 'flats') return size > 4000 ? 'flats' : 'house';
  if (named) return named;
  if (near.works > 3 && near.works > near.homes / 2) return 'plant';
  if (size > 7000 && near.flats > 2) return 'flats';
  if (near.all < 4 && size > 4000) return 'earth';
  return 'house';
}

const YEARS = { flats: 2.6, town: 4, house: 1.6, plant: 1.1, earth: 1.5, road: 3 }; // from the first digger to the opening
const UPTO = [.12, .22, .36, .84, 1.01]; // share of that time at which each stage is over

/** Share of the time that has passed, 0 to 1 */
export function progress(kind, opening, seed) {
  const year = yearOf(opening);
  const draw = hash(seed, 3, 41);
  if (year === null) return .04 + .94 * draw;
  return Math.max(.03, Math.min(.98, 1 - (year - NOW) / YEARS[kind] + .1 * (draw - .5)));
}

export const stageOf = share => STAGES[UPTO.findIndex(v => share < v)];

/** Share of the storeys that stand while the frame grows, 0 to 1 */
export const grown = share => Math.max(0, Math.min(1, (share - UPTO[2]) / (UPTO[3] - UPTO[2])));
