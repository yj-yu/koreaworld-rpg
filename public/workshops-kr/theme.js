// Traditional making places outside Seoul: wood kilns, paper vats, indigo jars, looms, bamboo and brass workshops, terraces of paste jars and stills, at public
// museums, craft villages and training centres. A site module of public/countryside: what stands still is part of the one shared mesh there and costs no draw call.
// ./live/index.js adds the people at work and what burns and steams, two more draw calls, and only near such a place.
//   Where: places.js, public/data/country/crafts.json (scripts/bake-workshops-kr.mjs, data/workshops/). When: calendar.js, fire/firing.js, state.js.
//   Not here: yards of modern factories (public/countryside/workshops), excavated kilns (public/heritage-kr), jars of farmyards (public/countryside/yard).
// ESTIMATED: every single spot and form; steps, times and numbers have sources, see the modules and data/workshops/README.md.
import { culms, weaver } from './bamboo/yard.js';
import { board } from './board.js';
import { stand as openGround } from '../heritage-kr/place.js';
import { clock, indigo as growth } from './calendar.js';
import { dyevat, indigo, lines } from './cloth/dye.js';
import { loom } from './cloth/loom.js';
import { brew, still } from './ferment/still.js';
import { meju, terrace } from './ferment/terrace.js';
import { forge } from './fire/forge.js';
import * as kiln from './fire/kiln.js';
import { jars, ware, wheel, wood } from './fire/pots.js';
import { bark, steamer } from './paper/bark.js';
import { sheets, vat } from './paper/vat.js';
import { createPlaces } from './places.js';
import { fireOf, kilnOf, stateOf } from './state.js';

export const id = 'craft';
export const R = 200;
export const FINE = 45;
/** A piece whose state is over is taken away */
export const follows = 'at:';

const climbing = kind => (p, env, out, { moment }) => kiln.build(p, env, out, { kind, fire: fireOf(p, moment) });

/** Draws a piece in a state */
export const BUILD = {
  board: (p, env, out, { state }) => board(p, env, out, state),
  kiln: climbing('kiln'),
  tunnel: climbing('onggi'),
  wood: (p, env, out, { state }) => wood(p, env, out, state),
  wheel: (p, env, out, { state }) => wheel(p, env, out, { phase: state, kind: kilnOf(p) }),
  ware: (p, env, out, { state }) => ware(p, env, out, state),
  jars: (p, env, out, { state }) => jars(p, env, out, state),
  steamer: (p, env, out, { state }) => steamer(p, env, out, state),
  bark: (p, env, out, { state }) => bark(p, env, out, state),
  vat,
  sheets: (p, env, out, { state }) => sheets(p, env, out, !!state),
  dyevat: (p, env, out, { state }) => dyevat(p, env, out, state),
  lines: (p, env, out, { state }) => lines(p, env, out, !!state),
  indigo: (p, env, out, { moment }) => indigo(p, env, out, growth(moment.day)),
  loom, culms, weaver,
  forge: (p, env, out, { state }) => forge(p, env, out, !!state),
  terrace: (p, env, out, { state }) => terrace(p, env, out, { open: state.includes('open'), brine: state.includes('brine') }),
  meju: (p, env, out, { state }) => meju(p, env, out, !!state),
  still: (p, env, out, { state }) => still(p, env, out, !!state),
  brew: (p, env, out, { state }) => brew(p, env, out, state),
};

/** The moment by the clock and the weather of the game */
export function momentNow(env) {
  const mode = globalThis.__game?.weather?.mode;
  return clock(env.hour, mode === 'rain' || mode === 'storm' || mode === 'snow');
}

export async function load(env) {
  return { places: createPlaces(await env.json('country/crafts.json')), live: null, pending: null };
}

/** The live part is fetched the first time a place is near, and told where the player is twice a second */
function wake(data, near, x, z, env, moment) {
  if (data.live) data.live.tick(near, x, z, env, moment);
  else if (!near.length) data.pending = null;
  else if (!data.pending) {
    const { scene } = globalThis.__game;
    const request = data.pending = import('./live/index.js');
    request.then(m => {
      if (request !== data.pending) return;
      data.pending = null;
      if (scene === globalThis.__game?.scene) data.live = m.createLive(env, scene, data.places.all);
    }, () => { if (request === data.pending) data.pending = null; });
  }
}

export function sites(data, x, z, r, env) {
  const near = globalThis.__koopCrafts === false ? [] : data.places.near(x, z, r); // the switch is for scripts/perf-ab.mjs
  const moment = near.length ? momentNow(env) : null;
  const out = [];
  for (const place of near) {
    for (const p of place.pieces) {
      if (Math.hypot(p.x - x, p.z - z) > r + p.r) continue;
      const state = stateOf(p, moment);
      if (state !== p.state) {
        p.was = p.state === undefined ? undefined : p.k;
        p.state = state;
        p.k = `${follows}${p.id}:${state}`;
      }
      out.push({ k: p.k, was: p.was, x: p.x, z: p.z, r: p.r, piece: p, state, moment });
    }
  }
  if (globalThis.__game?.scene) wake(data, near, x, z, env, moment);
  return out;
}

const ROOM = .8; // share of the radius of a piece that has to be free
const STRAY = 16; // metres a piece may move

/**
 * The map the pieces were laid out on knows roads and houses only. When a piece is first built it looks for ground that is free of car parks, shelters, trees and whatever
 * else stands in the game, and stays there for good: later states would meet the solids of the one before.
 */
function* settle(piece, env) {
  const others = piece.place.pieces.filter(q => q !== piece);
  const free = (x, z, r) => env.free(x, z, r) && others.every(q => Math.hypot(q.x - x, q.z - z) > (q.r + piece.r) * .9);
  const at = yield* openGround(Object.create(env, { free: { value: free } }), piece.x, piece.z, piece.r * ROOM, STRAY);
  if (at) [piece.x, piece.z] = at;
  else piece.nowhere = true;
  // The nature queue may discard a build while openGround is yielding.
  // Only remember a completed search, or a return could skip the obstacle check.
  piece.settled = true;
}

export function* build(site, env, out) {
  if (!site.piece.settled) yield* settle(site.piece, env);
  if (site.piece.nowhere) return;
  const steps = BUILD[site.piece.role](site.piece, env, out, site);
  if (steps) yield* steps;
}

/** A direct jump into Seoul or a scene abort skips the last empty tick. */
export function away(data) {
  data.pending = null;
  data.live?.close();
  return [];
}
