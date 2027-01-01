// The state of a beach at this moment for everything that stands or moves on it. Looked up once every half minute of the game's clock for each beach near the player.
import { clock, crowd, dawn, searching, stateOf, sunOf, surfing } from './calendar.js';
import { RATING, flag, seaOf, suit, surf, surfersOut } from './sea-state.js';
import { moment } from '../nature/tidal-flats.js';
import { hash } from '../nature/kit.js';

const FRESH = 3e4; // ms of the game's clock

const placeOf = (b, env) => {
  const [ox, oz] = env.xz(0, 0);
  const [kx, kz] = [env.xz(0, 1)[0] - ox, env.xz(1, 0)[1] - oz];
  const [x, z] = b.L[b.L.length >> 1];
  return { lat: (z - oz) / kz, lon: (x - ox) / kx };
};

/** Everything the plan, the people and the surfers ask for. words: changes when something that stands there has to be built again */
export function look(b, ms, weather, live) {
  const t = clock(ms);
  const { lat, lon } = b.place;
  const sun = sunOf(lat, lon, ms);
  const state = stateOf(b, t, sun);
  const sea = seaOf({ lat, lon, month: t.month, weather, live });
  const mm = suit(sea.temp).mm;
  const people = crowd(b, t, state, weather);
  const boards = b.has('surf') && surfing(t, sun) ? surfersOut(sea, weather, t.weekend) : 0;
  const colour = flag(sea, weather);
  const day = Math.floor((ms + 324e5) / 864e5);
  const red = colour === 'red';
  return {
    t, sun, state, sea, weather, md: t.md, flag: colour,
    people: red ? { sand: people.sand * .5, water: 0 } : people,
    surfers: boards,
    surf: b.has('surf') ? { sea, mm, words: RATING[surf(sea, weather)], out: boards > 0 } : null,
    dawn: dawn(t, sun, sea.coast === 'east_sea', weather),
    search: searching(t, state, weather, hash(day, b.index, 5)),
    words: [state.phase[0], +state.swim, state.to, +state.stored, +state.night, +state.traps, colour[0], Math.floor(t.md / 100), +(b.has('surf') && boards > 0)].join(''),
    report: [sea.wave.toFixed(1), Math.round(sea.wind), mm, Math.round(sea.temp)].join('/'),
  };
}

export function nowOf(b, env, game = globalThis.__game) {
  const ms = moment(game);
  const weather = game?.weather?.mode || 'clear';
  if (b.now && Math.abs(ms - b.now.t.ms) < FRESH && b.now.weather === weather) return b.now;
  b.place ||= placeOf(b, env);
  return b.now = look(b, ms, weather, game?.weather?.liveData);
}
