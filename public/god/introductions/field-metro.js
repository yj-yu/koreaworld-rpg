import { capitalNetwork } from '../../metro/capital-network.js';
import { sight } from './field-course.js';

// Model only public station entrances and service sequences. Never
// change the avatar, a fare balance, the clock, or a platform booking.
export function trainOrders({ line, stops }) {
  const reverse = stops.slice().reverse();
  if (line === '2' && stops[0] === stops.at(-1)) {
    return [stops, reverse].map(ids => ids.concat(ids.slice(1)));
  }
  if (line === '6') {
    const end = stops.lastIndexOf(stops[0]);
    if (end > 0) return [stops.slice(end + 1).reverse().concat(stops)];
  }
  return [stops, reverse];
}

export function railIndex(network) {
  const stations = new Map(network.stations.map(s => [s.id, s]));
  const runs = [];
  for (const [service, route] of network.services.entries()) {
    for (const order of trainOrders(route)) {
      const run = { service, order, line: route.line };
      if (order.some(id => !stations.has(id))) throw Error('Missing station');
      runs.push(run);
    }
  }
  return { stations, runs, lines: network.lines };
}

export const capitalIndex = city => railIndex(capitalNetwork(city));

export function nearestDoor(station, point) {
  let best = null;
  for (const [index, entrance] of station.exits.entries()) {
    const [lat, lon, , ref] = entrance;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const place = { lat, lon };
    const { metres, sector } = sight(point, place);
    if (!best || metres < best.metres) best = { index, ref, place, metres, sector, id: station.id };
  }
  return best;
}

function doors(index, point, limit, closed) {
  const result = new Map();
  for (const station of index.stations.values()) {
    if (closed.has(station.id)) continue;
    const door = nearestDoor(station, point);
    if (door && door.metres <= limit) result.set(station.id, door);
  }
  return result;
}

// Score planning alternatives in equivalent seconds. Use the same
// coefficients in every round so a worse prefix never becomes better
// after boarding the same train. These are estimates, not departure times.
export const estimates = { metresPerMinute: 70, stopSeconds: 105, accessSeconds: 240, transferSeconds: 300 };

export function railTime(walk, stops, rides) {
  const { metresPerMinute, stopSeconds, accessSeconds, transferSeconds } = estimates;
  return walk * 60 / metresPerMinute + stops * stopSeconds +
    (rides ? accessSeconds + (rides - 1) * transferSeconds : 0);
}

function prefer(next, old, goal) {
  if (!old) return true;
  if (goal === 'walk' && next.walk !== old.walk) return next.walk < old.walk;
  return next.seconds < old.seconds || (next.seconds === old.seconds && next.walk < old.walk);
}

// Retain the two best distinct origins. At the last station at most
// one is forbidden (a round trip to the boarding station). Scanning
// each run once avoids expanding every boarding/alighting combination.
function retain(list, item, goal) {
  const same = list.findIndex(other => other.start.id === item.start.id);
  if (same >= 0) {
    if (!prefer(item, list[same], goal)) return;
    list.splice(same, 1);
  }
  if (prefer(item, list[0], goal)) list.unshift(item);
  else if (prefer(item, list[1], goal)) list.splice(1, 0, item);
  if (list.length > 2) list.pop();
}

function advance(index, prior, number, closed, goal) {
  const next = new Map();
  for (const run of index.runs) {
    const onboard = [];
    for (const [position, id] of run.order.entries()) {
      // Closing an entrance prevents boarding, transfers and alighting.
      // Trains may still pass through the station.
      if (closed.has(id)) continue;
      for (const entry of onboard) {
        const { prefix, startAt } = entry;
        if (run.order[startAt] === id) continue;
        const stops = prefix.stops + position - startAt;
        const walk = prefix.walk;
        let choices = next.get(id);
        if (!choices) next.set(id, choices = []);
        retain(choices, { stops, walk, seconds: railTime(walk, stops, number),
          start: prefix.start, prior: prefix, ride: { run, start: startAt, end: position } }, goal);
      }
      for (const prefix of prior.get(id) ?? []) {
        retain(onboard, { prefix, startAt: position, start: prefix.start, walk: prefix.walk,
          seconds: railTime(prefix.walk, prefix.stops - position, number) }, goal);
      }
    }
  }
  return next;
}

