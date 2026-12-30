// Offline only. Storage records are historical, and cannot authorize bike rental.
import { bicycles } from './cycle-access.mjs';
import { O } from '../lib/korea-cells.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { loadAreas } from '../regional-services/areas.mjs';

export function locations(input, areas, terrain) {
  const sites = new Map();
  for (const item of input) {
    if (item.rental) continue;
    const x = Math.round(item.x), z = Math.round(item.z);
    const district = areas.at(x, z);
    if (!district || district !== areas.at(item.x, item.z)) continue;
    if (terrain(x, z).some(c => c === 13 || c === 255)) continue;
    const key = x + ':' + z;
    const previous = sites.get(key);
    if (previous && (previous.date > item.date ||
        previous.date === item.date && previous.spaces >= item.spaces)) continue;
    sites.set(key, { x, z, area: areas.names[district], spaces: item.spaces, flags: item.flags, date: item.date });
  }
  return [...sites.values()].sort((a, b) => a.x - b.x || a.z - b.z);
}

export function registeredRacks() {
  return locations(bicycles(O), loadAreas(), groundAt);
}
