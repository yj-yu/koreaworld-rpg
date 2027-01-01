// Quarries, landfills and brownfields outside Seoul, a site module of public/countryside (see public/nature/index.js).
//   MEASURED: which places and where, their outlines (OpenStreetMap through Overture, ODbL), where a quarry is steep and bare (elevation tiles of the game, ESA
//   WorldCover). ESTIMATED: everything that stands there and how it looks. Which and where: public/data/grounds/pits_*.bin, scripts/bake-grounds-pits.mjs.
//   rock.js faces    heaps.js stone, rubble, waste    plant.js crusher, screens, belts    machines.js    gate.js weighbridge, hut    landfill.js    wild.js weeds, floors, hoardings
//   Every thing and every 20 m of rock is a site of its own, so that the nearest ones are drawn first. What moves: public/grounds/motion.
import { rawblocks } from '../../countryside/workshops/stone.js';
import { stand } from '../../countryside/works/ground.js';
import { frame } from '../../countryside/hill/frame.js';
import { seasonOf } from '../barriers/earth.js';
import { FENCES } from '../barriers/fences.js';
import { solid } from '../barriers/lay.js';
import { give, moves, versionOf } from '../motion/claims.js';
import { store as real } from './real.js';
import { cannon, hut, scale } from './gate.js';
import { heap, rubble, waste } from './heaps.js';
import { flare, gutter, pond, vent } from './landfill.js';
import { compactor, dumper, loader, onSlope } from './machines.js';
import { belt, crusher, screen } from './plant.js';
import { face } from './rock.js';
import { hoarding, slab, weeds } from './wild.js';

export const id = 'pits';
export const R = 260;
export const FINE = 40;

const WEEDS = 110; // metres from which weeds are drawn: there are many, and they are not seen from further away
const NET = 4;     // metres of height of the fence against litter
const SHEETS = 2.4; // and of a hoarding

export const load = () => real;
export const away = store => {
  store.clear();
  return [];
};
export function sites(store, x, z, r, env) {
  return store.near(x, z, r).filter(s => {
    if (s.kind === 'loader') s.version = versionOf(s);
    if (s.kind !== 'weeds') return true;
    s.version = s.season = seasonOf(env.day); // built anew when they grow or wither
    return Math.hypot(s.x - x, s.z - z) < WEEDS;
  });
}

/** A thing along u as the barriers have theirs: a line of two points */
function lineOf(site, f, high) {
  const half = site.long / 2;
  return { ...site, high, wide: .1, points: [f.world(-half, 0), f.world(half, 0)] };
}

// on the ground as it is
const LAID = { face, heap, rubble, waste, belt, pond, gutter, weeds, slab };
// on a footing of its own, or on its wheels
const STOOD = { crusher, screen, scale, hut, cannon, vent, flare };
const PARKED = { loader, dumper, compactor };

export function* build(site, env, out) {
  const { kind } = site;
  const f = frame(site, env);
  if (kind === 'net') {
    const fence = lineOf(site, f, NET);
    yield* FENCES.chain({ ...fence, name: 'chain' }, env, out);
    solid(fence, env, out);
  } else if (kind === 'hoarding') yield* hoarding(lineOf(site, f, SHEETS), env, out);
  else if (kind === 'face' || kind === 'belt') yield* LAID[kind](site, f, env, out);
  else if (LAID[kind]) {
    if (f.free(0, 0, .2)) yield* LAID[kind](site, f, out);
  } else {
    const h = yield* stand(site, env, out);
    if (!h) return;
    h.look = site.look;
    if (moves(site)) yield* give(site, out, { x: site.x, y: 0, z: site.z, yaw: site.yaw });
    else if (kind === 'blocks') rawblocks(h, { stone: site.look & 1 ? 'pale' : 'grey' });
    else if (PARKED[kind]) yield* onSlope(h, env, ...[site.piece.w * .7, site.piece.d * .6], () => PARKED[kind](h));
    else yield* STOOD[kind](h, env);
  }
}
