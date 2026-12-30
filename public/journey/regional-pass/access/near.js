import {EARTH,RAD,RADIUS,KINDS,cosLat,haversine,threshold,heading,metres} from './ranking.js';
const PER_KIND = 3;
const NAME = /\S/;

function validPoint(lat, lon) {
  return Number.isFinite(lat) && Math.abs(lat) <= 90 &&
    Number.isFinite(lon) && Math.abs(lon) <= 180;
}

function validDistrict(id) {
  return typeof id === 'string' && id.trim().length > 0;
}

function result(row,score,lat0,lon0) {
  const [,kind,name,lat,lon] = row;
  const bearing = score>0 && score<1 ? heading(lat0,lon0,lat,lon) : 0;
  return {kind,name,lat,lon,metres:metres(score),bearing};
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

// Scan the district once. A route can cross water or double back, so only
// the actual stops count. Equal distances prefer stop order, then file order.
const MAX_SCORE = threshold(RADIUS);
const LAT_SPAN = RADIUS / EARTH / RAD + 1e-12;

export function routeFacilities(rows, route, only) {
  const stops = route?.stops, district = route?.district;
  if (!Array.isArray(rows) || !Array.isArray(stops) || !stops.length ||
      !validDistrict(district) || (only !== undefined && !KINDS.includes(only))) return [];

  const cosines = new Array(stops.length);
  for (let i = 0; i < stops.length; i++) {
    const stop = stops[i];
    if (Array.isArray(stop) && validPoint(stop[2], stop[3])) cosines[i] = cosLat(stop[2]);
  }
  const winners = new Array(KINDS.length), scores = new Array(KINDS.length).fill(MAX_SCORE);
  const indices = new Array(KINDS.length).fill(stops.length);
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j];
    if (!Array.isArray(row) || row[0] !== district || (only !== undefined && row[1] !== only)) continue;
    const slot = KINDS.indexOf(row[1]);
    if (slot < 0 || !validPoint(row[3], row[4]) || typeof row[2] !== 'string' || !NAME.test(row[2])) continue;
    for (let i = 0; i < stops.length; i++) {
      if (cosines[i] === undefined) continue;
      const stop = stops[i];
      if (Math.abs(row[3] - stop[2]) > LAT_SPAN) continue;
      const score = haversine(stop[2], stop[3], cosines[i], row[3], row[4]);
      if (score > scores[slot] || (score === scores[slot] && i >= indices[slot])) continue;
      winners[slot] = row;
      scores[slot] = score;
      indices[slot] = i;
      if (!score) break;
    }
  }
  const out = [];
  for (let k = 0; k < winners.length; k++) {
    if (!winners[k]) continue;
    const index = indices[k], stop = stops[index];
    const item = result(winners[k], scores[k], stop[2], stop[3]);
    item.index = index;
    out.push(item);
  }
  return out;
}

export function nearestForRoute(rows, route, kind) {
  return KINDS.includes(kind) ? routeFacilities(rows, route, kind)[0] ?? null : null;
}
