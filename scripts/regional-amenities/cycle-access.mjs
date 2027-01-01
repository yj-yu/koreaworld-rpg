// Offline only. A reported bike rack is evidence of local infrastructure,
// not a present-day operating station, measured trip or public path.
import { readFileSync } from 'node:fs';
const file = new URL('../../data/amenities/regional-bicycles.json', import.meta.url);

export function bicycles(origin, data = JSON.parse(readFileSync(file))) {
  if (data?.version !== 1 || data.fields?.join(',') !== 'latE6,lonE6,spaces,features,dateIndex' ||
      data.groups?.length !== 2) throw Error('Unknown bicycle schema');
  const sites = [];
  for (const [i, group] of data.groups.entries()) {
    if (group.id !== 15017318 + i || group.license !== '이용허락범위 제한 없음' ||
        group.url !== 'https://www.data.go.kr/data/' + group.id + '/standard.do' ||
        !group.rows?.length) throw Error('Unknown bicycle source');
    for (const row of group.rows) {
      const [lat, lon, spaces, flags, reference] = row;
      if (row.length !== 5 || !Number.isInteger(lat) || !Number.isInteger(lon) ||
          lat < 33020000 || lat > 38680000 || lon < 124480000 || lon > 131970000 ||
          !(spaces === null || Number.isInteger(spaces) && spaces > 0 && spaces <= 65535) ||
          !Number.isInteger(flags) || flags < 0 || flags > 42 ||
          [0, 2, 4].some(shift => ((flags >> shift) & 3) === 3) ||
          !Number.isInteger(reference) || !group.dates[reference]) throw Error('Invalid bicycle record');
      sites.push({
        x: (lon / 1e6 - origin.lon) * origin.kx, z: (origin.lat - lat / 1e6) * origin.kz,
        rental: i === 1, spaces, flags, date: group.dates[reference],
      });
    }
  }
  return sites;
}

// Average along the path, not across vertices. Unequal sampling density in
// the source line must not give winding sections an extra vote. The maximum
// nearby influence avoids counting co-located racks and rentals twice.
export function preference(path, sites) {
  const radius = 220, step = 75;
  let loX = Infinity, loZ = Infinity, hiX = -Infinity, hiZ = -Infinity;
  for (let i = 0; i < path.length; i += 2) {
    loX = Math.min(loX, path[i]);
    hiX = Math.max(hiX, path[i]);
    loZ = Math.min(loZ, path[i + 1]);
    hiZ = Math.max(hiZ, path[i + 1]);
  }
  const nearby = sites.filter(({ x, z }) => x >= loX - radius && x <= hiX + radius &&
    z >= loZ - radius && z <= hiZ + radius);
  if (!nearby.length) return 0;
  let total = 0, support = 0;
  for (let i = 2; i < path.length; i += 2) {
    const dx = path[i] - path[i - 2], dz = path[i + 1] - path[i - 1];
    const length = Math.hypot(dx, dz), n = Math.ceil(length / step);
    total += length;
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      const x = path[i - 2] + dx * t, z = path[i - 1] + dz * t;
      let best = 0;
      for (const site of nearby) {
        const dist = Math.hypot(site.x - x, site.z - z);
        // Historical storage gets a smaller weight than a rental anchor.
        // All factors are estimates. A large site cannot dominate a path.
        const cap = Math.min(1, (site.spaces ?? 0) / 20);
        best = Math.max(best, (1 - dist / radius) * (site.rental ? 0.8 : 0.4) * (1 + cap / 4));
      }
      support += best * length / n;
    }
  }
  return total ? Math.round(25 * support / total) : 0;
}

export function attachCycleAccess(rivers, origin) {
  const sites = bicycles(origin);
  for (const river of rivers) {
    river.accessPct = river.paths.map(path => preference(path, sites));
  }
}
