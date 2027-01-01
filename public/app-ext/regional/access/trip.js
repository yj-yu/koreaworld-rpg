import { appendStop, copyStop, MAX_STOPS, measure } from './plan.js';

// A pinned route is just a few local destination rows. Rebuild each row
// so neither UI markup, previews nor timetable pages can become reachable.
export function snapshot(stops) {
  if (!Array.isArray(stops) || !stops.length || stops.length > MAX_STOPS) throw Error('Invalid trip');
  return stops.reduce(appendStop, []);
}

export function moveStop(stops, index, step) {
  if (!Number.isInteger(index) || index < 0 || index >= stops.length ||
      ![-1, 0, 1].includes(step) || index + step < 0 || index + step >= stops.length ||
      (!step && stops.length === 1)) throw Error('Invalid trip edit');
  const next = stops.slice();
  const [row] = next.splice(index, 1);
  if (step) next.splice(index + step, 0, row);
  return next;
}

// Keep the two endpoints. At most three intermediate visits can move,
// so all six permutations fit without an external routing service.
export function shorterTrip(stops) {
  if (stops.length < 4 || stops.length > MAX_STOPS) return;
  const first = stops[0], last = stops.at(-1);
  const route = [first], middle = stops.slice(1, -1);
  const original = measure(stops).sum;
  let shortest = original, best;
  function visit(used) {
    if (route.length === stops.length - 1) {
      const choice = [...route, last];
      const distance = measure(choice).sum;
      if (distance < shortest) {
        best = choice;
        shortest = distance;
      }
      return;
    }
    for (let i = 0; i < middle.length; i++) {
      if (used & (1 << i)) continue;
      route.push(middle[i]);
      visit(used | (1 << i));
      route.pop();
    }
  }
  visit(0);
  return original - shortest > 0.5 ? best : undefined;
}

export function additions(kept, rows) {
  if (!kept || kept.length >= MAX_STOPS || !Array.isArray(rows) || rows.length > 14) return [];
  const result = [];
  for (const item of rows) {
    const row = copyStop(item);
    try {
      appendStop(kept, row);
      result.push(row);
    } catch {
      // Already included, including a station with another district subtitle.
    }
  }
  return result;
}
