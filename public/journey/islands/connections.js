// Keep the player's choice of piers across body changes, reloads and
// overnight transfers. Times are always recalculated from the current clock.
import { piers } from './piers.js';
import { leg, next, meetingDistance, lastDeparture } from './network.js';

// The route graph and its set of pier IDs stay fixed for this module's lifetime.
const pierIds = Object.keys(piers);

export function validPlan(plan) {
  const stops = plan?.stops;
  return Array.isArray(stops) && stops.length >= 2 && stops.length <= pierIds.length
    && Number.isInteger(plan.index) && plan.index >= 0 && plan.index < stops.length - 1
    && new Set(stops).size === stops.length
    && stops.every((id, i) => typeof id === 'string' && Object.hasOwn(piers, id)
      && (i === 0 || !!leg(stops[i - 1], id)));
}

export function remaining(plan, time) {
  if (!validPlan(plan) || !Number.isFinite(time)) return null;
  const { stops, index } = plan;
  const legs = [];
  let ready = time;
  for (let i = index; i + 1 < stops.length; i++) {
    const line = leg(stops[i], stops[i + 1]);
    const slot = next(line, ready);
    legs.push({ ...line, ...slot });
    ready = slot.end + 15;
  }
  return { from: stops[index], to: stops.at(-1), end: legs.at(-1).end, legs };
}

export function prepare(trip) {
  return { stops: [trip.legs[0].from, ...trip.legs.map(e => e.to)], index: 0 };
}

export function follows(plan, from, to) {
  return validPlan(plan) && plan.stops[plan.index] === from && plan.stops[plan.index + 1] === to;
}

export function advance(plan, trip) {
  if (!follows(plan, trip.from, trip.to)) return null;
  if (plan.index + 2 === plan.stops.length) return null;
  return { ...plan, index: plan.index + 1 };
}

// Offer a way back along the same calls, including intermediate road links.
// Only completed itineraries enter the history. A direct boarding without
// a saved plan still has a useful one-leg return.
export function returnPlan(plan, trip) {
  const stops = follows(plan, trip.from, trip.to)
    ? plan.stops.slice(0, plan.index + 2)
    : [trip.from, trip.to];
  return { stops: stops.reverse(), index: 0 };
}

export function fromHere(id, plan) {
  if (!validPlan(plan)) return null;
  const start = plan.stops.indexOf(id);
  if (start < 0 || start === plan.stops.length - 1) return null;
  return { stops: plan.stops.slice(start), index: 0 };
}

export function nearby(pos) {
  const results = [];
  for (const id of pierIds) {
    const metres = meetingDistance(pos, piers[id]);
    if (Number.isFinite(metres)) results.push({ id, metres });
  }
  return results.sort((a, b) => a.metres - b.metres);
}

// Quay geometry belongs to the scene loader. Only use a counter if it is
// currently attached and its world transform is ready. Never fetch a quay.
export function counterLocation(game, port) {
  const q = port?.quay?.pl;
  const at = port?.quay?.at?.counter;
  const o = game?.manifest?.origin;
  if (!q || !at || !o || !(o.kz > 0 && o.kx > 0)) return null;
  const x = q.x + q.s * at[2] + q.c * at[0];
  const z = q.z + q.c * at[2] - q.s * at[0];
  const lat = o.lat - z / o.kz, lon = o.lon + x / o.kx;
  return Number.isFinite(lat + lon) ? { lat, lon } : null;
}

export function displayTime(n) {
  const time = String(Math.floor(n / 60) % 24).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  return (n >= 1440 ? '+' + Math.floor(n / 1440) + ' ' : '') + time;
}

// Earliest departure and last return that gets under way this calendar day.
// These are estimates of the game clock, never live port instructions.
export function dayReturn(outbound) {
  if (outbound.land || outbound.end >= 1440) return null;
  const line = leg(outbound.to, outbound.from);
  const first = next(line, outbound.end + 15);
  if (first.start >= 1440) return null;
  const last = lastDeparture(line, 1439);
  return { first, last, stay: last.start - outbound.end };
}
