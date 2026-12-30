// Where Koreans spend a night outdoors: recreational forests (자연휴양림), camp sites and hot spring towns outside Seoul, and the famous stands of birch, fir and pine.
// A site module of public/countryside: every piece is part of the one shared mesh there, so none of this costs a draw call. ./live/index.js adds what rises, sounds
// and can be used, and only near a retreat.
//   Where: places.js, public/data/country/retreats.json (scripts/bake-retreats.mjs, data/retreats/). When: calendar.js, guests.js, vapour.js.
// ESTIMATED: every single spot and form; the lists, dates, numbers of the water and rules have sources, see data/retreats/README.md.
import { bath } from './spring/bath.js';
import { board as springBoard, drain, mark } from './spring/signs.js';
import { barrier, board, booth, gate } from './forest/gate.js';
import { cabin, lodge } from './forest/cabin.js';
import { stands } from './forest/stands.js';
import { bins, kitchen, play } from './camp/service.js';
import { pitch, platform } from './camp/pitch.js';
import { caravan } from './camp/vehicle.js';
import { feeToday, momentOf } from './calendar.js';
import { stateOf } from './guests.js';
import { createPlaces } from './places.js';
import { stand } from './stand.js';

export const id = 'retreat';
export const R = 210;
export const FINE = 46;
/** A piece whose state is over is taken away */
export const follows = 'at:';

function* van(piece, env, out, { state }) {
  const h = stand(env, out, piece, { half: [3.2, 1.3], fall: 1.4 });
  if (h) caravan(h, state.startsWith('lit'));
  yield;
}

const TREES = 14; // of one stand; four stands make a small wood
const has = (state, word) => state.split(' ').includes(word);

/** Draws a piece in a state */
export const BUILD = {
  gate, barrier, mark, drain, bins, van,
  booth: (p, env, out, { state }) => booth(p, env, out, { open: has(state, 'open'), dark: has(state, 'dark') }),
  board: (p, env, out, { state, moment }) => (p.place.kind === 'spring'
    ? springBoard(p, env, out, { open: state === 'open' })
    : board(p, env, out, { fee: p.place.kind === 'forest' ? feeToday(p.place, moment) : null, closed: has(state, 'closed') })),
  cabin: (p, env, out, { state }) => cabin(p, env, out, { guests: !!state, dark: has(state, 'lit'), heat: has(state, 'cold') }),
  lodge: (p, env, out, { state }) => lodge(p, env, out, { dark: state === 'dark' }),
  deck: (p, env, out, { state }) => platform(p, env, out, { state, number: p.n + 1 }),
  pitch: (p, env, out, { state }) => pitch(p, env, out, { state, number: p.n + 1, fire: p.place.fire }),
  kitchen: (p, env, out, { state }) => kitchen(p, env, out, { dark: state === 'dark' }),
  play: (p, env, out, { state }) => play(p, env, out, { filled: state === 'filled' }),
  stand: (p, env, out) => stands(p, env, out, { species: p.place.trees, most: env.low ? TREES / 2 : TREES }),
  bath: (p, env, out, { state }) => bath(p, env, out, { open: has(state, 'open'), dark: has(state, 'dark') }),
};

/** Weather and hour of the game */
export function around(env) {
  const g = globalThis.__game;
  const live = g?.weather?.liveData;
  const mode = g?.weather?.mode;
  const moment = momentOf(env.dayMs ?? Date.now(), { hour: env.hour, rain: mode === 'rain' || mode === 'storm' });
  const celsius = Number.isFinite(live?.tempC) ? live.tempC : USUAL[moment.month - 1];
  return { moment, air: { celsius, humidity: Number.isFinite(live?.humidity) ? live.humidity / 100 : .6, wind: live?.windSpeedMs ?? 1.5 } };
}
const USUAL = [-2, 0, 6, 12, 18, 22, 25, 26, 21, 14, 7, 0]; // degrees by month in the middle of the country, where the weather of the game is not there

export async function load(env) {
  return { places: createPlaces(await env.json('country/retreats.json')), live: null, pending: null, active: new Set() };
}

/** The live part is fetched the first time a retreat is near, and told where the player is twice a second */
function wake(data, near, x, z, env, snapshot) {
  if (data.live) data.live.tick(near, x, z, env, snapshot);
  else if (!near.length) data.pending = null;
  else if (!data.pending) {
    const scene = globalThis.__game.scene;
    const request = data.pending = import('./live/index.js');
    request.then(m => {
      if (request !== data.pending) return;
      data.pending = null;
      if (scene === globalThis.__game?.scene) data.live = m.createLive(env, scene);
    }, () => { if (request === data.pending) data.pending = null; });
  }
}

export function sites(data, x, z, r, env) {
  const near = globalThis.__koopRetreats === false ? [] : data.places.near(x, z, r); // the switch is for scripts/perf-ab.mjs
  // The nature pool may reuse a finished mesh or an unfinished job for
  // R + 160 metres. Its original ground transform must survive this band.
  for (const place of data.active ?? []) {
    if (Math.hypot(place.x - x, place.z - z) <= R + 160 + place.wide + 1) continue;
    place.pieces = null;
    data.active.delete(place);
  }
  if (!near.length) {
    if (globalThis.__game?.scene) wake(data, near, x, z, env);
    return near;
  }
  const snapshot = around(env);
  const { moment, air } = snapshot;
  const out = [];
  for (const place of near) {
    data.active?.add(place);
    for (const p of place.pieces) {
      if (!BUILD[p.role] || Math.hypot(p.x - x, p.z - z) > r + p.r) continue;
      const state = stateOf(p, moment, air);
      if (state !== p.state) {
        p.was = p.state === undefined ? undefined : p.k;
        p.state = state;
        p.k = `${follows}${p.role}${p.x},${p.z}:${state}`;
      }
      out.push({ k: p.k, was: p.was, x: p.x, z: p.z, r: p.r, piece: p, state, moment });
    }
  }
  // Visitors, fires and steam read the pieces just classified for this tick.
  if (globalThis.__game?.scene) wake(data, near, x, z, env, snapshot);
  return out;
}

export function* build(site, env, out) {
  yield* BUILD[site.piece.role](site.piece, env, out, site);
}

/** A direct jump into Seoul or a scene abort skips the last empty tick. */
export function away(data) {
  data.pending = null;
  data.live?.close();
  for (const place of data.active ?? []) place.pieces = null;
  data.active?.clear();
  return [];
}
