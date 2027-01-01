// The pass records direct distances between checkpoints. It has no road
// geometry, service timetable or estimate of driving distance.
const RAD = Math.PI / 180;
const EARTH_KM = 6371.0088;

export function validPosition(lat, lon) {
  return Number.isFinite(lat) && Number.isFinite(lon) &&
    Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
}

export function distanceKm(lat, lon, nextLat, nextLon) {
  const north = Math.sin((nextLat - lat) * RAD / 2);
  const east = Math.sin((nextLon - lon) * RAD / 2);
  const a = north * north + Math.cos(lat * RAD) * Math.cos(nextLat * RAD) * east * east;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(Math.min(1, a)));
}

// No per-leg list is needed when ranking a catalogue or reading the log.
// Reject an incomplete itinerary as a whole. Skipping a broken checkpoint
// would invent a direct leg connecting two unrelated deliveries.
export function routeKm(route, legs) {
  const stops = route?.stops;
  if (!Array.isArray(stops) || stops.length < 2) return NaN;
  let km = 0;
  for (let i = 0; i < stops.length; i++) {
    const stop = stops[i];
    if (!validPosition(stop?.[2], stop?.[3])) return NaN;
    if (!i) continue;
    const previous = stops[i - 1];
    const leg = distanceKm(previous[2], previous[3], stop[2], stop[3]);
    km += leg;
    if (legs) legs.push(leg);
  }
  return km;
}

export function tripStats(route) {
  const legs = [];
  const km = routeKm(route, legs);
  return Number.isFinite(km) ? { km, legs } : { km: 0, legs: [] };
}
