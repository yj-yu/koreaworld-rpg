import { checkPage } from './catalog.js';
import { marketTokens } from '../market-directory-core.js';

// These are product bits, not fair dates, parking, or stall flags.
// Keep records small and translate only within the selected province.
export function project(data, province, { toXZ, position }, english) {
  const labels = new Map();
  const local = word => {
    if (!labels.has(word)) labels.set(word, english(word));
    return labels.get(word);
  };
  return checkPage(data, province).rows.map(([name, town, lat, lon, goods]) => {
    const [x, z] = toXZ(lat / 1e6, lon / 1e6);
    const place = town === province ? town : province + ' ' + town;
    const enName = english(name), enPlace = place.split(' ').map(local).join(' ');
    const distance = Math.hypot(position.x - x, position.z - z);
    if (!Number.isFinite(distance)) throw Error('Invalid projected market');
    return { name, town, place, enName, enPlace, goods, x, z, distance, tokens: marketTokens(name, place, enName, enPlace) };
  }).sort((a, b) => a.distance - b.distance);
}

export function matches(rows, { town = '', mask = 0, query = '' }) {
  const terms = query.toLowerCase().normalize('NFKC').split(/\s+/).map(s => s.replace(/[-']/g, '')).filter(Boolean);
  return rows.filter(r => (!town || town === r.town) && (r.goods & mask) === mask &&
    terms.every(term => r.tokens.includes(term)));
}
