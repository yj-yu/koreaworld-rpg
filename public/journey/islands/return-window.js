// Travel times are the game's illustrative minutes only. The player's
// fast travel clock and the physical harbour ships are independent.
import { piers } from './piers.js';
import { distance, edges, itineraries, leg, nearest, next } from './network.js';
import { prepare, remaining } from './connections.js';

const DAY = 1440;
const CHANGE = 15;
const validMinute = n => Number.isInteger(n) && n >= 0 && n < DAY;

// Work backwards from a deadline. Query next() for both endpoints of
// today's service so there is only one definition of its operating hours.
export function before(line, deadline) {
  if (!line || !validMinute(deadline)) return null;
  const latest = deadline - line.minutes;
  if (latest < 0) return null;
  if (line.land) return next(line, latest);
  const first = next(line, 0);
  if (first.start > latest) return null;
  let slot = first;
  while (true) {
    const later = next(line, slot.start + 1);
    if (later.start > latest || later.start <= slot.start) return slot;
    slot = later;
  }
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
      if (final.has(id) || (route && candidate.start <= route.start)) continue;
      pier = id;
      route = candidate;
    }
    if (!route) return null;
    if (pier === from) return { from, to, ...route };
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
export function visitWindow(outbound, stay) {
  if (!outbound?.legs?.length || !Number.isInteger(stay) || stay < CHANGE ||
      !Number.isInteger(outbound.end) || outbound.end < 0) return null;
  const from = outbound.to, to = outbound.legs[0].from;
  const ready = outbound.end + stay;
  const back = itineraries(from, ready).find(row => row.to === to);
  if (!back) return null;
  const last = lastConnection(from, to);
  const spare = last ? last.start - ready : null;
  return { ready, back, last, spare, sameDay: back.end < DAY };
}

// Departure from the nearest local meeting point. Recovery radii can
// overlap. Prefer the physically nearest eligible pier, as rescue does.
export function localPier(pos) {
  const here = nearest(pos);
  if (here && !piers[here.id].island) return null;
  let chosen = null;
  for (const [id, p] of Object.entries(piers)) {
    if (!p.island) continue;
    const metres = distance(pos, p);
    if (metres > p.radius || (chosen && chosen.metres <= metres)) continue;
    chosen = { id, metres };
  }
  return chosen;
}

export function mainlandOptions(origin, time, home) {
  if (!piers[origin]?.island || !validMinute(time)) return [];
  // Do not send a stranded traveller back out to sea after reaching the
  // first road-connected port. These are exits, not island-hopping trips.
  return itineraries(origin, time)
    .filter(q => !piers[q.to].island && q.legs.every(e => piers[e.from].island))
    .map(q => {
      const deadline = lastConnection(origin, q.to, DAY - 1, true);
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
