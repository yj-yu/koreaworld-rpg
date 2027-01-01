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
function nextStop(origin, route, candidates, radius, excluded, probe = false, removed = null) {
  const covered = route.legs.reduce((bits, leg) => bits | leg.stop.mask, 0);
  let chosen = null, best = Infinity, rejected = false;
  candidate: for (const point of candidates) {
    if (excluded?.has(point.key) || point.name === removed) continue;
    let previous = distance(origin, point), extra = Infinity;
    // The same distances decide separation and insertion cost. Avoid a
    // second walk over every leg and another hypot for each candidate.
    for (const { stop, metres } of route.legs) {
      if (stop.key === point.key || stop.name === point.name) continue candidate;
      const next = distance(point, stop);
      if (next < MIN_GAP) continue candidate;
      extra = Math.min(extra, previous + next - metres);
      previous = next;
    }
    extra = Math.min(extra, previous);
    if (route.total + extra > radius * 2) {
      rejected = true;
      continue;
    }
    if (probe) return point;
    const score = extra - radius * .35 * bitCount(point.mask & ~covered);
    if (score < best) { best = score; chosen = point; }
  }
  // Inserting into the current order can prove a fit but cannot rule one out.
  // Only retry when the trip would otherwise end early. Reorder at most five
  // stops, including the proposed stop, never the entire regional catalogue.
  if (chosen || !rejected || route.legs.length < 2) return chosen;
  const cost = extensionCost(origin, route.legs.map(leg => leg.stop), radius * 2);
  for (const point of candidates) {
    if (excluded?.has(point.key) || point.name === removed) continue;
    const total = cost(point);
    if (total > radius * 2) continue;
    if (probe) return point;
    const score = total - route.total - radius * .35 * bitCount(point.mask & ~covered);
    if (score < best) { best = score; chosen = point; }
  }
  return chosen;
}

// Check every ordering only when insertion failed. The retained distances
// are identical for every replacement; build them once and update one row.
// No leg objects are needed until a replacement is actually selected.
function extensionCost(origin, selected, budget) {
  const n = selected.length, size = n + 1;
  const costs = new Float64Array(size * size);
  // The diagonal holds distances from the origin, never a return leg.
  for (let i = 0; i < n; i++) {
    costs[i * size + i] = distance(origin, selected[i]);
    for (let j = 0; j < i; j++) {
      costs[i * size + j] = costs[j * size + i] = distance(selected[i], selected[j]);
    }
  }
  let best;
  function visit(last, left, total) {
    if (total > budget || total >= best) return;
    if (!left) { best = total; return; }
    for (let bits = left; bits; bits &= bits - 1) {
      const bit = bits & -bits, i = 31 - Math.clz32(bit);
      visit(i, left ^ bit, total + costs[(last < 0 ? i : last) * size + i]);
    }
  }
  return point => {
    for (let i = 0; i < n; i++) {
      const stop = selected[i];
      if (point.key === stop.key || point.name === stop.name) return Infinity;
      const metres = distance(stop, point);
      if (metres < MIN_GAP) return Infinity;
      costs[i * size + n] = costs[n * size + i] = metres;
    }
    costs[n * size + n] = distance(origin, point);
    best = Infinity;
    visit(-1, (1 << size) - 1, 0);
    return best;
  };
}

export function planTrip(origin, candidates, radius, limit) {
  if (!RADII.includes(radius) || !LIMITS.includes(limit)) throw new RangeError('Invalid itinerary filter');
  const route = fill(origin, candidates, radius, limit);
  if (route.legs.length === limit || route.legs.length === candidates.length) return route;
  // An automatic suggestion can trade a distant stop for two nearby
  // ones. Never change an existing plan or a manual replacement this way.
  const activities = trip => trip.legs.reduce((mask, leg) => mask | leg.stop.mask, 0);
  const required = activities(route);
  if (candidates.length <= 8) return sparseTrip(origin, candidates, radius * 2, limit, route, required);
  let best = route;
  for (const {stop} of route.legs) {
    const alternative = fill(origin, candidates, radius, limit, new Set([stop.key]));
    if (alternative.legs.length > best.legs.length && (activities(alternative) & required) === required) {
      best = alternative;
    }
    if (best.legs.length === limit) break;
  }
  // A single exclusion can still strand several visits on the wrong
  // coast. Only reconsider incomplete suggestions, never filled trips.
  if (best.legs.length < limit && candidates.length <= 16) {
    return sparseTrip(origin, candidates, radius * 2, limit, best, activities(best));
  }
  return best;
}

