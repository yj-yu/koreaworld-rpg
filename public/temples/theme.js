// The day of the great mountain temples outside Seoul: what stands in their yards, who is there at which hour, and what is to be heard. The halls belong to the
// models of the temples; nothing here draws a building.
// A site module of public/countryside: the things in the yard are part of the one shared mesh there and cost no draw call. ./live/index.js adds the monks (one draw
// call), the incense (one more close to the burner), visitors of the street crowd and the sounds, and only near a temple.
//   Where, hours, orders and sources: data/temples/README.md. When: day.js, season.js, strokes.js, state.js.
import { bench, board, brooms, burner, jars, shoes, spring } from './pieces/yard.js';
import { kitchen, lanterns, sweep } from './pieces/season.js';
import { createPlaces } from './places.js';
import { inside, momentOf, partNow, shown, stateOf } from './state.js';

export const id = 'temple';
export const R = 170;
export const FINE = 42;
/** A piece whose state is over is taken away */
export const follows = 'at:';

/** Draws a piece in a state */
export const BUILD = {
  burner: (p, env, out, state) => burner(p, env, out, { lit: state === 'lit' }),
  shoes: (p, env, out, state) => shoes(p, env, out, { inside: state ? inside('evening') : 0 }),
  spring: (p, env, out, state) => spring(p, env, out, { frozen: state === 'frozen' }),
  board: (p, env, out, state) => board(p, env, out, { winter: state === 'winter' }),
  brooms: (p, env, out, state) => brooms(p, env, out, { winter: state === 'winter' }),
  jars, bench,
  kitchen: (p, env, out, state) => kitchen(p, env, out, { day: +state.slice(3) }),
  lanterns: (p, env, out, state) => lanterns(p, env, out, { lit: state === 'lit' }),
  sweep: (p, env, out, state) => sweep(p, env, out, { heap: state }),
};

export async function load(env) {
  return { places: createPlaces(await env.json('country/temples.json')), live: null, pending: null };
}

export function around(env) {
  const { weather } = globalThis.__game || {};
  return momentOf(env.dayMs ?? Date.now(), env.day, env.hour, weather, weather?.liveData?.tempC);
}

/** The live part is fetched at the first temple, and told where the player is twice a second */
function wake(data, place, t, env) {
  if (data.live) data.live.show(place, t);
  else if (!place) data.pending = null;
  else if (!data.pending) {
    const { scene } = globalThis.__game;
    const request = data.pending = import('./live/index.js');
    request.then(m => {
      if (request !== data.pending) return;
      data.pending = null;
      if (scene === globalThis.__game?.scene) data.live = m.createLive(env, scene);
    }, () => { if (request === data.pending) data.pending = null; });
  }
}

const NEAR = 130; // metres from the middle of the yard at which its people wake

export function sites(data, x, z, r, env) {
  const near = globalThis.__koopTemples === false ? [] : data.places.near(x, z, r); // the switch is for scripts/perf-ab.mjs
  const t = near.length ? around(env) : null;
  const out = [];
  let [close, far] = [null, NEAR];
  for (const place of near) {
    const off = Math.hypot(place.x - x, place.z - z);
    if (off < far) [close, far] = [place, off];
    const part = data.live?.part(place) ?? partNow(place, t)?.id;
    for (const p of place.pieces) {
      if (Math.hypot(p.x - x, p.z - z) > r + p.r) continue;
      const state = stateOf(p, t, part);
      if (state !== p.state) {
        p.was = p.state === undefined || !shown(p, p.state) ? undefined : p.k;
        p.state = state;
        p.k = `${follows}${p.role}${p.x},${p.z}:${state}`;
      }
      if (shown(p, state)) out.push({ k: p.k, was: p.was, x: p.x, z: p.z, r: p.r, piece: p, state });
    }
  }
  if (globalThis.__game?.scene) wake(data, close, t, env);
  return out;
}

export function* build(site, env, out) {
  yield* BUILD[site.piece.role](site.piece, env, out, site.state);
}

/** A direct jump into Seoul or a scene abort skips the last empty tick */
export function away(data) {
  data.pending = null;
  data.live?.show(null);
  return [];
}
