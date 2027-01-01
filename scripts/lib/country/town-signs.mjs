// A yard takes precedence over a lodging or garage sign in regional search.
// Check original sign tiles here to avoid a dependency on the search bake.
import { existsSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { decodeSigns } from '../../regional-services/signs.mjs';
import { collectTravelSigns } from '../../regional-services/travel-signs.mjs';

const root = new URL('../../../public/korea/', import.meta.url);
const size = 16000;

function signsAt(i, j) {
  const path = new URL('m_' + i + '_' + j + '.bin', root);
  if (!existsSync(path)) return [];
  const tile = inflateRawSync(readFileSync(path));
  const found = { homestay: [], garage: [] };
  for (const _ of collectTravelSigns(decodeSigns(tile, i, j), found)) {
    // The collector forwards the stream and keeps only matching signs.
  }
  return found.homestay.concat(found.garage);
}

export function travelClearance(read = signsAt) {
  const cache = new Map();
  return ({ x, z }) => {
    // Sign centres can spill out of the 500 m cells at either tile edge.
    for (let i = Math.floor((x - 600) / size); i <= Math.floor((x + 600) / size); i++) {
      for (let j = Math.floor((z - 600) / size); j <= Math.floor((z + 600) / size); j++) {
        const key = i + ',' + j;
        if (!cache.has(key)) cache.set(key, read(i, j));
        for (const sign of cache.get(key)) {
          if (Math.hypot(x - Math.round(sign.x), z - Math.round(sign.z)) <= 15) return false;
        }
      }
    }
    return true;
  };
}
