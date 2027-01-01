import {pick} from './kit.js';

// A town can host a pop-up with stock from another town in the loaded
// province. Prefer its own records. Never weight a town by its quiz count.
export function supplier({cityId, rows, random}, stock) {
  if (typeof cityId !== 'string' || !cityId.includes(' ') || !Array.isArray(rows)) return null;
  const prefix = cityId.split(' ')[0] + ' ';
  const towns = new Set();
  for (const row of rows) {
    if (Array.isArray(row) && row.length === 8 && typeof row[0] === 'string' &&
        row[0].startsWith(prefix) && row[0].length > prefix.length) towns.add(row[0]);
  }
  if (!towns.has(cityId)) return null;
  if (stock(cityId).length) return cityId;
  const nearby = [...towns].filter(id => stock(id).length);
  return nearby.length ? pick(nearby, random) : null;
}
