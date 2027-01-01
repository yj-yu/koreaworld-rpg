// Ends of village bus lines and bus depots outside Seoul, at the places their bus stops are named after. A site module of public/countryside: everything is drawn by
// the shared mesh of public/nature/kit.js, so it costs no draw call of its own, and every thing is a site for itself, so that the nearest ones come first.
//   Where: public/data/country/termini.json (scripts/bake-bus-termini.mjs). What stands there and how it is laid out: plan.js. The ground: surface.js, and for
//   everything on it ../works/ground.js. How it looks: stop.js, depot.js. Fence, gate and office are those of ../works.
//   The buses are parked vehicles of the game: public/data/turn-veh and depot-veh-3, read by public/traffic-ext/parked-spots.js at the hours of waiting.js.
// ESTIMATED: which ground it is, and every size, layout and surface. Only the names and the rough places are data.
import { office } from '../works/concrete.js';
import { stand } from '../works/ground.js';
import { fence, gate } from '../works/parts.js';
import { bays, fuel, shed, wash, yard } from './depot.js';
import { piecesOf } from './plan.js';
import { bench, board, hut, mirror, pad, stone, tap, tyres } from './stop.js';

export const id = 'termini';
export const R = 260;
export const FINE = 50;

/** Things that stand on their own footing: they get a hand of ../works/ground.js, or are left out where it has none */
export const THINGS = { hut, bench, board, tap, tyres, shed, wash, fuel, office, fence, gate };
/** Things that follow the ground point by point, or are shapes of other themes with a footing of their own: (site, env, out) */
export const LAID = { pad, yard, bays, mirror, stone };

export const load = async env => (await env.json('country/termini.json')).termini;

function sitesOf(place, i) {
  const s = Math.sin(place.yaw);
  const c = Math.cos(place.yaw);
  return piecesOf(place).map((p, n) => ({
    k: `${i}.${n}${p.shape}`, x: place.x + c * p.u + s * p.v, z: place.z - s * p.u + c * p.v, r: Math.hypot(p.w, p.d) / 2 + (p.over || p.way || 0),
    yaw: place.yaw + (p.turn || 0), seed: Math.abs(Math.round(place.x)) + n, piece: p,
  }));
}

export function sites(places, x, z, r) {
  const out = [];
  places.forEach((place, i) => {
    if (Math.abs(place.x - x) > r + 50 || Math.abs(place.z - z) > r + 50) return;
    place.sites ||= sitesOf(place, i);
    for (const s of place.sites) if (Math.hypot(s.x - x, s.z - z) < r + s.r) out.push(s);
  });
  return out;
}

export function* build(site, env, out) {
  const { shape } = site.piece;
  if (LAID[shape]) {
    yield* LAID[shape](site, env, out) || [];
    return;
  }
  const h = yield* stand(site, env, out);
  if (h) yield* THINGS[shape](h, site.piece, env) || [];
}