// Sparse districts can have two nearby clusters and no room to cross
// between them. Try complete paths here only, never a dense city catalogue.
// Each bit excludes the stop itself and any duplicate label or nearby marker.
function sparseTrip(origin, points, budget, limit, seed, required) {
  const n = points.length;
  const blocked = n <= 8 ? new Uint8Array(n) : new Uint16Array(n);
  const costs = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    blocked[i] |= 1 << i;
    for (let j = 0; j < i; j++) {
      const a = points[i], b = points[j];
      const metres = distance(a, b);
      costs[i * n + j] = costs[j * n + i] = metres;
      if (metres < MIN_GAP || a.name === b.name || a.key === b.key) {
        blocked[i] |= 1 << j;
        blocked[j] |= 1 << i;
      }
    }
  }

  // Small catalogues retain their original exhaustive ranking. For larger
  // sets stop at the first complete path and bound the work even if no
  // selection covers all the activities in the original suggestion.
  const firstFit = n > 8;
  let remaining = 128; // prefixes, not permutations of the whole catalogue
  const path = [];
  let best, count = seed.legs.length, kinds = 0, length = Infinity;
  function visit(last, available, covered, total) {
    if (firstFit) remaining--;
    const depth = path.length;
    if ((firstFit ? depth === limit : depth > seed.legs.length) && (covered & required) === required) {
      const variety = bitCount(covered);
      if (depth > count || (depth === count && (variety > kinds || (variety === kinds && total < length)))) {
        best = path.slice();
        count = depth;
        kinds = variety;
        length = total;
      }
    }
    if (!available || depth === limit || depth + bitCount(available) < (firstFit ? limit : count)) return;
    for (let bits = available; bits; bits &= bits - 1) {
      const i = 31 - Math.clz32(bits & -bits);
      const point = points[i];
      const cost = total + (depth ? costs[last * n + i] : distance(origin, point));
      if (cost > budget) continue;
      path.push(point);
      visit(i, available & ~blocked[i], covered | point.mask, cost);
      path.pop();
      if (firstFit && (best || remaining <= 0)) return;
    }
  }
  visit(0, (1 << n) - 1, 0, 0);
  return best ? orderStops(origin, best) : seed;
}

function fill(origin, candidates, radius, limit, excluded) {
  const selected = [];
  let route = orderStops(origin, selected);
  while (selected.length < limit) {
    const point = nextStop(origin, route, candidates, radius, excluded);
    if (!point) break;
    selected.push(point);
    route = orderStops(origin, selected);
  }
  return route;
}

// Swapping keeps every other stop and rechecks the whole length, so a change
// in a sparse coastal area never silently removes part of the player's trip.
export function canSwapStop(origin, route, candidates, radius, key, skipped) {
  return !!replacement(origin, route, candidates, radius, key, skipped, true);
}

export function swapStop(origin, route, candidates, radius, key, skipped) {
  return replacement(origin, route, candidates, radius, key, skipped, false);
}

function replacement(origin, route, candidates, radius, key, skipped, probe) {
  const removed = route.legs.find(leg => leg.stop.key === key);
  if (!removed) return null;
  const remaining = route.legs.filter(leg => leg !== removed).map(leg => leg.stop);
  const excluded = new Set(skipped);
  excluded.add(key);
  // A summit can also have a separate photo marker with the same name.
  // Replacing one with the other leaves the itinerary visibly unchanged.
  const point = nextStop(origin, orderStops(origin, remaining), candidates, radius, excluded, probe, removed.stop.name);
  if (probe || !point) return point;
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
