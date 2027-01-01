// The block number tiles around the player outside Seoul. The number layer (src/apt-numbers.js) asks chunk by chunk and waits for the
// answer. Four tiles are kept, since the layer reaches 700 m and 16 km tiles meet at one corner at most. No DOM besides the default reader.
import { decodeCell, tileOf, TILE } from './codec.js';

const KEEP = 4, RETRY = 4e3, TRIES = 3, NONE = {};
const read = (file, signal) => fetch(new URL('data/building-names/' + file, document.baseURI), { signal }).then(r => r.ok ? r.json() : Promise.reject(Error(file)));

export function createBlockNumbers(get = read, now = Date.now) {
  const stop = new AbortController(), tiles = new Map();
  let index = null, dead = false;
  const list = () => index ||= get('index.json', stop.signal).then(j => {
    if (j?.size !== TILE || !Array.isArray(j.tiles)) throw Error('Bad building name index');
    return new Set(j.tiles);
  }).catch(e => { index = null; throw e; });
  function load(id, e) {
    e.busy = true;
    list().then(has => has.has(id) ? get(`t_${id}.json`, stop.signal) : NONE).then(j => { e.data = j; }, () => {
      // blocks stay blank after the last try rather than keep the layer waiting. The tile is asked again on a later visit
      e.at = now();
      if (++e.failed >= TRIES) e.data = NONE;
    }).finally(() => { e.busy = false; });
  }
  return {
    /** [[x, z, number], ...] of one chunk, or undefined while the tile is on the way. */
    cell(tx, tz) {
      if (dead) return [];
      const id = tileOf(tx, tz), e = tiles.get(id) || { data: null, busy: false, failed: 0, at: -Infinity };
      tiles.delete(id); tiles.set(id, e); // last used
      if (tiles.size > KEEP) tiles.delete(tiles.keys().next().value);
      if (e.data) return decodeCell(e.data, tx, tz);
      if (!e.busy && now() - e.at >= RETRY) load(id, e);
    },
    get size() { return tiles.size; },
    dispose() { dead = true; stop.abort(); tiles.clear(); },
  };
}
