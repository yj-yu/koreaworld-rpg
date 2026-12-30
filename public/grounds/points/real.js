// The mapped single things near a place, for the game's own ones (theme.js, lamps.js) and for the layers that only guess where a park, promenade or square has its lamps and
// benches (public/props/open-lamps.js, small-parks.js, promenades.js, river-parks.js, downtown-lamps.js, block-yards.js): a guess gives way to what the map has.
import { createStore } from '../store.js';
import { SEATS, decodeThing } from './format.js';

export const store = createStore('points', decodeThing);

const CHUNK = 500;
const ROUND = 380; // metres round the middle of a chunk within which its things may lie
export const GIVES = { lamp: 14, seat: 6 }; // metres to a mapped one within which a guessed one is not needed

const IS = { lamp: s => s.kind === 'lamp', seat: s => SEATS.has(s.kind) };

/** (what, x, z) => whether the map has such a thing so near that a guessed one gives way. what: 'lamp' or 'seat'. list: things of the store */
export function guessGives(list) {
  const by = Object.fromEntries(Object.entries(IS).map(([what, is]) => [what, list.filter(is)]));
  return (what, x, z) => by[what].some(s => Math.hypot(s.x - x, s.z - z) < GIVES[what]);
}

/** Waits in a generator until the things round a tile of the land are known, or cannot be had, and answers guessGives() of them */
export function* mappedPoints({ tx, tz }) {
  const [x, z] = [(tx + .5) * CHUNK, (tz + .5) * CHUNK];
  while (!store.ready(x, z)) yield 'wait';
  return guessGives(store.near(x, z, ROUND));
}
