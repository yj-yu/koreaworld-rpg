// Tiles of public/data/road-furniture around the player: the index first, then only the tiles in reach. Far tiles are let go.
import { decodeTile, tilesAround } from './road-furniture-core.js';

export const REACH = 1200, LEAVE = 2400; // m. The signs reach 800 m and the humps the 500 m chunks around 260 m
const RETRY = 15000;

// get(file): ArrayBuffer or JSON of a file of public/data. told(): a tile with points has come
export function createFurnitureTiles(get, told, now = () => performance.now()) {
  const tiles = new Map(); // id -> { data: rows by kind or null, settled, failed: time }
  let index = null, asked = null, dead = false;
  const list = () => asked ||= Promise.resolve().then(() => get('road-furniture/index.json')).then(j => { index = new Set(j.tiles); }).catch(e => { asked = null; throw e; });
  function load(id) {
    const e = { data: null, settled: false, failed: 0 };
    tiles.set(id, e);
    list().then(async () => { if (index.has(id) && tiles.get(id) === e) e.data = decodeTile(id, await get(`road-furniture/${id}.bin`)); })
      .catch(() => { e.failed = now(); })
      .then(() => { e.settled = true; if (e.data && !dead && tiles.get(id) === e) told(); });
  }
  return {
    follow(x, z) {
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
        for (const r of e?.data?.[kind] || []) if (r[0] >= x0 && r[0] < x1 && r[1] >= z0 && r[1] < z1) out.push(r);
      }
      return out;
    },
    get size() { return tiles.size; },
    dispose() { dead = true; tiles.clear(); },
  };
}
