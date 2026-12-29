// The things on the campuses of the map, for the game's own ones (theme.js, skyline.js) and for the layer that guesses a school yard (public/props/school-yards.js):
// a guess gives way to what stands there.
import { squareIndex } from '../square-index.js';
import { rowCheck } from '../pits/rows.js';
import { createStore } from '../store.js';
import { KINDS, FLAT, boxOf, unpack } from './format.js';

export const indexTile = squareIndex(26, rowCheck(KINDS));
export const store = createStore('campuses', unpack, { indexTile });

const CHUNK = 500;
const ROUND = 460; // metres round the middle of a chunk within which a yard may lie

/** The ground of a thing: [x, z, x, z ...] */
export function ringOf(site) {
  const [w, d] = boxOf(site);
  const [s, c] = [Math.sin(site.yaw), Math.cos(site.yaw)];
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [site.x + c * a * w / 2 + s * b * d / 2, site.z - s * a * w / 2 + c * b * d / 2]);
}

/** Waits in a generator until the things round a tile of the land are known, or cannot be had, and answers the ground they take */
export function* campusRings({ tx, tz }) {
  const [x, z] = [(tx + .5) * CHUNK, (tz + .5) * CHUNK];
  while (!store.ready(x, z)) yield 'wait';
  return store.near(x, z, ROUND).filter(s => !FLAT.has(s.kind)).map(ringOf);
}
