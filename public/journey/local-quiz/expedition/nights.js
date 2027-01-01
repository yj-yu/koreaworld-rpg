// Reproducible paper exercises anchored to a real city tour stop. The
// horizon is flat, the weather clear, and a date is part of the seed.
// No real-time sky, public access or observatory booking is implied.
import { int } from './kit.js';
import { survey } from './survey.js';
import { place, sunAt } from '../../../skywatch/almanac.js';

const pad = n => String(n).padStart(2, '0');
export const clock = minutes => pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60);

export function night(cityId, en, random) {
  const route = survey(cityId, en, random);
  if (!route) return null;
  const { lat, lon, label } = route.points[0];
  const month = int(1, 12, random), day = int(1, 28, random);
  const date = '2027-' + pad(month) + '-' + pad(day);
  const midnight = Date.UTC(2027, month - 1, day, -9);
  const time = m => midnight + m * 60000;
  const sky = (v, m) => place(v, time(m), lat, lon);
  return { lat, lon, label, date, time, sky };
}

// Search for the first whole KST minute at or below the given altitude.
// South Korean tour latitudes cross these evening thresholds before midnight.
// Use the same solar vector as the domes, without a rounded location cache.
export function dusk(site, degrees) {
  let start = 15 * 60, end = 23 * 60;
  while (end - start > 1) {
    const mid = Math.floor((start + end) / 2);
    if (site.sky(sunAt(site.time(mid)).v, mid).alt > degrees) start = mid;
    else end = mid;
  }
  return end;
}
