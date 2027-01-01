// The villages round the player: 16 km tiles of public/data/country.
// See village-format.js and scripts/bake-villages.mjs for the source.
import { TILE } from './village-format.js';
import { villageTile } from './village-tile.js';

const REACH = 1500; // metres: fetch before the first village can be seen
const MAX_RADIUS = 255 * 2; // village-format.js: one byte in two-metre steps
const KEEP = 4;     // a corner can touch four tiles
const LIMIT = 30000; // test the deadline on demand, without scheduling a timer
const RETRY = 2000; // no timer or network activity while the player is away

/** get(name, signal) returns a promise of JSON or bytes. A lookup never waits. */
export function createVillages(get, now = () => performance.now()) {
  const tiles = new Map();
  const stats = { tiles: 0, villages: 0, failed: 0 };
  let index = null, names = null, request = null, retry = 0, deadline = 0;
  let anchorX = Infinity, anchorZ = Infinity;

  async function loadIndex(time) {
    deadline = time + LIMIT;
    const controller = request = new AbortController();
    try {
      const data = await get('index.json', controller.signal);
      if (request !== controller) return;
      const keys = new Map();
      data.tiles.forEach((key, i) => {
        const edge = data.overhang?.[i];
        const valid = Array.isArray(edge) && edge.length === 4 &&
          edge.every(d => Number.isInteger(d) && d >= 0 && d <= MAX_RADIUS);
        keys.set(key, valid ? edge : null);
      });
      // Most trips need only a handful of the 2,500+ town names. Keep
      // the strings until the first lookup, then reuse that slot for the
      // decoded name. A provider may share its input across scenes.
      if (!Array.isArray(data.towns) || !data.towns.every(t => typeof t === 'string')) throw Error('Invalid town list');
      names = data.towns.slice();
      index = keys;
    } catch {
      if (request !== controller) return;
      retry = now() + RETRY;
      stats.failed++;
    } finally {
      if (request === controller) request = null;
    }
  }

  function release(key) {
    const tile = tiles.get(key);
    tiles.delete(key);
    stats.tiles = tiles.size;
    if (tile.list) stats.villages -= tile.list.length;
    tile.controller?.abort();
  }

  async function loadTile(key, tile, time) {
    const controller = tile.controller = new AbortController();
    tile.deadline = time + LIMIT;
    try {
      const bytes = await get('v_' + key + '.bin', controller.signal);
      // The player may already have returned to the same key. A stale
      // completion must neither decode old data nor evict a newer visit.
      if (tiles.get(key) !== tile || tile.controller !== controller) return;
      tile.list = villageTile(tile.gx, tile.gz, bytes);
      stats.villages += tile.list.length;
    } catch {
      if (tiles.get(key) !== tile || tile.controller !== controller) return;
      tile.retry = now() + RETRY;
      stats.failed++;
    } finally {
      if (tile.controller === controller) tile.controller = null;
    }
  }

  function open(gx, gz, x, z, r) {
    const key = gx + '_' + gz;
    const edge = index.get(key);
    if (edge === undefined) return null;
    // Preserve the usual prefetch window. Farther out, only request a
    // neighbour whose packed villages can reach the search area. An old
    // index has no edge data, so use the full radius bound in that case.
    if (edge && (x < gx * TILE - Math.max(REACH, r + edge[0]) ||
        z < gz * TILE - Math.max(REACH, r + edge[1]) ||
        x > (gx + 1) * TILE + Math.max(REACH, r + edge[2]) ||
        z > (gz + 1) * TILE + Math.max(REACH, r + edge[3]))) return null;
    let tile = tiles.get(key);
    if (tile) {
      // Most visits are entirely within one tile. Its LRU position
      // cannot change when another theme asks for the same villages.
      if (tiles.size > 1) {
        tiles.delete(key);
        tiles.set(key, tile);
      }
      if (!tile.list) {
        const time = now();
        if (tile.controller && time >= tile.deadline) {
          // Invalidate before aborting. A late body may settle even
          // after another theme has already opened the same key.
          const stale = tile.controller;
          tile.controller = null;
          stats.failed++;
          stale.abort();
        }
        if (!tile.controller && time >= tile.retry) loadTile(key, tile, time);
      }
    } else {
      if (tiles.size >= KEEP) release(tiles.keys().next().value);
      tile = { gx, gz, list: null, controller: null, retry: 0, deadline: 0 };
      tiles.set(key, tile);
      stats.tiles = tiles.size;
      loadTile(key, tile, now());
    }
    return tile.list;
  }

  // A jump offshore may not open a replacement tile. Release distant
  // requests even in that case. Allow nearby themes to probe adjacent cells
  // without cancelling one another at a boundary.
  function trim(x, z, far) {
    if (Math.abs(x - anchorX) < REACH && Math.abs(z - anchorZ) < REACH) return;
    anchorX = x;
    anchorZ = z;
    const margin = far + REACH;
    for (const [key, { gx, gz }] of tiles) {
      if (x < gx * TILE - margin || x > (gx + 1) * TILE + margin ||
          z < gz * TILE - margin || z > (gz + 1) * TILE + margin) release(key);
    }
  }

  return {
    stats,
    town(v) {
      const name = names?.[v.town];
      if (typeof name !== 'string') return name || null;
      const [sido, county, town] = name.split('|');
      return names[v.town] = { sido, county, town };
    },
    near(x, z, r) {
      if (!index) {
        const time = now();
        if (request && time >= deadline) {
          const stale = request;
          request = null;
          stats.failed++;
          stale.abort();
        }
        if (!request && time >= retry) loadIndex(time);
        return [];
      }
      const out = [];
      const far = Math.max(r + MAX_RADIUS, REACH);
      trim(x, z, far);
      for (let gx = Math.floor((x - far) / TILE); gx <= Math.floor((x + far) / TILE); gx++) {
        for (let gz = Math.floor((z - far) / TILE); gz <= Math.floor((z + far) / TILE); gz++) {
          open(gx, gz, x, z, r)?.collect(x, z, r, out);
        }
      }
      return out;
    },
    away() {
      const old = request;
      request = index = names = null;
      old?.abort();
      for (const key of tiles.keys()) release(key);
      anchorX = anchorZ = Infinity;
      retry = 0;
    },
  };
}
