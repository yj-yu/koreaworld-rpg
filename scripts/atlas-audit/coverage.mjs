// Measure the directory only. Other map passes add administrative names,
// landmarks, local stops and shops. A point near a boundary may serve both
// reference locations, so these are not administrative membership counts.
const isNonBus = ([, kind]) => kind !== 'bus';
const isDestination = ([, kind]) => !['bus', 'city', 'rail', 'metro', 's', 'r'].includes(kind);

export function projectDistricts({rows}, {origin}) {
  const {lon, lat, kx, kz} = origin;
  if (![lon, lat, kx, kz].every(Number.isFinite) || kx <= 0 || kz <= 0)
    throw Error('Invalid manifest origin');
  if (!rows.length) throw Error('Missing district reference locations');
  return rows.map(([name, province, type, , , , point]) => {
    if (!name || !province || !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite))
      throw Error('Invalid district reference location for ' + name);
    return {
      name, province, county: type === '군',
      x: (point[1] - lon) * kx,
      z: (lat - point[0]) * kz
    };
  });
}

function distance(point, labels) {
  let nearest = Infinity;
  for (const [, , x, z] of labels) {
    const dx = point.x - x, dz = point.z - z;
    nearest = Math.min(nearest, dx * dx + dz * dz);
  }
  return Math.sqrt(nearest);
}

const metres = value => Number.isFinite(value) ? Math.round(value) : null;

function compare(points, previous, additions, radius) {
  const districts = points.map(point => {
    const before = distance(point, previous);
    const after = Math.min(before, distance(point, additions));
    return {...point, before, after};
  });
  function count(group) {
    return {
      locations: group.length,
      before: group.filter(p => p.before <= radius).length,
      after: group.filter(p => p.after <= radius).length
    };
  }
  const regional = districts.filter(p => p.province !== '서울특별시');
  const provinces = Object.groupBy(districts, p => p.province);
  const describe = ({province, name, before, after}) => ({
    province, name, beforeMetres: metres(before), afterMetres: metres(after)
  });
  return {
    nonSeoul: count(regional),
    counties: count(regional.filter(p => p.county)),
    byProvince: Object.fromEntries(Object.entries(provinces).sort(([a], [b]) =>
      a < b ? -1 : a > b ? 1 : 0).map(([name, group]) => [name, count(group)])),
    gained: regional.filter(p => p.before > radius && p.after <= radius)
      .sort((a, b) => b.before - a.before).map(describe),
    remaining: regional.filter(p => p.after > radius)
      .sort((a, b) => b.after - a.after).map(describe)
  };
}

export function coverage(points, baseline, additions, radius) {
  const measure = keep => compare(points, baseline.filter(keep), additions.filter(keep), radius);
  return {radiusMetres: radius, nonBus: measure(isNonBus), destinations: measure(isDestination)};
}
