// Public service points outside Seoul, fetched a 16 km tile at a time (public/data/civic-kr, scripts/bake-civic-kr.mjs).
// Nothing is downloaded until a caller asks about a place: first the index (which tiles exist), then only the tiles the circle touches.
// The last KEEP tiles stay decoded; older ones are dropped, so a long trip does not pile them up.
import { TILE, tileKey, tilesAround, decodeTile, nearest, nearestAny, siteRows, coverage, groupOf, mayContain } from './civic-kr-core.js';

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
  else p = fetchJson(`t_${key}.json`).then(j => {
    const decoded = decodeTile(key, j);
    if (tiles.get(key) === p) tiles.set(key, decoded);
    return decoded;
  }).catch(() => {
    // A delayed failure after eviction must not evict a newer visit.
    if (tiles.get(key) === p) tiles.delete(key);
    return null;
  });
  tiles.set(key, p);
  while (tiles.size > KEEP) tiles.delete(tiles.keys().next().value);
  return p;
}

// decoded tiles that a circle of r metres touches (tiles without any point are skipped without a request)
export async function around(x, z, r, group = -1, signal) {
  if (!index) {
    const pending = loadIndex().then(coverage).catch(() => {
      if (index === pending) index = null;
      return null;
    });
    index = pending;
  }
  const request = index, ix = await request;
  if (!ix || request !== index || signal?.aborted) return [];
  const rows = [];
  let waiting = false;
  for (const k of tilesAround(x, z, r)) {
    if (!mayContain(ix, k, group, x, z, r)) continue;
    const item = tile(k);
    if (item.then) waiting = true;
    rows.push(item);
  }
  // Keep tile order for ties. Resolved lookups avoid per-tile microtasks.
  return waiting ? (await Promise.all(rows)).filter(Boolean) : rows;
}

// Bound the search with an already decoded home tile. On a cold visit
// launch all downloads together. An exact tie at a boundary still has
// to follow normal tile order and kind priority.
async function closest(kinds, x, z, max, single) {
  const key = tileKey(x, z);
  const home = tiles.get(key);
  if (home && !home.then) {
    const hit = single ? nearest([home], kinds[0], x, z, max) : nearestAny([home], kinds, x, z, max);
    if (hit) max = hit.d;
    const dx = x - Math.floor(x / TILE) * TILE;
    const dz = z - Math.floor(z / TILE) * TILE;
    if (max < Math.min(dx, dz, TILE - dx, TILE - dz)) {
      tile(key); // refresh LRU position
      return hit;
    }
  }
  const rows = await around(x, z, max, groupOf(kinds));
  return single ? nearest(rows, kinds[0], x, z, max) : nearestAny(rows, kinds, x, z, max);
}

export const nearestOf = (kind, x, z, max) => closest([kind], x, z, max, true);
export const nearestOfAny = (kinds, x, z, max) => closest(kinds, x, z, max, false);

// forecourt candidates of one 500 m chunk for public/props/civic-sites.js
export async function sitesOfChunk(tx, tz) {
  return (await around(tx * 500 + 250, tz * 500 + 250, 0, 0)).flatMap(t => siteRows(t, tx, tz));
}
