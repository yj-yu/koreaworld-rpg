// Index each 28 m search square in the one or two 256 m strips it touches.
// Appending in manifest order preserves the first match even across a boundary.
export function createBuildingLookup(buildings) {
  const reach = 28, strip = x => Math.floor(x / 256), strips = new Map();
  const add = (key, b) => {
    let rows = strips.get(key);
    if (!rows) strips.set(key, rows = []);
    rows.push(b);
  };
  let seen = 0;
  return (x, z) => {
    while (seen < buildings.length) {
      const b = buildings[seen++], left = strip(b[0] - reach), right = strip(b[0] + reach);
      add(left, b);
      if (left !== right) add(right, b);
    }
    const rows = strips.get(strip(x));
    if (!rows) return '';
    for (const b of rows) {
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
