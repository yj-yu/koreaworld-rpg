// The road sign tiles around the player. A tile is asked for when the player comes within reach of it and the four last
// used are kept: 16 km tiles and a reach of little over 1 km meet at one corner at most. No DOM, no three.
import { decodeTile, TILE } from './codec.js';

const KEEP = 4, RETRY = 15e3;

// get(file): the parsed JSON of a sign tile or index, or a rejection. now(): milliseconds.
export function createSignTiles(get, now = Date.now, open = decodeTile) {
  const tiles = new Map();
  let index = null, version = 0, dead = false;
  const list = () => index ||= Promise.resolve().then(() => get('index.json')).then(j => {
    if (j?.size !== TILE || !Array.isArray(j.tiles)) throw Error('Bad road sign index');
    return new Set(j.tiles);
  }).catch(e => { index = null; throw e; });
  const load = id => {
    const e = { data: null, failed: null };
    tiles.set(id, e);
    // a tile the index does not list has no signs: that is an answer, not a failure
    list().then(async has => {
      if (dead || tiles.get(id) !== e || !has.has(id)) return;
      const tile = await get(id + '.json');
      if (dead || tiles.get(id) !== e) return;
      e.data = open(id, tile);
      version++;
    }).catch(() => { e.failed = now(); });
  };
  return {
    // counts up when a tile comes in, so the drawing knows to build again, and differs once a failed tile may be asked for again
    get version() {
      for (const e of tiles.values()) if (e.failed !== null && now() - e.failed >= RETRY) return version + 'r';
      return version;
    },
    get size() { return tiles.size; },
    // visit(shields, boards) or visit(guides) for each loaded tile within r of (x, z); asks for the ones not there yet
    near(x, z, r, visit) {
      if (dead) return;
      for (let i = Math.floor((x - r) / TILE); i <= Math.floor((x + r) / TILE); i++) for (let j = Math.floor((z - r) / TILE); j <= Math.floor((z + r) / TILE); j++) {
        const id = i + '_' + j, old = tiles.get(id);
        if (!old || (old.failed !== null && now() - old.failed >= RETRY)) { tiles.delete(id); load(id); continue; }
        tiles.delete(id); tiles.set(id, old); // last used
        if (Array.isArray(old.data)) visit(old.data);
        else if (old.data) visit(old.data.shields, old.data.boards);
      }
      while (tiles.size > KEEP) tiles.delete(tiles.keys().next().value);
    },
    dispose() { dead = true; tiles.clear(); },
  };
}
