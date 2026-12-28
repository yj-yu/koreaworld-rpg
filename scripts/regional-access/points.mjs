import { metres } from '../regional-relay/districts.mjs';
import { KINDS } from './sources.mjs';

export const LIMIT = 3;
export const RADIUS = 2000;

export function usableName(name) {
  // Preserve real spellings, including parentheses. Exclude placeholders,
  // an apparent phone number or an explicitly closed facility.
  return typeof name === 'string' && name === name.trim() && name.length <= 72 &&
    /[가-힣A-Za-z]/u.test(name) && !/[<>\u0000-\u001f\u007f\ufffd]/u.test(name) &&
    !/(폐쇄|폐업|운영중단|휴관중|철거|\d{2,3}-\d{3,4}-\d{4}|^(없음|미상|기타|해당없음|무명|명칭없음|주차장|화장실|공원|시장)$)/u.test(name);
}

function parseItem(row, kind, lookup) {
  if (!Array.isArray(row) || row.length !== 3) throw Error('Unexpected ' + kind + ' row shape');
  const [name, lat, lon] = row;
  if (!usableName(name)) return;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat <= 33 || lat >= 39 || lon <= 124 || lon >= 132) return;
  const district = lookup({ lat, lon });
  if (!district) return; // outside coverage, in a polygon hole, or ambiguous
  return { district: district.id, kind, name, lat, lon };
}

function compare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function order(a, b) {
  return compare(a.district, b.district) || compare(a.kind, b.kind) ||
    a.lat - b.lat || a.lon - b.lon || compare(a.name, b.name);
}

export function tuple(point) {
  return [point.district, point.kind, point.name, point.lat, point.lon];
}

export function normalize(sources, lookup) {
  const byDistrict = new Map();
  const stats = [];
  for (const { rows, credit } of sources) {
    const { kind } = credit;
    if (!KINDS.includes(kind)) throw Error('Unsupported amenity: ' + kind);
    const points = rows.map(row => parseItem(row, kind, lookup)).filter(Boolean).sort(order);
    let retained = 0;
    const names = new Map();
    const coords = new Set();
    for (const p of points) {
      const coordinate = p.lat + ',' + p.lon;
      const key = p.district + '/' + p.name.normalize('NFKC').toLowerCase().replace(/\s+/gu, '');
      const previous = names.get(key) || [];
      // Do not conflate different floors or entrances across categories.
      // Collapse repeated names only within the same small neighbourhood.
      if (coords.has(coordinate) || previous.some(q => metres(p, q) < 75)) continue;
      coords.add(coordinate);
      previous.push(p);
      names.set(key, previous);
      if (!byDistrict.has(p.district)) byDistrict.set(p.district, []);
      byDistrict.get(p.district).push(p);
      retained++;
    }
    stats.push({ kind, source: credit.count, eligible: rows.length, located: points.length, retained });
  }
  return { byDistrict, stats };
}

// Keep only the union of top-three points per category for all delivery
// stops. At runtime a single district filter and distance sort recovers the
// same shortlist without per-stop links, network calls or a browser index.
export function shortlist(stop, candidates) {
  const hits = [];
  for (const p of candidates) {
    if (p.district !== stop.district || Math.abs(p.lat - stop.lat) > 0.019 ||
        Math.abs(p.lon - stop.lon) > 0.024) continue;
    const d = metres(stop, p);
    if (d <= RADIUS) hits.push({ point: p, distance: d });
  }
  const counts = new Map();
  return hits.sort((a, b) => a.distance - b.distance || order(a.point, b.point)).filter(hit => {
    const n = counts.get(hit.point.kind) || 0;
    if (n >= LIMIT) return false;
    counts.set(hit.point.kind, n + 1);
    return true;
  }).map(hit => hit.point);
}

export function collect(stops, byDistrict) {
  const selected = new Set();
  const coverage = Object.fromEntries(KINDS.map(kind => [kind, 0]));
  let served = 0;
  for (const stop of stops) {
    const hit = shortlist(stop, byDistrict.get(stop.district) || []);
    if (hit.length) served++;
    for (const p of hit) selected.add(p);
    for (const kind of new Set(hit.map(p => p.kind))) coverage[kind]++;
  }
  return { points: [...selected].sort(order), served, coverage };
}
