// What stands at which bank: one place at most in a square of the land. Pure rules on what bank.js measured.
// ESTIMATED: every single place and how often each kind comes. No surveyed crossing, gauge or golf course is among them.
import { hash } from '../../nature/kit.js';
import * as field from '../field/index.js';
import { bankAt, levelGround, shores } from './bank.js';
import { cabinShare, cycled, golfShare } from './regions.js';

export const CELL = 150;
const WOOD = 1;
const FARM = 11;
const EMPTY = .4;        // share of the banks that stay as they are
const HOME = 13000;      // the banks of Seoul are those of public/nature
const HAN = 27000;       // so are those of the broad river before and after it
const MEADOW = new Set([2, 4, 5, 7, 8, 12]); // grass, earth, sand, bare ground
// Riversides that public/props/river-parks.js has laid out: Taehwa, Geumho, Yeongsan, Gapcheon. [x0, z0, x1, z1]
const PARKS = [[191600, 219600, 212600, 228700], [130600, 181500, 156400, 194800], [-20500, 255900, -4300, 279300], [31300, 123800, 39100, 142800]];

/** Circle of ground a kind takes: { v, r }, v: its middle towards the water, from the water line */
export function circleOf(kind, { width, crest }) {
  // round everything from the water line to a depth of v behind it, half metres to either side
  const strip = (v, half) => ({ v: v / 2, r: Math.hypot(half, v / 2) + 2 });
  switch (kind) {
    case 'stones': case 'weir': return { v: width / 2, r: width / 2 + 8 };
    case 'cabin': return { v: 13, r: 20 };
    case 'golf': return { v: crest - 14, r: 34 };
    case 'cycle': return { v: crest - 7, r: 9 };
    case 'camp': return strip(crest - 10, 10.5);
    case 'bathing': return strip(crest - 4, 11);
    case 'steps': case 'gauge': return strip(crest, 9.5);
    default: return { v: -1, r: 12 }; // angling, pebbles, reeds
  }
}

/** What is round a bank: shares of wood and farmland behind it, the next road and the meadow */
export function traits(env, bank) {
  let wood = 0;
  let farm = 0;
  let n = 0;
  for (const v of [14, 30, 50]) {
    for (const u of [-40, -20, 0, 20, 40]) {
      const cover = env.cover(...bank.at(u, bank.crest - v));
      n++;
      if (cover === WOOD) wood++;
      if (cover === FARM) farm++;
    }
  }
  const { crest } = bank;
  const road = env.road(...bank.at(0, crest - 6), 14);
  return {
    ...bank,
    wood: wood / n,
    farm: farm / n,
    road: !!road && !road.way.bridge,
    county: env.county(bank.x, bank.z)?.name,
    meadow: levelGround(env, bank, [-12, 12], [crest - 14, crest - 2], MEADOW),
    course: levelGround(env, bank, [-32, 32], [crest - 26, crest - 2], MEADOW, 1.2),
    far: Math.abs(env.H(...bank.at(0, bank.width + 9)) - env.H(...bank.at(0, crest))),
  };
}

/** Weight of each kind that fits a bank */
export function fitting(t) {
  const brook = !t.lake && t.width >= 7 && t.width <= 26;
  const upland = t.level > 45;
  const out = {
    stones: brook && t.rise < 4.5 && t.far < 1.6 ? 3 : 0,
    weir: !t.lake && t.width >= 9 && t.width <= 38 && t.farm > .2 && t.rise < 4.5 ? 2.2 : 0,
    pebbles: !t.lake && upland && t.crest < -3 ? 1.6 : 0,
    steps: t.rise > 1.2 && t.rise < 5 && t.crest > -16 && t.crest < -2 && t.wood < .6 ? 1.8 : 0,
    angling: t.lake ? 1.6 : t.width >= 25 ? 1.2 : 0,
    cabin: t.lake && t.width >= 120 ? 6 * cabinShare(t.county) : 0,
    gauge: !t.lake && t.width >= 14 && t.rise > 1.2 ? .15 : 0,
    cycle: !t.lake && t.width >= 60 && t.road && cycled(t.county) ? 5 : 0,
    golf: !t.lake && t.width >= 35 && t.course ? 5 * golfShare(t.county) : 0,
    bathing: !t.lake && t.width <= 45 && t.wood >= .3 && upland ? 3.5 : 0,
    camp: t.width >= 25 && t.meadow ? 2 : 0,
    reeds: t.level < 160 && t.wood < .7 ? 1.6 : 0,
  };
  return Object.entries(out).filter(([, w]) => w > 0);
}

/** The kind for a draw from 0 to 1, or null */
export function choose(t, draw) {
  if (draw < EMPTY) return null;
  const list = fitting(t);
  let left = (draw - EMPTY) / (1 - EMPTY) * list.reduce((sum, [, w]) => sum + w, 0);
  for (const [kind, w] of list) {
    left -= w;
    if (left < 0) return kind;
  }
  return null;
}

export const reserved = (x, z) => Math.hypot(x, z) < HOME || PARKS.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);

// hasTerrainAt is a lookup of the 1 km terrain tile (src/streamer.js).
// A missing tile can cover a whole column of river cells. Check it once
// per scan, leaving all six expensive bank searches for loaded cells.
const TILE = 1000;

export function bankReadiness() {
  const tiles = new Map();
  function loaded(streamer, x, z) {
    const key = Math.floor(x / TILE) * 65536 + Math.floor(z / TILE);
    let yes = tiles.get(key);
    if (yes === undefined) {
      yes = !!streamer.hasTerrainAt(x, z);
      tiles.set(key, yes);
    }
    return yes;
  }
  return {
    begin() {
      if (tiles.size) tiles.clear();
    },
    ready(i, j) {
      const streamer = globalThis.__game?.streamer;
      if (!streamer?.hasTerrainAt) return true;
      const x = (i + .5) * CELL, z = (j + .5) * CELL;
      return loaded(streamer, x - CELL, z - CELL) && loaded(streamer, x + CELL, z - CELL) &&
        loaded(streamer, x - CELL, z + CELL) && loaded(streamer, x + CELL, z + CELL);
    },
  };
}

export function pick(i, j, env) {
  const mx = (i + .5) * CELL;
  const mz = (j + .5) * CELL;
  // The empty share is unconditional in choose(). Avoid surveying both
  // bank lines and computing county and bank traits for those cells.
  const draw = hash(i, j, 302);
  if (draw < EMPTY || reserved(mx, mz)) return null;
  const list = shores(env, i * CELL, j * CELL, CELL);
  if (!list.length || !env.county(mx, mz)) return null;
  const first = Math.floor(hash(i, j, 301) * list.length);
  for (let k = 0; k < Math.min(3, list.length); k++) {
    const bank = bankAt(env, ...list[(first + k) % list.length]);
    if (!bank || bank.width > 200 && Math.hypot(mx, mz) < HAN) continue;
    const kind = choose(traits(env, bank), draw);
    if (!kind) return null;
    const { v, r } = circleOf(kind, bank);
    const [x, z] = bank.at(0, v);
    // pumps and canals of the fields come down to the water as well
    if (field.sites(null, x, z, r, env).length) return null;
    return { key: `${kind}${i}_${j}`, kind, x, z, r, bank, seed: Math.floor(hash(i, j, 303) * 1e6), draw: hash(i, j, 304) };
  }
  return null;
}

/** Of places that overlap, which happens at the edge of two squares, the one with the higher draw stays */
export const clearOf = list => list.filter(a => !list.some(b => a !== b && b.draw > a.draw && Math.hypot(a.x - b.x, a.z - b.z) < a.r + b.r));
