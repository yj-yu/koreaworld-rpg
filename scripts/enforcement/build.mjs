// The snapshot of cameras + the roads of the game -> camera sites, tiles and the counts for the record. Reads roads, writes nothing.
import { TILE, encodeCameras } from '../../public/traffic-ext/enforcement/codec.js';
import { cellOf, xz } from '../lib/korea-cells.mjs';
import { SIDO } from '../lib/power-plants-province.mjs';
import { SIGNAL, SPEED } from './parse.mjs';
import { mergeSites, snap } from './snap.mjs';

const CELL = 500;
// A province with less than this share of the national number of cameras per head has not registered them all: its estimates stay.
export const PARTIAL = 1 / 3;

function roadsAround(x, z) {
  const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), out = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.push(...cellOf(cx + i, cz + j).r);
  return out;
}

export function partialProvinces(read, people) {
  const all = read.reduce((a, b) => a + b, 0) / people.reduce((a, b) => a + b, 0);
  return SIDO.filter((_, i) => read[i] / people[i] < all * PARTIAL);
}

// people: inhabitants per province in the order of SIDO
export function build(rows, people) {
  const by = SIDO.map(() => ({ cameras: 0, onRoad: 0, sites: 0, speed: 0, signal: 0, childZone: 0, otherZone: 0 }));
  const snapped = [];
  // neighbours in a row share the road cells
  const cams = rows.map(([lat, lon, kind, limit, zone, road, sido]) => { const [x, z] = xz(lon, lat); return { x, z, kind, limit, zone, road, sido }; })
    .sort((a, b) => Math.floor(a.x / CELL) - Math.floor(b.x / CELL) || a.z - b.z || a.x - b.x || a.limit - b.limit || a.kind - b.kind);
  for (const c of cams) {
    by[c.sido].cameras++;
    const at = snap(c, roadsAround(c.x, c.z));
    if (!at) continue;
    by[c.sido].onRoad++;
    // A signal camera with a posted limit is the usual combined one and reads speed too (inferred: the data has no separate mark).
    snapped.push({ x: at.x, z: at.z, yaw: at.yaw, half: at.half, deck: at.deck, fast: at.c === 0, limit: c.limit, speed: !!(c.kind & SPEED) || c.limit > 0, signal: !!(c.kind & SIGNAL), zone: c.zone, sido: c.sido });
  }
  const sites = mergeSites(snapped), tiles = new Map(), partial = partialProvinces(by.map(b => b.cameras), people), thin = new Set();
  for (const s of sites) {
    const n = by[s.sido], gx = Math.floor(s.x / TILE), gz = Math.floor(s.z / TILE), id = gx + '_' + gz;
    n.sites++; if (s.signal) n.signal++; else n.speed++;
    if (s.zone === 2) n.childZone++; else if (s.zone) n.otherZone++;
    if (tiles.has(id)) tiles.get(id).push(s); else tiles.set(id, [s]);
    if (partial.includes(SIDO[s.sido])) thin.add(id);
  }
  const files = new Map([...tiles].sort(([a], [b]) => a < b ? -1 : 1).map(([id, list]) => {
    const [gx, gz] = id.split('_').map(Number);
    return [id + '.bin', encodeCameras(gx, gz, list.sort((a, b) => a.x - b.x || a.z - b.z))];
  }));
  return { files, sites, partial, thin: [...thin].sort(), provinces: Object.fromEntries(SIDO.map((s, i) => [s, by[i]])) };
}
