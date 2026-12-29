// Tiles of public/data/road-furniture around the player: the index first, then only the tiles in reach. Far tiles are let go.
import { openTile, tilesAround } from './road-furniture-core.js';

export const REACH = 1200, LEAVE = 2400; // m. The signs reach 800 m and the humps the 500 m chunks around 260 m
const RETRY = 15000;

// The larger national tile list need not keep every filename and Set slot.
// Signed 16-bit tile coordinates cover the map many times over. The search
// runs only when entering a tile, never in the per-frame render path.
const code = id => {
  const split = id.indexOf('_'), x = Number(id.slice(0, split)), z = Number(id.slice(split + 1));
  if (split < 1 || split === id.length - 1 || !Number.isInteger(x) || !Number.isInteger(z) || Math.abs(x) > 32767 || Math.abs(z) > 32767) {
    throw Error('Invalid road furniture tile address');
  }
  return x * 65536 + z;
};
function contains(keys, id) {
  const value = code(id);
  let lo = 0, hi = keys.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (keys[mid] < value) lo = mid + 1;
    else hi = mid;
  }
  return keys[lo] === value;
}

// get(file): ArrayBuffer or JSON of a file of public/data. told(): a tile with points has come
export function createFurnitureTiles(get, told, now = () => performance.now()) {
  const tiles = new Map(); // id -> { data: opened tile or null, settled, failed: time }
  let index = null, asked = null, dead = false;
  const list = () => asked ||= Promise.resolve().then(() => get('road-furniture/index.json')).then(j => { if (!dead) index = Int32Array.from(j.tiles, code).sort(); }).catch(e => { asked = null; throw e; });
  function load(id) {
    const e = { data: null, settled: false, failed: 0 };
    tiles.set(id, e);
    list().then(async () => { if (tiles.get(id) === e && contains(index, id)) e.data = openTile(id, await get(`road-furniture/${id}.bin`)); })
      .catch(() => { e.failed = now(); })
      .then(() => { e.settled = true; if (e.data && !dead && tiles.get(id) === e) told(); });
  }
  return {
    follow(x, z) {
      if (dead) return;
      for (const id of tilesAround(x, z, REACH)) { const e = tiles.get(id); if (!e || e.failed && now() - e.failed > RETRY) load(id); }
      const keep = new Set(tilesAround(x, z, LEAVE));
      for (const id of tiles.keys()) if (!keep.has(id)) tiles.delete(id);
    },
    // rows of a kind in a box, null while a tile of it is on its way. A tile that was not asked for or failed counts as empty
    rows(kind, x0, z0, x1, z1) {
      const out = [];
      for (const id of tilesAround((x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2)) {
        const e = tiles.get(id);
        if (e && !e.settled) return null;
        e?.data?.collect(kind, x0, z0, x1, z1, out);
      }
      return out;
    },
    get size() { return tiles.size; },
    dispose() { dead = true; tiles.clear(); index = asked = null; },
  };
}
