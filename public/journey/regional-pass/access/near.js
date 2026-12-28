// Great-circle estimates from a player or checkpoint, never walking routes.
// Keep the same mean Earth radius as the regional delivery trip log.
const EARTH = 6371008.8;
const RAD = Math.PI / 180;
const RADIUS = 2000;
const KINDS = ['parking', 'toilet', 'library', 'info'];
const PER_KIND = 3;
const NAME = /\S/;

function validPoint(lat, lon) {
  return Number.isFinite(lat) && Math.abs(lat) <= 90 &&
    Number.isFinite(lon) && Math.abs(lon) <= 180;
}

function validDistrict(id) {
  return typeof id === 'string' && id.trim().length > 0;
}

function longitudeDelta(a, b) {
  const d = b - a;
  return (d > 180 ? d - 360 : d < -180 ? d + 360 : d) * RAD;
}

function cosLat(lat) {
  return Math.abs(lat) === 90 ? 0 : Math.cos(lat * RAD);
}

// This value increases monotonically out to the antipode. Inverse trig
// and the initial heading are needed only for rows that survive selection.
function haversine(lat, lon, cos, otherLat, otherLon) {
  const y = Math.sin((otherLat - lat) * RAD / 2);
  const x = Math.sin(longitudeDelta(lon, otherLon) / 2);
  return Math.min(1, y * y + cos * cosLat(otherLat) * x * x);
}

function threshold(metres) {
  if (metres >= Math.PI * EARTH) return 1;
  // A coordinate computed on the inclusive boundary may lose a few
  // nanometres when two large longitudes are subtracted.
  const half = Math.sin((metres ? metres + 1e-8 : 0) / (2 * EARTH));
  return half * half;
}

function result(row, score, fromLat, fromLon) {
  const [, kind, name, lat, lon] = row;
  const metres = 2 * EARTH * Math.asin(Math.sqrt(score));
  let bearing = 0;
  if (score > 0 && score < 1) {
    const dl = longitudeDelta(fromLon, lon), c = cosLat(lat);
    const east = Math.sin(dl) * c;
    const north = Math.sin((lat - fromLat) * RAD) +
      2 * Math.sin(fromLat * RAD) * c * Math.sin(dl / 2) ** 2;
    const degrees = Math.atan2(east, north) / RAD;
    bearing = (degrees + 360) % 360;
  }
  return { kind, name, lat, lon, metres, bearing };
}

function eligible(row, district, kind, lat, span) {
  return Array.isArray(row) && row[0] === district &&
    (kind === undefined ? KINDS.includes(row[1]) : row[1] === kind) &&
    validPoint(row[3], row[4]) && Math.abs(row[3] - lat) <= span &&
    typeof row[2] === 'string' && NAME.test(row[2]);
}

// Nearest first across all kinds, capped independently per kind.
// Ties preserve pack order. Inputs may be frozen and are never sorted.
export function nearby(rows, district, lat, lon, options = {}) {
  const { kind, limit = PER_KIND, radius = RADIUS } = options ?? {};
  if (!Array.isArray(rows) || !validDistrict(district) || !validPoint(lat, lon) ||
      (kind !== undefined && !KINDS.includes(kind)) ||
      !Number.isSafeInteger(limit) || limit < 1 || !Number.isFinite(radius) || radius < 0) return [];

  const n = Math.min(limit, PER_KIND);
  const slots = n * (kind === undefined ? KINDS.length : 1);
  const scores = new Array(slots).fill(Infinity);
  const selected = new Array(slots);
  const cos = cosLat(lat), max = threshold(radius), span = radius / EARTH / RAD + 1e-12;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!eligible(row, district, kind, lat, span)) continue;
    const first = kind === undefined ? n * KINDS.indexOf(row[1]) : 0;
    const score = haversine(lat, lon, cos, row[3], row[4]);
    let slot = first + n - 1;
    if (score > max || score >= scores[slot]) continue;
    while (slot > first && score < scores[slot - 1]) {
      scores[slot] = scores[slot - 1];
      selected[slot] = selected[slot - 1];
      slot--;
    }
    selected[slot] = i;
    scores[slot] = score;
  }

  // Merge at most twelve indices. Do not sort the province or create
  // records for temporarily competitive candidates during the scan.
  const order = [];
  for (let i = 0; i < slots; i++) if (selected[i] !== undefined) order.push(i);
  order.sort((a, b) => scores[a] - scores[b] || selected[a] - selected[b]);
  return order.map(i => result(rows[selected[i]], scores[i], lat, lon));
}

// Compare actual stops only. A straight segment between stops need not
// follow the street. Equal distances go to the first stop, then pack order.
export function nearestForRoute(rows, route, kind) {
  const stops = route?.stops, district = route?.district;
  if (!Array.isArray(rows) || !Array.isArray(stops) || !stops.length ||
      !validDistrict(district) || !KINDS.includes(kind)) return null;

  let best = threshold(RADIUS), winner = null, index = -1;
  const span = RADIUS / EARTH / RAD + 1e-12;
  for (let i = 0; i < stops.length; i++) {
    const stop = stops[i];
    if (!Array.isArray(stop) || !validPoint(stop[2], stop[3])) continue;
    const lat = stop[2], lon = stop[3], cos = cosLat(lat);
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      if (!eligible(row, district, kind, lat, span)) continue;
      const score = haversine(lat, lon, cos, row[3], row[4]);
      if (score > best || (winner && score === best)) continue;
      best = score;
      winner = row;
      index = i;
      if (!score) break;
    }
    if (!best) break;
  }
  if (!winner) return null;
  const stop = stops[index], item = result(winner, best, stop[2], stop[3]);
  item.index = index;
  return item;
}