function itinerary(last) {
  const legs = [];
  for (let node = last; node.ride; node = node.prior) {
    const { run, start, end } = node.ride;
    legs.unshift({ line: run.line, service: run.service, direction: run.order[start+1],
      terminal: run.order.at(-1), stations: run.order.slice(start, end+1) });
  }
  return { legs, start: last.start, exit: last.exit, stops: last.stops, walk: last.walk,
    seconds: last.seconds, changes: legs.length - 1 };
}

export function fieldTrips(index, from, to, options = {}) {
  const { limit = 1200, changes = 2, closed = new Set() } = options;
  if (![from?.lat,from?.lon,to?.lat,to?.lon,limit].every(Number.isFinite) ||
      limit < 0 || limit > 5000 || !Number.isInteger(changes) || changes < 0 || changes > 3) return null;
  const first = doors(index, from, limit, closed);
  const last = doors(index, to, limit, closed);
  const metres = sight(from,to).metres;
  const direct = { walk: metres, seconds: railTime(metres, 0, 0) };
  const plans = [];
  if (!first.size || !last.size) return { direct, plans, reason: !first.size ? 'start' : 'exit' };
  for (const goal of ['time', 'walk']) {
    let prior = new Map();
    for (const [id, start] of first) prior.set(id, [{ start, stops: 0, walk: start.metres, seconds: 0 }]);
    let best, fewest;
    for (let number = 1; number <= changes + 1; number++) {
      prior = advance(index, prior, number, closed, goal);
      let finalist;
      for (const [id, exit] of last) {
        const node = prior.get(id)?.find(r => r.start.id !== id);
        if (!node) continue;
        const walk = node.walk + exit.metres;
        const candidate = { ...node, exit, walk, seconds: railTime(walk, node.stops, number) };
        if (prefer(candidate, finalist, goal)) finalist = candidate;
      }
      if (!finalist) continue;
      fewest ??= finalist;
      if (prefer(finalist, best, goal)) best = finalist;
    }
    if (!best) continue;
    if (goal === 'time') plans.push({ goal: 'changes', ...itinerary(fewest) });
    plans.push({ goal, ...itinerary(best) });
  }
  plans.sort((a,b) => a.seconds - b.seconds || a.changes - b.changes);
  const distinct = new Map();
  for (const plan of plans) {
    const key = JSON.stringify(plan.legs);
    if (distinct.has(key)) distinct.get(key).goals.push(plan.goal);
    else distinct.set(key, { ...plan, goals: [plan.goal] });
  }
  return { direct, plans: [...distinct.values()], reason: plans.length ? null : 'changes' };
}

// For a whole trail a locally slower connection may be the only one
// within the shared walking budget. Hold one entrance fixed at a time.
// At a fixed ride count and fixed pair of doors only stop count varies.
// Yield after each origin so the caller can cancel long searches.
export function* doorPairs(index, from, to, { limit, changes, closed }) {
  const exits = doors(index, to, limit, closed);
  if (!exits.size) return;
  for (const [id,start] of doors(index, from, limit, closed)) {
    let prior = new Map([[id, [{ start, stops: 0, walk: start.metres, seconds: 0 }]]]);
    const choices = [];
    const best = new Map();
    for (let count = 1; count <= changes + 1; count++) {
      prior = advance(index, prior, count, closed, 'time');
      if (!prior.size) break;
      for (const [dest,exit] of exits) {
        if (id === dest) continue;
        const node = prior.get(dest)?.[0];
        if (!node) continue;
        const walk = start.metres + exit.metres;
        const seconds = railTime(walk, node.stops, count);
        if (seconds >= (best.get(dest) ?? Infinity)) continue;
        best.set(dest, seconds);
        choices.push(itinerary({ ...node, exit, walk, seconds }));
      }
    }
    yield choices;
  }
}
