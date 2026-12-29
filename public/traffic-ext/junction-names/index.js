// Names for the plates under the signals outside Seoul. src/traffic/index.js asks for the junction at a light and draws the answer
// with the Seoul plates, in the same mesh. A tile is asked for when a light stands in it. The four last used are kept: 16 km tiles
// and lights within 650 m of the player meet at one corner at most.
import { decodeTile, TILE } from './codec.js';

export const REACH = 50; // from the light to the middle of the named junction (m), as for the Seoul names
const KEEP = 4, RETRY = 15e3;

// get(file): the parsed JSON of public/data/junction-names/file, or a rejection. changed(): a tile with names came in.
export function createJunctionNames(get, changed, now = Date.now) {
  const tiles = new Map();
  let index = null;
  const list = () => index ||= Promise.resolve().then(() => get('index.json')).then(j => {
    if (j?.size !== TILE || !Array.isArray(j.tiles)) throw Error('Bad junction name index');
    return new Set(j.tiles);
  }).catch(e => { index = null; throw e; });
  const load = id => {
    const e = { rows: [], ordered: true, failed: null };
    tiles.set(id, e);
    // a tile the index does not list has no names: that is an answer, not a failure
    list().then(async has => {
      if (!has.has(id)) return;
      if (tiles.get(id) !== e) return;
      const data = await get(id + '.json');
      if (tiles.get(id) !== e) return;
      e.rows = decodeTile(id, data);
      // encodeTile orders rows by z. Keep file order for ties, even on older unordered tiles.
      e.ordered = e.rows.every((r, i, rows) => !i || rows[i - 1][3] <= r[3]);
      changed();
    }).catch(() => { e.failed = now(); });
    return e;
  };
  return {
    get size() { return tiles.size; },
    // The nearest named junction [Korean, English, x, z] within REACH of a light, or null. Asks for the tiles not there yet.
    at(x, z) {
      let best = null, bd = REACH;
      for (let i = Math.floor((x - REACH) / TILE); i <= Math.floor((x + REACH) / TILE); i++) for (let j = Math.floor((z - REACH) / TILE); j <= Math.floor((z + REACH) / TILE); j++) {
        const id = i + '_' + j;
        let e = tiles.get(id);
        tiles.delete(id);
        if (!e || e.failed !== null && now() - e.failed >= RETRY) e = load(id); else tiles.set(id, e); // last used
        const rows = e.rows;
        // Skip the rows north of the search circle without a second index.
        let start = 0, end = rows.length;
        if (e.ordered) while (start < end) {
          const mid = (start + end) >>> 1;
          if (rows[mid][3] - z <= -bd) start = mid + 1;
          else end = mid;
        }
        for (let k = start; k < rows.length; k++) {
          const r = rows[k], dz = r[3] - z;
          if (e.ordered && dz >= bd) break;
          const dx = r[2] - x;
          if (Math.abs(dx) >= bd) continue;
          const d = Math.hypot(dx, dz);
          if (d < bd) { bd = d; best = r; }
        }
      }
      while (tiles.size > KEEP) tiles.delete(tiles.keys().next().value);
      return best;
    },
  };
}
