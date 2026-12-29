// The speed tiles around the player: asked for when a street graph outside Seoul is about to be built, a few kept,
// the oldest let go. The same waiting rules as the surveyed signals (signal-survey/packs.js).
import { surveyLoader } from '../signal-survey/packs.js';
import { decodeSpeed, TILE } from './codec.js';
import { applyLimits } from './core.js';

const REACH = 2600;   // the graph and the way to the next one
const PATIENCE = 1;   // s of the traffic's own clock a graph waits for a tile. The estimate by road class serves until it comes

// get(file, signal): ArrayBuffer or JSON of public/data/regional-speed, null when it cannot be had
export function createLimitPacks(get) {
  const tiles = new Map();
  const load = surveyLoader(tiles, get, (_, buffer) => decodeSpeed(buffer));
  const tileAt = (gx, gz) => tiles.get(gx + '_' + gz)?.data || null;
  return {
    // Asks for the tiles of a place. False while they are on their way, for PATIENCE at most. The graph built after a
    // true answer has every tile that is in.
    ready(x, z, now) {
      let ok = true;
      const c = v => Math.floor(v / TILE);
      for (let i = c(x - REACH); i <= c(x + REACH); i++) for (let j = c(z - REACH); j <= c(z + REACH); j++) {
        const id = i + '_' + j;
        const e = load(id, now);
        if (e.settled) e.used = true; else if (!e.retry && now - e.t < PATIENCE) ok = false;
      }
      load.prune();
      return ok;
    },
    // A tile has come in that no graph has been built with.
    late: () => { for (const e of tiles.values()) if (e.settled && e.data && !e.used) return true; return false; },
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
