import { LIMITS, RADII } from './itinerary-core.js';
import { ALL } from './itinerary-stops.js';

const DAY = 86400000, OFFSET = 9 * 3600000;
export const STORAGE_KEY = 'seoulworld-rpg:day-trip:1';
export const localDay = (now = Date.now()) => Math.floor((now + OFFSET) / DAY);
export const midnight = day => day * DAY - OFFSET;
export const dayLabel = day => new Date(day * DAY).toISOString().slice(5, 10);

// Store a single explicit pin, never the catalogue, translated names or rewards.
// The projected starting point is a game position. A city origin uses its stable ID.
export function snapshot(plan, route) {
  const { city, origin: { x, z }, radius, limit, mask, day } = plan;
  return JSON.stringify({ city, x, z, radius, limit, mask, day, keys: route.legs.map(leg => leg.stop.key) });
}

export function readPin(origins, today, storage) {
  try {
    const raw = (storage || globalThis.sessionStorage).getItem(STORAGE_KEY);
    if (!raw || raw.length > 1024) return null;
    const { city, x, z, radius, limit, mask, day, keys } = JSON.parse(raw);
    if (typeof city !== 'string' || (city && !origins.has(city))) return null;
    if (!Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x) > 1e6 || Math.abs(z) > 1e6) return null;
    if (!RADII.includes(radius) || !LIMITS.includes(limit) || !Number.isInteger(mask) || mask < 1 || mask > ALL) return null;
    if (!Number.isInteger(day) || day < today || day >= today + 7) return null;
    if (!Array.isArray(keys) || !keys.length || keys.length > limit || !keys.every(k => typeof k === 'string')) return null;
    return { raw, city, origin: city ? origins.get(city) : { x, z }, radius, limit, mask, day, keys };
  } catch { return null; }
}

export function writePin(raw, storage) {
  try {
    const target = storage || globalThis.sessionStorage;
    if (raw == null) target.removeItem(STORAGE_KEY);
    else target.setItem(STORAGE_KEY, raw);
    return true;
  } catch { return false; }
}
