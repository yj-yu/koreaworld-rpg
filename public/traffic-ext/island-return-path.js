// Save-safe port approach paths. A path is deliberately plain data so a
// browser refresh cannot retain a Three.js object or a stale collision handle.
const finite = n => Number.isFinite(Number(n));

export const WALK_SPEED_MPS = 1.25;

export function walkMinutes(meters, { speed = WALK_SPEED_MPS, terminalMinutes = 2 } = {}) {
  const distance = Math.max(0, Number(meters) || 0);
  const rate = Math.max(.25, Number(speed) || WALK_SPEED_MPS);
  return Math.ceil(distance / rate / 60 + Math.max(0, Number(terminalMinutes) || 0));
}

export function straightPortPath(from, to, options = {}) {
  if (!from || !to || !finite(from.x) || !finite(from.z) || !finite(to.x) || !finite(to.z)) return null;
  const meters = Math.hypot(Number(to.x) - Number(from.x), Number(to.z) - Number(from.z));
  return {
    kind: 'port-walk',
    from: { x: Number(from.x), z: Number(from.z) },
    to: { x: Number(to.x), z: Number(to.z) },
    meters: Math.round(meters * 10) / 10,
    minutes: walkMinutes(meters, options),
  };
}

export function nearestPortStop(port, stops = [], options = {}) {
  if (!port || !Array.isArray(stops)) return null;
  let best = null;
  for (const stop of stops) {
    const path = straightPortPath(port, stop, options);
    if (path && (!best || path.meters < best.path.meters)) best = { stop, path };
  }
  return best;
}

export function pathValid(path) {
  return !!path && path.kind === 'port-walk' && finite(path.meters) && path.meters >= 0 &&
    Number.isInteger(path.minutes) && path.minutes >= 0 &&
    finite(path.from?.x) && finite(path.from?.z) && finite(path.to?.x) && finite(path.to?.z);
}
