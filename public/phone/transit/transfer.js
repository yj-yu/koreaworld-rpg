import { CHANGE_MINUTES } from '../../app-ext/regional-transit/planner.js';

// Recover exact minute boundaries such as 490 / 60 without rounding
// a genuine fraction of the preceding minute up to the next departure.
export function clockMinute(hours) {
  const value = hours * 60, nearest = Math.round(value);
  return (nearest / 60 === hours ? nearest : Math.floor(value)) % 1440;
}

// The world clock can be paused while a phone trip advances. Keep the
// local service day on the same axis across all legs, including midnight.
export function serviceMinute(start, now) {
  return start + (now - start % 1440 + 1440) % 1440;
}

export function nextBoarding(journey) {
  return journey.legs.find(leg => leg.type === 'bus');
}

export function transferReady(journey, actualArrival) {
  const walk = journey.legs[0];
  const walkTime = walk?.type === 'walk' ? walk.arrive - walk.depart : 0;
  return actualArrival + walkTime + CHANGE_MINUTES;
}

// Replan from the last confirmed exit. A frozen world clock cannot move
// back before the simulated arrival. The planner adds each bay's walk and
// buffer separately, including any walk already covered before a refresh.
export function departureContext(state, now) {
  // Only try the longer search after an explicit request. Preserve that
  // choice when rechecking a missed departure or resuming after an exit.
  const options = state.extended ? { maxTransfers: 4 } : undefined;
  if (!state.transfer) return { from: state.origin, minute: now, options };
  return {
    from: state.origin,
    minute: Math.max(state.arrival, serviceMinute(state.plannedAt, now)),
    options: { ...options, transferArrival: state.arrival }
  };
}

export function beginTransfer(state, arrival) {
  state.transfer = true;
  state.arrival = arrival;
  state.transferStop = nextBoarding(state.journey).from;
  state.ready = transferReady(state.journey, arrival);
  state.footpath = state.journey.legs[0].type === 'walk' ? state.journey.legs[0] : null;
}

function distanceSquared(x, z, stop) {
  return (x - stop.x * 10) ** 2 + (z - stop.z * 10) ** 2;
}

// Called when opening a plan or confirming a ride, never on the frame loop.
// Allow for GPS and shelter alignment jitter, while keeping opposite curbs
// distinct even if both would fit inside the ordinary boarding radius.
export function platformStatus(position, target, stops, previous) {
  // Shelter coordinates are in decimetres. Subtract on that grid so
  // a player exactly on the 40 m boundary can still board.
  const x = position.x * 10, z = position.z * 10;
  const distance2 = distanceSquared(x, z, target);
  if (distance2 > 400 ** 2) return 'far';
  if (distance2 <= 40 ** 2) return 'ready';
  const threshold = (Math.sqrt(distance2) - 40) ** 2;
  if (previous && previous !== target && distanceSquared(x, z, previous) < threshold) return 'cross';
  // Only stops inside the boarding radius could be closer. Skip the
  // rest before reading platform names across the whole service area.
  for (let i = 0; i < stops.length; i++) {
    const other = stops[i];
    if (other === target || Math.abs(other.x - position.x) > 40) continue;
    if (other.name === target.name && distanceSquared(x, z, other) < threshold) return 'cross';
  }
  return 'ready';
}
