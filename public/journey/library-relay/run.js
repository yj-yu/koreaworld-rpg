import { distance, nearbyStop } from './dispatch.js';

// A handoff delivers all addressed parcels, then picks a subset of
// waiting books. Empty repositioning is unnecessary for an optimal plan.
export const startRun = () => ({ at: 0, bag: 0, delivered: 0, metres: 0, log: [] });

export function count(mask) {
  let n = 0;
  while (mask) { mask &= mask - 1; n++; }
  return n;
}

export function counter(route, state, at) {
  let arrivals = 0, waiting = 0;
  for (const order of route.orders) {
    const bit = 1 << order.index;
    if (state.delivered & bit) continue;
    if (state.bag & bit) {
      if (order.to === at) arrivals |= bit;
    } else if (order.from === at) waiting |= bit;
  }
  const free = route.capacity - count(state.bag & ~arrivals);
  return { arrivals, waiting, free };
}

export function terminal(route, state) {
  return state.delivered === route.full && state.at === 0;
}

function advance(route, state, at, take) {
  if (terminal(route, state)) return { error: 'closed' };
  if (!Number.isInteger(at) || !route.stops[at]) return { error: 'stop' };
  if (!Number.isInteger(take) || take < 0 || take > route.full) return { error: 'selection' };
  const { arrivals, waiting, free } = counter(route, state, at);
  if (take & ~waiting) return { error: 'unavailable' };
  if (count(take) > free) return { error: 'capacity' };
  if (!arrivals && !take && !(at === 0 && state.delivered === route.full))
    return { error: 'empty' };
  const metres = state.metres + distance(route.stops[state.at], route.stops[at]);
  return { at, bag: (state.bag & ~arrivals) | take, delivered: state.delivered | arrivals, metres };
}

// The position is sampled at confirmation, not when opening the list.
export function handoff(route, state, position, at, take) {
  if (nearbyStop(route, position) !== at) return { error: 'away' };
  const next = advance(route, state, at, take);
  if (next.error) return next;
  return { ...next, log: [...state.log, [at, take]] };
}

export function packRun(route, state) {
  return { v: 1, key: route.key, log: state.log.map(([at, take]) => [at, take]) };
}

// Rebuild all counters from legal handoffs. Each entry moves at least
// one book one way, except the optional final return to the home branch.
export function resumeRun(route, save) {
  if (save?.v !== 1 || save.key !== route.key || !Array.isArray(save.log) ||
      save.log.length > 2 * route.orders.length + 1) return null;
  let state = startRun();
  for (const entry of save.log) {
    if (!Array.isArray(entry) || entry.length !== 2) return null;
    const [at, take] = entry;
    const next = advance(route, state, at, take);
    if (next.error) return null;
    state = { ...next, log: [...state.log, [at, take]] };
  }
  return state;
}

// Every useful move increases the total number of pickups and deliveries.
// The graph is acyclic, so memoization finds the exact remaining shortest
// straight-line itinerary, including the return. It is not a road ETA.
export function planner(route, priority = 'distance') {
  const fewest = priority === 'visits';
  function improves(length, steps, metres, visits) {
    if (fewest && visits !== steps) return steps < visits;
    return length < metres - 1e-6 ||
      Math.abs(length - metres) <= 1e-6 && steps < visits;
  }
  const memo = new Map();
  const n = route.orders.length;
  // Every path through the same stop uses the same pickup and delivery
  // lists. Compute these and each leg's distance once per route.
  const counters = route.stops.map(stop => ({
    incoming: 0, outgoing: 0,
    legs: route.stops.map(next => distance(stop, next))
  }));
  for (const { index, from, to } of route.orders) {
    counters[from].outgoing |= 1 << index;
    counters[to].incoming |= 1 << index;
  }
  const done = { metres: 0, visits: 0, move: null };
  function best(origin, bag, delivered) {
    if (delivered === route.full && origin === 0) return done;
    const key = ((origin << n | bag) << n) | delivered;
    const cached = memo.get(key);
    if (cached) return cached;
    let metres = Infinity, visits = Infinity, move;
    const legs = counters[origin].legs;
    for (let at = 0; at < counters.length; at++) {
      const { incoming, outgoing } = counters[at];
      const arrivals = bag & incoming;
      const waiting = outgoing & ~(bag | delivered);
      const back = at === 0 && delivered === route.full;
      if (!arrivals && !waiting && !back) continue;
      const carried = bag & ~arrivals;
      const free = route.capacity - count(carried);
      for (let take = waiting; ; take = (take - 1) & waiting) {
        if ((take || arrivals || back) && count(take) <= free) {
          const tail = best(at, carried | take, delivered | arrivals);
          const length = legs[at] + tail.metres;
          if (improves(length, 1 + tail.visits, metres, visits)) {
            metres = length;
            visits = 1 + tail.visits;
            move = { at, take };
          }
        }
        if (!take) break;
      }
    }
    const answer = { metres, visits, move };
    memo.set(key, answer);
    return answer;
  }
  return state => best(state.at, state.bag, state.delivered);
}
