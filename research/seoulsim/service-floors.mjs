import { libraryName, readDirectories } from './service-directories.mjs';

const id = u => u.short + ' ' + u.name;
const kinds = ['school', 'library'];

// Directory rows have no shared facility ID with the nameless Overture
// points. Never add inventories. Within each directory count at most one
// site per name and merge nearby coordinates, including joint campuses.
function countSites(points) {
  const kept = [], names = new Set();
  points.sort((a, b) => a.lat - b.lat || a.lon - b.lon ||
    (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const p of points) {
    if (names.has(p.name)) continue;
    names.add(p.name);
    const cos = Math.cos(p.lat * Math.PI / 180);
    if (kept.some(q => Math.hypot(p.lat - q.lat, (p.lon - q.lon) * cos) * 111000 <= 100)) continue;
    kept.push(p);
  }
  return kept.length;
}

export function directoryCounts(units, locate, data = readDirectories()) {
  const districts = new Map(units.filter(u => u.short !== '서울').map(u => [id(u), { school: [], library: [] }]));
  const stats = {};
  for (const kind of kinds) {
    const rows = data[kind];
    const info = stats[kind] = { rows: rows.length, outside: 0, excluded: 0, merged: 0, sites: 0 };
    for (const [raw, lat, lon] of rows) {
      if (typeof raw !== 'string' || !raw.trim() || !Number.isFinite(lat) || !Number.isFinite(lon) ||
          lat < 32 || lat > 39 || lon < 124 || lon > 132) throw Error('Invalid ' + kind + ' directory entry');
      const name = raw.normalize('NFC').replace(/\s/g, '');
      const key = locate(lat, lon);
      const group = districts.get(key);
      // No fallback to nearest seat for uncertain, overlapping, missing or
      // out-of-scope rows. Existing Overture assignments remain intact.
      if (!group) { info.outside++; continue; }
      const match = kind === 'school' ? /(?:초등|중|고등)학교$/.test(name) && !/폐교|분교|휴교/.test(name)
        : libraryName(name, key, data.labels);
      if (!match) { info.excluded++; continue; }
      group[kind].push({ name, lat, lon });
    }
  }
  const counts = new Map();
  for (const [key, group] of districts) {
    const n = {};
    for (const kind of kinds) {
      n[kind] = countSites(group[kind]);
      stats[kind].merged += group[kind].length - n[kind];
      stats[kind].sites += n[kind];
    }
    counts.set(key, n);
  }
  return { counts, stats };
}

export function serviceFloor(fac, observations) {
  if (!observations) return fac;
  return { ...fac, school: Math.max(fac.school, observations.school),
    library: Math.max(fac.library, observations.library) };
}

export function applyServiceFloors(units, locate, data) {
  const { counts, stats } = directoryCounts(units, locate, data);
  for (const kind of kinds) Object.assign(stats[kind], { increased: 0, counties: 0, extra: 0, fromZero: 0 });
  for (const unit of units) {
    const next = serviceFloor(unit.fac, counts.get(id(unit)));
    for (const kind of kinds) {
      const difference = next[kind] - unit.fac[kind];
      if (!difference) continue;
      const s = stats[kind];
      s.increased++;
      if (unit.type === '군') s.counties++;
      if (unit.fac[kind] === 0) s.fromZero++;
      s.extra += difference;
    }
    unit.fac = next;
  }
  return stats;
}
