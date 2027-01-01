// Durable, bounded state for a timed regional rail plan or a recoverable missed connection.
// A route fingerprint prevents a saved Bongyang plan from appearing after the player changes via-station.
export const TIMED_KEY = 'koop:rail-timed-plan:1';
export const TIMED_STATE_VERSION = 2;
const text = value => typeof value === 'string' && value.length > 0 && value.length <= 1024;
const legValid = x => x && Number.isInteger(x.depart) && Number.isInteger(x.arrive) && x.arrive >= x.depart &&
  text(x.from) && text(x.to) && text(x.service);
const valid = v => v && (v.ok === true || v.ok === false) && Array.isArray(v.legs) && v.legs.length <= 32 &&
  v.legs.every(legValid) && (!('routeKey' in v) || text(v.routeKey)) &&
  (v.ok === true || (Number.isInteger(v.failedAt) && Array.isArray(v.alternatives) && v.alternatives.length <= 8));

function withRoute(plan, routeKey) {
  if (!plan) return null;
  const next = { ...plan, v: TIMED_STATE_VERSION };
  if (text(routeKey)) next.routeKey = routeKey;
  return next;
}

export function saveTimedPlan(plan, storage = globalThis.sessionStorage, routeKey = '') {
  try {
    if (!plan) storage.removeItem(TIMED_KEY);
    else {
      const next = withRoute(plan, routeKey || plan.routeKey);
      if (!valid(next)) return false;
      const raw = JSON.stringify(next);
      if (raw.length > 8192) return false;
      storage.setItem(TIMED_KEY, raw);
    }
    return true;
  } catch { return false; }
}

export function readTimedPlan(storage = globalThis.sessionStorage, routeKey = '') {
  try {
    const raw = storage.getItem(TIMED_KEY);
    if (!raw || raw.length > 8192) return null;
    const plan = JSON.parse(raw);
    if (!valid(plan) || (text(routeKey) && plan.routeKey !== routeKey)) return null;
    return plan;
  } catch { return null; }
}

export function clearTimedPlan(storage = globalThis.sessionStorage) {
  try { storage.removeItem(TIMED_KEY); } catch {}
}
