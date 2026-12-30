// Irrigation of the plains: canals of concrete flumes beside the farm roads, larger pumping and drainage stations, and gates in the river banks. A site module of
// public/countryside, drawn by the shared mesh.
//   Where: public/data/country/irrigation.json (scripts/bake-country-irrigation.mjs), read by format.js; keep-off.js leaves room for ../field and ../stream, which put
//   small canals, pump houses and wells, and all sorts of things on banks. The bank itself is measured by ../stream/bank.js.
//   When: calendar.js, after the year of the paddies. The canals: canal-line.js and profile.js say how one lies, canal-shapes.js and gates.js how it looks, canal.js
//   puts it on the ground. The stations: drain.js, lift.js, sluice.js. Boards, rails, ladders, staffs: safety.js.
// ESTIMATED: every single place and shape; sources are named in calendar.js, regions.js, sections.js, safety.js and station-shapes.js.
import { hash } from '../../nature/kit.js';
import { latitude } from '../field/calendar.js';
import { blockAt } from '../field/ground.js';
import { bankAt } from '../stream/bank.js';
import { CELL, bankReadiness } from '../stream/plan.js';
import { bankLift, dark, frozen, littered, pumping, raked, waterOn } from './calendar.js';
import { canal } from './canal.js';
import * as drains from './drain.js';
import { TILE, bankOf, canalsOf } from './format.js';
import { createKeepOff } from './keep-off.js';
import * as lifts from './lift.js';
import * as sluices from './sluice.js';

export const id = 'irrigation';
export const R = 220;
export const FINE = 45;

const REACH = 60;  // metres from the point of the file to the far edge of a site
const SURVEYS = 2; // banks measured in one look
const KEPT = 12;   // tiles with their canals

const ROOMS = { drain: drains.room, lift: lifts.room, sluice: sluices.room };
export const BUILD = { canal, drain: drains.drain, lift: lifts.lift, sluice: sluices.sluice };

const seedOf = (x, z) => Math.floor(hash(Math.round(x * 2), Math.round(z * 2), 400) * 1e6);

/** What of a site changes with day and hour. It is built again when the answer changes */
const STATE = {
  canal: (s, { day }) => waterOn(day, latitude(s.z)) + (frozen(day) ? 'i' : '') + (littered(day) ? 'l' : ''),
  drain: (s, { day, hour }) => (raked(day) ? 'r' : '') + (dark(hour) ? 'n' : ''),
  lift: (s, { day, hour }) => (pumping(day, hour, latitude(s.z)) ? 'p' : '') + (dark(hour) ? 'n' : ''),
  sluice: (s, { day }) => (bankLift(day, s.seed) ? '' : 's'),
};

export function createIrrigation({ canals, banks }) {
  const terrain = bankReadiness();
  const settled = createKeepOff();
  const tiles = new Map();
  const points = banks.map(bankOf);

  function tile(gx, gz) {
    const key = gx + '_' + gz;
    let list = tiles.get(key);
    if (!list) {
      list = canals[key] ? canalsOf(key, canals[key]).map(c => ({
        ...c, kind: 'canal', key: `canal${Math.round(c.x)}_${Math.round(c.z)}`, r: c.length / 2 + 2, seed: seedOf(c.x, c.z),
      })) : [];
      if (tiles.size >= KEPT) tiles.delete(tiles.keys().next().value);
      tiles.set(key, list);
    }
    return list;
  }

  /** The site at a point beside the water: null where no bank fits, undefined while the ground is not loaded */
  function survey(p, env) {
    if (!terrain.ready(Math.floor(p.x / CELL), Math.floor(p.z / CELL))) return undefined;
    const bank = bankAt(env, p.x, p.z);
    if (!bank) return null;
    const seed = seedOf(p.x, p.z);
    const { v, r } = ROOMS[p.kind](bank, seed);
    const [x, z] = bank.at(0, v);
    return { kind: p.kind, name: p.name, key: `${p.kind}${p.x}_${p.z}`, x, z, r, seed, bank };
  }

  const inPaddies = (s, env) => {
    s.block ||= blockAt(env, s.x, s.z);
    return !!s.block && (s.block.farm === 'rice' || s.block.farm === '');
  };

  return function sites(x, z, r, env) {
    terrain.begin();
    const found = [];
    for (let gx = Math.floor((x - r - REACH) / TILE); gx <= Math.floor((x + r + REACH) / TILE); gx++) {
      for (let gz = Math.floor((z - r - REACH) / TILE); gz <= Math.floor((z + r + REACH) / TILE); gz++) {
        for (const s of tile(gx, gz)) if (Math.hypot(s.x - x, s.z - z) < r + s.r && inPaddies(s, env)) found.push(s);
      }
    }
    let left = SURVEYS;
    for (const p of points) {
      if (Math.abs(p.x - x) > r + REACH || Math.abs(p.z - z) > r + REACH) continue;
      if (p.site === undefined && left > 0) {
        left--;
        p.site = survey(p, env);
      }
      if (p.site && Math.hypot(p.site.x - x, p.site.z - z) < r + p.site.r) found.push(p.site);
    }
    if (!found.length) return found;
    const time = { day: env.day, hour: env.hour };
    // One key for the life of a site: the renderer takes the old solids away before it builds a new version, so that a site does not stand in its own way
    return found.filter(s => settled(s, env)).map(s => ({ ...s, k: s.key, version: STATE[s.kind](s, time) }));
  };
}

export const load = async env => createIrrigation(await env.json('country/irrigation.json'));
export const sites = (data, x, z, r, env) => data(x, z, r, env);

export function* build(site, env, out) {
  yield* BUILD[site.kind](site, env, out);
}
