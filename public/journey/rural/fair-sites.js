import { directory } from './fair-directory.js';

// Inverse of scripts/lib/korea-cells.mjs. Even an estimated settlement
// marker is a handoff point in the game, not a street address.
function unpack([name, sido, digits, x, z, known]) {
  return { name, sido, digits, lat: 37.5665 - z / 110950, lon: 126.978 + x / 88237.38064104556,
    approximate: !known };
}

export const isFair = channel => channel === 'fair' ||
  typeof channel === 'string' && channel.startsWith('fair:');

// Alternate destinations share the original daily mileage allowance.
// Receipts still record the specific market.
export const freightKey = (region, channel) => region + '/' + (isFair(channel) ? 'fair' : channel);

function serves(stop, { primary, jeju, range }) {
  if (primary === stop.name) return false;
  if (stop.sido === '제주') return jeju;
  return range(stop) <= 90000;
}

// The legacy primary buyer and the in-world stall can have different
// coordinates. A matching name alone is not sufficient to link the two.
export function stallFor(stop, province) {
  const row = directory.find(item => item[0] === stop.name);
  if (!row || row[1] !== province || row[2].length !== stop.digits.length ||
      !row[2].every(digit => stop.digits.includes(digit))) return null;
  return unpack(row);
}

export function findFair(channel, area) {
  if (!isFair(channel)) return null;
  const name = channel.slice(5);
  const row = directory.find(item => item[0] === name);
  if (!row) return null;
  const stop = unpack(row);
  return serves(stop, area) ? stop : null;
}

export function localFairs(area) {
  const results = [];
  for (const row of directory) {
    const stop = unpack(row);
    if (serves(stop, area)) results.push({ channel: 'fair:' + stop.name, stop });
  }
  return results;
}
