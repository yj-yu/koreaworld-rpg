// Session-only stops in the search manager's [name, detail, category, x, z]
// format. Never put distances in detail: it is also saved to ordinary recents.
export const MAX_STOPS = 5;
export const RADII = [2000, 10000, 30000];

export function copyStop(row) {
  if (!Array.isArray(row) || row[2] !== 'p' ||
      !Number.isFinite(row[3]) || !Number.isFinite(row[4]) ||
      typeof row[0] !== 'string' || !row[0].trim() || row[0].length > 100 ||
      typeof row[1] !== 'string' || row[1].length > 100 ||
      /[<>\p{Cc}\p{Cf}]/u.test(row[0] + row[1])) throw Error('Invalid stop');
  return row.slice(0, 5);
}

export const separation = (a, b) => Math.hypot(a[3] - b[3], a[4] - b[4]);

// Schools with different names can share one campus. Keep them distinct.
// Source rounding may move a pin by a metre when switching indexes.
function samePlace(a, b) {
  const normalize = s => s.normalize('NFC').toLowerCase().replace(/\s+/g, '');
  // Nearby rows may include a district suffix absent from timetable pins.
  const bothStations = a[1].split(',')[0] === '기차역' && b[1].split(',')[0] === '기차역';
  return separation(a, b) <= 2 && normalize(a[0]) === normalize(b[0]) &&
    (bothStations || a[1] === b[1]);
}

export function appendStop(stops, raw) {
  const row = copyStop(raw);
  if (stops.length >= MAX_STOPS) throw Error('Too many stops');
  if (stops.some(stop => samePlace(stop, row))) throw Error('Repeated stop');
  return [...stops, row];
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
export function candidates(stops, matches, radius) {
  if (!RADII.includes(radius) || !stops.length) throw Error('Invalid search area');
  const anchor = stops.at(-1);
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
