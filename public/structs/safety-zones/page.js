// Page side: the surveyed safety zones around one chunk outside Seoul, from small packs of 64 km. A pack that fails leaves the
// road as it was, and the reader of the other road surveys (traffic-ext/hd-roads.js) asks again.
import { decodeZones, TILE } from './codec.js';
const PACKS = 4, { floor } = Math;

export function createZones({ get, missing, catalogue }) {
  const ids = catalogue('../safety-zones/index.json', 'tiles'), packs = new Map();
  function pack(a, b, rev) {
    const id = a + '_' + b; let job = packs.get(id);
    if (job) packs.delete(id);
    else job = get('../safety-zones/' + id + '.bin?v=' + rev).then(bytes => decodeZones(bytes, a, b)).catch(() => { if (packs.get(id) === job) packs.delete(id); });
    packs.set(id, job);
    if (packs.size > PACKS) packs.delete(packs.keys().next().value);
    return job;
  }
  // own: this chunk paints it. The others lie just over the border, where the pavement of this chunk must leave them room.
  return async function zonesOf({ tx, tz }, defer) {
    const index = await ids(); if (!index) { missing(defer, ids); return; }
    const out = [], x0 = tx * 500 - 8, z0 = tz * 500 - 8, tiles = new Map();
    for (let i = tx - 1; i <= tx + 1; i++) for (let j = tz - 1; j <= tz + 1; j++) {
      const a = floor(i / TILE), b = floor(j / TILE), rev = index[a + '_' + b]; if (!rev) continue;
      // Several neighbors share a file. Record a failed read too, so
      // the streamer gets just one retry callback per pack in this chunk.
      const k = a + '_' + b;
      if (!tiles.has(k)) {
        const cells = await pack(a, b, rev);
        tiles.set(k, cells);
        if (!cells) missing(defer, () => pack(a, b, rev));
      }
      const cells = tiles.get(k);
      if (!cells) continue;
      const own = i === tx && j === tz;
      for (const z of cells.get(i + ',' + j) || []) if (own || z.box[2] > x0 && z.box[0] < x0 + 516 && z.box[3] > z0 && z.box[1] < z0 + 516) out.push(own ? { ...z, own } : z);
    }
    return out.length ? out : undefined;
  };
}
