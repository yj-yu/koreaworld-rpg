import { prepare, searchBatch } from './route.js';

// Do not let a physically close, unserved station displace a reachable
// one. One shared scan covers every in-range target from the chosen stop.
export function nearGoal(data, tables, query) {
  const { x, z } = query.goal;
  if (!Number.isFinite(x) || !Number.isFinite(z)) throw RangeError('Invalid destination');
  const pairs = [];
  for (const [to, [, sx, sz]] of data.stops.entries()) {
    if (to === query.from) continue;
    const meters = Math.hypot(x - sx, z - sz);
    if (meters <= 30000) pairs.push({ from: query.from, to, meters });
  }
  pairs.sort((a, b) => a.meters - b.meters || a.to - b.to);
  if (!pairs.length) return [];
  const trips = searchBatch(prepare(data, tables), query, pairs, pairs.length + 1);
  const matches = [];
  for (const pair of pairs) {
    const journey = trips.get(pair);
    if (journey) matches.push({ to: pair.to, meters: pair.meters, journey });
  }
  return matches;
}
