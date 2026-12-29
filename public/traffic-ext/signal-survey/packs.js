// The tiles around the player: loaded when a street graph outside Seoul is about to be built, a few kept.
import { decodeSignals, TILE } from './codec.js';

const KEEP = 4;       // tiles in memory. A graph reaches 1.7 km and a tile is 16 km, so four meet at a corner at most
const REACH = 2600;   // the graph and the way to the next one
const PATIENCE = 1;   // a slow line does not hold the cars back longer (s of the traffic's own clock). The estimate serves until they come

// get(file, signal): ArrayBuffer or JSON of public/data/regional-signals, null when it cannot be had
export function createSignalPacks(get) {
  const tiles = new Map();
  let owed = null;
  const load = surveyLoader(tiles, get, decodeSignals);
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
        const e = load(id, now);
        if (e.settled) continue;
        // Leave the estimated graph running. A successful retry invalidates it through late().
        if (!e.retry && now - e.t < PATIENCE) ok = false; else (owed ||= []).push(e);
      }
      load.prune();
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

// Regional traffic already loads these packs before dynamically importing speed
// limits. Share the survey queue here without another module on the startup path.
// The existing LRU is the entire queue while the index is in flight.
export function surveyLoader(tiles, get, decode) {
  const RETRY = 15; // traffic seconds, checked only on a new graph query
  let index, pending, now;

  async function fetchTile(id, entry) {
    const controller = entry.controller = new AbortController();
    entry.started = now;
    try {
      const buffer = await get(id + '.bin', controller.signal);
      if (tiles.get(id) === entry) entry.data = decode(id, buffer);
    } catch {
      entry.failed = true;
    } finally {
      entry.controller = null;
      entry.settled = true;
    }
  }

  async function drain(job) {
    if (pending !== job) return;
    if (!index) {
      try {
        const list = await get('index.json', job.controller.signal);
        if (pending !== job) return;
        if (Array.isArray(list?.tiles)) index = new Set(list.tiles);
      } catch {
        if (pending !== job) return;
      }
    }
    pending = null;
    for (const [id, entry] of tiles) {
      if (entry.controller || entry.settled) continue;
      if (index?.has(id)) fetchTile(id, entry);
      else {
        // An unlisted tile is valid. A missing index can be retried.
        entry.failed = !index;
        entry.settled = true;
      }
    }
  }

  const load = (id, t) => {
    now = t;
    let entry = tiles.get(id);
    if (pending && !index && t - pending.t >= RETRY) {
      pending.controller.abort();
      pending = null;
    }
    const retry = entry && (entry.failed || entry.controller) && t - (entry.started ?? entry.t) >= RETRY;
    if (!entry || retry) {
      entry?.controller?.abort();
      entry = { t, retry, data: null, settled: false };
    }
    tiles.delete(id);
    tiles.set(id, entry);
    if (!entry.settled && !entry.controller && !pending) {
      const job = pending = { t, controller: index ? null : new AbortController() };
      // Let ready() finish eviction before issuing any request.
      Promise.resolve().then(() => drain(job));
    }
    return entry;
  };
  // Refresh all neighbours before evicting. A still-needed corner can be oldest.
  load.prune = () => {
    while (tiles.size > KEEP) {
      const oldest = tiles.keys().next().value;
      tiles.get(oldest).controller?.abort();
      tiles.delete(oldest);
    }
  };
  return load;
}
