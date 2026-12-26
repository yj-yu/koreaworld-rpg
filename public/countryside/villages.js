// The villages round the player: 16 km tiles of public/data/country, fetched when a tile comes near and let go again. The format is in village-format.js,
// the list is made by scripts/bake-villages.mjs from the building and road tiles of the game.
import { TILE, decodeVillages } from './village-format.js';

const REACH = 1500; // metres: a tile is asked for before its first village can be seen
const KEEP = 4;     // tiles

/** get(name) answers a file of data/country as JSON or bytes. Everything is answered from what has arrived; nothing waits */
export function createVillages(get) {
  const tiles = new Map(); // "gx_gz" -> { list } once it is here
  let index = null;
  let names = null;
  let asked = false;
  const stats = { tiles: 0, villages: 0, failed: 0 };

  function open(gx, gz) {
    const k = gx + '_' + gz;
    const held = tiles.get(k);
    if (held) {
      tiles.delete(k); // the last one used is the last one to go
      tiles.set(k, held);
      return held.list;
    }
    if (!index.has(k)) return [];
    const t = { list: [] };
    tiles.set(k, t);
    get(`v_${k}.bin`).then(bytes => {
      t.list = decodeVillages(gx, gz, bytes);
      stats.villages += t.list.length;
    }).catch(() => {
      stats.failed++;
      tiles.delete(k);
    });
    while (tiles.size > KEEP) {
      const [old, gone] = tiles.entries().next().value;
      stats.villages -= gone.list.length;
      tiles.delete(old);
    }
    stats.tiles = tiles.size;
    return t.list;
  }

  return {
    stats,
    /** Names of the town a village belongs to: { sido, county, town } or null */
    town: v => names?.[v.town] || null,
    /** Villages whose circle comes within r metres of a place */
    near(x, z, r) {
      if (!index) {
        if (!asked) {
          asked = true;
          get('index.json').then(d => {
            index = new Set(d.tiles);
            names = d.towns.map(t => { const [sido, county, town] = t.split('|'); return { sido, county, town }; });
          }).catch(() => { asked = false; stats.failed++; });
        }
        return [];
      }
      const out = [];
      const far = Math.max(r, REACH);
      for (let gx = Math.floor((x - far) / TILE); gx <= Math.floor((x + far) / TILE); gx++) {
        for (let gz = Math.floor((z - far) / TILE); gz <= Math.floor((z + far) / TILE); gz++) {
          for (const v of open(gx, gz)) if (Math.hypot(v.x - x, v.z - z) < r + v.r) out.push(v);
        }
      }
      return out;
    },
  };
}
