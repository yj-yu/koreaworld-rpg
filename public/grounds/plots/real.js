// The laid out plots near a place, for the game's own ones (theme.js) and for public/props/block-yards.js, which only guesses where a car park is:
// no stall on the beds, lawns and flowers of the map.
import { squareIndex } from '../square-index.js';
import { createStore } from '../store.js';
import { decode, validRow } from './format.js';

export const indexTile = squareIndex(17, validRow);
export const store = createStore('plots', decode, { indexTile });

const CHUNK = 500;
const LAID = new Set(['beds', 'vines', 'nursery', 'flowers', 'lawn']);

/** Corners or outline of a site in the world as [x, z, x, z ...] */
export function ringOf(site) {
  const [s, c] = [Math.sin(site.yaw), Math.cos(site.yaw)];
  const [a, b] = [site.long / 2, site.wide / 2];
  const P = site.P || [[-a, -b], [a, -b], [a, b], [-a, b]];
  return P.flatMap(([u, v]) => [site.x + c * u + s * v, site.z - s * u + c * v]);
}

/** For the generators of createStreetProps: waits for the tiles round the chunk, then the rings that may reach into it. Without a connection there are none */
export function* plotRings({ tx, tz }, reach = 420) {
  const [x, z] = [(tx + .5) * CHUNK, (tz + .5) * CHUNK];
  while (!store.ready(x, z)) yield 'wait';
  return store.near(x, z, reach).filter(s => LAID.has(s.kind)).map(ringOf);
}
