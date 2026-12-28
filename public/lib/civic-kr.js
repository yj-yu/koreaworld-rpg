// Public service points outside Seoul, fetched a 16 km tile at a time (public/data/civic-kr, scripts/bake-civic-kr.mjs).
// Nothing is downloaded until a caller asks about a place: first the index (which tiles exist), then only the tiles the circle touches.
// The last KEEP tiles stay decoded; older ones are dropped, so a long trip does not pile them up.
import { tilesAround, decodeTile, nearest, nearestAny, siteRows, coverage, groupOf, mayContain } from './civic-kr-core.js';

const KEEP = 9, tiles = new Map();
const json = f => fetch(new URL('../data/civic-kr/' + f, import.meta.url)).then(r => (r.ok ? r.json() : Promise.reject(Error(f + ' ' + r.status))));
async function readIndex() {
  const r = await fetch(new URL('../data/civic-kr/coverage.bin', import.meta.url));
  if (r.status === 404) return json('index.json');
  if (!r.ok) throw Error('Civic coverage HTTP ' + r.status);
  return r.arrayBuffer();
}
let index = null, fetchJson = json, loadIndex = readIndex;

// tests read the files from disk
export function setSource(fn) { fetchJson = fn; loadIndex = () => fn('index.json'); index = null; tiles.clear(); }
export const held = () => [...tiles.keys()];

function tile(key) {
  let p = tiles.get(key);
  if (p) tiles.delete(key);
  else p = fetchJson(`t_${key}.json`).then(j => decodeTile(key, j)).catch(() => {
    // A delayed failure after eviction must not evict a newer visit.
    if (tiles.get(key) === p) tiles.delete(key);
    return null;
  });
  tiles.set(key, p);
  while (tiles.size > KEEP) tiles.delete(tiles.keys().next().value);
  return p;
}

// decoded tiles that a circle of r metres touches (tiles without any point are skipped without a request)
export async function around(x, z, r, group = -1) {
  if (!index) {
    const pending = loadIndex().then(coverage).catch(() => {
      if (index === pending) index = null;
      return null;
    });
    index = pending;
  }
  const request = index, ix = await request;
  if (!ix || request !== index) return [];
  return (await Promise.all(tilesAround(x, z, r).filter(k => mayContain(ix, k, group, x, z, r)).map(tile))).filter(Boolean);
}

// nearest point of a kind within max metres: { x, z, d } or null
export const nearestOf = async (kind, x, z, max) => nearest(await around(x, z, max, groupOf([kind])), kind, x, z, max);

// nearest point of any of the kinds, from one pass over the same tiles: { x, z, d, kind } or null
export const nearestOfAny = async (kinds, x, z, max) => nearestAny(await around(x, z, max, groupOf(kinds)), kinds, x, z, max);

// forecourt candidates of one 500 m chunk for public/props/civic-sites.js
export async function sitesOfChunk(tx, tz) {
  return (await around(tx * 500 + 250, tz * 500 + 250, 0, 0)).flatMap(t => siteRows(t, tx, tz));
}
