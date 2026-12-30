import { directory } from './fair-directory.js';

// Checking a saved load, plan and up to twelve receipts repeatedly resolves
// the same names. Index just the shipped rows, never a player's channel.
let byName;
function named(name) {
  if (!byName) {
    byName = new Map();
    for (const row of directory) byName.set(row[0], row);
  }
  return byName.get(name);
}

// Inverse of scripts/lib/korea-cells.mjs. Even an estimated settlement
// marker is a handoff point in the game, not a street address.
function unpack([name, sido, digits, x, z, known]) {
  return { name, sido, digits, lat: 37.5665 - z / 110950, lon: 126.978 + x / 88237.38064104556,
    approximate: !known };
}

function snapshot(row) {
  const stop = unpack(row);
  stop.digits = stop.digits.slice();
  return stop;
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
  const row = named(stop.name);
  if (!row || row[1] !== province || row[2].length !== stop.digits.length ||
      !row[2].every(digit => stop.digits.includes(digit))) return null;
  return snapshot(row);
}

export function findFair(channel, area) {
  if (!isFair(channel)) return null;
  const name = channel.slice(5);
  const row = named(name);
  if (!row) return null;
  const stop = snapshot(row);
  return serves(stop, area) ? stop : null;
}

// Changing crop, vehicle or packing at one depot does not change the
// 90 km catchment. Retain only the last selection of catalogue rows.
// Orders and receipts still run their own range check in findFair().
let lastRegion, nearby;
export function localFairs(area) {
  if (!area.region || area.region !== lastRegion) {
    // The north/south distance is a lower bound on the full distance.
    // Use the receiving pier for island loads. Local Jeju buyers do not
    // have a range limit, and boundary cases still need the full check.
    const centreZ = (37.5665 - area.hub.lat) * 110950;
    nearby = directory.filter(row => {
      if (row[1] !== '제주' && Math.abs(row[4] - centreZ) > 90001) return false;
      return serves(unpack(row), area);
    });
    lastRegion = area.region;
  }
  return nearby.map(row => ({ channel: 'fair:' + row[0], stop: snapshot(row) }));
}
