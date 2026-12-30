// A kitchen serves up to three district dishes on a market day. Rotate
// through the district's list in five-day steps and keep today's board
// stable across weather, departures and reloads.
import { MENUS, BROTH } from './meals-data.js';

const COLOURS = {
  clear: [.82, .63, .33],
  brown: [.47, .25, .12],
  white: [.92, .86, .73],
  red: [.7, .17, .06],
  porridge: [.82, .76, .57],
};

export function dishes(market, seed) {
  const rows = MENUS[market.sido + ' ' + market.county.split(' ')[0]];
  if (!rows) return [];
  const count = rows.length / 2;
  const start = seed + Math.floor(market.now.number / 5);
  const result = [];
  for (let i = 0; i < Math.min(3, count); i++) {
    const offset = 2 * (((start + i) % count + count) % count);
    const name = rows[offset];
    const icon = BROTH[name] === 'porridge' ? '🥣' : BROTH[name] === 'clear' ? '🍜' : '🍲';
    result.push({ name, price: rows[offset + 1], icon, source: 'district' });
  }
  return result;
}

export function broth(name) {
  return COLOURS[BROTH[name]] || COLOURS.brown;
}
