// Freight, storage and trading places of the provinces: logistics halls, farm stores, cold stores, auction halls, cattle markets, scrap yards and lorry parks, at the
// places their bus stops are named after. A site module of public/countryside, drawn by the shared mesh of public/nature/kit.js: no draw call of its own. Every
// thing is a site for itself, so that the nearest ones come first when the mesh is full.
//   Where: public/data/country/freight.json (scripts/bake-freight.mjs). What stands there: plan.js. When: calendar.js.
//   How it looks: docks.js, boxes.js, store.js, auction.js, cattle.js, scrap.js. The ground under a thing: ../works/ground.js.
//   Sorting centres for apples and saw mills are shown by ../workshops, port yards by public/traffic-ext/harbour-yards.js.
// ESTIMATED: which building, wall or yard it is, every size and layout, all hours. Only the names and the rough places are data. No firm is named.
import { clear, frame } from '../field/ground.js';
import { truck } from '../town/truck.js';
import { bales, turnings } from '../workshops/metal.js';
import { flood, office } from '../workshops/station.js';
import { stand } from '../works/ground.js';
import { fence, gate } from '../works/parts.js';
import * as auction from './auction.js';
import * as boxes from './boxes.js';
import { stateOf } from './calendar.js';
import * as cattle from './cattle.js';
import * as docks from './docks.js';
import { piecesOf, seedOf } from './plan.js';
import * as scrap from './scrap.js';
import * as store from './store.js';

export const id = 'freight';
export const R = 280;
export const FINE = 50;
/** A thing whose state is over is taken away */
export const follows = 'at:';
const WIDE = 110; // metres from the middle of a place to its last thing, at most
/** The working lorry of the country; what it carries does not show */
const lorry = h => truck(h, { load: null });

export const SHAPES = {
  docks: docks.docks, board: docks.board, condensers: docks.condensers,
  stack: boxes.stack, trailer: boxes.trailer, pallets: boxes.pallets, lorry,
  shed: store.shed, sacks: store.sacks, drums: store.drums,
  stalls: auction.stalls, line: auction.line, boxes: auction.boxes,
  pens: cattle.pens, ring: cattle.ring, scales: cattle.scales, ramp: cattle.ramp,
  shells: scrap.shells, crane: scrap.crane, tyres: scrap.tyres, bales, turnings, office, flood, fence, gate,
};

export const load = async env => (await env.json('country/freight.json')).places;
export const away = places => { for (const p of places) p.sites = p.stamp = null; };

/** The things of a place in a state. before: those of the last state; a thing that is the same in both keeps its site */
function sitesOf(place, i, state, before) {
  const [s, c] = [Math.sin(place.yaw), Math.cos(place.yaw)];
  const was = new Map((before || []).map(q => [q.words, q]));
  const spot = p => p.shape + p.u + ',' + p.v;
  const here = new Map((before || []).map(q => [spot(q.piece), q.k]));
  place.turn = (place.turn || 0) + 1;
  return piecesOf(place, state).map((p, n) => {
    const words = Object.values(p).join('/') + p.shape;
    return was.get(words) || {
      k: `${follows}${i}.${place.turn}.${n}`, was: here.get(spot(p)), words, x: place.x + c * p.u + s * p.v, z: place.z - s * p.u + c * p.v, r: Math.hypot(p.w, p.d) / 2 + (p.over || 0),
      yaw: place.yaw + (p.turn || 0), seed: Math.abs(seedOf(place) + Math.round(p.u * 7 + p.v * 13)) % 100003, place, piece: p,
    };
  });
}

export function sites(places, x, z, r, env) {
  const out = [];
  places.forEach((place, i) => {
    if (Math.abs(place.x - x) > r + WIDE || Math.abs(place.z - z) > r + WIDE) {
      if (place.sites) place.sites = place.stamp = null;
      return;
    }
    const state = stateOf(place, env);
    const stamp = `${state.open}${state.full}`;
    if (place.stamp !== stamp) {
      place.sites = sitesOf(place, i, state, place.sites);
      place.stamp = stamp;
    }
    for (const s of place.sites) if (Math.hypot(s.x - x, s.z - z) < r + s.r) out.push(s);
  });
  return out;
}

export function* build(site, env, out) {
  const { piece } = site;
  // what stands before a wall cannot ask for free ground up to it: it asks for the strip before it
  if (piece.wall && piece.shape !== 'board' && !clear(env, frame(site.x, site.z, site.yaw), piece.w - 1, 1.6, 0, .9)) return;
  const h = yield* stand(site, env, out);
  if (h) yield* SHAPES[piece.shape](h, piece, env) || [];
}
