// Inventory and borrowing requests are fictional. Only the map pins come
// from the public directory. Never turn an unlocated yearbook row into a stop.
export const REACH = 38;
const MIN_GAP = REACH * 2 + 4;
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const pin = row => row.x + ',' + row.z;

export const shifts = Object.freeze({
  exchange: { stops: 2, capacity: 1, pairs: [[0, 1], [1, 0]] },
  collection: { stops: 3, capacity: 2, pairs: [[0, 1], [0, 2], [1, 0], [2, 0]] },
  circuit: { stops: 4, capacity: 2, pairs: [[0, 1], [0, 3], [1, 2], [2, 0], [3, 2]] },
  festival: { stops: 5, capacity: 3, pairs: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4], [4, 0]] }
});

function valid(row) {
  return row && !row.yearbook && Number.isSafeInteger(row.x) && Number.isSafeInteger(row.z) &&
    typeof row.name === 'string' && row.name.length > 0;
}

// Stable identifier order matters when the reader moves or switches locale.
function compare(a, b) {
  return a.x - b.x || a.z - b.z;
}

export function serviceArea(rows, start, count) {
  if (!valid(start) || !Number.isInteger(count) || count < 2 || count > 5) return [];
  const home = rows.find(row => valid(row) && pin(row) === pin(start));
  if (!home) return [];
  const stops = [home];
  const sorted = rows.filter(valid).sort((a, b) =>
    distance(a, home) - distance(b, home) || compare(a, b));
  for (const next of sorted) {
    if (stops.every(other => distance(next, other) >= MIN_GAP)) stops.push(next);
    if (stops.length === count) return stops;
  }
  return [];
}

// Routes are selected by the player, not by the order of translated names.
// Request indices remain stable for a given stop set and shift.
export function dispatch(rows, start, mode) {
  if (typeof mode !== 'string' || !Object.hasOwn(shifts, mode)) return null;
  const spec = shifts[mode];
  const stops = serviceArea(rows, start, spec.stops);
  if (!stops.length) return null;
  const orders = spec.pairs.map(([from, to], index) => ({ index, from, to }));
  return {
    key: [mode, ...stops.map(pin)].join('/'),
    mode, stops, orders, capacity: spec.capacity,
    full: (1 << orders.length) - 1
  };
}

export function nearbyStop(route, position) {
  if (!Number.isFinite(position?.x) || !Number.isFinite(position?.z)) return -1;
  return route.stops.findIndex(stop => distance(stop, position) <= REACH);
}
