// The speed tiles around the player: asked for when a street graph outside Seoul is about to be built, a few kept,
// the oldest let go. The same waiting rules as the surveyed signals (signal-survey/packs.js).
import { decodeSpeed, TILE } from './codec.js';
import { applyLimits } from './core.js';

const KEEP = 4;       // a graph reaches 1.7 km and a tile is 16 km, so four meet at a corner at most
const REACH = 2600;   // the graph and the way to the next one
const PATIENCE = 1;   // s of the traffic's own clock a graph waits for a tile. The estimate by road class serves until it comes
const RETRY = 15;     // s before a failed request is tried again

// get(file): ArrayBuffer or JSON of public/data/regional-speed, null when it cannot be had
export function createLimitPacks(get) {
  const tiles = new Map();
  let asked = null, owed = null;
  const list = () => asked ||= Promise.resolve().then(() => get('index.json')).then(j => {
    if (!Array.isArray(j?.tiles)) throw Error('Missing speed index');
    return new Set(j.tiles);
  }).catch(error => { asked = null; throw error; });
  const load = (id, t, retry) => {
    const e = { t, data: null, settled: false, failed: false, retry };
    tiles.set(id, e);
    list().then(async index => {
      // An unlisted tile is a valid result: no posted limit is known there.
      if (index.has(id)) e.data = decodeSpeed(await get(id + '.bin'));
    }).catch(() => { e.failed = true; }).then(() => { e.settled = true; });
    return e;
  };
  const tileAt = (gx, gz) => tiles.get(gx + '_' + gz)?.data || null;
  return {
    // Asks for the tiles of a place. False while they are on their way, for PATIENCE at most. The graph built after a
    // true answer has every tile that is in.
    ready(x, z, now) {
      let ok = true;
      owed = null;
      const c = v => Math.floor(v / TILE);
      for (let i = c(x - REACH); i <= c(x + REACH); i++) for (let j = c(z - REACH); j <= c(z + REACH); j++) {
        const id = i + '_' + j, old = tiles.get(id), retry = old?.failed && now - old.t >= RETRY;
        const e = retry || !old ? load(id, now, retry) : old;
        tiles.delete(id); tiles.set(id, e); // last used
        if (e.settled) continue;
        if (!e.retry && now - e.t < PATIENCE) ok = false; else (owed ||= []).push(e);
      }
      while (tiles.size > KEEP) tiles.delete(tiles.keys().next().value);
      return ok;
    },
    // Only the current area can invalidate this graph. Older requests still populate the cache.
    late: () => !!owed && owed.some(e => e.settled && e.data),
    // Posted limits onto the regional edges of a new graph. graph.vlRev tells the sign renderer to look again,
    // vlFrom where those edges begin.
    apply(graph, from, curve) {
      const n = applyLimits(graph.edges, from, tileAt, curve);
      graph.vlRev = (graph.vlRev | 0) + 1; graph.vlReal = n; graph.vlFrom = from;
      return n;
    },
    tileAt,
    get size() { return tiles.size; },
  };
}
