import { facts } from './facts.js';

export function report(station, line) {
  if (!station.lines.includes(line)) return null;
  const name = station.name.normalize('NFC').replace(/[., ]/g, '').replace(/역$/, '');
  const id = line.id + '/' + name;
  if (!Object.hasOwn(facts, id)) return null;
  const bits = facts[id];
  return {
    line, outside: bits & 3, inside: (bits >> 2) & 3,
    labels: (bits >> 4) & 31, paving: (bits >> 9) & 31,
  };
}

export function closest(entries, x, z) {
  let best = Infinity, door;
  for (const point of entries) {
    const distance = (x - point[0]) ** 2 + (z - point[1]) ** 2;
    if (distance < best) { best = distance; door = point; }
  }
  return door && { x: door[0], z: door[1], metres: Math.sqrt(best) };
}

const fold = text => text.normalize('NFC').toLowerCase().replace(/[\s,.'-]/g, '');

export function directory(metro, x, z, translate) {
  const list = [];
  for (const station of metro.stations) {
    const entry = closest(station.ent, x, z);
    if (!entry) continue;
    const reports = station.lines.map(line => report(station, line)).filter(Boolean);
    if (!reports.length) continue;
    const label = translate(station.name);
    list.push({ station, entry, reports, label, key: fold(station.name + ' ' + label) });
  }
  return list.sort((a, b) => a.entry.metres - b.entry.metres || a.station.i - b.station.i);
}

// Match all requirements on one line. A transfer cannot combine unrelated
// reports, and a facility listed on one line says nothing about its neighbours.
export function matching(reports, { line, outside, tactile, inside }) {
  return reports.filter(r => (!line || r.line.id === line) &&
    (!outside || (r.outside & 2)) && (!inside || (r.inside & 2)) &&
    (!tactile || r.labels || r.paving));
}

export function search(list, saved, filters) {
  const query = fold(filters.query || '');
  return list.filter(row => (!filters.unvisited || !saved[row.station.id]) &&
    (!query || row.key.includes(query)) && matching(row.reports, filters).length);
}
