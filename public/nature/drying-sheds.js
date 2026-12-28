// Yards where vegetables and fruit dry in the winter wind: radish leaves (siraegi) under black nets in the basin of Haean, Yanggu, peeled persimmons (gotgam) under
// open roofs in Sangju, Sancheong, Wanju and Yeongdong. Places, year and layout, no three.js: farmland.js draws them among its farms, so they cost no draw.
//   Haean: some 230 farms on 402 ha, cut from late October to early November, at least 60 days in the yard, sold from January (Yanggu county 2025). The yards have a
//   black net on top (Nongmin Shinmun, December 2026).
//   Sangju: picked from the middle of October to November, 45 days to a soft persimmon, 60 to a firm one (Nongmin Shinmun 2025-11-03); one house of 330 m2 holds
//   300,000 (Nate News 2026-12-14). The old villages are Namjang-dong and Soeun-ri.
// ESTIMATED: which fields, sizes of nets and roofs, rows, how fast the yards empty.
import { RACK } from './drying-racks.js';
import { hash } from './kit.js';

export const NET = 12;
export const ROOF = 13;
/** What hangs on a rack: 0 pollack, 1 saury (drying-racks.js), 2 radish leaves, 3 persimmons. BARE more: nothing left on it */
export const GREENS = 2;
export const PERSIMMON = 3;
export const BARE = 4;
/** [name, latitude, longitude, reach in m, share of its fields, load] */
export const SHEDS = [
  ['Haean', 38.2860, 128.1370, 2500, .16, GREENS],
  ['Namjang-dong', 36.4350, 128.1250, 1500, .4, PERSIMMON], ['Soeun-ri', 36.3750, 128.0900, 1500, .4, PERSIMMON],
  ['Sicheon', 35.2750, 127.8400, 2000, .25, PERSIMMON], ['Dongsang', 35.9050, 127.2900, 2500, .4, PERSIMMON], ['Yeongdong', 36.1750, 127.7800, 2500, .15, PERSIMMON],
];
export const placeSheds = xz => SHEDS.map(([name, lat, lon, r, share, fish]) => { const [x, z] = xz(lat, lon); return { name, x, z, r, share, fish }; });

// first rows up, all up, first rows down, all down. Day of the year, the last ones in the next
const YEAR = { [GREENS]: [298, 312, 370, 406], [PERSIMMON]: [288, 320, 345, 392] };

/** Share of the rows of a yard that are hung on a day of the year, 0 to 365 */
export function filled(load, day) {
  const [up, full, down, bare] = YEAR[load];
  const d = day < 200 ? day + 366 : day;
  if (d < up || d > bare) return 0;
  return d < full ? (d - up) / (full - up) : d > down ? (bare - d) / (bare - down) : 1;
}
/** How far persimmons have dried, 0 fresh from the knife, 1 dark and firm */
export const dried = day => Math.max(0, Math.min(1, ((day < 200 ? day + 366 : day) - 300) / 62));

/** Rows below a net or a roof: metres from its middle line. The rows leave an aisle in the middle */
export const rowsUnder = load => (load === GREENS ? [-7, -5.4, -3.8, -2.2, 2.2, 3.8, 5.4, 7] : [-3.7, -2.7, -1.7, 1.7, 2.7, 3.7]);
const TALL = { [GREENS]: 3.05, [PERSIMMON]: 3.95 };
const COVER = { [GREENS]: { kind: NET, w: 16, h: 3.5, far: 900 }, [PERSIMMON]: { kind: ROOF, w: 9.4, h: 5.6, far: 1300 } };

/** One net or roof with its rows. lead: the cover, which carries the rows: they stand where it stands or not at all */
function shed(i, j, n, load, day, u, v, l, add) {
  const { kind, w, h, far } = COVER[load];
  const lead = add(kind, u, v, l, w, h, { far, count: load });
  const left = filled(load, day);
  rowsUnder(load).forEach((off, k) => {
    const full = hash(i * 13 + n, j * 29 + k, 83) < left;
    add(RACK, u, v + off, l - 1.2, .8, TALL[load], { far: load === GREENS ? 330 : 280, count: load + (full ? 0 : BARE), lead });
  });
}

/** The sheds of a block: nets two by two, one to three roofs side by side. inside, add: the helpers of layBlock() */
export function laySheds(i, j, load, day, inside, add) {
  const fits = (u, v, l, w) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, b]) => inside(u + a * l / 2, v + b * w / 2));
  if (load === GREENS) {
    const l = 40 + 12 * hash(i, j, 84);
    let n = 0;
    for (const u of [-l / 2 - 4, l / 2 + 4]) for (const v of [-21, 0, 21]) if (hash(i * 7 + u, j * 5 + v, 85) < .7 && fits(u, v, l, 16)) shed(i, j, n++, load, day, u, v, l, add);
    return;
  }
  const n = 1 + Math.floor(3 * hash(i, j, 86));
  for (let k = 0; k < n; k++) {
    const l = 22 + 14 * hash(i + k, j, 87);
    const v = (k - (n - 1) / 2) * 15;
    if (fits(0, v, l, 9.4)) shed(i, j, k, load, day, 0, v, l, add);
  }
}
