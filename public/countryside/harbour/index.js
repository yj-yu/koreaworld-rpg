// Quays and shores of small fishing villages by sea and season: pots, nets, floats and boxes, squid, laver, seaweed and anchovies drying, oyster shells, the stone rings
// of Jeju's divers, tetrapods. A site module of public/countryside. Moored boats, lighthouses, container quays and sea walls belong to other modules.
//   Where: spots.js and scripts/bake-country-harbours.mjs. What stands there and when: plan.js, regions.js, seasons.js (sources are named there and in the shapes).
import * as beds from './beds.js';
import { shoreRound } from '../../grounds/shore/real.js';
import { footing } from './footing.js';
import * as landing from './landing.js';
import * as lines from './lines.js';
import * as nets from './nets.js';
import { createPen } from './pen.js';
import { RADIUS, kindOf, layout, phaseOf } from './plan.js';
import * as pots from './pots.js';
import { shellHeap } from './seasons.js';
import * as shore from './shore.js';
import { createSpots } from './spots.js';

export const id = 'harbour';
export const R = 190;
export const FINE = 34;
// Let the nature pool retire sites that disappear entirely between
// seasons, including a build that finished after the clock jumped.
export const follows = 'at:';
export const SHAPES = { ...beds, ...landing, ...lines, ...nets, ...pots, ...shore };

const BESIDE = 2;   // metres round a mapped pier or breakwater that are left to it
const SUNK = -.55; // metres: foot of a tetrapod against the sea

// Nets and their menders use the same survey. The harbour theme owns
// seasonal fields on each spot, crews only read its fixed coordinates.
// A countryEnv belongs to one visit, including its request's abort signal.
const surveys = new WeakMap();
export async function load(env) {
  let pending = surveys.get(env);
  if (!pending) {
    pending = Promise.resolve(env.json('country/harbours.json')).then(raw => createSpots(raw, 128));
    surveys.set(env, pending);
  }
  try {
    return await pending;
  } catch (error) {
    if (surveys.get(env) === pending) surveys.delete(env);
    throw error;
  }
}
export const away = data => data.clear();

export function sites(spots, x, z, r, env) {
  const { day, hour } = env;
  const light = hour >= 8 && hour < 18;
  const out = [];
  for (const spot of spots.near(x, z, r + RADIUS)) {
    if (spot.day !== day || (spot.kind === 'drying' && spot.light !== light)) {
      const kind = kindOf(spot, day);
      spot.day = day;
      spot.kind = kind;
      spot.light = light;
      if (!kind) continue;
      const base = follows + spot.x + ',' + spot.z + ',' + phaseOf(spot, kind, day);
      const k = kind === 'drying' ? base + (light ? '+' : '-') : base;
      if (spot.key !== k) {
        spot.was = spot.key || (kind === 'drying' ? base + (light ? '-' : '+') : undefined);
        spot.key = k;
      }
    }
    // built anew once the mapped piers and breakwaters of the place are known: this guess gives way to them
    if (spot.kind) out.push({ version: shoreRound(spot.x, spot.z, RADIUS).any ? 1 : 0, k: spot.key, was: spot.was, x: spot.x, z: spot.z, r: RADIUS, spot, kind: spot.kind, day, hour });
  }
  return out;
}

export function* build(site, env, out) {
  // Queued generators can yield across a day or night change. Use the
  // same catch and tide-side gear that selected this build's key.
  const { spot, kind, day = env.day, hour = env.hour } = site;
  const foot = footing(spot, env);
  if (!foot) return;
  const real = shoreRound(spot.x, spot.z, RADIUS);
  yield;
  for (const piece of layout(spot, kind, day, hour)) {
    const inSea = piece.v === undefined;
    const v = inSea ? foot.brink(piece.u) : piece.v;
    if (v === null) continue;
    const [x, z] = foot.at(piece.u, inSea ? v + 1.3 : v);
    if (Math.hypot(x - spot.x, z - spot.z) + piece.r > RADIUS || real.covers(x, z, inSea ? BESIDE + piece.r : 0)) continue;
    const pen = createPen(env, out, x, z, foot.yaw + piece.turn);
    if (inSea) {
      if (env.road(x, z, piece.r)) continue;
      pen.sink(Math.max(SUNK, env.H(x, z) - .3));
    }
    if (piece.shape === 'mound') piece.full = shellHeap(day);
    SHAPES[piece.shape](pen, piece);
    yield;
  }
}
