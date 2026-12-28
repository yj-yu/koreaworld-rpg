// The year of one dry field: which crop of its programme stands there on a day, and how old it is. A programme is one crop, or two that follow each other: 'onion+soybean'.
// Between crops lies ridged soil. A second crop waits for the harvest of the first and is out of the way before the first is set again.
import { CROPS } from './crops.js';

const SOUTH = 35;
const NORTH = 37.5;
const YEAR = 365;
const CLEARED = 6; // days a field needs between two crops, and up to TURNED more. ESTIMATED
const TURNED = 9;

const lerp = (a, b, t) => a + (b - a) * t;
const mod = v => (v % YEAR + YEAR) % YEAR;
/** 0 in the south, 1 in the north */
export const northness = lat => Math.max(0, Math.min(1, (lat - SOUTH) / (NORTH - SOUTH)));
const between = ([s0, s1, n0, n1], k, t) => lerp(lerp(s0, s1, t), lerp(n0, n1, t), k);

/** The crops of a programme in a year: [{ crop, set, cut }], `cut` later than `set` and past 365 where it falls into the next year. t: 0 (first field) to 1 (last) */
export function yearOf(programme, lat, t) {
  const k = northness(lat);
  const terms = programme.split('+').map(crop => {
    const { set, cut } = CROPS[crop];
    return set ? { crop, set: between(set, k, t), cut: between(cut, k, t) } : { crop, set: 0, cut: YEAR };
  });
  const [first, then] = terms;
  if (then) {
    const free = first.cut % YEAR + CLEARED + TURNED * t;
    const late = Math.max(0, free - then.set);
    then.set += late;
    then.cut = Math.min(then.cut + late * .6, first.set + YEAR * (first.cut < YEAR) - CLEARED);
  }
  return terms;
}

/** { crop, age, left } while a crop stands: days since it was set and until it is cut. Otherwise { bare: days since the last harvest, wait: until the next crop, last, next } */
export function stateOf(programme, lat, t, day) {
  const year = yearOf(programme, lat, t);
  let last = null;
  let next = null;
  for (const term of year) {
    const { crop, set, cut } = term;
    const age = mod(day - set);
    if (age < cut - set) return { crop, age, left: cut - set - age, set, cut };
    const bare = mod(day - cut);
    const wait = mod(set - day);
    if (!last || bare < last.bare) last = { bare, crop };
    if (!next || wait < next.wait) next = { wait, crop };
  }
  return { crop: null, bare: last.bare, last: last.crop, wait: next.wait, next: next.crop };
}
