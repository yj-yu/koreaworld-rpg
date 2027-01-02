import {
  DAY,
  planTimedConnections,
  recoverTimedConnections,
  routeFingerprint,
} from '../../../journey/rail-connection-core.js';

export const LAST_TRAIN_KEY = 'koop:regional-last-train:2';
const MAX_BYTES = 8192;
const text = x => typeof x === 'string' && x.length > 0 && x.length <= 256;

function station(value) {
  if (!Array.isArray(value) || !text(value[0]) || !Number.isFinite(value[1]) || !Number.isFinite(value[2])) return null;
  return { name: value[0], x: value[1], z: value[2] };
}

const knownMinutes = new Map([
  ['봉양>제천', 18], ['제천>봉양', 18], ['봉양>충주', 44],
  ['충주>봉양', 44], ['충주>제천', 62], ['제천>충주', 62],
  ['원주>제천', 57], ['제천>원주', 57],
]);
function seconds(a, b) {
  return (knownMinutes.get(a[0] + '>' + b[0]) || Math.max(12, Math.round(Math.hypot(a[1] - b[1], a[2] - b[2]) / 180))) * 60;
}

export function timedRoute(from, to, via = null) {
  const a = station(from), b = station(to), v = via ? station(via) : null;
  if (!a || !b || a.name === b.name || v && (v.name === a.name || v.name === b.name)) return null;
  const leg = (start, end, id) => ({
    from: { name: start.name, x: start.x, z: start.z },
    to: { name: end.name, x: end.x, z: end.z },
    line: { id, name: '지역 열차' },
    seconds: seconds([start.name, start.x, start.z], [end.name, end.x, end.z]),
  });
  const legs = v
    ? [leg(a, v, 'regional-' + a.name + '-' + v.name), leg(v, b, 'regional-' + v.name + '-' + b.name)]
    : [leg(a, b, 'regional-' + a.name + '-' + b.name)];
  return { start: a, end: b, via: v, legs };
}

export function planLastTrain(from, to, options = {}, via = null) {
  const route = timedRoute(from, to, via);
  if (!route) return { route: null, result: null };
  return {
    route,
    result: planTimedConnections(route, {
      day: options.day || DAY.WEEKDAY,
      now: options.now || '23:00',
      transferMinutes: Number.isFinite(options.transferMinutes) ? options.transferMinutes : 8,
      departureOverrides: options.departureOverrides,
    }),
  };
}

export function routeKey(from, to, via = null) {
  return routeFingerprint(timedRoute(from, to, via));
}

export function saveLastTrainPlan(value, storage = globalThis.sessionStorage) {
  try {
    if (!value) storage.removeItem(LAST_TRAIN_KEY);
    else {
      const raw = JSON.stringify(value);
      if (raw.length > MAX_BYTES || !value.routeKey || !value.result) return false;
      storage.setItem(LAST_TRAIN_KEY, raw);
    }
    return true;
  } catch { return false; }
}

export function readLastTrainPlan(from, to, via = null, storage = globalThis.sessionStorage) {
  try {
    const value = JSON.parse(storage.getItem(LAST_TRAIN_KEY) || 'null');
    return value && value.routeKey === routeKey(from, to, via) ? value : null;
  } catch { return null; }
}

export function recoverLastTrain(route, failedAt, previous, alternative, options) {
  return recoverTimedConnections(route, failedAt, previous, alternative, options);
}

export { DAY };
