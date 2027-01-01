// Fish farms and wet fields outside Seoul: trout in running water, eels under dark film, shrimp ponds by the sea, catfish and snails in earth ponds, lotus root, water
// parsley in the open and under film. A site module of public/countryside, all of it in the shared mesh. Every thing on a farm is a site for itself at its own height,
// so a farm steps down a slope, and the nearest things come first when the mesh is full.
//   Where: public/data/country/ponds.json (scripts/bake-country-ponds.mjs). What stands on a farm: places.js. When: calendar.js, with its sources.
//   How it looks: basins.js, trout.js, eel.js, lotus.js, parsley.js, yard.js, parts.js.
// ESTIMATED: every farm but for its county, see scripts/lib/country/ponds-evidence.mjs. Nets, ropes and laver farms of the open sea are public/nature/sea-farms.js,
// salt pans public/nature/salt-pans.js.
import { createAreas } from '../compact.js';
import { stand } from '../works/ground.js';
import * as basins from './basins.js';
import { stateOf } from './calendar.js';
import * as eel from './eel.js';
import { lotus } from './lotus.js';
import * as wet from './parsley.js';
import { FARMS, decodeFarms, toWorld } from './places.js';
import * as trout from './trout.js';
import * as yard from './yard.js';

export const id = 'ponds';
export const R = 240;
export const FINE = 45;
/** A thing whose time is over is taken away */
export const follows = 'ponds:';

export const SHAPES = { ...basins, ...trout, ...eel, lotus, ...wet, ...yard };

export const load = async env => createAreas(decodeFarms((await env.json('country/ponds.json')).areas));

const SPILL = .4; // metres that water, ropes and eaves reach over the ground of a piece

/** The things of a farm in this hour. One that looks as before keeps its site; one that changed names the site it replaces */
function sitesOf(farm, now, before) {
  const out = [];
  FARMS[farm.kind].pieces.forEach((piece, n) => {
    const state = stateOf(piece, farm, now);
    if (!state) return;
    const base = `${follows}${farm.x},${farm.z},${n}:`;
    const k = base + Object.values(state).join();
    const old = before?.find(s => s.base === base);
    if (old?.k === k) {
      out.push(old);
      return;
    }
    const [x, z] = toWorld(farm, piece.u, piece.v);
    out.push({ k, was: old?.k, base, x, z, r: Math.hypot(piece.w, piece.d) / 2 + SPILL, yaw: farm.yaw + (piece.turn || 0), seed: farm.seed + n, kind: farm.kind, piece, state });
  });
  return out;
}

export function sites(areas, x, z, r, env) {
  const out = [];
  const near = areas.near(x, z, r);
  if (!near.length) return out;
  const now = { day: env.day, hour: Math.floor(env.hour) };
  const stamp = now.day * 24 + now.hour;
  for (const farm of near) {
    if (farm.stamp !== stamp) {
      farm.stamp = stamp;
      farm.sites = sitesOf(farm, now, farm.sites);
    }
    for (const s of farm.sites) if (Math.hypot(s.x - x, s.z - z) < r + s.r) out.push(s);
  }
  return out;
}

export function* build(site, env, out) {
  const h = yield* stand(site, env, out);
  if (!h || h.drop > FARMS[site.kind].fall + 1) return; // too uneven for it
  yield* SHAPES[site.piece.shape](h, site.piece, site.state, env);
}
