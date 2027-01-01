// Small monuments and old houses by the roads outside Seoul, where a bus stop is named after one: shrines of honour, rows of steles, dolmens, a beacon, memorial
// towers, a family shrine, village schoolrooms, birthplaces and old houses, mineral springs.
// A site module of public/countryside: everything is drawn by the shared mesh of public/nature/kit.js, so it costs no draw call of its own. Every thing on a
// ground is a site for itself, so that the nearest ones come first when the mesh is full.
//   Where: public/data/country/relics.json (scripts/bake-country-relics.mjs). What stands on a ground: plan.js. The ground under a thing: ground.js.
//   How it looks: old.js (forms shared with the registered heritage, public/heritage-kr), tower.js, houses.js, spring.js, yard.js.
// ESTIMATED: the exact ground, every form, size and layout. Only the kind of thing and the rough place are data. Registered heritage has its own module; nothing
// here stands within 400 m of it.
import { stand } from './ground.js';
import * as houses from './houses.js';
import * as old from './old.js';
import { piecesOf } from './plan.js';
import * as spring from './spring.js';
import * as tower from './tower.js';
import * as yard from './yard.js';

export const id = 'relics';
export const R = 240;
export const FINE = 55;
const WIDEST = 40;

export const SHAPES = {
  honour: old.honour, steles: old.steles, turtle: old.turtleStele, dolmen: old.dolmen, beacon: old.beacon,
  obelisk: tower.obelisk, flowers: tower.flowers, flagpoles: tower.flagpoles, relief: tower.relief,
  shrine: houses.shrine, gatehouse: houses.gatehouse, school: houses.school, house: houses.house, barn: houses.barn,
  basin: spring.basin, bench: spring.bench,
  wall: yard.wall, fence: yard.fence, notice: yard.notice, jars: yard.jars,
};

export const load = async env => (await env.json('country/relics.json')).relics;

/** The things on a ground as sites, found out when it first comes near and kept with it */
function sitesOf(relic, i) {
  const s = Math.sin(relic.yaw);
  const c = Math.cos(relic.yaw);
  return piecesOf(relic).map((p, n) => ({
    k: `${i}.${n}${p.shape}`, x: relic.x + c * p.u + s * p.v, z: relic.z - s * p.u + c * p.v, r: Math.hypot(p.w, p.d) / 2,
    yaw: relic.yaw + (p.turn || 0), seed: (Math.round(relic.x) * 7 ^ Math.round(relic.z) * 13) + n, relic, piece: p,
  }));
}

export function sites(relics, x, z, r) {
  const out = [];
  relics.forEach((relic, i) => {
    if (Math.abs(relic.x - x) > r + WIDEST || Math.abs(relic.z - z) > r + WIDEST) return;
    relic.sites ||= sitesOf(relic, i);
    for (const s of relic.sites) if (Math.hypot(s.x - x, s.z - z) < r + s.r) out.push(s);
  });
  return out;
}

export function* build(site, env, out) {
  const hand = stand(site, env, out);
  if (hand) yield* SHAPES[site.piece.shape](hand, site.piece) || [];
}
