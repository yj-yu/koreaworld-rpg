// Order is part of the mask stored by scripts/regional-bus-guide/cells.mjs.
export const REGIONS = [
  'gangwon', 'gyeonggi-north', 'gyeonggi-south', 'chungcheong',
  'gyeongbuk', 'gyeongnam', 'jeolla', 'jeju'
];

// Session-only stops in the search manager's [name, detail, category, x, z]
// format. Never put distances in detail: it is also saved to ordinary recents.
export const MAX_STOPS = 5;
export const RADII = [2000, 10000, 30000];

export function checkStopText(name, detail) {
  if (typeof name !== 'string' || !name.trim() || name.length > 100 ||
      typeof detail !== 'string' || detail.length > 100 ||
      /[<>\p{Cc}\p{Cf}]/u.test(name + detail)) throw Error('Invalid stop');
}

export function copyStop(row) {
  if (!Array.isArray(row) || row[2] !== 'p' ||
      !Number.isFinite(row[3]) || !Number.isFinite(row[4])) throw Error('Invalid stop');
  checkStopText(row[0], row[1]);
  const result = row.slice(0, 5);
  const key = row[6]?.gate ? 'gate' : row[6]?.shore ? 'shore' : 'island';
  const walk = row[6]?.[key];
  if (Array.isArray(walk) && walk.length === 2 && walk.every(Number.isSafeInteger) &&
      Math.hypot(...walk) <= (key === 'gate' ? 3 : key === 'shore' ? 50 : 120)) result.push('', { [key]: walk.slice() });
  else if (typeof row[6]?.bus === 'string' && row[6].bus.length <= 32) {
    const pin = { bus: row[6].bus };
    if (row[6].roadOnly === true) pin.roadOnly = true;
    result.push('', pin);
  }
  return result;
}

export const separation = (a, b) => Math.hypot(a[3] - b[3], a[4] - b[4]);

// Schools with different names can share one campus. Keep them distinct.
// Source rounding may move a pin by a metre when switching indexes.
export function samePlace(a, b) {
  // Reject distant pins before splitting their labels. Keep the exact
  // circular distance check below for close or diagonally offset pins.
  if (Math.abs(a[3] - b[3]) > 2 || Math.abs(a[4] - b[4]) > 2) return false;
  const normalize = s => s.normalize('NFC').toLowerCase().replace(/\s+/g, '');
  // Nearby rows may include a district suffix absent from timetable pins.
  const bothStations = a[1].split(',')[0] === '기차역' && b[1].split(',')[0] === '기차역';
  return separation(a, b) <= 2 && normalize(a[0]) === normalize(b[0]) &&
    (bothStations || a[1] === b[1]);
}

// A timetable row has a different layout from an itinerary pin. Use
// exactly the insertion rule when checking rounded station coordinates,
// without allocating a five-field pin for every distant call.
export function sameStation(place, pin) {
  if (Math.abs(place[1] - pin[3]) > 2 || Math.abs(place[2] - pin[4]) > 2) return false;
  if (place[1] === pin[3] && place[2] === pin[4] && place[0] === pin[0] && pin[1] === '기차역') return true;
  return samePlace(pin, [place[0], '기차역', 'p', place[1], place[2]]);
}

export function appendStop(stops, raw) {
  const row = copyStop(raw);
  if (stops.length >= MAX_STOPS) throw Error('Too many stops');
  if (stops.some(stop => samePlace(stop, row))) throw Error('Repeated stop');
  return [...stops, row];
}

export function matches(stops, kept) {
  return !!kept && kept.length === stops.length && stops.every((s, i) => {
    const other = kept[i];
    return s[0] === other[0] && s[1] === other[1] && s[3] === other[3] && s[4] === other[4] &&
      s[6]?.bus === other[6]?.bus &&
      s[6]?.gate?.[0] === other[6]?.gate?.[0] && s[6]?.gate?.[1] === other[6]?.gate?.[1] &&
      s[6]?.shore?.[0] === other[6]?.shore?.[0] && s[6]?.shore?.[1] === other[6]?.shore?.[1] &&
      s[6]?.island?.[0] === other[6]?.island?.[0] && s[6]?.island?.[1] === other[6]?.island?.[1];
  });
}

export function measure(stops) {
  const legs = [];
  let sum = 0;
  for (let i = 1; i < stops.length; i++) {
    const distance = separation(stops[i - 1], stops[i]);
    sum += distance;
    legs.push(distance);
  }
  return { legs, sum };
}

// Preserve the lookup's distance order, including the order of equidistant
// namesakes. A radius includes its boundary in world metres.
export function candidates(stops, matches, radius, anchor = stops.at(-1)) {
  if (!RADII.includes(radius) || !stops.length) throw Error('Invalid search area');
  const result = [];
  for (const raw of matches) {
    const row = copyStop(raw);
    const distance = separation(anchor, row);
    if (distance > radius || stops.some(s => samePlace(s, row))) continue;
    if (result.some(entry => samePlace(entry.row, row))) continue;
    result.push({ row, distance });
  }
  return result;
}

export function units(metres) {
  if (!Number.isFinite(metres) || metres < 0) throw Error('Invalid distance');
  return metres < 1000 ? Math.round(metres) + ' m' : (metres / 1000).toFixed(1) + ' km';
}
