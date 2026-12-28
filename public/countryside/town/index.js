// The centres of the small towns outside Seoul, the eup and the myeon: what stands before the office, at the crossing of the main street, at the health post and on the
// open ground where rice is bought, by season, weekday and hour. A site module of public/countryside; one site for every place of towns.json.
//   Where: places.js and scripts/bake-country-towns.mjs. When: calendar.js, regions.js. What and how it is set out: plan.js. The ground: ground.js.
//   Shop fronts, flag poles and name plates of the offices, market days and bus shelters belong to public/props/town-fronts.js, civic-sites.js, public/journey and
//   public/props-ext/korea-stops.js.
import * as boards from './boards.js';
import { dateOf } from './calendar.js';
import * as clinic from './clinic.js';
import * as goods from './goods.js';
import { hand, survey } from './ground.js';
import * as monument from './monument.js';
import { createPlaces } from './places.js';
import { layout, stateOf } from './plan.js';
import * as rental from './rental.js';
import * as shade from './shade.js';
import * as square from './square.js';
import { truck } from './truck.js';

export const id = 'town';
export const R = 170;
export const FINE = 38;
/** A site whose state of the day is over is taken away */
export const follows = 'at:';
export const SHAPES = { ...boards, ...clinic, ...goods, ...monument, ...rental, ...shade, ...square, truck };

export const load = async env => createPlaces((await env.json('country/towns.json')).towns, 32);
export const away = data => data.clear();

/** One site for every part of the layout. before: those of the last hour, which go when the new ones are there */
function sitesOf(place, state, before = []) {
  const parts = new Map();
  for (const piece of layout(place, state)) {
    const n = piece.part || 0;
    if (!parts.has(n)) parts.set(n, []);
    parts.get(n).push(piece);
  }
  return [...parts].map(([n, pieces]) => {
    const start = `${follows}${place.x},${place.z},${n},`;
    return { k: start + place.words, was: before.find(s => s.k.startsWith(start))?.k, x: place.x, z: place.z, r: Math.max(place.r, 1.6), place, state, pieces };
  });
}

export function sites(places, x, z, r, env) {
  const now = { day: env.day, hour: Math.floor(env.hour), ...dateOf(env), wind: globalThis.__game?.weather?.mode === 'storm' };
  const stamp = `${now.day},${now.hour},${now.weekday},${now.holiday},${now.wind}`;
  const out = [];
  for (const place of places.near(x, z, r)) {
    if (place.stamp !== stamp) { // looked up once an hour
      place.stamp = stamp;
      const state = stateOf(place, now);
      const words = Object.values(state).join();
      if (place.words !== words) {
        place.words = words;
        place.sites = sitesOf(place, state, place.sites);
      }
    }
    out.push(...place.sites);
  }
  return out;
}

export function* build(site, env, out) {
  const grid = yield* survey(site.place, env);
  for (const piece of site.pieces) {
    const h = hand(site.place, grid, piece, env, out);
    if (h) SHAPES[piece.shape](h, piece);
    yield;
  }
}
