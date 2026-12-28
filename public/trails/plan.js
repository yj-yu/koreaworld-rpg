import { rangeElevation } from './line.js';

export const MIN_RANGE_M = 50;

export function freshRange(lengthM, reverse = false) {
  return { loM: 0, hiM: lengthM, cursorM: 0, reverse };
}

export function changeRange(state, lengthM, action, value) {
  const { loM, hiM, cursorM, reverse } = state;
  const min = Math.min(MIN_RANGE_M, lengthM);
  switch (action) {
    case 'seek':
      return Number.isFinite(value) ? { ...state, cursorM: Math.max(0, Math.min(lengthM, Math.round(value))) } : state;
    case 'start':
      return hiM - cursorM < min ? state : { ...state, loM: cursorM };
    case 'end':
      return cursorM - loM < min ? state : { ...state, hiM: cursorM };
    case 'reverse':
      return { loM: lengthM - hiM, hiM: lengthM - loM,
        cursorM: lengthM - cursorM, reverse: !reverse };
    case 'reset':
      return freshRange(lengthM, reverse);
    default: return state;
  }
}

export function segmentPlan(section, range) {
  const { loM, hiM, reverse } = range;
  const { lengthM, profile } = section;
  const first = reverse ? lengthM - hiM : loM;
  const last = reverse ? lengthM - loM : hiM;
  const relief = rangeElevation(profile, first / lengthM, last / lengthM);
  if (relief && reverse) relief.delta *= -1;
  return { points: section.slice(first, last), lengthM: hiM - loM, relief,
    origin: section.at(reverse ? last : first), end: section.at(reverse ? first : last) };
}

export function estimateMinutes(lengthM, kmPerHour, breakMinutes = 0) {
  if (lengthM <= 0 || !(kmPerHour > 0) || !(breakMinutes >= 0)
      || !Number.isFinite(lengthM + kmPerHour + breakMinutes)) throw RangeError('Invalid pace');
  return Math.ceil(lengthM * .06 / kmPerHour) + breakMinutes;
}

const storageKey = 'seoulworld.trail-plans.v1';
export function savedPlans(routes, storage) {
  try {
    const raw = (storage ?? globalThis.localStorage).getItem(storageKey);
    if (!raw || raw.length > 8192) return [];
    const entries = JSON.parse(raw);
    if (!Array.isArray(entries)) return [];
    const seen = new Set();
    return entries.filter(p => {
      if (!p || seen.has(p.id)) return false;
      const route = routes.find(r => r.id === p.id);
      const leg = Number.isInteger(p.index) && route?.legs[p.index];
      if (!leg || p.key !== route.pages[leg[5]]) return false;
      if (typeof p.reverse !== 'boolean' || !Number.isInteger(p.loM) || !Number.isInteger(p.hiM)
          || p.loM < 0 || p.hiM > leg[0] || p.hiM - p.loM < Math.min(leg[0], MIN_RANGE_M)) return false;
      seen.add(p.id);
      return true;
    }).slice(0, 20);
  } catch { return []; }
}

export function storePlan(plans, route, index, range, storage) {
  const next = plans.filter(p => p.id !== route.id);
  if (range) {
    const { reverse, loM, hiM } = range;
    const key = route.pages[route.legs[index][5]];
    next.unshift({ id: route.id, key, index, reverse, loM, hiM });
  }
  // Only the selected course and its reading direction, never the player's location.
  const keep = next.slice(0, 20);
  (storage ?? globalThis.localStorage).setItem(storageKey, JSON.stringify(keep));
  return keep;
}
