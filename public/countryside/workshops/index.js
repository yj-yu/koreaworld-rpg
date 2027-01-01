// Yards of the workshops, small industrial parks and processing plants outside the cities: what is stacked, stored and loaded behind and beside the large plain buildings
// that the game draws there, by kind of work, season, weekday and hour. A site module of public/countryside; one site for every part of a yard of workshops.json.
//   Where: places.js and scripts/bake-country-works.mjs. When: calendar.js. What and how it is set out: plan.js. The ground: ground.js of the towns.
//   The buildings, their shutters, roofs and chimneys belong to src and public/props/industry.js, refineries, steel works and shipyards to public/industry, port yards to
//   public/traffic-ext/harbour-yards.js, the small mills and stores of the villages to public/countryside/field.
import { dateOf } from '../town/calendar.js';
import * as lifts from '../town/goods.js';
import { hand, survey } from '../town/ground.js';
import { truck } from '../town/truck.js';
import * as concrete from './concrete.js';
import * as cured from './cured.js';
import * as fruit from './fruit.js';
import * as gate from './gate.js';
import * as grain from './grain.js';
import * as metal from './metal.js';
import { createWorks } from './places.js';
import { layout, stateOf } from './plan.js';
import * as pottery from './pottery.js';
import * as stacks from './stacks.js';
import * as station from './station.js';
import * as stone from './stone.js';
import * as timber from './timber.js';

export const id = 'workshops';
export const R = 200;
export const FINE = 40;
/** A site whose state of the day is over is taken away */
export const follows = 'works:';
export const SHAPES = {
  forklift: lifts.forklift, bags: lifts.bags, pallet: lifts.pallet, truck,
  ...concrete, ...cured, ...fruit, ...gate, ...grain, ...metal, ...pottery, ...stacks, ...station, ...stone, ...timber,
};

export const load = async env => createWorks((await env.json('country/workshops.json')).works, 128);
export const away = data => data.clear();

/** One site for every part of the layout. before: those of the last hour, which go when the new ones are there. A part that stays as it is keeps its site */
function sitesOf(place, state, before = []) {
  const parts = new Map();
  for (const piece of layout(place, state)) {
    const n = piece.part || 0;
    if (!parts.has(n)) parts.set(n, []);
    parts.get(n).push(piece);
  }
  return [...parts].map(([n, pieces]) => {
    const start = `${follows}${place.x},${place.z},${n},`;
    const words = pieces.map(p => Object.values(p).join('/')).join();
    const old = before.find(s => s.k.startsWith(start));
    if (old?.words === words) return old;
    place.turn = (place.turn || 0) + 1;
    return { k: start + place.turn, was: old?.k, x: place.x, z: place.z, r: place.r, place, words, pieces };
  });
}

export function sites(works, x, z, r, env) {
  const now = { day: env.day, hour: Math.floor(env.hour), ...dateOf(env) };
  const stamp = `${now.day},${now.hour},${now.weekday},${now.holiday}`;
  const out = [];
  for (const place of works.near(x, z, r)) {
    if (place.stamp !== stamp) { // looked up once an hour
      place.stamp = stamp;
      place.sites = sitesOf(place, stateOf(place, now), place.sites);
    }
    out.push(...place.sites);
  }
  return out;
}

export function* build(site, env, out) {
  const grid = yield* survey(site.place, env);
  site.place.remember?.(grid);
  for (const piece of site.pieces) {
    const h = hand(site.place, grid, piece, env, out);
    if (h) SHAPES[piece.shape](h, piece);
    yield;
  }
}
