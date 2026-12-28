// On-demand directory. No global row cache or dependency on the render loop.
// The market venue is the reported coordinate. The date follows the local five-day cycle.
export const PARKING = 1, RESTROOM = 2, PRODUCE = 4, SEAFOOD = 8, FOOD = 16, STALLS = 32;
const DAY = 86400000, KST = 9 * 3600000;

export function marketCalendar(now = Date.now()) {
  const start = Math.floor((now + KST) / DAY) * DAY;
  const dates = [], next = Array(6).fill(-1);
  // The last days of a month vary, so adding five days to a previous market can be wrong.
  for (let i = 0; i < 10; i++) {
    const day = new Date(start + i * DAY);
    const digit = ((day.getUTCDate() - 1) % 5) + 1;
    dates.push({ digit, label: day.toISOString().slice(5, 10) });
    if (next[digit] < 0) next[digit] = i;
  }
  return { dates, next, midnight: start + DAY - KST };
}

// A local five-day market may be written either way on the register or its signs.
// Fold full-width keyboard digits too. Keep the original spelling in the index for partial matches.
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[\s\-']/g, '');
const alias = value => normalize(value).replace(/(?:오|5)일(?:시장|장)/g, '5일장');
// Browsing by date or products needs no search strings. Index a row once,
// after cheap filters have removed the other districts, then reuse it for typing.
export function matchesMarketText(row, terms) {
  if (!terms.length) return true;
  if (row.tokens == null) {
    const { name, place, enName, enPlace } = row;
    const alternate = alias(name);
    const fields = [name, place, enName, enPlace];
    if (alternate !== name && alternate !== normalize(name)) fields.push(alternate);
    row.tokens = normalize(fields.join('|'));
  }
  for (const term of terms) if (!row.tokens.includes(term)) return false;
  return true;
}

export function projectMarkets(data, toXZ, x, z, english = s => s) {
  if (!Array.isArray(data?.rows) || !data.rows.length || data.rows.length > 500) throw Error('Market directory schema');
  // Reuse translated place names within one directory without retaining
  // a cross-session address cache or delaying the first Latin search.
  const labels = new Map();
  function placeLabel(word) {
    if (!labels.has(word)) labels.set(word, english(word));
    return labels.get(word);
  }
  return data.rows.map(([name, district, locality, lat, lon, digit, flags]) => {
    if (!name || !district || !(lat > 33 && lat < 39 && lon > 124 && lon < 132) ||
        !Number.isInteger(digit) || digit < 1 || digit > 5 || !Number.isInteger(flags)) throw Error('Bad market record');
    const [mx, mz] = toXZ(lat, lon);
    const place = locality ? district + ' ' + locality : district;
    const enName = english(name), enPlace = place.split(' ').map(placeLabel).join(' ');
    return {
      name, place, enName, enPlace, province: district.split(' ')[0], digit, flags,
      x: mx, z: mz, distance: Math.hypot(mx - x, mz - z),
      tokens: null,
    };
  });
}

// Filters are conjunctive. Sorting always acts on a result list, never on the source.
export function findMarkets(rows, calendar, { query = '', province, day = -1, mask = 0, soonest = false } = {}) {
  const terms = query.trim().split(/\s+/).map(alias).filter(Boolean);
  const selected = day < 0 ? null : calendar.dates[day];
  const result = rows.filter(r => {
    if ((province && province !== r.province) || (selected && selected.digit !== r.digit) ||
        (r.flags & mask) !== mask) return false;
    return matchesMarketText(r, terms);
  });
  return result.sort((a, b) =>
    (soonest && !selected && calendar.next[a.digit] - calendar.next[b.digit]) || a.distance - b.distance);
}
