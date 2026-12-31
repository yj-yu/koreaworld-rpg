/** Keep the selected occurrence of a stop when a leg boundary repeats its ID. */
export function routeStops({ stops, turn }, destination) {
  const kept = [];
  let at = 0;
  for (let i = 0; i < stops.length; i++) {
    if (!i || stops[i].id !== stops[i - 1].id) kept.push(stops[i]);
    if (i === turn) at = kept.length - 1;
  }
  return {
    stops: kept,
    to: at ? kept[at].name || destination : destination,
    ...(at > 0 && at < kept.length - 1 && { turn: at }),
  };
}

// A via stop may have the same name as the terminal. Only prefer the middle
// on a mirrored return trip to the same platform. Opposite sides can have
// different platform IDs, so compare names along the two legs.
export function terminalIndex(stops, name, key) {
  const target = key(name);
  const first = stops.findIndex(s => key(s.name) === target);
  const mid = (stops.length - 1) / 2;
  if (first <= 0 || first >= mid || !Number.isInteger(mid) || stops[mid].id !== stops[first].id) return first;
  for (let i = 0; i < mid; i++) {
    if (stops[i].name !== stops[stops.length - 1 - i].name) return first;
  }
  return mid;
}
