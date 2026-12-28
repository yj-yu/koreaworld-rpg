// The camera tiles around the player's car: asked for while driving, a few kept.
import { TILE, decodeCameras } from './codec.js';
import { signalNear } from './core.js';

const KEEP = 4, REACH = 400, RETRY = 30e3; // tiles in memory, metres from the car, ms before a failed request is made again

// get(file): Response of public/data/enforcement
export function createCameraPacks(get, now = () => performance.now()) {
  const tiles = new Map();
  let index = null, asked = null, failedAt = -Infinity;
  const read = async (file, as) => { const r = await get(file); if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`); return r[as](); };
  function list() {
    if (index || asked || now() - failedAt < RETRY) return;
    asked = read('index.json', 'json').then(j => { index = { tiles: new Set(j.tiles), partial: new Set(j.partial) }; }, () => { failedAt = now(); }).finally(() => { asked = null; });
  }
  function tile(id) {
    let e = tiles.get(id);
    if (!e || e.failedAt !== undefined && now() - e.failedAt >= RETRY) {
      const mine = e = { cams: [] };
      if (index.tiles.has(id)) { e.wait = true; read(id + '.bin', 'arrayBuffer').then(b => { mine.cams = decodeCameras(id, b); }).catch(() => { mine.failedAt = now(); }).finally(() => { mine.wait = false; }); }
    }
    tiles.delete(id); tiles.set(id, e); // last used
    while (tiles.size > KEEP) tiles.delete(tiles.keys().next().value);
    return e;
  }
  const at = v => Math.floor(v / TILE);
  function near(x, z) {
    list();
    if (!index) return [];
    const out = [];
    for (let i = at(x - REACH); i <= at(x + REACH); i++) for (let j = at(z - REACH); j <= at(z + REACH); j++)
      for (const c of tile(i + '_' + j).cams) if (Math.abs(c.x - x) <= REACH && Math.abs(c.z - z) <= REACH) out.push(c);
    return out;
  }
  return {
    near,
    /** The register speaks for this place, so nothing is estimated. False while a request has failed and in a province that has registered few */
    known(x, z) {
      if (!index) { list(); return !!asked; } // on its way: no estimated fine in the meantime
      const id = at(x) + '_' + at(z);
      return !index.partial.has(id) && tile(id).failedAt === undefined;
    },
    signalAt: (L, ux, uz) => signalNear(near(L[0], L[1]), L, ux, uz),
    get size() { return tiles.size; },
  };
}
