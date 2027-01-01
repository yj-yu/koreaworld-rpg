import { files } from './ride-files.js';

const text = s => typeof s === 'string' && s.length > 0 && s.length <= 80 && !/[<>\p{Cc}\p{Cf}]/u.test(s);
const int = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
function pin(p, limit) {
  return Array.isArray(p) && p.length === 4 && text(p[0]) &&
    int(p[1], 38680000) && p[1] >= 33020000 && int(p[2], 131970000) && p[2] >= 124480000 &&
    int(p[3], limit);
}

function valid(ride) {
  if (!Array.isArray(ride) || ride.length !== 9) return false;
  const [back, days, estimated, hub, route, from, next, to, count] = ride;
  return int(back, 1) && int(days, 7) && days && int(estimated, 1) &&
    text(hub) && text(route) && text(next) && int(count, 1000) && count &&
    pin(from, back ? 400 : 280) && pin(to, back ? 280 : 400);
}

// Bind to the currently displayed village rows. A changed label or moved
// point must not pick up the previous release's stop by array position.
const key = (name, lat, lon) => lat + '/' + lon + '/' + name;
export function matchPage(page, data) {
  if (page?.v !== 1 || page.province !== data.province || !Array.isArray(page.rows) ||
      page.rows.length > data.rows.length) throw Error('Invalid bus page');
  const current = new Map(data.rows.map(row => [key(row[0], row[2], row[3]), row]));
  const index = new Map();
  for (const entry of page.rows) {
    if (!Array.isArray(entry) || entry.length !== 5) throw Error('Invalid village link');
    const [name, lat, lon, stop, rides] = entry;
    const row = current.get(key(name, lat, lon));
    if (!row || index.has(row) || !text(name) || !Number.isInteger(lat) || !Number.isInteger(lon) ||
        !Array.isArray(rides) || rides.length > 6 ||
        (stop === null ? !rides.length || !rides.every(valid) : rides.length || !pin(stop, 300))) {
      throw Error('Unmatched village link');
    }
    index.set(row, {stop, rides});
  }
  return index;
}

export async function load(data, signal) {
  const url = files.get(data.province);
  if (!url) return new Map();
  const result = await fetch(url, {signal});
  if (!result.ok) throw Error('Bus page unavailable');
  return matchPage(await result.json(), data);
}
