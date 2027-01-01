// Beside the national and local roads outside towns: stands with what the county grows, flower beds, chevrons and guard rails at bends, mirrors at blind
// junctions, warning signs, grit boxes in winter, fences under rock slopes, county borders, zones for the elderly at villages, boards for public notices.
// Every kind is a file of its own with its rule (find) and its shape (build); its sources and estimates stand at the top of that file.
//   lines.js     geometry of a road line          survey.js  the roads of a cell of the land     places.js  what stands in a cell
//   calendar.js  seasons, notices, opening hours  crops.js   what a county sells and when        regions.js county of a place, snow
//   signs.js     plates, posts, the lettering of signs           pictures.js  the pictures on them     goods.js  fruit and vegetables
// Not drawn on purpose: kilometre posts, whose numbers would be invented, and lay-bys.
import { KINDS, createPlaces } from './places.js';

export { follows } from './places.js';
export const id = 'roadside';
export const R = 190;
export const FINE = 55;

const TILE = 500; // metres, the road tiles of the game
const SEEN = 1800; // metres: villages this near are asked for early, so that a cell never gets a county from half a list
const CALM = 4; // calls without a new tile of villages
const WAIT = 24; // calls after which a list that did not come is given up

function roadsLoaded(x, z, r) {
  const { streamer } = globalThis.__game || {};
  if (!streamer?.roadsOfChunk) return true;
  for (let i = Math.floor((x - r) / TILE); i <= Math.floor((x + r) / TILE); i++) {
    for (let j = Math.floor((z - r) / TILE); j <= Math.floor((z + r) / TILE); j++) if (streamer.roadsOfChunk(i, j, true) === null) return false;
  }
  return true;
}

export function createRoadside(known = roadsLoaded) {
  const places = createPlaces(known);
  let calm = 0;
  let tiles = -1;
  let count = -1;
  let calls = 0;
  return function sites(data, x, z, r, env) {
    env.villages.near(x, z, SEEN);
    const { stats } = env.villages;
    calm = stats.tiles === tiles && stats.villages === count ? calm + 1 : 0;
    tiles = stats.tiles;
    count = stats.villages;
    if (!count && ++calls < WAIT) return [];
    return places.near(x, z, r, env, calm >= CALM);
  };
}

// A new game at the same coordinates must survey its own roads and
// counties. Returning to Seoul releases the bounded grid as well.
export const load = () => ({ scan: null });
const standalone = load();
export function sites(data, x, z, r, env) {
  const owner = data ?? standalone;
  owner.scan ??= createRoadside();
  return owner.scan(data, x, z, r, env);
}
export function away(data) {
  (data ?? standalone).scan = null;
}

export function* build(site, env, out) {
  yield* KINDS[site.kind].build(site, env, out);
}
