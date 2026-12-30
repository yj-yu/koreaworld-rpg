import { checkPage } from './catalog.js';
import { marketTokens } from '../market-directory-core.js';

// These are product bits, not fair dates, parking, or stall flags.
// Keep records small and translate only within the selected province.
export function project(data, province, { toXZ, position }, english) {
  const rows = projectLocations(data, province, { toXZ, position });
  indexNames(rows, english);
  return rows;
}

// The map and parking filter use the same row identities. Keep translations
// and the bilingual search index out of an ordinary Korean list opening.
export function indexNames(rows, english) {
  const labels = new Map();
  const local = word => {
    if (!labels.has(word)) labels.set(word, english(word));
    return labels.get(word);
  };
  for (const row of rows) {
    row.enName = english(row.name);
    row.enPlace = row.place.split(' ').map(local).join(' ');
    row.tokens = marketTokens(row.name, row.place, row.enName, row.enPlace);
  }
}

export function projectLocations(data, province, { toXZ, position }) {
  return checkPage(data, province).rows.map(([name, town, lat, lon, goods]) => {
    const [x, z] = toXZ(lat / 1e6, lon / 1e6);
    const place = town === province ? town : province + ' ' + town;
    const distance = Math.hypot(position.x - x, position.z - z);
    if (!Number.isFinite(distance)) throw Error('Invalid projected market');
    return { name, town, place, goods, x, z, distance };
  }).sort((a, b) => a.distance - b.distance);
}

export { matches } from './search.js';
