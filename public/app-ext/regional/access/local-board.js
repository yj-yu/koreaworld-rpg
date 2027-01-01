import { checkAbort } from '../abort.js';
import { read } from '../lookup.js';
import { REGIONS } from './local-cells.js';
import { bucket, decodeLinks } from './bus-page.js';

// Rounding the original decimetres can put a pin on the upper tile edge.
// The operator and the origin tile are part of its identity, never a URL.
function matches(tile, x, z) {
  if (typeof tile !== 'string' || tile.length > 7 || !/^-?\d{1,2}_-?\d{1,2}$/.test(tile)) return false;
  const [u, v] = tile.split('_');
  const dx = x - u * 8000, dz = z - v * 8000;
  return dx >= 0 && dx <= 8000 && dz >= 0 && dz <= 8000;
}

export function decodeRoad(rows, anchor) {
  if (!Array.isArray(rows) || rows.length > 256) throw Error('Invalid road page');
  const [name, , , x, z] = anchor, source = anchor[6].bus;
  const hit = rows.find(r => Array.isArray(r) && r[0] === name && r[1] === x && r[2] === z && r[4] === source);
  if (!hit) return [];
  const [region, tile] = source.split('/');
  const decoded = decodeLinks(hit[3], x, z, true);
  for (let i = 0; i < decoded.length; i++) {
    const { row } = decoded[i];
    const dest = hit[3][i][5];
    // Legacy zero and explicit tile keys keep shelter-first lookup.
    const target = dest === 1 ? Math.floor(row[3] / 8000) + '_' + Math.floor(row[4] / 8000)
      : dest === 0 ? tile : dest;
    if (dest === 1 && (!(row[3] % 8000) || !(row[4] % 8000))) throw Error('Ambiguous road tile');
    if (!matches(target, row[3], row[4])) throw Error('Invalid destination tile');
    const pin = { bus: region + '/' + target };
    if (dest === 1) pin.roadOnly = true;
    row.push('', pin);
  }
  return decoded;
}

// After a verified shelter miss. Read a single prejoined page in place
// of the original route tile, including calls crossing its boundary.
export async function roadBoard(anchor, { signal, assetUrl }) {
  checkAbort(signal);
  const source = anchor[6]?.bus;
  if (typeof source !== 'string' || source.length > 32) return [];
  const parts = source.split('/');
  if (parts.length !== 2 || !REGIONS.includes(parts[0]) || !matches(parts[1], anchor[3], anchor[4])) return [];
  const path = 'korea/bus-links/road_' + bucket(anchor[3], anchor[4]) + '.json';
  const url = assetUrl ? assetUrl(path) : new URL('../../../' + path, import.meta.url);
  const rows = await read(url, signal, 32768);
  checkAbort(signal);
  return decodeRoad(rows, anchor);
}
