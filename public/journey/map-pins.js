// See docs/REGIONAL-PASS.md
const maps = new WeakMap();

export function releasePin(saved) {
  if (!saved) return;
  const { map, marker, previous, wasPhone } = saved, active = maps.get(map);
  if (!active?.delete(saved)) return;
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
    if (map.dest === saved.marker) map.dest = null;
    saved = null;
  }
  if (!explicit && (saved || map.dest) && map.dest !== saved?.marker) {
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
