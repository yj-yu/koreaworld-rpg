// A point-to-point day trip starts where the player chooses. Distances are in
// projected game metres. The existing city tour uses a different closed circuit.
export const RADII = [5000, 15000, 30000];
export const LIMITS = [3, 4, 5];
export const MIN_GAP = 150;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function distinct(stops, point) {
  return !stops.some(q => q.key === point.key || q.name === point.name || distance(q, point) < MIN_GAP);
}

// At most five stops. Test all orders of the chosen places (at most 120)
// with a distance table and a reusable path. Never enumerate all regional tours.
export function orderStops(origin, stops) {
  const n = stops.length;
  if (n > 5) throw new RangeError('Too many day-trip stops');
  if (!n) return { legs: [], total: 0 };
  const points = [...stops, origin];
  const costs = points.map(a => stops.map(b => distance(a, b)));
  const path = Array(n);
  let best = Infinity, order;
  function visit(last, depth, used, length) {
    if (length >= best) return;
    if (depth === n) {
      best = length;
      order = path.slice();
      return;
    }
    for (let i = 0; i < n; i++) {
      if (used & (1 << i)) continue;
      path[depth] = i;
      visit(i, depth + 1, used | (1 << i), length + costs[last][i]);
    }
  }
  visit(n, 0, 0, 0);
  const legs = order.map((index, i) => ({
    stop: stops[index], metres: costs[i ? order[i - 1] : n][index],
  }));
  return { legs, total: best };
}

function bitCount(mask) {
  let n = 0;
  for (; mask; mask &= mask - 1) n++;
  return n;
}

// Rank by extra length rather than just distance from the last stop. Prefer
// a new activity over another of the same kind, within a fixed travel budget.
function nextStop(origin, route, candidates, radius, excluded) {
  const selected = route.legs.map(leg => leg.stop);
  const covered = selected.reduce((bits, point) => bits | point.mask, 0);
  let chosen = null, best = Infinity;
  for (const point of candidates) {
    if (excluded?.has(point.key) || !distinct(selected, point)) continue;
    let last = origin, extra = Infinity;
    for (const { stop, metres } of route.legs) {
      extra = Math.min(extra, distance(last, point) + distance(point, stop) - metres);
      last = stop;
    }
    extra = Math.min(extra, distance(last, point));
    if (route.total + extra > radius * 2) continue;
    const score = extra - radius * .35 * bitCount(point.mask & ~covered);
    if (score < best) { best = score; chosen = point; }
  }
  return chosen;
}

export function planTrip(origin, candidates, radius, limit) {
  if (!RADII.includes(radius) || !LIMITS.includes(limit)) throw new RangeError('Invalid itinerary filter');
  const selected = [];
  let route = orderStops(origin, selected);
  while (selected.length < limit) {
    const point = nextStop(origin, route, candidates, radius);
    if (!point) break;
    selected.push(point);
    route = orderStops(origin, selected);
  }
  return route;
}

// Swapping keeps every other stop and rechecks the whole length, so a change
// in a sparse coastal area never silently removes part of the player's trip.
export function swapStop(origin, route, candidates, radius, key, skipped) {
  const remaining = route.legs.filter(leg => leg.stop.key !== key).map(leg => leg.stop);
  if (remaining.length === route.legs.length) return null;
  const excluded = new Set(skipped);
  excluded.add(key);
  const point = nextStop(origin, orderStops(origin, remaining), candidates, radius, excluded);
  if (!point) return null;
  return orderStops(origin, [...remaining, point]);
}

export function restoreTrip(origin, candidates, radius, limit, keys) {
  if (!Array.isArray(keys) || !keys.length || keys.length > limit) return null;
  const stops = [];
  for (const key of keys) {
    const point = candidates.find(q => q.key === key);
    if (!point || !distinct(stops, point)) return null;
    stops.push(point);
  }
  const route = orderStops(origin, stops);
  return route.total <= radius * 2 ? route : null;
}
