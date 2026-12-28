import { boardEntry, latestOrigin, nextOrigin, originEstimated, serviceFor } from './planner-time.js';
import { createWalkIndex } from './planner-walk.js';

export const CHANGE_MINUTES = 2;
const validStop = (index, count) => Number.isInteger(index) && index >= 0 && index < count;
const validTime = minute => Number.isFinite(minute) && minute >= 0 && minute < 2880;

// Invert the ordered sequences once per active pack. Two flat integers per
// boarding occurrence keep loops and branches separate without per-edge
// objects. The last stop can accept passengers getting off but not boarding.
function buildIndex(count, routes) {
  const begin = new Uint32Array(count + 1);
  for (const { stops } of routes) {
    if (!Array.isArray(stops) || stops.length < 2) throw new RangeError('Invalid regional route');
    for (let j = 0; j < stops.length; j++) {
      if (!validStop(stops[j], count)) throw new RangeError('Missing regional platform');
      if (j + 1 < stops.length) begin[stops[j] + 1]++;
    }
  }
  for (let i = 1; i <= count; i++) begin[i] += begin[i - 1];
  const line = new Uint32Array(begin[count]);
  const position = new Uint32Array(begin[count]);
  const cursor = begin.slice();
  for (let r = 0; r < routes.length; r++) {
    const sequence = routes[r].stops;
    for (let j = 0; j + 1 < sequence.length; j++) {
      const slot = cursor[sequence[j]]++;
      line[slot] = r;
      position[slot] = j;
    }
  }
  return { begin, line, position };
}

function empty(status) {
  return { status, legs: [], arrive: null, estimated: false };
}

// A forward scan boards the first feasible bus. With only a few departures
// per day this can strand a rider for hours at a rural interchange. Once
// arrival is known, walk back over this one itinerary and delay each feeder
// as much as its connection permits. Preserve every platform, number of
// changes, walk duration and final arrival. No second graph search.
function delayFeeders(legs, services, query) {
  for (let i = legs.length - 1; i > 0;) {
    const onward = legs[i--];
    const walk = legs[i].type === 'walk' ? legs[i--] : null;
    if (i < 0) break; // A resumed trip can start with a walk from the previous bus.
    const feeder = legs[i];
    const service = services[feeder.route];
    const deadline = onward.depart - CHANGE_MINUTES - (walk ? walk.arrive - walk.depart : 0);
    const origin = latestOrigin(service, feeder.end, deadline, query);
    const delay = origin + service.elapsed[feeder.end] - feeder.arrive;
    if (delay <= 0) continue;
    feeder.depart += delay;
    feeder.arrive += delay;
    feeder.estimated = originEstimated(service, origin) || service.travelEstimated;
    if (walk) {
      walk.depart += delay;
      walk.arrive += delay;
    }
  }
}

// A second line can serve both platforms much later than the last feasible
// run of the original feeder. Only inspect departures indexed at this curb.
// A shared stop is not permission to change the saved municipal owner.
function alternateFeeder(routes, services, index, query, leg, deadline, shift) {
  const original = services[leg.route];
  const published = !originEstimated(original, leg.depart - original.elapsed[leg.start]);
  const duration = leg.arrive - leg.depart;
  const area = routes[leg.route].areaId;
  let choice;
  for (let k = index.begin[leg.from]; k < index.begin[leg.from + 1]; k++) {
    const route = index.line[k], start = index.position[k];
    if (!shift && route === leg.route && start === leg.start) continue;
    if (routes[route].areaId !== area) continue;
    if (!routes[leg.route].orderEstimated && routes[route].orderEstimated) continue;
    const service = services[route];
    if (!original.travelEstimated && service.travelEstimated) continue;
    const end = routes[route].stops.indexOf(leg.to, start + 1);
    if (end < 0) continue;
    const elapsed = service.elapsed[end] - service.elapsed[start];
    if (elapsed > duration || deadline - elapsed <= (choice?.depart ?? leg.depart)) continue;
    const origin = latestOrigin(service, end, deadline, query);
    const arrive = origin + service.elapsed[end], depart = arrive - elapsed;
    if (depart <= (choice?.depart ?? leg.depart) || arrive < leg.arrive + shift) continue;
    const inferred = originEstimated(service, origin);
    if (published && inferred) continue;
    choice = { ...leg, route, start, end, depart, arrive, estimated: inferred || service.travelEstimated };
  }
  return choice;
}

