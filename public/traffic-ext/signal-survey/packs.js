// The tiles around the player: loaded when a street graph outside Seoul is about to be built, a few kept.
import { decodeSignals, TILE } from './codec.js';

const KEEP = 4;       // tiles in memory. A graph reaches 1.7 km and a tile is 16 km, so four meet at a corner at most
const REACH = 2600;   // the graph and the way to the next one
const PATIENCE = 1;   // a slow line does not hold the cars back longer (s of the traffic's own clock). The estimate serves until they come

// get(file): ArrayBuffer or JSON of public/data/regional-signals, null when it cannot be had
export function createSignalPacks(get) {
  const RETRY = 15; // traffic seconds before another regional query may retry a failed request
  const tiles = new Map();
  let asked = null, owed = null;
  const list = () => asked ||= Promise.resolve().then(() => get('index.json')).then(j => {
    if (!Array.isArray(j?.tiles)) throw Error('Missing signal index');
    return new Set(j.tiles);
  }).catch(error => { asked = null; throw error; });
  const load = (id, t, retry) => {
    const e = { t, data: null, settled: false, retry };
    tiles.set(id, e);
    list().then(async index => {
      // An unlisted tile is a valid result. A failed request for a listed tile is temporary.
      if (index.has(id)) e.data = decodeSignals(id, await get(id + '.bin'));
    }).catch(() => { e.failed = true; }).then(() => { e.settled = true; });
    return e;
  };
  const around = (x, z, r) => {
    const out = [], c = v => Math.floor(v / TILE);
    for (let i = c(x - r); i <= c(x + r); i++) for (let j = c(z - r); j <= c(z + r); j++) out.push(i + '_' + j);
    return out;
  };
  return {
    // Asks for the tiles of a place. False while they are on their way, for PATIENCE at most.
    ready(x, z, now) {
      let ok = true;
      owed = null;
      for (const id of around(x, z, REACH)) {
        const old = tiles.get(id), retry = old?.failed && now - old.t >= RETRY;
        const e = retry || !old ? load(id, now, retry) : old;
        tiles.delete(id); tiles.set(id, e); // last used
        if (e.settled) continue;
        // Leave the estimated graph running. A successful retry invalidates it through late().
        if (!e.retry && now - e.t < PATIENCE) ok = false; else (owed ||= []).push(e);
      }
      while (tiles.size > KEEP) tiles.delete(tiles.keys().next().value);
      return ok;
    },
    // Refresh for any late tile. A stalled neighbour must not hold back a surveyed junction.
    late: () => !!owed && owed.some(e => e.settled && e.data),
    junctions(x, z, r) {
      const out = [];
      for (const id of around(x, z, r)) for (const J of tiles.get(id)?.data?.junctions || []) if (Math.abs(J.x - x) <= r && Math.abs(J.z - z) <= r) out.push(J);
      return out;
    },
    empty: (x, z) => !!tiles.get(Math.floor(x / TILE) + '_' + Math.floor(z / TILE))?.data?.empty(x, z),
    get size() { return tiles.size; },
  };
}
