// The yards of factories near a place, for the site modules (theme.js, skyline.js) and for public/props/block-yards.js, which only guesses where a car park is:
// no stall where something of a yard stands, nor on the lane in front of it.
import { squareIndex } from '../square-index.js';
import { rowCheck } from '../pits/rows.js';
import { createStore } from '../store.js';
import { KINDS, OVER, boxOf, decode } from './format.js';

export const indexTile = squareIndex(26, rowCheck(KINDS));
export const store = createStore('factories', decode, { indexTile });

const CHUNK = 500;
export const LANE = 6;     // metres kept open before a thing for lorries, the bake keeps to it (scripts/lib/grounds/factories/yard.mjs)
const NARROW = new Set(['fence', 'stone', 'hose', 'lamp', 'green']); // these need no lane

/** The ground a thing takes with its lane, in the world as [x, z, x, z ...] */
export function ringOf(site, lane = NARROW.has(site.kind) ? 0 : LANE) {
  const [w, d] = boxOf(site);
  const [s, c] = [Math.sin(site.yaw), Math.cos(site.yaw)];
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2 + lane], [-w / 2, d / 2 + lane]].flatMap(([u, v]) => [site.x + c * u + s * v, site.z - s * u + c * v]);
}

/** For the generators of createStreetProps: waits for the tiles round the chunk, then the rings that may reach into it. Without a connection there are none */
export function* factoryRings({ tx, tz }, reach = 390) {
  const [x, z] = [(tx + .5) * CHUNK, (tz + .5) * CHUNK];
  while (!store.ready(x, z)) yield 'wait';
  return store.near(x, z, reach).filter(s => !OVER.has(s.kind) || s.kind === 'gantry').map(s => ringOf(s));
}
