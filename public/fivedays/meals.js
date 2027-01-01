// Today's first three bowls share one menu between the counter and the shop.
import { MENUS, BROTH } from './meals-data.js';

const COLOURS = {
  clear: [.82, .63, .33],
  brown: [.47, .25, .12],
  white: [.92, .86, .73],
  red: [.7, .17, .06],
  porridge: [.82, .76, .57],
};

// Count scheduled market dates since 1970, not elapsed five-day blocks.
// Each last digit occurs three times a month except for the 31st and
// February's missing 30th (and 29th in a common year). The schedule
// stays deterministic across visits, weather changes and clock rewinds.
const EXTRA_FIRSTS = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];
const leapsThrough = y => Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400);

export function marketTurn({ days, now }) {
  const { year, month, date } = now;
  const years = year - 1970;
  const feb = years + (month > 2 ? 1 : 0);
  let turn = (years * 12 + month - 1) * 3 * days.length;
  for (const digit of days) {
    if (digit === 1) turn += years * 7 + EXTRA_FIRSTS[month - 1];
    if (digit === 0) turn -= feb;
    if (digit === 9) turn -= feb - (leapsThrough(1969 + feb) - leapsThrough(1969));
    turn += Math.floor((date - 1 + 10 - (digit || 10)) / 10);
  }
  return turn;
}

export function dishes(market, seed) {
  const rows = MENUS[market.sido + ' ' + market.county.split(' ')[0]];
  if (!rows) return [];
  const count = rows.length / 2;
  const start = seed + marketTurn(market);
  const result = [];
  const limit = Math.min(3, count);
  for (let i = 0; i < limit; i++) {
    const offset = 2 * (((start + i) % count + count) % count);
    const name = rows[offset];
    const icon = BROTH[name] === 'porridge' ? '🥣' : /국수|우동|수제비/.test(name) ? '🍜' : '🍲';
    result.push({ name, price: rows[offset + 1], icon, source: 'district' });
  }
  return result;
}

export function broth(name) {
  return COLOURS[BROTH[name]] || COLOURS.brown;
}
