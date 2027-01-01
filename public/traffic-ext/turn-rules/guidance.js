// Deterministic vehicle guidance for a regional junction.
// The loader owns the live restriction set; this module only ranks the exits it is given.
// A caller may pass temporary closures (for example a road works detour) as a Set or callback.
import { PAIR } from './resolve.js';

const open = e => e && !e.dead && !e.cf;
const keyOf = (a, b) => a.id * PAIR + b.id;
const rightness = (a, b) => b.dx0 * -a.dz1 + b.dz0 * a.dx1;
const continuation = (a, b) => a.dx1 * b.dx0 + a.dz1 * b.dz0;

function closed(key, restrictions, temporary) {
  const byTemporary = typeof temporary === 'function' ? temporary(key) : temporary?.has?.(key);
  return !!(restrictions?.has?.(key) || byTemporary);
}

// Return legal exits in stable order. The input is not mutated, and an empty result
// means that the caller must stop or use its own map-level reroute; it never means
// "pick the first forbidden road".
export function guideTurn(arriving, exits, restrictions, {
  temporary = null,
  allowUTurn = false,
  preferStraight = true,
} = {}) {
  if (!open(arriving)) return { status: 'no-arrival', exits: [], blocked: [], fallback: false };
  const blocked = [], legal = [];
  for (const exit of exits || []) {
    if (!open(exit) || exit.u !== arriving.v) continue;
    const key = keyOf(arriving, exit);
    if (closed(key, restrictions, temporary)) { blocked.push(exit); continue; }
    const dot = continuation(arriving, exit), turn = rightness(arriving, exit);
    const uTurn = dot < -.8 && exit.v === arriving.u;
    if (uTurn && !allowUTurn) { blocked.push(exit); continue; }
    const kind = uTurn ? 'u-turn' : Math.abs(turn) < .4 ? 'straight' : turn > 0 ? 'right' : 'left';
    // Straight continuation wins, then the least disruptive turn, then edge id.
    const score = (preferStraight && kind === 'straight' ? 0 : 1) + (uTurn ? 10 : Math.abs(turn));
    legal.push({ exit, key, kind, score });
  }
  legal.sort((a, b) => a.score - b.score || a.exit.id - b.exit.id);
  return { status: legal.length ? 'ok' : 'closed', exits: legal.map(x => x.exit), blocked, fallback: false };
}

// Convenience form used by the regional pack loader. It keeps temporary closures
// separate from surveyed OSM restrictions, so a later tile refresh cannot erase them.
export function createTurnGuide(graph) {
  return (arriving, exits, options) => guideTurn(arriving, exits, graph?.tb, options);
}
