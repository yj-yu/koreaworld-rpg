// Glasshouses, strawberry and mushroom houses, flower farms and what stands round cattle barns outside Seoul. A site module of public/countryside; every thing in a
// yard is a site for itself, so the nearest come first when the shared mesh is full, and only what the season or the hour changes is built again.
//   Where: public/data/country/houses.json, scripts/bake-country-houses.mjs. What stands in a yard: plan.js. When: calendar.js. The ground: ground.js.
//   The plain film greenhouses of the map are drawn by public/props/greenhouses.js, tunnels, spans and cattle sheds on open fields by public/nature/farmland.js, cattle
//   by ../animals. This theme stands beside them.
// Sources: sizes in the heads of glass.js and mushroom.js; counties in scripts/lib/country/houses-evidence.mjs. ESTIMATED: every single yard.
import * as barn from './barn.js';
import * as berry from './berry.js';
import { stateOf } from './calendar.js';
import { createAreas } from '../compact.js';
import * as entrance from './entrance.js';
import * as flowers from './flowers.js';
import * as glass from './glass.js';
import { stand } from './ground.js';
import * as mushroom from './mushroom.js';
import { decodeHouses } from './places.js';
import { layout } from './plan.js';
import * as supplies from './supplies.js';
import * as tunnel from './tunnel.js';

export const id = 'houses';
export const R = 240;
export const FINE = 45;
/** Everything plan.js names; every shape is a generator (hand, state, piece) */
export const SHAPES = {
  ...barn, ...berry, ...entrance, ...mushroom, ...supplies, ...tunnel,
  glasshouse: glass.glasshouse, potBeds: flowers.potBeds, packing: flowers.packing, trolleys: flowers.trolleys,
};

export const load = async env => createAreas(decodeHouses((await env.json('country/houses.json')).houses));

function sitesOf(p) {
  const s = Math.sin(p.yaw);
  const c = Math.cos(p.yaw);
  return layout(p).map((piece, n) => ({
    k: `${p.x},${p.z},${n}`, x: p.x + c * piece.u + s * piece.v, z: p.z - s * piece.u + c * piece.v, r: Math.hypot(piece.w, piece.d) / 2 + .4,
    yaw: p.yaw, seed: p.seed + n, place: p, piece,
  }));
}

export function sites(yards, x, z, r, env) {
  const now = { day: Math.floor(env.day), hour: Math.floor(env.hour) };
  const stamp = now.day * 24 + now.hour;
  const out = [];
  for (const p of yards.near(x, z, r)) {
    p.sites ||= sitesOf(p);
    if (p.stamp !== stamp) { // looked up once an hour
      p.stamp = stamp;
      for (const s of p.sites) {
        s.state = stateOf(s.piece.shape, p, now);
        s.version = s.state.join();
      }
    }
    for (const s of p.sites) if (Math.hypot(s.x - x, s.z - z) < r + s.r) out.push(s);
  }
  return out;
}

/** Forget the sites of yards while the player is in Seoul */
export function away(yards) {
  for (const p of yards.all) p.sites = p.stamp = undefined;
}

export function* build(site, env, out) {
  const { state, piece } = site;
  const h = yield* stand(site, env, out);
  if (h) yield* SHAPES[piece.shape](h, state, piece);
}
