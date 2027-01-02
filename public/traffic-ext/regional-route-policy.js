// Normalize regional construction controls at the route-worker boundary.
// Legacy feeds describe map edges; newer feeds may also provide the snapped
// streetGraph node pair as nodeTurns/junctionTurns. Both are temporary and
// compile to the same blocked transition set consumed by findWay.
import { PAIR } from './turn-rules/resolve.js';

const pairOf = pair => {
  if (Array.isArray(pair)) return pair;
  if (pair && typeof pair === 'object') {
    return [pair.from ?? pair.in ?? pair.incoming, pair.to ?? pair.out ?? pair.outgoing];
  }
  return pair;
};

const addPair = (set, pair) => {
  const normalized = pairOf(pair);
  if (Array.isArray(normalized) && normalized.length === 2 &&
      Number.isFinite(normalized[0]) && Number.isFinite(normalized[1])) {
    set.add(normalized[0] * PAIR + normalized[1]);
  } else if (typeof normalized === 'number' && Number.isFinite(normalized)) {
    set.add(normalized);
  }
};

const pairsFrom = (control, names) => names.flatMap(name => {
  const value = control?.[name];
  return Array.isArray(value) ? value : value == null ? [] : [value];
});

/**
 * Compile only the active controls already selected by the live guidance
 * snapshot. Scheduled controls never reach this function and therefore cannot
 * affect routing early.
 */
export function compileRegionalRoutePolicy(controls = []) {
  const blockedTurns = new Set();
  const controlIds = [];
  for (const control of controls || []) {
    if (!control) continue;
    for (const pair of pairsFrom(control, ['turns', 'turnPairs', 'nodeTurns', 'junctionTurns'])) {
      addPair(blockedTurns, pair);
    }
    if (control.id != null) controlIds.push(control.id);
  }
  return { blockedTurns, controlIds };
}

export function controlTransitionKey(from, to) {
  return from * PAIR + to;
}
