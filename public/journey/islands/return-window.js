// Travel times are the game's illustrative minutes only. The player's
// fast travel clock and the physical harbour ships are independent.
import { piers } from './piers.js';
import { onShore } from './southern-shores.js';
import { meetingDistance, edges, itineraries, leg, nearest, lastDeparture } from './network.js';
import { prepare, remaining } from './connections.js';

const DAY = 1440;
const CHANGE = 15;
const validMinute = n => Number.isInteger(n) && n >= 0 && n < DAY;

// Drop the crossing duration before looking up the last departure.
export function before(line, deadline) {
  if (!line || !validMinute(deadline)) return null;
  return lastDeparture(line, deadline - line.minutes);
}

// A last boat in isolation can be useless if the onward sailing left
// earlier. A later feasible exit at a transfer always dominates an earlier
// one. Keep the latest feasible route, even when it differs from the
// fastest route starting now. Land links need the same change allowance.
export function lastConnection(from, to, deadline = DAY - 1, exitOnly = false) {
  if (!Object.hasOwn(piers, from) || !Object.hasOwn(piers, to) ||
      !validMinute(deadline) || from === to) return null;
  const final = new Set();
  const best = new Map([[to, { start: deadline, legs: [] }]]);
  while (true) {
    let pier, route;
    for (const [id, candidate] of best) {
      if (route && candidate.start <= route.start) continue;
      pier = id;
      route = candidate;
    }
    if (!route) return null;
    if (pier === from) return { from, to, ...route };
    // Settled ports cannot improve again. The map holds only the
    // pending routes, in discovery order for equal departure times.
    best.delete(pier);
    final.add(pier);
    const limit = route.start - (route.legs.length ? CHANGE : 0);
    for (const edge of edges(pier)) {
      if (final.has(edge.to) || (exitOnly && !piers[edge.to].island)) continue;
      const inbound = leg(edge.to, pier);
      const slot = before(inbound, limit);
      if (!slot) continue;
      const prior = best.get(edge.to);
      if (prior && prior.start >= slot.start) continue;
      best.set(edge.to, {
        start: slot.start, end: route.end ?? slot.end,
        legs: [{ ...inbound, ...slot }, ...route.legs],
      });
    }
  }
}

// Suggestions for a day out never change the player's clock or book.
// Include the exact reverse of the saved route if that is the only path,
// and allow other known connections when they save a night on the island.
export function visitWindow(outbound, stay, origin) {
  if (!outbound?.legs?.length || !Number.isInteger(stay) || stay < CHANGE ||
      !Number.isInteger(outbound.end) || outbound.end < 0) return null;
  const from = outbound.to, to = origin ?? outbound.legs[0].from;
  if (!Object.hasOwn(piers, to)) return null;
  const ready = outbound.end + stay;
  const [back] = itineraries(from, ready, { target: to });
  if (!back) return null;
  // Shortening a long stay can still rescue a day trip, but the last
  // departure must leave room for even the shortest selectable visit.
  const earliest = outbound.end + CHANGE;
  const candidate = earliest < DAY ? lastConnection(from, to) : null;
  const last = candidate && candidate.start >= earliest ? candidate : null;
  const spare = last ? last.start - ready : null;
  return { ready, back, last, spare, sameDay: back.end < DAY };
}

// The pier can be at one end of a long island. Its recovery circle then
// extends onto other shores, including the approach road to Sammok.
// Offsets in game metres from the pier, east and south positive. Bounds
// enclose the connected 40 m WorldCover cells plus a shoreline margin.
const recoveryBounds = {
  jangbong: [-6900, 250, -3400, 1150],
  deok: [-6800, 700, -5200, 2400],
  janggo: [-800, 1550, -1950, 750],
  ui: [-4850, 750, -1200, 3250],
};

// Departure from the nearest local meeting point. Recovery radii can
// overlap. Prefer the physically nearest eligible pier, as rescue does.
export function localPier(pos, here = nearest(pos)) {
  if (here) return piers[here.id].island ? here : null;
  let chosen = null;
  for (const [id, p] of Object.entries(piers)) {
    if (!p.island) continue;
    const metres = meetingDistance(pos, p);
    if (metres > p.radius || (chosen && chosen.metres <= metres)) continue;
    const bounds = recoveryBounds[id];
    if (!onShore(id, pos)) continue;
    if (bounds) {
      const x = (pos.lon - p.lon) * 88237.38;
      const z = (p.lat - pos.lat) * 110950;
      if (x < bounds[0] || x > bounds[1] || z < bounds[2] || z > bounds[3]) continue;
      // The east end of Deokjeok faces a separate shore to the south.
      if (id === 'deok' && z > 460 && x > -200) continue;
    }
    chosen = { id, metres };
  }
  return chosen;
}

export function mainlandOptions(origin, time, home) {
  if (!piers[origin]?.island || !validMinute(time)) return [];
  // Do not send a stranded traveller back out to sea after reaching the
  // first road-connected port. These are exits, not island-hopping trips.
  return itineraries(origin, time, { exitOnly: true })
    .filter(q => !piers[q.to].island)
    .map(q => {
      // A journey that already misses midnight cannot have a later
      // same-day connection, since service is FIFO.
      const deadline = q.end < DAY ? lastConnection(origin, q.to, DAY - 1, true) : null;
      const last = deadline && deadline.start >= time ? deadline : null;
      return { ...q, home: q.to === home, last };
    });
}

// A route chosen after the clock changes must be recomputed before
// writing. A later departure on the same path still uses the normal
// boarding, weather, proximity and landing checks in the book.
export function matchingExit(snapshot, time) {
  if (!snapshot?.legs?.length || !validMinute(time)) return null;
  const plan = prepare(snapshot);
  const now = remaining(plan, time);
  if (!now || piers[now.to].island) return null;
  return now.legs.every((e, i) => e.land || (e.start === snapshot.legs[i].start &&
    e.end === snapshot.legs[i].end)) ? plan : null;
}
