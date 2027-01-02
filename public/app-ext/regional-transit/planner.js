import { refineWalks } from './transfer-walks.js';
import { boardEntry, latestOrigin, latestPublishedOrigin, nextOrigin, originEstimated, servicesFor } from './planner-time.js';
import { createWalkIndex, stopUse, PICKUP_ONLY, DROP_OFF_ONLY } from './planner-walk.js';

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
  return { begin, line, position, maxMark: longest - 1 };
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
function alternateFeeder(routes, services, index, query, leg, deadline, shift, from = leg.from, lastBoard = query + 1439) {
  const original = services[leg.route];
  const published = !originEstimated(original, leg.depart - original.elapsed[leg.start]);
  const duration = leg.arrive - leg.depart;
  const area = routes[leg.route].areaId;
  // Equal departure is useful only when it removes a crossing.
  let best = -1, finish, arrival, estimated;
  let departure = leg.depart - (from === leg.from ? 0 : 1);
  for (let k = index.begin[from]; k < index.begin[from + 1]; k++) {
    const route = index.line[k], start = index.position[k];
    if (!shift && route === leg.route && start === leg.start) continue;
    if (routes[route].areaId !== area) continue;
    if (!routes[leg.route].orderEstimated && routes[route].orderEstimated) continue;
    const service = services[route];
    if (!original.travelEstimated && service.travelEstimated) continue;
    const end = routes[route].stops.indexOf(leg.to, start + 1);
    if (end < 0) continue;
    const elapsed = service.elapsed[end] - service.elapsed[start];
    if (elapsed > duration || deadline - elapsed <= departure) continue;
    const limit = Math.min(deadline, lastBoard + elapsed);
    const origin = published
      ? latestPublishedOrigin(service, end, limit, query)
      : latestOrigin(service, end, limit, query);
    const arrive = origin + service.elapsed[end], depart = arrive - elapsed;
    if (depart <= departure || arrive < leg.arrive + shift) continue;
    best = k;
    finish = end;
    arrival = arrive;
    departure = depart;
    estimated = service.travelEstimated || (!published && originEstimated(service, origin));
  }
  if (best < 0) return;
  // A change at an exit is final. For upstream changes
  // preserve the fallback until the entire chain has been checked.
  const choice = from === leg.from ? { ...leg } : leg;
  choice.from = from;
  choice.route = index.line[best];
  choice.start = index.position[best];
  choice.end = finish;
  choice.depart = departure;
  choice.arrive = arrival;
  choice.estimated = estimated;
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

// A resumed journey has no feeder to adjust. The scan can send the
// passenger across the road to catch a bus that calls at the confirmed
// exit next. A later call on that run already satisfies the change buffer.
function resumeAtExit(legs, routes, services, use, query) {
  const walk = legs[0];
  if (walk?.type !== 'walk' || use?.has(walk.from)) return;
  const bus = legs[1];
  const stops = routes[bus.route].stops;
  const { elapsed } = services[bus.route];
  const origin = bus.depart - elapsed[bus.start];
  for (let start = bus.start + 1; start < bus.end; start++) {
    if (stops[start] !== walk.from) continue;
    const depart = origin + elapsed[start];
    if (depart >= query + 1440) break;
    bus.start = start;
    bus.from = walk.from;
    bus.depart = depart;
    legs.shift();
    return;
  }
}

// If the selected run skips an exit, another line at that
// exit can still reach the same interchange. Keep the onward bus and
// its change buffer. No extra walking or new search round is needed.
function boardAtExit(legs, i, routes, services, index, query) {
  const walk = legs[i];
  if (index.use?.has(walk.from)) return;
  const bus = legs[i + 1], next = legs[i + 2];
  const crossing = next?.type === 'walk' ? next : null;
  const onward = crossing ? legs[i + 3] : next;
  const deadline = onward
    ? onward.depart - CHANGE_MINUTES - (crossing ? crossing.arrive - crossing.depart : 0)
    : bus.arrive;
  // Do not replace a short walk with a wait longer than either original
  // wait. Count only the time remaining after the passenger replans.
  const wait = onward ? onward.depart - (crossing || bus).arrive : 0;
  const lastBoard = Math.min(query + 1439, Math.max(bus.depart, Math.max(query, walk.depart) + wait));
  const previousArrival = bus.arrive;
  const match = alternateFeeder(routes, services, index, query, bus, deadline, 0, walk.from, lastBoard);
  if (!match) return;
  if (crossing) {
    crossing.arrive += match.arrive - previousArrival;
    crossing.depart = match.arrive;
  }
  legs.splice(i, 1);
}

// The earliest label at a boarding bay can be a walk from the previous
// stop, even when both buses serve the very same bay in time. Inspect
// just the overlap of the selected runs, after feeder times are final.
// Keep the first departure, last arrival and both service origins intact.
function avoidCrossings(legs, routes, services, use, query) {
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
      if (start == null || stop === first.from || stop === second.to || use?.has(stop)) continue;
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
      // Moving downstream must respect nextOrigin's original boarding window.
      if (depart >= query + 1440 || depart > inbound + a[a.length - 1] + budget) break;
      while (next < exits.length && inbound + a[next] + CHANGE_MINUTES <= depart) {
        calls.set(exits[next], next);
        next++;
      }
      const stop = entries[start], end = calls.get(stop);
      if (end == null || stop === first.from || stop === second.to || use?.has(stop)) continue;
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
  // Compare later feeders at the confirmed exit whenever we can board there.
  resumeAtExit(legs, routes, services, index.use, query);
  const trip = improveFeeders(legs, routes, services, index, query);
  avoidCrossings(trip, routes, services, index.use, query);
  resumeAtExit(trip, routes, services, index.use, query);
  refineWalks(trip, routes, services, index, query, CHANGE_MINUTES);
  // Resolve the downstream boarding first so an earlier replacement
  // always uses the final stop and departure of its connection.
  for (let i = trip.length - 2; i >= 0; i--) {
    if (trip[i].type === 'walk') boardAtExit(trip, i, routes, services, index, query);
  }
  return { status: 'ok', legs: trip, arrive: label.arrive, estimated: trip.some(leg => leg.estimated) };
}

// Store arrival + 1 so midnight differs from unvisited. A boarding
// must be before query + 1440 and offsets are below 2880 minutes.
// Reserve the high sentinel for a reachable line with no remaining run.
const ENDED = 65535;
function improves(times, stop, arrive) {
  return !times[stop] || arrive + 1 < times[stop];
}

function markRoutes(frontier, index, allowed, first, times) {
  // The first visit fixes tie order. Later visits can lower the starting
  // position without moving a line ahead of others. Store position + 1
  // so a first call at the origin is distinct from an unmarked route.
  const marked = [];
  const { begin, line, position } = index;
  const count = begin.length - 1;
  // Reuse the tail of the arrival column for one bit per platform.
  if (times) times.fill(0, count);
  for (const stop of frontier.keys()) {
    if (times) times[count + (stop >>> 4)] |= 1 << (stop & 15);
    for (let k = begin[stop]; k < begin[stop + 1]; k++) {
      const r = line[k];
      if (allowed && !allowed[begin.length - 1 + r]) continue;
      const next = position[k] + 1;
      if (!first[r]) marked.push(r);
      else if (first[r] <= next) continue;
      first[r] = next;
    }
  }
  return marked;
}

// Earliest arrival by number of rides. A route variant shares one offset
// vector across departures, so a later run cannot overtake an earlier one.
// Retain a single active run as we sweep each marked route in stop order.
function rideRound(pack, services, index, frontier, best, target, change, query, finalRide, allowed) {
  const improved = finalRide ? null : new Map();
  let deadline = best.result?.arrive;
  const { positions, times } = best;
  const count = pack.stops.length;
  const marked = markRoutes(frontier, index, allowed, positions, times);
  for (const route of marked) {
    const first = positions[route] - 1;
    positions[route] = 0;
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
          if (!finalRide) best.times[to] = arrive === Infinity ? ENDED : arrive + 1;
          if (to === target) {
            best.result = label;
            deadline = arrive;
          }
        }
      }
      if (end === last) break;
      // Most calls are outside this round's frontier. Only look up
      // predecessor labels for stops that can actually board here.
      if (times && !(times[count + (to >>> 4)] & (1 << (to & 15)))) continue;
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
  // Keep serving lines behind the platform flags in the same temporary
  // buffer. At a shared bay most lines need not enter the last round's Map.
  const offset = pack.stops.length;
  const allowed = new Uint8Array(offset + pack.routes.length);
  const { begin, line } = index;
  function mark(stops, route) {
    allowed[offset + route] = 1;
    for (let i = 0; i < stops.length - 1; i++) allowed[stops[i]] = 1;
  }
  // The boarding index deliberately omits the last stop of each line.
  for (let route = 0; route < pack.routes.length; route++) {
    const stops = pack.routes[route].stops;
    if (stops[stops.length - 1] === target) mark(stops, route);
  }
  for (let k = begin[target]; k < begin[target + 1]; k++) {
    if (k > begin[target] && line[k - 1] === line[k]) continue;
    const stops = pack.routes[line[k]].stops;
    if (stops[stops.length - 1] !== target) mark(stops, line[k]);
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
  improved.forEach((arrival, stop) => {
    if (deadline != null && arrival.arrive + CHANGE_MINUTES >= deadline) return;
    from = stop;
    label = arrival;
    const old = frontier.get(from);
    if ((allowed ? allowed[from] : begin[from] !== begin[from + 1]) && (!old || label.arrive < old.arrive)) {
      frontier.set(from, label);
    }
    walk(from, visit);
  });
  return frontier;
}

function compareEntries(a, b) {
  return (a.depart ?? Infinity) - (b.depart ?? Infinity)
    || Number(a.estimated) - Number(b.estimated) || a.route - b.route || a.index - b.index;
}

export function createPlanner(pack) {
  const { stops, routes } = pack;
  const count = stops.length;
  const index = buildIndex(count, routes);
  index.use = stopUse(stops);
  const services = servicesFor(routes, stops);

  // Repeated checks at the same terminal usually have the same order.
  // Keep at most two lists of visit numbers, never rows or departure
  // times. Filters still see the original sequence, including loops.
  let recent, other;
  function board(stop, minute, accept) {
    if (!validStop(stop, count) || !validTime(minute) || index.use?.get(stop) === DROP_OFF_ONLY) return [];
    const start = index.begin[stop], size = index.begin[stop + 1] - start;
    const time = Math.ceil(minute);
    // Two 128-call boards at eight bytes per call need at most 2 KiB.
    const busy = !accept && size >= 16 && size <= 128;
    const candidate = recent?.stop === stop ? recent : other;
    const order = busy && candidate?.stop === stop ? candidate : null;
    const rows = [];
    let sorted = !!order;
    for (let i = 0; i < size; i++) {
      const route = order ? order.calls[2 * i] : index.line[start + i];
      const position = order ? order.calls[2 * i + 1] : index.position[start + i];
      if (accept && !accept(routes[route], position)) continue;
      const row = boardEntry(route, position, services[route], time);
      if (sorted && i && compareEntries(rows[i - 1], row) > 0) sorted = false;
      rows.push(row);
    }
    if (sorted) return rows;
    rows.sort(compareEntries);
    if (busy) {
      const calls = order?.calls || new Uint32Array(size * 2);
      for (let i = 0; i < size; i++) {
        calls[2 * i] = rows[i].route;
        calls[2 * i + 1] = rows[i].index;
      }
      if (recent?.stop !== stop) other = recent;
      recent = { stop, calls };
    }
    return rows;
  }

  function plan(from, to, minute, { maxTransfers = 2, transferArrival } = {}) {
    if (!validStop(from, count) || !validStop(to, count) || !validTime(minute) ||
        !Number.isInteger(maxTransfers) || maxTransfers < 0 || maxTransfers > 4) return empty('invalid');
    const continuing = transferArrival !== undefined;
    if (continuing && (!validTime(transferArrival) || transferArrival > minute)) return empty('invalid');
    const query = Math.ceil(minute);
    const seed = { arrive: continuing ? Math.ceil(transferArrival) : query };
    if (from === to) return itinerary(seed, services, query, routes, index);
    const use = index.use;
    if (use?.get(to) === PICKUP_ONLY || (continuing && use?.get(from) === PICKUP_ONLY)) return empty('unreachable');
    const times = maxTransfers || continuing ? new Uint16Array(count + Math.ceil(count / 16)) : null;
    if (times) times[from] = seed.arrive + 1;
    const best = { times, result: null, positions: column(routes.length, index.maxMark) };
    let frontier = new Map([[from, seed]]);
    if (continuing) {
      // Start at the confirmed exit, even if its original connection was
      // missed. One ordinary interchange tests all reachable bays using
      // the original walk time. The query clock still rules out past runs.
      index.walk ??= createWalkIndex(stops);
      frontier = interchange(frontier, best, index.walk, index);
    }
    let allowed;
    for (let round = 0; frontier.size && round <= maxTransfers; round++) {
      // Apply the handful of signed exceptions outside the route scan.
      // A confirmed exit may have walked to a different boarding bay.
      if (use) for (const [stop, role] of use) {
        if (role === DROP_OFF_ONLY) frontier.delete(stop);
      }
      const change = round || continuing ? CHANGE_MINUTES : 0;
      const improved = rideRound(pack, services, index, frontier, best, to, change, query, round === maxTransfers, allowed);
      if (round === maxTransfers) break;
      // Keep through rides intact. A pickup is reachable by foot but
      // cannot seed a walk or supply an earlier bus arrival at this bay.
      if (use) for (const [stop, role] of use) {
        if (role === PICKUP_ONLY && improved.delete(stop)) times[stop] = stop === from ? seed.arrive + 1 : 0;
      }
      if (!improved.size) break;
      index.walk ??= createWalkIndex(stops);
      // Small frontiers cost less to inspect directly.
      allowed = round + 1 === maxTransfers && improved.size >= 32
        ? finalPlatforms(pack, index, to) : null;
      frontier = interchange(improved, best, index.walk, index, allowed);
    }
    return itinerary(best.result, services, query, routes, index);
  }

  // Offsets are read-only by convention. Position, not stop ID, identifies a
  // visit to a platform that occurs more than once on a circular route.
  return { board, plan, offsets: route => services[route]?.elapsed };
}