// Keep the original same-line itinerary as a fallback. Work backwards
// from the last connection. Every minute added to the onward departure
// must also be saved upstream; otherwise the wait just moves to an earlier
// interchange. Only publish replacements after the entire prefix fits.
function improveFeeders(legs, routes, services, index, query) {
  let changes, shift = 0;
  for (let i = legs.length - 1; i > 0;) {
    const onward = legs[i--];
    const walk = legs[i].type === 'walk' ? legs[i--] : null;
    if (i < 0) break;
    const leg = legs[i];
    const deadline = onward.depart - CHANGE_MINUTES - (walk ? walk.arrive - walk.depart : 0);
    let candidate = alternateFeeder(routes, services, index, query, leg, deadline + shift, shift);
    if (!candidate && shift) {
      changes = null;
      candidate = alternateFeeder(routes, services, index, query, leg, deadline, 0);
    }
    shift = 0;
    if (!candidate) continue;
    shift = candidate.depart - leg.depart;
    changes ??= legs.slice();
    changes[i] = candidate;
    if (walk) {
      changes[i + 1] = { ...walk, depart: candidate.arrive, arrive: candidate.arrive + (walk.arrive - walk.depart) };
    }
  }
  return changes || legs;
}

function itinerary(label, services, query, routes, index) {
  if (!label) return empty('unreachable');
  if (!Number.isFinite(label.arrive)) return empty('ended');
  const legs = [];
  for (let p = label; p.leg; p = p.previous) legs.push(p.leg);
  legs.reverse();
  delayFeeders(legs, services, query);
  const trip = improveFeeders(legs, routes, services, index, query);
  return { status: 'ok', legs: trip, arrive: label.arrive, estimated: trip.some(leg => leg.estimated) };
}

// A missing label is unreachable. Infinity means the route exists but has
// no remaining service. Propagate that distinction through all rounds in the
// same scan so a disconnected platform never produces a false last-bus alert.
function improves(best, stop, time) {
  const old = best.get(stop);
  return !old || time < old.arrive;
}

function markRoutes(frontier, index) {
  const marked = new Map();
  const { begin, line, position } = index;
  for (const stop of frontier.keys()) {
    for (let k = begin[stop]; k < begin[stop + 1]; k++) {
      const r = line[k];
      if (position[k] < (marked.get(r) ?? Infinity)) marked.set(r, position[k]);
    }
  }
  return marked;
}

// Earliest arrival by number of rides. A route variant shares one offset
// vector across departures, so a later run cannot overtake an earlier one.
// Retain a single active run as we sweep each marked route in stop order.
function rideRound(pack, services, index, frontier, best, target, change, query, finalRide) {
  const improved = new Map();
  for (const [route, first] of markRoutes(frontier, index)) {
    const sequence = pack.routes[route].stops;
    // With no transfers left, only the destination can improve the trip.
    // A loop may visit it before boarding and again on the return leg.
    if (finalRide && !sequence.includes(target, first + 1)) continue;
    const service = services[route];
    const { elapsed } = service;
    let origin = Infinity, start = -1, previous;
    for (let end = first; end < sequence.length; end++) {
      const to = sequence[end];
      if (start >= 0 && (!finalRide || to === target)) {
        const arrive = origin + elapsed[end];
        if (improves(best, to, arrive) && improves(best, target, arrive)) {
          const label = { arrive };
          if (Number.isFinite(arrive)) {
            label.previous = previous;
            label.leg = {
              type: 'bus', route, start, end, from: sequence[start], to,
              depart: origin + elapsed[start], arrive,
              estimated: originEstimated(service, origin) || service.travelEstimated
            };
          }
          best.set(to, label);
          if (!finalRide) improved.set(to, label);
        }
      }
      const candidate = frontier.get(to);
      if (!candidate || end === sequence.length - 1) continue;
      const ready = Math.max(query, candidate.arrive + change);
      if (start >= 0 && ready >= origin + elapsed[end]) continue;
      const run = nextOrigin(service, end, ready, query);
      if (start < 0 || run < origin) {
        origin = run;
        start = end;
        previous = candidate;
      }
    }
  }
  return improved;
}

