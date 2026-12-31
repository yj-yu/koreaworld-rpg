import { latestOrigin, originEstimated } from './planner-time.js';

// Search only the boarding calls at one curb. Keep the municipal service
// owner used by saved journeys, and compare each source of uncertainty
// separately. A measured departure with estimated travel is still valuable.
function replacement(leg, window, routes, services, index, query) {
  const { from, to, earliest, deadline, latestBoard, extra, fixedArrival } = window;
  if (from === to) return;
  const old = services[leg.route], line = routes[leg.route];
  const measured = !originEstimated(old, leg.depart - old.elapsed[leg.start]);
  const limit = leg.arrive - leg.depart + extra;
  let best;
  for (let k = index.begin[from]; k < index.begin[from + 1]; k++) {
    const route = index.line[k], start = index.position[k];
    const candidate = routes[route], service = services[route];
    if (candidate.areaId !== line.areaId || (candidate.orderEstimated && !line.orderEstimated)
      || (service.travelEstimated && !old.travelEstimated)) continue;
    const offsets = service.elapsed;
    for (let end = start + 1; end < candidate.stops.length; end++) {
      const duration = offsets[end] - offsets[start];
      if (duration > limit || earliest + duration > deadline) break;
      if (candidate.stops[end] !== to) continue;
      const origin = latestOrigin(service, end, Math.min(deadline, latestBoard + duration), query);
      const depart = origin + offsets[start], arrive = origin + offsets[end];
      if (depart < earliest || depart >= query + 1440) continue;
      // An onward substitution must preserve the next connection exactly.
      // A feeder must not increase time spent waiting on the platform.
      if (fixedArrival ? arrive !== deadline : arrive < leg.arrive) continue;
      if (best && depart <= best.depart) continue;
      const inferred = originEstimated(service, origin);
      if (measured && inferred) continue;
      best = { type: 'bus', route, start, end, from, to, depart, arrive,
        estimated: inferred || service.travelEstimated };
    }
  }
  return best;
}

// The earliest arrival at a curb may be on foot. A different line arriving
// slightly later can still make the connection without crossing the road.
// Work from the destination back, preserving the endpoint of each suffix.
// No extra graph search, retained timetable or work on direct journeys.
export function refineWalks(legs, routes, services, index, query, change) {
  for (let i = legs.length - 2; i >= 0; i--) {
    const walk = legs[i];
    if (walk.type !== 'walk') continue;
    const first = legs[i - 1], next = legs[i + 1];
    // Shared municipal boundaries carry separate shelter and save identities.
    if (first && routes[first.route].areaId !== routes[next.route].areaId) continue;
    const minutes = walk.arrive - walk.depart;
    if (first && !index.use?.has(walk.to)) {
      const feeder = replacement(first, {
        from: first.from, to: walk.to, earliest: first.depart, deadline: next.depart - change,
        // Only the initial departure can move without shifting a wait upstream.
        latestBoard: i === 1 ? query + 1439 : first.depart, extra: minutes, fixedArrival: false
      }, routes, services, index, query);
      if (feeder) {
        legs.splice(i - 1, 2, feeder);
        continue;
      }
    }

    // A saved exit can precede the query clock. Never send the passenger
    // to a departure that has already passed, even if the buffer fits.
    const ready = Math.max(query, walk.depart + change);
    const onward = !index.use?.has(walk.from) && replacement(next, {
      from: walk.from, to: next.to, earliest: ready, deadline: next.arrive,
      latestBoard: next.depart, extra: minutes, fixedArrival: true
    }, routes, services, index, query);
    if (onward) legs.splice(i, 2, onward);
    else shorten(first, walk, next, routes, services, index, change, query);
  }
}

// When a walk is unavoidable, staying on the first bus for one more
// stop or catching the second one a stop earlier can shorten it. Reuse
// the search grid so worker coordinates, shifted shelters and rounding
// agree with routing. A shorter walk must still leave the full buffer.
function shorten(first, walk, next, routes, services, index, change, query) {
  if (!walk.meters) return;
  const links = new Map();
  function remember(stop, meters, minutes) {
    if (meters < walk.meters && !index.use?.has(stop)) links.set(stop, { meters, minutes });
  }
  if (first) {
    const stops = routes[first.route].stops;
    const elapsed = services[first.route].elapsed;
    const origin = first.arrive - elapsed[first.end];
    if (first.end + 1 < stops.length) index.walk(walk.to, remember);
    for (let end = first.end + 1; links.size && end < stops.length; end++) {
      const arrive = origin + elapsed[end];
      if (arrive + 1 + change > next.depart) break;
      const to = stops[end], link = links.get(to);
      if (!link || link.meters >= walk.meters || to === first.from || to === next.to) continue;
      if (arrive + link.minutes + change > next.depart) continue;
      Object.assign(first, { end, to, arrive });
      Object.assign(walk, { from: to, meters: link.meters, depart: arrive, arrive: arrive + link.minutes });
    }
  }
  if (!next.start || !walk.meters) return;
  links.clear();
  index.walk(walk.from, remember);
  const stops = routes[next.route].stops;
  const elapsed = services[next.route].elapsed;
  const origin = next.depart - elapsed[next.start];
  for (let start = next.start - 1; links.size && start >= 0; start--) {
    const depart = origin + elapsed[start];
    if (depart < query || depart < walk.depart + 1 + change) break;
    const from = stops[start], link = links.get(from);
    if (!link || link.meters >= walk.meters || from === next.to || from === first?.from) continue;
    if (walk.depart + link.minutes + change > depart) continue;
    Object.assign(next, { start, from, depart });
    Object.assign(walk, { to: from, meters: link.meters, arrive: walk.depart + link.minutes });
  }
}
