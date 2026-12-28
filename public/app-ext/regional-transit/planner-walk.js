// Distances are short, within Korea. A local equirectangular projection avoids
// allocating point objects while estimating bus segments from feed coordinates.
export function metersBetween(a, b) {
  const east = (a.lon - b.lon) * Math.cos((a.lat + b.lat) * Math.PI / 360);
  const north = a.lat - b.lat;
  return 111195 * Math.sqrt(east * east + north * north);
}

// Links are estimates of interchange proximity, not surveyed pedestrian paths.
// We never merge stops by name or location. In particular, boarding the other
// side of the road still costs time even if its published coordinates coincide.
const WALK_RADIUS = 180;
const WALK_METERS_PER_MIN = 70;
// Walking happens between the actual in-game boarding positions. Only
// fall back to the national projection for raw packs and worker stops.
export const projectedX = s => (s.lon - 126.978) * 88237.38064104556;
export const projectedZ = s => (37.5665 - s.lat) * 110950;

export function validShelter(shelter, x, z) {
  return Array.isArray(shelter) && shelter.length === 2 && shelter.every(Number.isFinite)
    && Math.hypot(shelter[0] - x, shelter[1] - z) < 45;
}

const shifted = s => s.shelter && validShelter(s.shelter, projectedX(s), projectedZ(s));
export const platformX = s => s.x ?? (shifted(s) ? s.shelter[0] : projectedX(s));
export const platformZ = s => s.z ?? (shifted(s) ? s.shelter[1] : projectedZ(s));
const row = stop => Math.floor(platformZ(stop) / WALK_RADIUS);
const column = stop => Math.floor(platformX(stop) / WALK_RADIUS);
function walkingMeters(a, b) {
  const dx = platformX(a) - platformX(b), dz = platformZ(a) - platformZ(b);
  return Math.sqrt(dx * dx + dz * dz);
}
const key = (x, y) => y * 100000 + x;

const duration = meters => Math.max(1, Math.ceil(meters / WALK_METERS_PER_MIN));

export function walkBetween(a, b) {
  const meters = walkingMeters(a, b);
  return meters <= WALK_RADIUS ? { meters: Math.ceil(meters), minutes: duration(meters) } : null;
}

export function createWalkIndex(stops) {
  // Keep one integer per platform plus a sparse map of occupied cells, built
  // only on the first transfer search. Grid and distances both use the
  // shifted positions so displacements across cell boundaries are safe.
  const head = new Map();
  const next = new Int32Array(stops.length);
  for (let i = 0; i < stops.length; i++) {
    const cell = key(column(stops[i]), row(stops[i]));
    next[i] = head.get(cell) ?? -1;
    head.set(cell, i);
  }
  return function eachLink(from, visit) {
    const stop = stops[from], x = column(stop), y = row(stop);
    for (let j = y - 1; j <= y + 1; j++) {
      for (let i = x - 1; i <= x + 1; i++) {
        for (let to = head.get(key(i, j)) ?? -1; to !== -1; to = next[to]) {
          if (to === from) continue;
          const meters = walkingMeters(stop, stops[to]);
          if (meters > WALK_RADIUS) continue;
          visit(to, Math.ceil(meters), duration(meters));
        }
      }
    }
  };
}
