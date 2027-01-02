// Route-scoped controls for the playable last-train panel.
// Keeping this separate from the journey plan prevents stale weekday/time
// choices from changing a newly selected via route after re-entry.
export const TIMED_UI_KEY = 'koop:rail-timed-ui:1';
export const TIMED_UI_VERSION = 1;
const days = new Set(['weekday', 'saturday', 'sunday']);
const text = value => typeof value === 'string' && value.length > 0 && value.length <= 1024;
const time = value => typeof value === 'string' && /^(?:[01]?\\d|2[0-3]):[0-5]\\d$/.test(value);
const valid = value => value && value.v === TIMED_UI_VERSION && text(value.routeKey) &&
  days.has(value.day) && time(value.now) && Number.isInteger(value.transferMinutes) &&
  value.transferMinutes >= 0 && value.transferMinutes <= 60 &&
  (value.selectedService === '' || text(value.selectedService));

export function saveTimedOptions(options, storage = globalThis.sessionStorage) {
  try {
    const next = { ...options, v: TIMED_UI_VERSION };
    if (!valid(next)) return false;
    const raw = JSON.stringify(next);
    if (raw.length > 2048) return false;
    storage.setItem(TIMED_UI_KEY, raw);
    return true;
  } catch { return false; }
}

export function readTimedOptions(storage = globalThis.sessionStorage, routeKey = '') {
  try {
    const raw = storage.getItem(TIMED_UI_KEY);
    if (!raw || raw.length > 2048) return null;
    const value = JSON.parse(raw);
    if (!valid(value) || (text(routeKey) && value.routeKey !== routeKey)) return null;
    return value;
  } catch { return null; }
}

export function clearTimedOptions(storage = globalThis.sessionStorage) {
  try { storage.removeItem(TIMED_UI_KEY); } catch {}
}
