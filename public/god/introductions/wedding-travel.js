import { dist } from '../ripple.js';

export const ceremony = 13 * 60;
export const departure = ceremony - 75;
export const budget = 150;
export const envelopes = [30, 50, 70, 100];
export const vehicles = ['van', 'taxi', 'bus'];

// Minutes and thousands of game won. A single shuttle has to return,
// individual cabs and the ordinary bus can leave in parallel.
export function guestTrip(list, rides) {
  if (!Array.isArray(rides) || rides.length > list.pickups.length) return null;
  const remaining = new Set(list.pickups);
  const legs = [];
  const arrivals = new Map();
  const van = [];
  let fare = 0;
  let time = departure;
  let last = list.venue;
  for (const event of rides) {
    if (!Array.isArray(event) || event.length !== 2) return null;
    const [id, vehicle] = event;
    if (!remaining.delete(id) || !vehicles.includes(vehicle)) return null;
    const point = list.guests[id].place;
    const shared = vehicle === 'van';
    const metres = Math.round(dist(shared ? last : list.venue, point));
    const cost = shared ? (van.length ? 0 : 6) + Math.ceil(metres / 2000) :
      vehicle === 'bus' ? 0 : 4 + Math.ceil(metres / 750);
    const duration = shared ? 5 + Math.ceil(metres / 440) :
      vehicle === 'bus' ? 14 + Math.ceil(metres / 180) : 8 + Math.ceil(metres / 550);
    const start = shared ? time : departure;
    const end = start + duration;
    legs.push({ id, vehicle, metres, cost, start, end });
    if (shared) {
      van.push(id);
      time = end;
      last = point;
    } else arrivals.set(id, end);
    fare += cost;
  }
  if (van.length) {
    const metres = Math.round(dist(last, list.venue));
    const cost = Math.ceil(metres / 2000);
    const end = time + Math.ceil(metres / 440);
    legs.push({ vehicle: 'return', metres, cost, start: time, end });
    for (const id of van) arrivals.set(id, end);
    fare += cost;
  }
  const late = [...arrivals.keys()].filter(id => arrivals.get(id) > ceremony);
  const attending = list.guests.map(g => g.index).filter(id => !remaining.has(id) && !late.includes(id));
  return {
    remaining: [...remaining], arrivals, attending, late, fare, legs,
    finish: Math.max(departure, ...arrivals.values()),
  };
}

export function rankTrips(a, b, fastest) {
  return b.attending.length - a.attending.length ||
    (fastest ? a.finish - b.finish : a.fare - b.fare) || a.fare - b.fare || a.finish - b.finish;
}

// Independent rides commute. Enumerate every order for the van but
// visit only one ordering of the parallel rides for each assignment.
export function planGuests(list, envelope, prefix = [], fastest = false) {
  if (!envelopes.includes(envelope)) return null;
  let best = null;
  function visit(path, parallel) {
    const trip = guestTrip(list, path);
    if (!trip || trip.fare + envelope > budget) return;
    if (!trip.remaining.length) {
      if (!best || rankTrips(trip, best.trip, fastest) < 0) best = { path, trip };
      return;
    }
    for (const id of trip.remaining) {
      if (!parallel) visit([...path, [id, 'van']], false);
      if (id === trip.remaining[0]) {
        for (const mode of ['bus', 'taxi']) visit([...path, [id, mode]], true);
      }
    }
  }
  visit(prefix, false);
  return best;
}

export function transportHint(list, gift, rides, fastest) {
  const ideal = planGuests(list, gift, [], fastest);
  if (!ideal) return null;
  for (let i = rides.length; i >= 0; i--) {
    const option = planGuests(list, gift, rides.slice(0, i), fastest);
    if (option && rankTrips(option.trip, ideal.trip, fastest) === 0) {
      return { rewind: rides.length - i, move: option.path[i], result: option.trip };
    }
  }
  return null;
}
