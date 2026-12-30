// Hillsides of the country: family graves, forest fire watch, stone heaps on passes, work in the woods, check dams, terraced fields.
// One site module of public/countryside; every kind has a grid of places and a builder, and may have a season.
import { banners, buildBanner, buildCabin, cabins } from './fire-watch.js';
import { build as buildChestnuts } from './chestnuts.js';
import { build as buildDam, dams } from './check-dam.js';
import { build as buildGraves } from './graves.js';
import { graves } from './graves-plan.js';
import { build as buildHives } from './hives.js';
import { build as buildCairn, passes } from './pass-cairn.js';
import { build as buildSandam } from './sandam.js';
import { build as buildSap } from './sap.js';
import { fireSeason, fruiting, netsOut, rains, sapRuns, strawHats } from './seasons.js';
import { build as buildLogs } from './shiitake.js';
import { build as buildTerraces, terraces } from './terraces.js';
import { chestnuts, hives, logs, sap } from './woods-plan.js';

export const id = 'hill';
export const R = 220;
export const FINE = 45;

// reach: metres from which a kind is looked for; roads are only known near the player
export const KINDS = {
  grave: { grid: graves, reach: R, build: (s, env, out) => (s.style === 'jeju' ? buildSandam : buildGraves)(s, env, out) },
  terrace: { grid: terraces, reach: R, build: buildTerraces },
  cabin: { grid: cabins, reach: R, build: buildCabin },
  chestnut: { grid: chestnuts, reach: R, build: buildChestnuts },
  sap: { grid: sap, reach: 130, build: buildSap, season: sapRuns },
  dam: { grid: dams, reach: 160, build: buildDam },
  logs: { grid: logs, reach: 120, build: buildLogs },
  hives: { grid: hives, reach: 120, build: buildHives },
  pass: { grid: passes, reach: 160, build: buildCairn },
  banner: { grid: banners, reach: 140, build: buildBanner, season: fireSeason },
};

const JUMP = 400; // metres between two looks: the player was carried somewhere else
const WAIT = 6;   // looks until villages, ground and roads of the new place have come

/** Answers whether the surroundings are known, so that nothing is remembered about a cell too early */
export function createArrival() {
  let last = null;
  let looks = 0;
  return (x, z, env) => {
    if (!last || Math.hypot(x - last[0], z - last[1]) > JUMP) looks = 0;
    last = [x, z];
    env.villages.near(x, z, R); // asks for the tiles
    return ++looks > WAIT && env.villages.town({ town: 0 }) !== null;
  };
}

export const load = async () => createArrival();

// The grid retains only positions. Geometry changes with the calendar
// even while the player stays on the same hill. Sap rigs and banners can
// disappear entirely, so they also belong to the renderer's watched keys.
export const follows = 'season:';
const kinds = Object.entries(KINDS);
const phases = { cabin: fireSeason, chestnut: netsOut, dam: rains, logs: fruiting, hives: strawHats };

export function sites(arrived, x, z, r, env) {
  if (!arrived(x, z, env)) return [];
  const out = [], day = env.day;
  for (const [kind, { grid, reach, season }] of kinds) {
    if (season && !season(day)) continue;
    for (const s of grid.near(x, z, Math.min(r, reach + 40), env, 4)) {
      const base = kind + s.k;
      if (kind === 'pass') {
        out.push({ ...s, kind, k: base });
      } else if (phases[kind]) {
        const on = +phases[kind](day), key = follows + base + ':';
        out.push({ ...s, kind, k: key + on, was: key + (1 - on) });
      } else {
        // Turf, grass height and terrace crops change continuously.
        out.push({ ...s, kind, k: follows + base + (season ? '' : ':' + day) });
      }
    }
  }
  return out;
}

export function* build(site, env, out) {
  yield* KINDS[site.kind].build(site, env, out);
}
