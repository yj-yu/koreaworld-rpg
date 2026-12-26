// Quays and shores of small fishing villages by sea and season: pots, nets, floats and boxes, squid, laver, seaweed and anchovies drying, oyster shells, the stone rings
// of Jeju's divers, tetrapods. A site module of public/countryside. Moored boats, lighthouses, container quays and sea walls belong to other modules.
//   Where: spots.js and scripts/bake-country-harbours.mjs. What stands there and when: plan.js, regions.js, seasons.js (sources are named there and in the shapes).
import * as beds from './beds.js';
import { footing } from './footing.js';
import * as landing from './landing.js';
import * as lines from './lines.js';
import * as nets from './nets.js';
import { createPen } from './pen.js';
import { RADIUS, kindOf, layout } from './plan.js';
import * as pots from './pots.js';
import { shellHeap } from './seasons.js';
import * as shore from './shore.js';
import { createSpots } from './spots.js';

export const id = 'harbour';
export const R = 190;
export const FINE = 34;
export const SHAPES = { ...beds, ...landing, ...lines, ...nets, ...pots, ...shore };

const SUNK = -.55; // metres: foot of a tetrapod against the sea

export const load = async env => createSpots(await env.json('country/harbours.json'));

/** Work that is taken in at night has two versions of its site, of which one replaces the other */
export function sites(spots, x, z, r, env) {
  const { day } = env;
  const light = env.hour >= 8 && env.hour < 18;
  const out = [];
  for (const spot of spots.near(x, z, r + RADIUS)) {
    if (spot.day !== day) { // the kind of a place is looked up once a day
      spot.day = day;
      spot.kind = kindOf(spot, day);
    }
    if (!spot.kind) continue;
    const k = `${spot.x},${spot.z},${spot.kind}`;
    const site = { k, x: spot.x, z: spot.z, r: RADIUS, spot, kind: spot.kind };
    if (spot.kind === 'drying') {
      site.k += light ? '+' : '-';
      site.was = k + (light ? '-' : '+');
    }
    out.push(site);
  }
  return out;
}

export function* build(site, env, out) {
  const { spot, kind } = site;
  const foot = footing(spot, env);
  if (!foot) return;
  yield;
  for (const piece of layout(spot, kind, env.day, env.hour)) {
    const inSea = piece.v === undefined;
    const v = inSea ? foot.brink(piece.u) : piece.v;
    if (v === null) continue;
    const [x, z] = foot.at(piece.u, inSea ? v + 1.3 : v);
    if (Math.hypot(x - spot.x, z - spot.z) + piece.r > RADIUS) continue;
    const pen = createPen(env, out, x, z, foot.yaw + piece.turn);
    if (inSea) {
      if (env.road(x, z, piece.r)) continue;
      pen.sink(Math.max(SUNK, env.H(x, z) - .3));
    }
    if (piece.shape === 'mound') piece.full = shellHeap(env.day);
    SHAPES[piece.shape](pen, piece);
    yield;
  }
}
