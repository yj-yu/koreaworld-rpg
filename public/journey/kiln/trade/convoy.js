import { district, closing } from './district.js';
import { trace } from './round.js';

// Both carts can wait or unload in a square. A ferry or a single-track
// road, in either direction, admits just one cart at a time.
export function itinerary(map, route, delay) {
  if (!Number.isInteger(delay) || delay < 0 || delay > 4) return null;
  if (typeof route !== 'string' || !/^[1-8x]+0$/.test(route)) return null;
  const stops = Array.from(route.matchAll(/([1-8])x/g), match => Number(match[1]));
  const rack = stops.map(stop => map.stalls[stop].shape).reverse();
  const trip = trace(map, rack, 'w'.repeat(delay) + route);
  if (!trip?.state.done) return null;
  const slots = Array(closing).fill(null);
  trip.events.forEach((event, i) => {
    const end = trip.frames[i + 1].time;
    const at = trip.frames[i].at;
    for (let t = trip.frames[i].time; t < end; t++) {
      if (t < event.depart) slots[t] = { at, wait: true };
      else if (event.link) slots[t] = { at, to: event.link.to, kind: event.link.kind };
      else slots[t] = { at, sell: true };
    }
  });
  return { route, delay, stops, rack, trip, slots, finish: trip.state.time };
}

export function clashes(left, right) {
  const shared = [];
  left.slots.forEach((a, time) => {
    const b = right.slots[time];
    if (a?.to === undefined || b?.to === undefined) return;
    if ((a.at === b.at && a.to === b.to) || (a.at === b.to && a.to === b.at)) shared.push(time);
  });
  return shared;
}

export function course(weather, phase, month) {
  const plan = { weather: Array(month + 1).fill(weather), index: phase, offset: 0 };
  return district(plan, { month, finished: [3, 3, 3] });
}

// Ordered by increasing scheduling difficulty. An x marks a delivery
// at the preceding stop. Detours must preserve both promised deliveries.
export const rounds = [
  ['sun', 0, 0, ['25x6x0', '125x6x0', '175x6x0'], ['2357x1x0', '257x1x0', '6457x1x0']],
  ['rain', 1, 1, ['23x5x60', '123x5x60', '23x5x680'], ['254x6x0', '1254x6x0', '234x56x0']],
  ['sun', 0, 0, ['65x3x20', '65x3x210', '65x43x20'], ['6x81x0', '6x521x0', '6x81x20']],
  ['wind', 2, 2, ['23x57x80', '123x57x80', '23x457x80'], ['234x6x0', '1234x6x0', '234x56x0']],
  ['rain', 1, 1, ['1x25x60', '1x25x680', '1x75x60'], ['254x6x0', '1254x6x0', '234x56x0']],
  ['sun', 0, 0, ['64x321x0', '654x321x0', '864x321x0'], ['6x43x20', '6x53x20', '6x43x210']],
  ['snow', 0, 3, ['12x57x80', '2x17x80', '2x57x10'], ['254x6x0', '1254x6x0', '234x56x0']],
  ['sun', 0, 0, ['65x3x20', '65x3x210', '65x43x20'], ['6x52x0', '6x52x10', '6x812x0']],
  ['snow', 0, 3, ['65x3x20', '65x3x210', '865x3x20'], ['657x12x0', '687x12x0', '87x12x0']],
  ['sun', 0, 0, ['23x46x0', '23x56x0', '123x46x0'], ['234x5x60', '1234x5x60', '234x5x680']],
  ['rain', 1, 1, ['2x5x60', '12x5x60', '2x5x680'], ['254x6x0', '1254x6x0', '234x56x0']],
  ['rain', 1, 1, ['64x521x0', '64x521x80'], ['6x52x0', '6x52x10', '6x812x0']],
];

export function dispatch(index) {
  const [weather, phase, month, first, second] = rounds[index];
  const map = course(weather, phase, month);
  const choices = [first, second].map(routes => routes.map(route =>
    Array.from({ length: 5 }, (_, delay) => itinerary(map, route, delay))));
  const safe = [];
  function check(settings) {
    const [left, right] = choices.map((options, i) => {
      const [route, delay] = settings[i];
      return options[route][delay];
    });
    if (!left || !right) return null;
    const collisions = clashes(left, right);
    return {
      settings, carts: [left, right], collisions,
      finish: Math.max(left.finish, right.finish),
      delay: left.delay + right.delay,
    };
  }
  choices[0].forEach((a, i) => a.forEach((left, l) => {
    if (!left) return;
    choices[1].forEach((b, j) => b.forEach((right, r) => {
      if (!right) return;
      const attempt = check([[i, l], [j, r]]);
      if (!attempt.collisions.length) safe.push(attempt);
    }));
  }));
  safe.sort((a, b) => a.finish - b.finish || a.delay - b.delay);
  const target = safe[0];
  function stars(attempt) {
    if (!attempt || attempt.collisions.length) return 0;
    if (attempt.finish > target.finish) return 1;
    return attempt.delay === target.delay ? 3 : 2;
  }
  // Offer just one change toward the nearest optimal plan, retaining
  // as much of the player's existing solution as possible.
  function suggest(settings) {
    let best;
    for (const solution of safe) {
      if (stars(solution) < 3) break;
      const changes = [];
      solution.settings.forEach((pair, i) => pair.forEach((value, j) => {
        if (settings[i][j] !== value) changes.push({ i, j, value });
      }));
      if (!best || changes.length < best.length) best = changes;
    }
    return best[0];
  }
  return { map, choices, check, target, stars, suggest };
}
