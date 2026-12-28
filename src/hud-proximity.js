// Most journeys are outside the named building catalogue. Keep just its
// bounds, extending them on first use and if more records are appended.
export function createBuildingLookup(buildings) {
  const reach = 28;
  let seen = 0, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  return (x, z) => {
    while (seen < buildings.length) {
      const b = buildings[seen++];
      if (b[0] < minX) minX = b[0];
      if (b[0] > maxX) maxX = b[0];
      if (b[1] < minZ) minZ = b[1];
      if (b[1] > maxZ) maxZ = b[1];
    }
    if (minX - x >= reach || x - maxX >= reach || minZ - z >= reach || z - maxZ >= reach) return '';
    // A building sign uses a square, with the first manifest entry winning overlaps.
    for (const b of buildings) {
      if (Math.abs(b[0] - x) < reach && Math.abs(b[1] - z) < reach) return b[3] || '';
    }
    return '';
  };
}

// Read the live list so subway extensions appear on the next HUD update.
export function nearestStation(stations, x, z) {
  let station = null, best = Infinity, distance;
  for (const p of stations) {
    const dx = p.x - x, dz = p.z - z;
    const squared = dx * dx + dz * dz;
    // Within rounding error, the original hypot comparison can differ
    // from squared order. Keep the first station on an exact distance tie.
    if (station && Math.abs(squared - best) <= best * (8 * Number.EPSILON)) {
      distance ??= Math.hypot(station.x - x, station.z - z);
      const candidate = Math.hypot(dx, dz);
      if (!(candidate < distance)) continue;
      distance = candidate;
    } else if (squared < best) {
      distance = undefined;
    } else continue;
    station = p;
    best = squared;
  }
  return { station, distance: distance ?? (station ? Math.hypot(station.x - x, station.z - z) : Infinity) };
}
