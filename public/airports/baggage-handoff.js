// Physical handoff targets for baggage recovery.
// The recovery record stores world coordinates, while this module chooses a
// reachable terminal landmark when a player reroutes a bag from the belt.
const distance = (a, b) => Math.hypot(a.d - b[0], a.k - b[1]);

const candidate = (view, kind) => (view?.spots || [])
  .filter(spot => spot && (spot.kind === kind || (kind === 'desk' && (spot.kind === 'counter' || spot.kind === 'drop'))) &&
    Number.isFinite(spot.d) && Number.isFinite(spot.k) && Math.abs(spot.y ?? 0) < 1)
  .sort((a, b) => (a.d - b.d) || (a.k - b.k));

/**
 * Resolve a saved location into an actual walkable point in the current hall.
 * A missing spot is expected for legacy/cached terminal views, so callers can
 * safely fall back to the original belt point.
 */
export function baggageHandoffPoint(location, view, fallback = null) {
  const base = Array.isArray(fallback) && fallback.length >= 2
    ? [Number(fallback[0]), Number(fallback[1])]
    : null;
  if (location === 'arrival-belt') return base;
  const desks = candidate(view, 'desk');
  if (!desks.length) return base;
  if (location === 'baggage-desk') {
    const spot = desks[0];
    return [spot.d, spot.k];
  }
  // Keep the alternate-terminal handoff visibly separate from the first desk
  // without inventing geometry: use the farthest staffed point in this hall.
  const anchor = base || [desks[0].d, desks[0].k];
  const spot = desks.reduce((best, item) =>
    !best || distance(item, anchor) > distance(best, anchor) ? item : best, null);
  return [spot.d, spot.k];
}

export function baggageHandoffDistance(location, view, fallback = null) {
  const point = baggageHandoffPoint(location, view, fallback);
  return point && Array.isArray(fallback) && fallback.length >= 2
    ? Math.hypot(point[0] - fallback[0], point[1] - fallback[1])
    : 0;
}
