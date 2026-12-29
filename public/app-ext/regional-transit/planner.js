import { boardEntry, latestOrigin, nextOrigin, originEstimated, serviceFor } from './planner-time.js';
import { createWalkIndex } from './planner-walk.js';

export const CHANGE_MINUTES = 2;
const validStop = (index, count) => Number.isInteger(index) && index >= 0 && index < count;
const validTime = minute => Number.isFinite(minute) && minute >= 0 && minute < 2880;

// Most municipal packs fit in a byte for route position and two for
// variant number. Size the columns independently, including joined packs.
function column(length, max) {
  if (max <= 255) return new Uint8Array(length);
  return max <= 65535 ? new Uint16Array(length) : new Uint32Array(length);
}

// Invert the ordered sequences once per active pack. Two flat integers per
// boarding occurrence keep loops and branches separate without per-edge
// objects. The last stop can accept passengers getting off but not boarding.
function buildIndex(count, routes) {
  let entries = 0, longest = 0;
  for (const { stops } of routes) {
    // The worker receives shared views into one transferred stop column.
    if ((!Array.isArray(stops) && !(stops instanceof Uint16Array)) || stops.length < 2) {
      throw new RangeError('Invalid regional route');
    }
    longest = Math.max(longest, stops.length);
    entries += stops.length - 1;
  }
  // Every prefix, including the final sentinel, fits the total number
  // of boardable visits. Repeated calls count and the last stop does not.
  const begin = column(count + 1, entries);
  for (const { stops } of routes) {
    for (let j = 0; j < stops.length; j++) {
      if (!validStop(stops[j], count)) throw new RangeError('Missing regional platform');
      if (j + 1 < stops.length) begin[stops[j] + 1]++;
    }
  }
  for (let i = 1; i <= count; i++) begin[i] += begin[i - 1];
  const line = column(begin[count], routes.length - 1);
  const position = column(begin[count], longest - 2);
  // Fill backwards from exclusive ends. Each end becomes the start of
  // the same platform, preserving the original boarding order on ties.
  for (let r = routes.length - 1; r >= 0; r--) {
    const sequence = routes[r].stops;
    for (let j = sequence.length - 2; j >= 0; j--) {
      const slot = --begin[sequence[j] + 1];
      line[slot] = r;
      position[slot] = j;
    }
  }
  begin.copyWithin(0, 1);
  begin[count] = line.length;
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
    const initial = feeder.depart - service.elapsed[feeder.start];
    const latest = latestOrigin(service, feeder.end, deadline, query);
    if (latest <= initial) continue;
    let origin = latest;
    const published = service.publishedOrigins;
    if (published?.includes(initial) && originEstimated(service, latest)) {
      // The latest run is interpolated. Try the first/last times across
      // midnight without admitting a departure outside this query's window.
      origin = initial;
      for (let j = 0; j < published.length; j++) {
        const time = published[j];
        if (time > origin && time < latest &&
            latestOrigin(service, feeder.end, time + service.elapsed[feeder.end], query) === time) origin = time;
      }
      if (origin === initial) continue;
    }
    const delay = origin - initial;
    feeder.depart += delay;
    feeder.arrive += delay;
    feeder.estimated = service.travelEstimated || originEstimated(service, origin);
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

// The earliest label at a boarding bay can be a walk from the previous
// stop, even when both buses serve the very same bay in time. Inspect
// just the overlap of the selected runs, after feeder times are final.
// Keep the first departure, last arrival and both service origins intact.
function avoidCrossings(legs, routes, services) {
  for (let i = legs.length - 2; i > 0; i--) {
    if (legs[i].type !== 'walk') continue;
    const first = legs[i - 1], second = legs[i + 1];
    const exits = routes[first.route].stops, entries = routes[second.route].stops;
    const a = services[first.route].elapsed, b = services[second.route].elapsed;
    const inbound = first.arrive - a[first.end], outbound = second.depart - b[second.start];
    // Prefer the last usable visit of the onward bus on a loop. Never
    // substitute a matching sign or the opposite side of the road.
    const calls = new Map();
    for (let j = second.start; j >= 0; j--) {
      if (outbound + b[j] < first.arrive + CHANGE_MINUTES) break;
      if (!calls.has(entries[j])) calls.set(entries[j], j);
    }
    for (let end = first.end; end < exits.length; end++) {
      const arrive = inbound + a[end];
      if (arrive + CHANGE_MINUTES > second.depart) break;
      const stop = exits[end], start = calls.get(stop);
      if (start == null || stop === first.from || stop === second.to) continue;
      const depart = outbound + b[start];
      if (arrive + CHANGE_MINUTES > depart) continue;
      Object.assign(first, { end, to: stop, arrive });
      Object.assign(second, { start, from: stop, depart });
      legs.splice(i, 1);
      break;
    }
    if (legs[i].type !== 'walk' || first.end + 1 === exits.length || second.start + 1 === second.end) continue;

    // Both buses can also call at the same platform *after* the two
    // bays selected by the scan. Stay aboard the feeder only if changing
    // there takes no longer than the original walk and wait combined.
    // Sweep both runs forward once, remembering the latest feasible exit
    // at each stop so that an earlier lap cannot mask a usable call.
    calls.clear();
    const budget = second.depart - first.arrive;
    let next = first.end + 1;
    for (let start = second.start + 1; start < second.end; start++) {
      const depart = outbound + b[start];
      if (depart > inbound + a[a.length - 1] + budget) break;
      while (next < exits.length && inbound + a[next] + CHANGE_MINUTES <= depart) {
        calls.set(exits[next], next);
        next++;
      }
      const stop = entries[start], end = calls.get(stop);
      if (end == null || stop === first.from || stop === second.to) continue;
      const arrive = inbound + a[end];
      if (depart - arrive > budget) continue;
      Object.assign(first, { end, to: stop, arrive });
      Object.assign(second, { start, from: stop, depart });
      legs.splice(i, 1);
      break;
    }
  }
}

function itinerary(label, services, query, routes, index) {
  if (!label) return empty('unreachable');
  if (!Number.isFinite(label.arrive)) return empty('ended');
  const legs = [];
  // Only the selected chain needs departure times, provenance and full
  // legs. A search may have improved thousands of other platforms.
  for (let p = label; p.previous; p = p.previous) {
    if (p.meters != null) {
      legs.push({
        type: 'walk', from: p.from, to: p.to, meters: p.meters,
        depart: p.previous.arrive, arrive: p.arrive, estimated: true
      });
      continue;
    }
    const { route, start, end, arrive } = p;
    const service = services[route], sequence = routes[route].stops;
    const origin = arrive - service.elapsed[end];
    legs.push({
      type: 'bus', route, start, end, from: sequence[start], to: sequence[end],
      depart: origin + service.elapsed[start], arrive,
      estimated: originEstimated(service, origin) || service.travelEstimated
    });
  }
  legs.reverse();
  delayFeeders(legs, services, query);
  const trip = improveFeeders(legs, routes, services, index, query);
  avoidCrossings(trip, routes, services);
  return { status: 'ok', legs: trip, arrive: label.arrive, estimated: trip.some(leg => leg.estimated) };
}

// Store time + 1, so untouched zero, midnight and ended (Infinity) are
// distinct. Integer service minutes fit exactly in a float. Only frontier
// labels and the best destination need to retain predecessor chains.
function improves(times, stop, arrive) {
  return !times[stop] || arrive + 1 < times[stop];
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
  const improved = finalRide ? null : new Map();
  let deadline = best.result?.arrive;
  for (const [route, first] of markRoutes(frontier, index)) {
    const sequence = pack.routes[route].stops;
    // With no transfers left, only the destination can improve the trip.
    // A loop may visit it before boarding and again on the return leg.
    const last = finalRide ? sequence.lastIndexOf(target) : sequence.length - 1;
    if (last <= first) continue;
    const service = services[route];
    const { elapsed } = service;
    let origin = Infinity, start = -1, previous;
    for (let end = first; end <= last; end++) {
      const to = sequence[end];
      if (start >= 0 && (!finalRide || to === target)) {
        const arrive = origin + elapsed[end];
        if ((deadline == null || arrive < deadline) && (finalRide || improves(best.times, to, arrive))) {
          // Only the previous round is used for boarding, so a faster
          // run in this round can overwrite the same unconsumed label.
          let label = improved?.get(to);
          if (!label) {
            label = { arrive, previous, route, start, end };
            improved?.set(to, label);
          } else {
            label.arrive = arrive;
            label.previous = previous;
            label.route = route;
            label.start = start;
            label.end = end;
          }
          if (!finalRide) best.times[to] = arrive + 1;
          if (to === target) {
            best.result = label;
            deadline = arrive;
          }
        }
      }
      if (end === last) break;
      const candidate = frontier.get(to);
      if (!candidate) continue;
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

// In the final interchange only consider lines serving the destination.
// Keep even the downstream boarding positions of each such line: the
// first marked position determines route order on equal arrivals, even
// when a later frontier entry moves the actual boarding upstream.
// Walk origins remain unrestricted, including terminal-only exits.
function finalPlatforms(pack, index, target) {
  const allowed = new Uint8Array(pack.stops.length);
  const { begin, line } = index;
  function mark(stops) {
    for (let i = 0; i < stops.length - 1; i++) allowed[stops[i]] = 1;
  }
  // The boarding index deliberately omits the last stop of each line.
  for (const { stops } of pack.routes) {
    if (stops[stops.length - 1] === target) mark(stops);
  }
  for (let k = begin[target]; k < begin[target + 1]; k++) {
    if (k > begin[target] && line[k - 1] === line[k]) continue;
    const stops = pack.routes[line[k]].stops;
    if (stops[stops.length - 1] !== target) mark(stops);
  }
  return allowed;
}

// Walk at most once per interchange. Never chain proximity links across
// a district. The journey starts and finishes at the selected platforms.
function interchange(improved, best, walk, index, allowed) {
  const frontier = new Map();
  const deadline = best.result?.arrive;
  const { begin } = index;
  // The proximity index visits synchronously. Reuse one visitor across
  // the round, even when thousands of platforms are possible exits.
  let from, label;
  function visit(to, meters, minutes) {
    if (allowed ? !allowed[to] : begin[to] === begin[to + 1]) return;
    const arrive = label.arrive + minutes;
    if (!improves(best.times, to, arrive)) return;
    const old = frontier.get(to);
    if (old && old.arrive <= arrive) return;
    frontier.set(to, { previous: label, arrive, from, to, meters });
  }
  for ([from, label] of improved) {
    if (deadline != null && label.arrive + CHANGE_MINUTES >= deadline) continue;
    const old = frontier.get(from);
    if ((allowed ? allowed[from] : begin[from] !== begin[from + 1]) && (!old || label.arrive < old.arrive)) {
      frontier.set(from, label);
    }
    walk(from, visit);
  }
  return frontier;
}

export function createPlanner(pack) {
  const { stops, routes } = pack;
  const count = stops.length;
  const index = buildIndex(count, routes);
  const services = routes.map(route => serviceFor(route, stops));
  let walk;

  function board(stop, minute, accept) {
    if (!validStop(stop, count) || !validTime(minute)) return [];
    const rows = [];
    for (let k = index.begin[stop]; k < index.begin[stop + 1]; k++) {
      const route = index.line[k];
      // Check only this platform's indexed calls before computing times
      // and sorting. A busy county terminal can have hundreds of calls.
      if (accept && !accept(routes[route], index.position[k])) continue;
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
    const times = maxTransfers || continuing ? new Float32Array(count) : null;
    if (times) times[from] = seed.arrive + 1;
    const best = { times, result: null };
    let frontier = new Map([[from, seed]]);
    if (continuing) {
      // Start at the confirmed exit, even if its original connection was
      // missed. One ordinary interchange tests all reachable bays using
      // the original walk time. The query clock still rules out past runs.
      walk ??= createWalkIndex(stops);
      frontier = interchange(frontier, best, walk, index);
    }
    for (let round = 0; frontier.size && round <= maxTransfers; round++) {
      const change = round || continuing ? CHANGE_MINUTES : 0;
      const improved = rideRound(pack, services, index, frontier, best, to, change, query, round === maxTransfers);
      if (round === maxTransfers || !improved.size) break;
      walk ??= createWalkIndex(stops);
      // Small frontiers cost less to inspect directly.
      const allowed = round + 1 === maxTransfers && improved.size >= 32
        ? finalPlatforms(pack, index, to) : null;
      frontier = interchange(improved, best, walk, index, allowed);
    }
    return itinerary(best.result, services, query, routes, index);
  }

  // Offsets are read-only by convention. Position, not stop ID, identifies a
  // visit to a platform that occurs more than once on a circular route.
  return { board, plan, offsets: route => services[route]?.elapsed };
}
