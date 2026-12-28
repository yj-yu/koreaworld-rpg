// Each activity owns one temporary marker on the map that lent it a pin.
// Keep the identity of a phone goal, even when another marker covers it.
const maps = new WeakMap();

export function releasePin(saved) {
  if (!saved) return;
  const { map, marker, previous, wasPhone } = saved, active = maps.get(map);
  if (!active?.delete(saved)) return;
  // A covered activity can finish first. Skip it when the next one ends.
  for (const other of active) if (other.previous === marker) {
    other.previous = previous;
    other.wasPhone = wasPhone;
  }
  if (map.dest === marker)
    map.dest = wasPhone && map.phoneGoal !== previous ? null : previous;
}

export function setPin(map, saved, marker, explicit = true) {
  if (saved && saved.map !== map) {
    releasePin(saved);
    // A copied map can carry this marker, but it did not lend the prior pin.
    if (map.dest === saved.marker) map.dest = null;
    saved = null;
  }
  if (!explicit && (saved || map.dest) && map.dest !== saved?.marker) {
    // Advance a covered tour without taking the map away from its owner.
    if (saved) Object.assign(saved.marker, marker);
    return saved;
  }
  releasePin(saved);
  let active = maps.get(map);
  if (!active) maps.set(map, active = new Set());
  const previous = map.dest || null;
  const state = { map, marker, previous, wasPhone: previous === map.phoneGoal };
  active.add(state);
  map.dest = marker;
  return state;
}
