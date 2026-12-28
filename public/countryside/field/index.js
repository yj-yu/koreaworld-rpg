// Fields and waterworks: what stands between the farms of the mainland and changes with the farming year.
//   all year   concrete canals with sluice gates (water from April to September), pumping stations at rivers and reservoirs, tube wells, field huts, lookouts,
//              a few settled apiaries; at the edge of villages tobacco barns in the hills, rice mills and grain stores
//   spring     manure and fertiliser before ploughing; beehives that follow the acacia north in May; seedling mats and the transplanter, north before south
//   summer     melons under the lookout, electric fences below the woods
//   autumn     scarecrows, tape and hawk kites over ripe rice, the combine with its bags, sheaves on the small paddies of the hills
// kinds.js and plan.js say what stands where, calendar.js when, shapes-*.js how it looks, build-*.js set it on the ground. Greenhouses, orchards, bales and
// sheds belong to public/nature/farmland.js; ground.js keeps clear of them. Sources are named in calendar.js, shapes-upland.js and shapes-buildings.js.
// ESTIMATED: every single place. No pumping station, mill or hut is a surveyed one.
import { harvest, planting, scarecrows, sheaves } from './build-paddy.js';
import { canal, pump, well } from './build-water.js';
import { fence, hives, lookout, manure } from './build-upland.js';
import { hut, village } from './build-buildings.js';
import { hash } from '../../nature/kit.js';
import { honey, irrigated, latitude, melons, vines, wrapped } from './calendar.js';
import { createPlan } from './plan.js';

export const id = 'field';
export const R = 230;
export const FINE = 45;

export const BUILD = { canal, pump, well, hut, lookout, hives, planting, harvest, scarecrows, sheaves, fence, manure, barn: village, mill: village, store: village };

// Seasons affect both the choice of a site (including empty cells) and
// the mesh of some permanent sites. The shared renderer watches this prefix
// for disappearing features. Village buildings and wells keep their keys.
export const follows = 'season:';
let plan, plannedDay;
export function reset() {
  plan = undefined;
}

function state(site, day, hour) {
  switch (site.kind) {
    case 'well': case 'barn': case 'mill': case 'store': return null;
    case 'canal': return +irrigated(day);
    case 'pump': return +(irrigated(day) && hour > 5 && hour < 20 && hash(site.seed, 8) < .7);
    case 'hut': return +(hour > 16 && hour < 22.5 && hash(site.seed, 1) < .3);
    case 'planting': return +(hour > 8 && hour < 18);
    case 'lookout': return day <= 95 || day >= 270 ? 0 : melons(day) ? 3 : vines(day) ? 2 : 1;
    case 'hives': return wrapped(day) ? 3 : honey(day, latitude(site.z)) ? 2 : day > 100 && day < 215 ? 1 : 0;
    default: return 0; // a temporary feature, e.g. sheaves or a scarecrow
  }
}

export function sites(_, x, z, r, env) {
  const day = env.day;
  if (!plan || day !== plannedDay) {
    // A single bounded plan. Refill under the existing per-look budget.
    plannedDay = day;
    plan = createPlan();
  }
  const out = plan.near(x, z, r, env);
  if (!out.length) return out;
  const hour = env.hour;
  for (let i = 0; i < out.length; i++) {
    const site = out[i], phase = state(site, day, hour);
    if (phase === null) continue;
    const base = follows + site.k + ':';
    // Never rewrite the site's cached grid key. A previous survey can still
    // be in the renderer's queue when a clock adjustment arrives.
    const binary = site.kind === 'canal' || site.kind === 'pump' || site.kind === 'hut' || site.kind === 'planting';
    // A crew belongs to the same plot when the machine turns on or off.
    out[i] = { ...site, crewKey: site.k, k: base + phase, was: binary ? base + (1 - phase) : undefined };
  }
  return out;
}

export const build = (site, env, out) => BUILD[site.kind](site, env, out);
