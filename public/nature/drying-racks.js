// Racks where fish freeze and dry in the winter wind: pollack in Yongdae-ri below Jinburyeong and in Hoenggye below Daegwallyeong, saury in Guryongpo. Layout and year,
// no three.js: farmland.js draws them among its farms, so they cost no draw of their own.
//   Yongdae-ri: some twenty yards on 20 ha, logs tied up in December, hung from January to April (Maeil Shinmun 2021-02-02, Korea Tourism Organization). Hoenggye: a
//   million fish a winter. ESTIMATED: which fields, rows and their size.
import { hash } from './kit.js';

export const RACK = 11;
/** [name, latitude, longitude, reach in m, share of its fields, fish: 0 pollack, 1 saury] */
export const YARDS = [
  ['Yongdae-ri', 38.1975, 128.3480, 2600, 1, 0], ['Hoenggye', 37.6740, 128.7050, 1000, .5, 0], ['Guryongpo', 35.9700, 129.5450, 1700, .5, 1], ['Geojin', 38.4400, 128.4470, 900, .2, 0],
];
export const PITCH = 3.4;
/** The bare logs stand from December, fish hang from Christmas to the middle of April. Day of the year, 0 to 365 */
export const standing = day => day > 334 || day < 112;
export const hung = day => day > 356 || day < 104;

/** The yard block i, j belongs to, or null. x, z: its middle */
export function yardAt(yards, i, j, x, z) {
  for (const yard of yards) if (Math.hypot(yard.x - x, yard.z - z) < yard.r && hash(i, j, 81) < yard.share) return yard;
  return null;
}
export const placeYards = xz => YARDS.map(([name, lat, lon, r, share, fish]) => { const [x, z] = xz(lat, lon); return { name, x, z, r, share, fish }; });

/** Rows of racks across a block, with a lane for the cart after every sixth. reach, add: the helpers of layBlock() */
export function layRacks(i, j, fish, day, reach, add) {
  if (!standing(day)) return;
  let k = 0;
  for (let v = -150; v <= 150; v += PITCH) {
    if (k++ % 7 === 6) continue;
    const span = reach(v);
    if (!span) continue;
    const n = Math.max(1, Math.round((span[1] - span[0]) / 48));
    const l = (span[1] - span[0]) / n;
    for (let q = 0; q < n; q++) if (hash(i * 31 + q, j * 17 + Math.floor(k / 7), 82) > .22) add(RACK, span[0] + (q + .5) * l, v, l - 5, 1, 3.3, { far: 520, count: fish });
  }
}

/** Metres from a place to the edge of the nearest block with a drying yard among the blocks of farmland.js, 0 inside */
export function yardWithin(blocks, x, z) {
  let least = Infinity;
  for (const b of blocks?.values() || []) {
    if (b?.farm !== 'racks' && b?.farm !== 'sheds') continue;
    least = Math.min(least, Math.hypot(Math.max(0, Math.abs((b.i + .5) * 240 - x) - 120), Math.max(0, Math.abs((b.j + .5) * 240 - z) - 120)));
  }
  return least;
}
