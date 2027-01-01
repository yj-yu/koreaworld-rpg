// Personal mementos only. Purchases, inventory and certificates are verified
// by their owners. This bounded index never authorizes a payout or a trip.
export const activities = ['rural', 'islands', 'trails'];
const keyFor = actor => 'seoulworld-rpg.journey.regional.v1.' + encodeURIComponent(actor);
const limit = 48;
const validName = name => typeof name === 'string' && name.length > 0 && name.length <= 100;
const coordinate = (lat, lon) => Number.isFinite(lat) && lat >= 32 && lat <= 44
  && Number.isFinite(lon) && lon >= 123 && lon <= 133;

function valid(row) {
  return row && activities.includes(row.kind) && validName(row.name)
    && Number.isSafeInteger(row.at) && row.at >= 0 && row.at < 8640000000000000
    && (row.lat == null && row.lon == null || coordinate(row.lat, row.lon));
}

export function readLog(actor, storage) {
  try {
    const raw = (storage ?? globalThis.localStorage).getItem(keyFor(actor));
    if (!raw) return [];
    if (raw.length > 64000) return null;
    const rows = JSON.parse(raw);
    if (!Array.isArray(rows)) return null;
    return rows.slice(0, limit).filter(valid);
  } catch {
    return null;
  }
}

export function addEntry(actor, kind, name, pos, storage, at = Date.now(), key) {
  const item = { kind, name, at };
  if (typeof key === 'string' && /^[a-z0-9-]{1,60}$/.test(key)) item.key = key;
  if (!valid(item)) return false;
  if (coordinate(pos?.lat, pos?.lon)) {
    item.lat = +pos.lat.toFixed(5);
    item.lon = +pos.lon.toFixed(5);
  }
  const rows = readLog(actor, storage);
  if (!rows) return false;
  const recent = rows.filter(row => row.kind !== kind || row.name !== name);
  recent.unshift(item);
  try {
    (storage ?? globalThis.localStorage).setItem(keyFor(actor), JSON.stringify(recent.slice(0, limit)));
    return true;
  } catch {
    return false;
  }
}

export function nearby(rows, position, radius = 25000) {
  if (!coordinate(position?.lat, position?.lon)) return [];
  const scale = 111320 * Math.cos(position.lat * Math.PI / 180);
  return rows.filter(row => coordinate(row.lat, row.lon))
    .map(row => ({ row, metres: Math.round(Math.hypot(
      (row.lon - position.lon) * scale, (row.lat - position.lat) * 111320)) }))
    .filter(entry => entry.metres <= radius)
    .sort((a, b) => a.metres - b.metres || b.row.at - a.row.at);
}
