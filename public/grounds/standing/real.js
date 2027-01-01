// The mapped small things near a place, for the game's own ones (theme.js) and for the layers that only guess where an estate has its barrier and its waste bins, or what
// lies on bare ground (public/props/apt-grounds.js, apt-lots.js, block-yards.js): a guess gives way to what the map has.
import { createStore } from '../store.js';
import { decodeThing } from './format.js';

export const store = createStore('standing', decodeThing);

const CHUNK = 500;
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const ACROSS = new Set(['leaves', 'slide', 'wicket', 'chain', 'bar', 'arm', 'limit', 'bollards']); // what lies across a way takes no ground beside it

/** Waits in a generator until the things round a tile of the land are known, or cannot be had */
export function* waitForStanding({ tx, tz }) {
  while (!store.ready((tx + .5) * CHUNK, (tz + .5) * CHUNK)) yield 'wait';
}

const taking = (x, z, r) => store.near(x, z, r).filter(s => !ACROSS.has(s.kind));

/** As the parks of block-yards.js: [x from, z from, x to, z to, [x, z, x, z ...]] */
export const boxesOfStanding = (x, z, r) => taking(x, z, r).map(s => [s.x - s.r, s.z - s.r, s.x + s.r, s.z + s.r, CORNERS.flatMap(([a, b]) => [s.x + a * s.r, s.z + b * s.r])]);

/** covers(x, z, gap): something stands there. has(kinds, x, z, r): one of these kinds within r metres */
export function standingRound(x, z, r) {
  const [all, solid] = [store.near(x, z, r), taking(x, z, r)];
  return {
    covers: (px, pz, gap = 0) => solid.some(s => Math.hypot(s.x - px, s.z - pz) < s.r + gap),
    has: (kinds, px, pz, reach) => all.some(s => kinds.includes(s.kind) && Math.hypot(s.x - px, s.z - pz) < reach),
  };
}
