import { heritageRows } from './heritage-directory-core.js';

// Use game metres, as in both source directories. Do not treat the object
// next to a museum entrance as a second destination.
export function exhibitionSites(data, province, museum, toXZ, english) {
  if (data?.v !== 1 || data.province !== province || !Array.isArray(data.rows) ||
      !data.rows.length || data.rows.length > 600) throw Error('Invalid heritage page');
  const local = [];
  for (const row of data.rows) {
    if (!Array.isArray(row) || row.length < 6 || row.length > 7 ||
        typeof row[1] !== 'string' || typeof row[2] !== 'string') throw Error('Invalid heritage row');
    if (row[1] === museum.area.name && row[2] !== museum.name) local.push(row);
  }
  if (!local.length) return [];
  const nearby = heritageRows({ ...data, rows: local }, province, museum, toXZ, english);
  return nearby.filter(site => site.distance > 200 && site.distance <= 5000);
}

// A first pass shows one example of each local feature. Choosing a feature
// reveals the rest of that type, still ordered from the museum.
export function exhibits(rows, type, discovery) {
  const chosen = [];
  const represented = new Set();
  for (const site of rows) {
    if (discovery && !site.stamp) continue;
    if (type ? site.type !== type : represented.has(site.type)) continue;
    chosen.push(site);
    represented.add(site.type);
  }
  return chosen;
}