// Walk at most once per interchange. Never chain proximity links across
// a district. The journey starts and finishes at the selected platforms.
function interchange(improved, best, target, walk, index) {
  const frontier = new Map();
  const deadline = best.get(target)?.arrive;
  const { begin } = index;
  for (const [from, label] of improved) {
    if (deadline != null && label.arrive + CHANGE_MINUTES >= deadline) continue;
    if (begin[from] !== begin[from + 1] && improves(frontier, from, label.arrive)) {
      frontier.set(from, label);
    }
    walk(from, (to, meters, minutes) => {
      if (begin[to] === begin[to + 1]) return;
      const arrive = label.arrive + minutes;
      if (!improves(best, to, arrive) || !improves(frontier, to, arrive)) return;
      frontier.set(to, {
        previous: label, arrive,
        leg: { type: 'walk', from, to, meters, depart: label.arrive, arrive, estimated: true }
      });
    });
  }
  return frontier;
}

export function createPlanner(pack) {
  const { stops, routes } = pack;
  const count = stops.length;
  const index = buildIndex(count, routes);
  const services = routes.map(route => serviceFor(route, stops));
  let walk;

  function board(stop, minute) {
    if (!validStop(stop, count) || !validTime(minute)) return [];
    const rows = [];
    for (let k = index.begin[stop]; k < index.begin[stop + 1]; k++) {
      const route = index.line[k];
      rows.push(boardEntry(route, index.position[k], services[route], Math.ceil(minute)));
    }
    return rows.sort((a, b) => (a.depart ?? Infinity) - (b.depart ?? Infinity)
      || Number(a.estimated) - Number(b.estimated) || a.route - b.route || a.index - b.index);
  }

  function plan(from, to, minute, { maxTransfers = 2, transferArrival } = {}) {
    if (!validStop(from, count) || !validStop(to, count) || !validTime(minute) ||
        !Number.isInteger(maxTransfers) || maxTransfers < 0 || maxTransfers > 4) return empty('invalid');
    const continuing = transferArrival !== undefined;
    if (continuing && (!validTime(transferArrival) || transferArrival > minute)) return empty('invalid');
    const query = Math.ceil(minute);
    const seed = { arrive: continuing ? Math.ceil(transferArrival) : query };
    if (from === to) return itinerary(seed, services, query, routes, index);
    const best = new Map([[from, seed]]);
    let frontier = new Map(best);
    if (continuing) {
      // Start at the confirmed exit, even if its original connection was
      // missed. One ordinary interchange tests all reachable bays using
      // the original walk time. The query clock still rules out past runs.
      walk ??= createWalkIndex(stops);
      frontier = interchange(best, best, to, walk, index);
    }
    for (let round = 0; frontier.size && round <= maxTransfers; round++) {
      const change = round || continuing ? CHANGE_MINUTES : 0;
      const improved = rideRound(pack, services, index, frontier, best, to, change, query, round === maxTransfers);
      if (round === maxTransfers || !improved.size) break;
      walk ??= createWalkIndex(stops);
      frontier = interchange(improved, best, to, walk, index);
    }
    return itinerary(best.get(to), services, query, routes, index);
  }

  // Offsets are read-only by convention. Position, not stop ID, identifies a
  // visit to a platform that occurs more than once on a circular route.
  return { board, plan, offsets: route => services[route]?.elapsed };
}
