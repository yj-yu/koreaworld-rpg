// Dams outside Seoul, seen from afar: the bodies in sections along the crest, spillways, weirs, sluices and intake towers. A site module of public/countryside; what
// is only seen from near stands in theme.js, the second module of the group.
//   Which and where: public/data/grounds/dams_*.bin, scripts/bake-grounds-dams.mjs. The great dams, the weirs of the four rivers and the barrages are not here but in
//   public/waterworks, weirs in small streams in countryside/stream, check dams in countryside/hill.
//   format.js rows    line.js the crest line as a ruler    plan.js the parts    fit.js levels in the ground of the game    solid.js what walkers have of them
//   bank.js embankments    wall.js gravity dams    over.js sill and gates    chute.js    weir.js    sluice.js    intake.js
// MEASURED (OpenStreetMap through Overture, ODbL): the line of the crest or the outline, the shore of the lake, most names. MEASURED by the elevation data of the game:
//   the level of lake and valley. ESTIMATED: the kind of a dam that is not in scripts/lib/grounds/dams/figures.mjs, slopes, freeboard, spillway and what stands on it.
import { bank } from './bank.js';
import { chute } from './chute.js';
import { tower } from './intake.js';
import { over } from './over.js';
import { away, partsNear, store } from './real.js';
import { sluice } from './sluice.js';
import { wall } from './wall.js';
import { weir } from './weir.js';

export const id = 'dams-skyline';
export const R = 560;
export const FINE = 50;

export const load = () => store;
export { away };
export const sites = (_, x, z, r, env) => partsNear(x, z, r, env, true);

const BUILD = { bank, wall, over, chute, weir, sluice, tower };

export function* build(part, env, out) {
  yield* BUILD[part.kind](part, env, out);
}
