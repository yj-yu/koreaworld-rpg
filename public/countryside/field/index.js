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
import { createPlan } from './plan.js';

export const id = 'field';
export const R = 230;
export const FINE = 45;

export const BUILD = { canal, pump, well, hut, lookout, hives, planting, harvest, scarecrows, sheaves, fence, manure, barn: village, mill: village, store: village };

let plan = createPlan();

export const sites = (_, x, z, r, env) => plan.near(x, z, r, env);

/** Forgets every place, for tests that look at the same land on another day */
export const reset = () => { plan = createPlan(); };

export const build = (site, env, out) => BUILD[site.kind](site, env, out);
